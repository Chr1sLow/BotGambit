import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { FastifyInstance } from 'fastify';
import type { RunnerEvent } from '@botgambit/shared';
import { buildApp, type Prepare } from './app.ts';
import { fake } from './test/launchFake.ts';

const TOKEN = 'test-token';

/** A file that looks like a Linux program and tells the fake sandbox how the engine should behave. */
function engineFile(behaviour: string, moves: string[] = []): Blob {
  const header = Buffer.alloc(64);
  header.write('\x7fELF', 0, 'latin1');
  header[4] = 2;
  header.writeUInt16LE(0x3e, 18);
  return new Blob([header, JSON.stringify({ behaviour, moves })]);
}

let app: FastifyInstance;
let url: string;
let active: string[];
let cleaned: string[];

const prepare: Prepare = async (slot, _platform, file) => {
  active.push(slot);
  const { behaviour, moves } = JSON.parse(file.toString('utf8', 64)) as { behaviour: string; moves: string[] };
  return {
    spec: fake(behaviour, moves),
    cleanup: async () => {
      cleaned.push(slot);
    },
  };
};

beforeEach(async () => {
  active = [];
  cleaned = [];
  app = buildApp({ token: TOKEN, prepare, startTimeoutMs: 8_000, graceMs: 1_000 });
  await app.listen({ port: 0, host: '127.0.0.1' });
  url = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
});
afterEach(() => app.close());

function form(entries: Record<string, string | Blob>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) data.append(name, value);
  return data;
}

const post = (path: string, body: FormData, init: RequestInit = {}) =>
  fetch(url + path, { method: 'POST', body, headers: { authorization: `Bearer ${TOKEN}` }, ...init });

async function events(response: Response): Promise<RunnerEvent[]> {
  const text = await response.text();
  return text.trim().split('\n').map((line) => JSON.parse(line) as RunnerEvent);
}

describe('runner API', () => {
  it('refuses callers without the token, such as an engine calling its own runner', async () => {
    const check = await post('/check', form({ engine: engineFile('script') }), { headers: {} });
    const match = await post('/matches', form({ moveTimeMs: '50' }), { headers: { authorization: 'Bearer wrong' } });
    expect([check.status, match.status]).toEqual([401, 401]);
    expect(active).toEqual([]);
  });

  it('checks a working engine and cleans up after it', async () => {
    const response = await post('/check', form({ engine: engineFile('script') }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ platform: 'linux', reportedName: 'Fake 1.0', author: 'Test Author' });
    expect(cleaned).toEqual(['check']);
  });

  it('rejects a file that is not a program without running it', async () => {
    const response = await post('/check', form({ engine: new Blob(['hello']) }));
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: expect.stringMatching(/not a Windows or Linux program/) });
    expect(active).toEqual([]);
  });

  it.each(['not-uci', 'exit-at-start'])('explains why a program that is not an engine was rejected (%s)', async (behaviour) => {
    const response = await post('/check', form({ engine: engineFile(behaviour) }));
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: expect.stringMatching(/UCI/) });
    expect(cleaned).toEqual(['check']);
  });

  it('streams a match move by move and ends with the result', async () => {
    const response = await post(
      '/matches',
      form({
        moveTimeMs: '50',
        white: engineFile('script', ['f2f3', 'g2g4']),
        black: engineFile('script', ['e7e5', 'd8h4']),
      }),
    );
    const received = (await events(response)).filter((event) => event.type !== 'thinking');
    expect(received.map((event) => (event.type === 'move' ? event.move.san : event))).toEqual([
      'f3',
      'e5',
      'g4',
      'Qh4#',
      { type: 'result', result: 'black', termination: 'checkmate' },
    ]);
    expect(cleaned.sort()).toEqual(['black', 'white']);
  });

  it('streams thinking before the move it leads to, and never after the result', async () => {
    const response = await post(
      '/matches',
      form({ moveTimeMs: '50', white: engineFile('think', ['e2e4']), black: engineFile('crash-on-go') }),
    );
    const received = await events(response);
    expect(received[0]).toMatchObject({ type: 'thinking', lines: [{ depth: 1, line: ['e4'] }] });
    expect(received.at(-2)).toMatchObject({ type: 'move', move: { san: 'e4', thinking: [{ depth: 5 }, { depth: 4 }, { depth: 3 }] } });
    expect(received.at(-1)).toEqual({ type: 'result', result: 'white', termination: 'crash' });
  });

  it('rejects a match without both engines', async () => {
    const response = await post('/matches', form({ moveTimeMs: '50', white: engineFile('script') }));
    expect(response.status).toBe(400);
  });

  it('stops the engines when the caller hangs up', async () => {
    const abort = new AbortController();
    const response = await post(
      '/matches',
      form({ moveTimeMs: '30000', white: engineFile('script', ['e2e4']), black: engineFile('hang-on-go') }),
      { signal: abort.signal },
    );
    await response.body!.getReader().read();
    expect(cleaned).toEqual([]);
    abort.abort();
    await expect.poll(() => cleaned.length, { timeout: 5_000 }).toBe(2);
  });
});
