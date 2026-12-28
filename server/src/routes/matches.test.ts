import { get, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import type { MatchEvent, ThinkingLine } from '@botgambit/shared';
import { matches } from '../db/schema.ts';
import { Client, E4, E5, signUp, useApp } from '../test/harness.ts';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const LINE: ThinkingLine = {
  depth: 23,
  selDepth: 45,
  timeMs: 4106,
  nodes: 5_694_000,
  nodesPerSecond: 1_411_000,
  score: { unit: 'cp', value: 92, bound: null },
  line: ['e4', 'e5'],
};

describe('matches', () => {
  const t = useApp();

  async function setUp() {
    const client = await signUp(t.app);
    return { client, white: await client.engine('Alpha'), black: await client.engine('Beta') };
  }
  /** Watches a match as a browser would. `reading` resolves when the server closes the stream. */
  async function openStream(client: Client, matchId: string) {
    await t.app.listen({ port: 0, host: '127.0.0.1' });
    const { port } = t.app.server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${port}/api/matches/${matchId}/events`, { headers: { cookie: client.cookie } });
    const received: MatchEvent[] = [];
    const reading = (async () => {
      let text = '';
      for await (const chunk of response.body!.pipeThrough(new TextDecoderStream())) {
        text += chunk;
        const parts = text.split('\n\n');
        text = parts.pop()!;
        for (const part of parts) if (part.startsWith('data: ')) received.push(JSON.parse(part.slice(6)) as MatchEvent);
      }
    })();
    return { response, received, reading };
  }
  const gameCount = (count: number) => expect.poll(() => t.runner.games.length).toBe(count);

  it('requires signing in', async () => {
    const guest = new Client(t.app);
    const responses = [
      await guest.get('/api/matches'),
      await guest.post('/api/matches', {}),
      await guest.get(`/api/matches/${UNKNOWN_ID}`),
      await guest.get(`/api/matches/${UNKNOWN_ID}/events`),
      await guest.post(`/api/matches/${UNKNOWN_ID}/cancel`),
    ];
    expect(responses.map((response) => response.statusCode)).toEqual([401, 401, 401, 401, 401]);
  });

  it('plays a match with the right files and saves the moves and result', async () => {
    const { client, white, black } = await setUp();
    const match = await client.match(white, black, 250);
    expect(match).toMatchObject({ whiteName: 'Alpha', blackName: 'Beta', moveTimeMs: 250, moves: [], result: null });

    await gameCount(1);
    const game = t.runner.games[0]!;
    expect([game.white.toString(), game.black.toString(), game.moveTimeMs]).toEqual(['file of Alpha', 'file of Beta', 250]);
    game.emit({ type: 'move', move: E4 });
    game.emit({ type: 'move', move: E5 });
    await expect.poll(() => client.readMatch(match.id)).toMatchObject({ status: 'running', moves: [E4, E5] });
    game.emit({ type: 'result', result: 'white', termination: 'timeout' });
    game.end();
    await expect
      .poll(() => client.readMatch(match.id))
      .toMatchObject({ status: 'finished', result: 'white', termination: 'timeout', moves: [E4, E5] });
  });

  it('lets an engine play itself', async () => {
    const { client, white } = await setUp();
    await client.match(white, white);
    await gameCount(1);
  });

  it('plays matches one at a time, in the order they were started', async () => {
    const { client, white, black } = await setUp();
    const first = await client.match(white, black);
    const second = await client.match(black, white);
    await gameCount(1);
    expect((await client.readMatch(second.id)).status).toBe('queued');
    t.runner.games[0]!.emit({ type: 'result', result: 'draw', termination: 'stalemate' });
    t.runner.games[0]!.end();
    await gameCount(2);
    expect(t.runner.games[1]!.white.toString()).toBe('file of Beta');
    expect((await client.readMatch(first.id)).status).toBe('finished');
  });

  it('marks a match failed when the runner reports a problem or goes away, then carries on', async () => {
    const { client, white, black } = await setUp();
    const reported = await client.match(white, black);
    const vanished = await client.match(white, black);
    await gameCount(1);
    t.runner.games[0]!.emit({ type: 'error', error: 'The engine runner had a problem.' });
    t.runner.games[0]!.end();
    await gameCount(2);
    t.runner.games[1]!.end();
    await expect
      .poll(() => client.readMatch(reported.id))
      .toMatchObject({ status: 'failed', error: 'The engine runner had a problem.' });
    await expect
      .poll(() => client.readMatch(vanished.id))
      .toMatchObject({ status: 'failed', error: expect.stringMatching(/engine runner/) });
  });

  it('cancels a running match and stops the engines', async () => {
    const { client, white, black } = await setUp();
    const match = await client.match(white, black);
    await gameCount(1);
    const response = await client.post(`/api/matches/${match.id}/cancel`);
    expect(response.json()).toMatchObject({ status: 'cancelled' });
    expect(t.runner.games[0]!.signal.aborted).toBe(true);
    expect((await client.post(`/api/matches/${match.id}/cancel`)).statusCode).toBe(409);
  });

  it('never plays a match cancelled while it was waiting', async () => {
    const { client, white, black } = await setUp();
    await client.match(white, black);
    const waiting = await client.match(white, black);
    const last = await client.match(black, black);
    await gameCount(1);
    await client.post(`/api/matches/${waiting.id}/cancel`);
    t.runner.games[0]!.emit({ type: 'result', result: 'draw', termination: 'stalemate' });
    t.runner.games[0]!.end();
    await expect.poll(async () => (await client.readMatch(last.id)).status).toBe('running');
    expect(t.runner.games[1]!.white.toString()).toBe('file of Beta');
    expect((await client.readMatch(waiting.id)).status).toBe('cancelled');
  });

  it('explains a match whose engine was deleted before it began, and keeps the names', async () => {
    const { client, white, black } = await setUp();
    await client.match(white, white);
    const waiting = await client.match(white, black);
    await gameCount(1);
    await client.delete(`/api/engines/${black.id}`);
    t.runner.games[0]!.end();
    await expect
      .poll(() => client.readMatch(waiting.id))
      .toMatchObject({ status: 'failed', blackName: 'Beta', error: expect.stringMatching(/deleted/) });
  });

  it('after a restart, fails the match that was cut off and plays the ones still waiting', async () => {
    const { client, white, black } = await setUp();
    const cutOff = await client.match(white, black);
    const waiting = await client.match(black, white);
    await gameCount(1);
    await expect.poll(async () => (await client.readMatch(cutOff.id)).status).toBe('running');
    await t.app.close();

    const { buildApp } = await import('../app.ts');
    const { FakeRunner } = await import('../test/fakeRunner.ts');
    t.runner = new FakeRunner();
    t.app = buildApp({ db: t.db, runner: t.runner, origin: 'http://localhost:5173' });
    await t.app.ready();
    await gameCount(1);
    const again = new Client(t.app, client.cookie);
    expect(await again.readMatch(cutOff.id)).toMatchObject({ status: 'failed', error: expect.stringMatching(/restarted/) });
    await expect.poll(async () => (await again.readMatch(waiting.id)).status).toBe('running');
  });

  it('lists matches newest first, without their moves', async () => {
    const { client, white, black } = await setUp();
    const first = await client.match(white, black);
    const second = await client.match(black, white);
    const list = (await client.get('/api/matches')).json<Record<string, unknown>[]>();
    expect(list.map((match) => match.id)).toEqual([second.id, first.id]);
    expect(list[0]).not.toHaveProperty('moves');
  });

  it('refuses bad requests', async () => {
    const { client, white, black } = await setUp();
    const send = async (body: object) => (await client.post('/api/matches', body)).statusCode;
    const good = { whiteEngineId: white.id, blackEngineId: black.id, moveTimeMs: 100 };
    expect(await send({ ...good, moveTimeMs: 10 })).toBe(400);
    expect(await send({ ...good, moveTimeMs: 60_000 })).toBe(400);
    expect(await send({ ...good, whiteEngineId: 'nope' })).toBe(400);
    expect(await send({ ...good, whiteEngineId: UNKNOWN_ID })).toBe(404);
    expect((await client.get('/api/matches/nope')).statusCode).toBe(404);
  });

  it("hides one user's matches and engines from another", async () => {
    const { client: ada, white, black } = await setUp();
    const match = await ada.match(white, black);
    const bob = await signUp(t.app, 'bob@example.com');
    const own = await bob.engine('Own');
    expect((await bob.get('/api/matches')).json()).toEqual([]);
    const codes = [
      await bob.get(`/api/matches/${match.id}`),
      await bob.get(`/api/matches/${match.id}/events`),
      await bob.post(`/api/matches/${match.id}/cancel`),
      await bob.post('/api/matches', { whiteEngineId: own.id, blackEngineId: black.id, moveTimeMs: 100 }),
      await bob.post('/api/matches', { whiteEngineId: white.id, blackEngineId: own.id, moveTimeMs: 100 }),
    ].map((response) => response.statusCode);
    expect(codes).toEqual([404, 404, 404, 404, 404]);
    expect((await ada.readMatch(match.id)).status).not.toBe('cancelled');
  });

  it('streams what has happened so far, then each move, then the end', async () => {
    const { client, white, black } = await setUp();
    const match = await client.match(white, black);
    await gameCount(1);
    const game = t.runner.games[0]!;
    game.emit({ type: 'move', move: E4 });
    await expect.poll(async () => (await client.readMatch(match.id)).moves.length).toBe(1);

    const { response, received, reading } = await openStream(client, match.id);
    expect(response.headers.get('content-type')).toBe('text/event-stream');

    await expect.poll(() => received.length).toBe(1);
    expect(received[0]).toMatchObject({ type: 'match', match: { status: 'running', moves: [E4] } });
    game.emit({ type: 'move', move: E5 });
    game.emit({ type: 'result', result: 'draw', termination: 'stalemate' });
    game.end();
    // The server closes the stream once the match is over.
    await reading;
    expect(received.slice(1)).toMatchObject([
      { type: 'move', index: 1, move: E5 },
      { type: 'match', match: { status: 'finished', result: 'draw', moves: [E4, E5] } },
    ]);
  });

  it('streams thinking with the index of the coming move, without saving it', async () => {
    const { client, white, black } = await setUp();
    const match = await client.match(white, black);
    await gameCount(1);
    const game = t.runner.games[0]!;
    game.emit({ type: 'move', move: E4 });
    await expect.poll(async () => (await client.readMatch(match.id)).moves.length).toBe(1);
    const { received, reading } = await openStream(client, match.id);
    await expect.poll(() => received.length).toBe(1);

    game.emit({ type: 'thinking', lines: [LINE] });
    game.emit({ type: 'move', move: E5 });
    game.emit({ type: 'result', result: 'draw', termination: 'stalemate' });
    game.end();
    await reading;
    expect(received[1]).toEqual({ type: 'thinking', index: 1, lines: [LINE] });
    expect(received[2]).toMatchObject({ type: 'move', index: 1 });
    expect((await client.readMatch(match.id)).moves).toEqual([E4, E5]);
  });

  it('skips thinking for a viewer that does not keep up, but never a move', async () => {
    const { client, white, black } = await setUp();
    const match = await client.match(white, black);
    await gameCount(1);
    const game = t.runner.games[0]!;
    await t.app.listen({ port: 0, host: '127.0.0.1' });
    const { port } = t.app.server.address() as AddressInfo;
    const url = `http://127.0.0.1:${port}/api/matches/${match.id}/events`;
    // Nothing reads this response yet, so everything sent to it has to wait somewhere.
    const response = await new Promise<IncomingMessage>((resolve, reject) => {
      get(url, { headers: { cookie: client.cookie } }, resolve).on('error', reject);
    });

    const sent = 1_000;
    const lines = Array.from({ length: 100 }, (_, index) => ({ ...LINE, depth: 100 - index }));
    for (let count = 0; count < sent; count++) game.emit({ type: 'thinking', lines });
    game.emit({ type: 'move', move: E4 });
    game.emit({ type: 'result', result: 'draw', termination: 'stalemate' });
    game.end();
    await expect.poll(async () => (await client.readMatch(match.id)).status).toBe('finished');

    let text = '';
    for await (const chunk of response.setEncoding('utf8')) text += chunk;
    const received = text
      .split('\n\n')
      .filter((part) => part.startsWith('data: '))
      .map((part) => JSON.parse(part.slice(6)) as MatchEvent);
    expect(received.filter((event) => event.type === 'thinking').length).toBeLessThan(sent / 2);
    expect(received.slice(-2)).toMatchObject([
      { type: 'move', index: 0, move: E4 },
      { type: 'match', match: { status: 'finished', moves: [E4] } },
    ]);
  });

  it('saves the thinking that comes with a move', async () => {
    const { client, white, black } = await setUp();
    const match = await client.match(white, black);
    await gameCount(1);
    t.runner.games[0]!.emit({ type: 'move', move: { ...E4, thinking: [LINE] } });
    await expect.poll(async () => (await client.readMatch(match.id)).moves).toEqual([{ ...E4, thinking: [LINE] }]);
  });

  it('marks a match failed when the runner goes away in the middle of a search', async () => {
    const { client, white, black } = await setUp();
    const match = await client.match(white, black);
    await gameCount(1);
    t.runner.games[0]!.emit({ type: 'thinking', lines: [LINE] });
    t.runner.games[0]!.end();
    await expect
      .poll(() => client.readMatch(match.id))
      .toMatchObject({ status: 'failed', error: expect.stringMatching(/engine runner/) });
  });

  it('removes matches with their owner', async () => {
    const { client, white, black } = await setUp();
    const match = await client.match(white, black);
    const { users } = await import('../db/schema.ts');
    await t.db.delete(users);
    expect(await t.db.select().from(matches).where(eq(matches.id, match.id))).toEqual([]);
  });
});
