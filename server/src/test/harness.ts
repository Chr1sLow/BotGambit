import { sql } from 'drizzle-orm';
import type { FastifyInstance, InjectOptions } from 'fastify';
import { afterAll, beforeEach } from 'vitest';
import type { Engine, Match, Move } from '@botgambit/shared';
import { buildApp } from '../app.ts';
import { connect, type Db } from '../db/client.ts';
import { FakeRunner } from './fakeRunner.ts';
import { testDatabaseUrl } from './testDatabaseUrl.ts';

export const ORIGIN = 'http://localhost:5173';
const BOUNDARY = 'test-boundary';

export const E4: Move = { uci: 'e2e4', san: 'e4', fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1' };
export const E5: Move = { uci: 'e7e5', san: 'e5', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2' };

export interface Harness {
  app: FastifyInstance;
  db: Db;
  runner: FakeRunner;
}

/** Gives each test a clean database and a fresh app. */
export function useApp(options: { loginAttemptsPerMinute?: number } = {}): Harness {
  const { db, close } = connect(testDatabaseUrl());
  const harness = { db } as Harness;
  beforeEach(async () => {
    await harness.app?.close();
    await db.execute(sql`TRUNCATE users CASCADE`);
    harness.runner = new FakeRunner();
    harness.app = buildApp({ db, runner: harness.runner, origin: ORIGIN, loginAttemptsPerMinute: 1000, ...options });
    await harness.app.ready();
  });
  afterAll(async () => {
    await harness.app?.close();
    await close();
  });
  return harness;
}

/** A signed-in browser. */
export class Client {
  constructor(
    readonly app: FastifyInstance,
    public cookie = '',
  ) {}

  request(method: InjectOptions['method'], url: string, options: InjectOptions = {}) {
    return this.app.inject({ method, url, ...options, headers: { origin: ORIGIN, cookie: this.cookie, ...options.headers } });
  }
  get = (url: string) => this.request('GET', url);
  post = (url: string, payload?: object) => this.request('POST', url, { payload });
  delete = (url: string) => this.request('DELETE', url);

  upload(file: string | Buffer, fields: { name?: string; fileName?: string } = {}) {
    const { name, fileName = 'bot.exe' } = fields;
    const field = name === undefined ? '' : `--${BOUNDARY}\r\nContent-Disposition: form-data; name="name"\r\n\r\n${name}\r\n`;
    const head = `${field}--${BOUNDARY}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\nContent-Type: application/octet-stream\r\n\r\n`;
    return this.request('POST', '/api/engines', {
      payload: Buffer.concat([Buffer.from(head), Buffer.from(file), Buffer.from(`\r\n--${BOUNDARY}--\r\n`)]),
      headers: { 'content-type': `multipart/form-data; boundary=${BOUNDARY}` },
    });
  }

  async engine(name: string, file = `file of ${name}`): Promise<Engine> {
    const response = await this.upload(file, { name });
    if (response.statusCode !== 201) throw new Error(response.body);
    return response.json<Engine>();
  }

  async match(white: Engine, black: Engine, moveTimeMs = 100): Promise<Match> {
    const response = await this.post('/api/matches', { whiteEngineId: white.id, blackEngineId: black.id, moveTimeMs });
    if (response.statusCode !== 201) throw new Error(response.body);
    return response.json<Match>();
  }

  readMatch = async (id: string) => (await this.get(`/api/matches/${id}`)).json<Match>();
}

export async function signUp(app: FastifyInstance, email = 'ada@example.com', password = 'correct horse'): Promise<Client> {
  const response = await new Client(app).post('/api/auth/register', { email, password });
  if (response.statusCode !== 201) throw new Error(response.body);
  return new Client(app, sessionCookie(response.headers['set-cookie']));
}

export function sessionCookie(header: string | string[] | undefined): string {
  return String(Array.isArray(header) ? header[0] : header).split(';')[0]!;
}
