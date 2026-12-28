import { createHash, timingSafeEqual } from 'node:crypto';
import multipart from '@fastify/multipart';
import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  MAX_ENGINE_BYTES,
  MAX_MOVE_TIME_MS,
  MIN_MOVE_TIME_MS,
  type EngineCheck,
  type Platform,
  type RunnerEvent,
} from '@botgambit/shared';
import { detectPlatform } from './detectPlatform.ts';
import { lock } from './lock.ts';
import { playGame } from './playGame.ts';
import { UciEngine, type LaunchSpec } from './uciEngine.ts';

/** Each slot has its own system user, so programs in different slots cannot touch each other. */
export type Slot = 'white' | 'black' | 'check';

export interface Prepared {
  spec: LaunchSpec;
  cleanup: () => Promise<void>;
}

/** Puts an uploaded program somewhere it can be run safely. */
export type Prepare = (slot: Slot, platform: Platform, file: Buffer) => Promise<Prepared>;

export interface RunnerOptions {
  token: string;
  prepare: Prepare;
  /** Generous by default: the first Wine launch of a large engine can take several seconds. */
  startTimeoutMs?: number;
  graceMs?: number;
}

const matchFields = z.object({ moveTimeMs: z.coerce.number().int().min(MIN_MOVE_TIME_MS).max(MAX_MOVE_TIME_MS) });

const sha256 = (text: string) => createHash('sha256').update(text).digest();

export function buildApp({ token, prepare, startTimeoutMs = 30_000, graceMs = 2_000 }: RunnerOptions): FastifyInstance {
  // On shutdown, drop open match streams instead of waiting for the games to finish.
  const app = Fastify({ logger: process.env.NODE_ENV === 'production', forceCloseConnections: true });
  app.register(multipart, { limits: { fileSize: MAX_ENGINE_BYTES, files: 2 } });

  // One match and one check at a time. This keeps thinking time fair and slots exclusive.
  const matchLock = lock();
  const checkLock = lock();

  const expected = sha256(`Bearer ${token}`);
  app.addHook('onRequest', async (request, reply) => {
    if (request.url === '/health') return;
    if (!timingSafeEqual(sha256(request.headers.authorization ?? ''), expected)) {
      return reply.code(401).send({ error: 'Not allowed.' });
    }
  });

  app.get('/health', async () => ({ ok: true }));

  app.post('/check', async (request, reply) => {
    const { files } = await readForm(request);
    const file = files.get('engine');
    if (!file) return reply.code(400).send({ error: 'No engine file was sent.' });
    const detected = detectPlatform(file);
    if ('error' in detected) return reply.code(422).send(detected);

    return checkLock(async () => {
      const { spec, cleanup } = await prepare('check', detected.platform, file);
      const engine = new UciEngine(spec);
      try {
        const { name, author } = await engine.start(startTimeoutMs);
        const check: EngineCheck = { platform: detected.platform, reportedName: name, author };
        return check;
      } catch {
        return reply
          .code(422)
          .send({ error: 'This program started but did not answer as a chess engine. BotGambit needs an engine that supports UCI.' });
      } finally {
        engine.kill();
        await cleanup();
      }
    });
  });

  app.post('/matches', async (request, reply) => {
    const { files, fields } = await readForm(request);
    const parsed = matchFields.safeParse(fields);
    const white = files.get('white');
    const black = files.get('black');
    if (!parsed.success || !white || !black) return reply.code(400).send({ error: 'The match request is incomplete.' });
    const whitePlatform = detectPlatform(white);
    const blackPlatform = detectPlatform(black);
    if ('error' in whitePlatform) return reply.code(422).send(whitePlatform);
    if ('error' in blackPlatform) return reply.code(422).send(blackPlatform);

    // From here the response is a stream of events, one JSON object per line.
    reply.hijack();
    const abort = new AbortController();
    reply.raw.on('close', () => abort.abort());
    reply.raw.writeHead(200, { 'content-type': 'application/x-ndjson' });
    reply.raw.flushHeaders();
    const send = (event: RunnerEvent) => reply.raw.write(`${JSON.stringify(event)}\n`);

    await matchLock(async () => {
      const cleanups: Prepared['cleanup'][] = [];
      try {
        abort.signal.throwIfAborted();
        const whiteEngine = await prepare('white', whitePlatform.platform, white);
        cleanups.push(whiteEngine.cleanup);
        const blackEngine = await prepare('black', blackPlatform.platform, black);
        cleanups.push(blackEngine.cleanup);
        const outcome = await playGame({
          white: whiteEngine.spec,
          black: blackEngine.spec,
          moveTimeMs: parsed.data.moveTimeMs,
          graceMs,
          startTimeoutMs,
          onMove: (move) => send({ type: 'move', move }),
          onThinking: (lines) => send({ type: 'thinking', lines }),
          signal: abort.signal,
        });
        send({ type: 'result', ...outcome });
      } catch (error) {
        if (!abort.signal.aborted) {
          app.log.error(error);
          send({ type: 'error', error: 'The engine runner had a problem and stopped the match.' });
        }
      } finally {
        await Promise.allSettled(cleanups.map((cleanup) => cleanup()));
      }
    });
    reply.raw.end();
  });

  return app;
}

async function readForm(request: FastifyRequest) {
  const files = new Map<string, Buffer>();
  const fields: Record<string, unknown> = {};
  for await (const part of request.parts()) {
    if (part.type === 'file') files.set(part.fieldname, await part.toBuffer());
    else fields[part.fieldname] = part.value;
  }
  return { files, fields };
}
