import { and, desc, eq, inArray } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { MAX_MOVE_TIME_MS, MIN_MOVE_TIME_MS, type Match, type MatchEvent } from '@botgambit/shared';
import type { AppOptions } from '../app.ts';
import { requireUser } from '../auth/requireUser.ts';
import { engines, matches } from '../db/schema.ts';
import type { MatchEvents } from '../matches/matchEvents.ts';
import type { MatchQueue } from '../matches/matchQueue.ts';
import { isOver, matchColumns, summaryColumns, toMatch, toSummary } from '../matches/matchView.ts';
import { readId } from './ids.ts';

const MATCH_LIST_LIMIT = 100;
/** Keeps connections open through proxies while an engine thinks. */
const HEARTBEAT_MS = 15_000;

const newMatch = z.object({
  whiteEngineId: z.uuid({ error: 'Choose an engine for White.' }),
  blackEngineId: z.uuid({ error: 'Choose an engine for Black.' }),
  moveTimeMs: z
    .number({ error: 'Choose a thinking time.' })
    .int()
    .min(MIN_MOVE_TIME_MS, { error: `The shortest thinking time is ${MIN_MOVE_TIME_MS} ms.` })
    .max(MAX_MOVE_TIME_MS, { error: `The longest thinking time is ${MAX_MOVE_TIME_MS / 1000} seconds.` }),
});

const NOT_FOUND = { error: 'That match does not exist.' };

export function matchRoutes(app: FastifyInstance, { db }: AppOptions, queue: MatchQueue, events: MatchEvents) {
  app.addHook('onRequest', requireUser(db));

  const findMatch = async (rawParams: unknown, userId: string): Promise<Match | null> => {
    const id = readId(rawParams);
    if (!id) return null;
    const [row] = await db
      .select(matchColumns)
      .from(matches)
      .where(and(eq(matches.id, id), eq(matches.userId, userId)));
    return row ? toMatch(row) : null;
  };

  app.get('/api/matches', async (request) => {
    const rows = await db
      .select(summaryColumns)
      .from(matches)
      .where(eq(matches.userId, request.user.id))
      .orderBy(desc(matches.createdAt))
      .limit(MATCH_LIST_LIMIT);
    return rows.map(toSummary);
  });

  app.post('/api/matches', async (request, reply) => {
    const body = newMatch.parse(request.body);
    const chosen = await db
      .select({ id: engines.id, name: engines.name })
      .from(engines)
      .where(and(eq(engines.userId, request.user.id), inArray(engines.id, [body.whiteEngineId, body.blackEngineId])));
    const white = chosen.find((engine) => engine.id === body.whiteEngineId);
    const black = chosen.find((engine) => engine.id === body.blackEngineId);
    if (!white || !black) return reply.code(404).send({ error: 'One of those engines no longer exists.' });

    const [row] = await db
      .insert(matches)
      .values({ userId: request.user.id, ...body, whiteName: white.name, blackName: black.name })
      .returning(matchColumns);
    queue.wake();
    return reply.code(201).send(toMatch(row!));
  });

  app.get('/api/matches/:id', async (request, reply) => {
    return (await findMatch(request.params, request.user.id)) ?? reply.code(404).send(NOT_FOUND);
  });

  app.post('/api/matches/:id/cancel', async (request, reply) => {
    const match = await findMatch(request.params, request.user.id);
    if (!match) return reply.code(404).send(NOT_FOUND);
    return (await queue.cancel(match.id)) ?? reply.code(409).send({ error: 'This match is already over.' });
  });

  app.get('/api/matches/:id/events', async (request, reply) => {
    const id = readId(request.params);
    // Listen before reading the match, so that no move can fall between the two. A move that ends
    // up in both is harmless: each has its index, and the browser skips ones it already has.
    let held: MatchEvent[] | null = [];
    const unsubscribe = id
      ? events.subscribe(id, (event) => {
          if (held) held.push(event);
          else send(event);
        })
      : () => {};
    let match: Match | null = null;
    try {
      match = await findMatch(request.params, request.user.id);
    } finally {
      if (!match) unsubscribe();
    }
    if (!match) return reply.code(404).send(NOT_FOUND);

    reply.hijack();
    const { raw } = reply;
    const heartbeat = setInterval(() => raw.write(': still here\n\n'), HEARTBEAT_MS);
    raw.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
    raw.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });

    function send(event: MatchEvent) {
      if (raw.writableEnded) return;
      // A viewer that reads too slowly misses some thinking, instead of it piling up here. The deepest rows
      // come again with the move.
      if (event.type === 'thinking' && raw.writableNeedDrain) return;
      raw.write(`data: ${JSON.stringify(event)}\n\n`);
      if (event.type === 'match' && isOver(event.match.status)) raw.end();
    }
    send({ type: 'match', match });
    const missed = held;
    held = null;
    missed.forEach(send);
  });
}
