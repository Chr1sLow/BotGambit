import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import type { RunnerEvent } from '@botgambit/shared';
import { createRunnerClient } from './runnerClient.ts';
import { E4 } from './test/harness.ts';

let server: Server;
afterEach(() => {
  server.closeAllConnections();
  server.close();
});

async function runner(handler: (request: IncomingMessage, response: ServerResponse) => void) {
  server = createServer((request, response) => {
    request.resume();
    handler(request, response);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return createRunnerClient(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, 'secret');
}
const request = { white: Buffer.from('w'), black: Buffer.from('b'), moveTimeMs: 50, signal: new AbortController().signal };

async function collect(events: AsyncIterable<RunnerEvent>) {
  const all: RunnerEvent[] = [];
  for await (const event of events) all.push(event);
  return all;
}

describe('runner client', () => {
  it('sends the token and returns what the engine reported', async () => {
    let authorization: string | undefined;
    const client = await runner((req, res) => {
      authorization = req.headers.authorization;
      res.end(JSON.stringify({ platform: 'linux', reportedName: 'X', author: null }));
    });
    expect(await client.check(Buffer.from('x'))).toEqual({ platform: 'linux', reportedName: 'X', author: null });
    expect(authorization).toBe('Bearer secret');
  });

  it('returns the reason a file was rejected, but throws when the runner itself fails', async () => {
    const rejecting = await runner((_req, res) => res.writeHead(422).end(JSON.stringify({ error: 'Not a program.' })));
    expect(await rejecting.check(Buffer.from('x'))).toEqual({ error: 'Not a program.' });
    server.close();
    const broken = await runner((_req, res) => res.writeHead(500).end('{}'));
    await expect(broken.check(Buffer.from('x'))).rejects.toThrow(/500/);
  });

  it('reads events even when the network splits or joins them', async () => {
    const line = `${JSON.stringify({ type: 'move', move: E4 })}\n`;
    const end = `${JSON.stringify({ type: 'result', result: 'draw', termination: 'stalemate' })}\n`;
    const client = await runner((_req, res) => {
      res.write(line.slice(0, 20));
      setTimeout(() => res.end(line.slice(20) + end), 30);
    });
    expect((await collect(client.play(request))).map((event) => event.type)).toEqual(['move', 'result']);
  });

  it('throws when the runner refuses a match', async () => {
    const client = await runner((_req, res) => res.writeHead(422).end('{}'));
    await expect(collect(client.play(request))).rejects.toThrow(/422/);
  });
});
