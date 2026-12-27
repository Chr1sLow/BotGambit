import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { MAX_ENGINE_BYTES } from '@botgambit/shared';
import type { Db } from './db/client.ts';
import { MatchEvents } from './matches/matchEvents.ts';
import { MatchQueue } from './matches/matchQueue.ts';
import { authRoutes } from './routes/auth.ts';
import { engineRoutes } from './routes/engines.ts';
import { matchRoutes } from './routes/matches.ts';
import type { Runner } from './runnerClient.ts';

export interface AppOptions {
  db: Db;
  runner: Runner;
  /** The site's own address. Changes requested from anywhere else are refused. */
  origin: string;
  loginAttemptsPerMinute?: number;
  logger?: boolean;
}

export function buildApp(options: AppOptions): FastifyInstance {
  // On shutdown, drop open live streams. Browsers reconnect by themselves.
  const app = Fastify({ logger: options.logger ?? false, forceCloseConnections: true });
  app.register(cookie);
  app.register(rateLimit, { global: false });
  app.register(multipart, { limits: { fileSize: MAX_ENGINE_BYTES, files: 1 } });

  app.addHook('onRequest', async (request, reply) => {
    const changesNothing = request.method === 'GET' || request.method === 'HEAD';
    if (!changesNothing && request.headers.origin !== options.origin) {
      return reply.code(403).send({ error: 'This request did not come from BotGambit.' });
    }
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof ZodError) return reply.code(400).send({ error: error.issues[0]?.message ?? 'Invalid request.' });
    if (error.code === 'FST_REQ_FILE_TOO_LARGE') {
      return reply.code(413).send({ error: `Engine files can be at most ${MAX_ENGINE_BYTES / 1024 / 1024} MB.` });
    }
    if (error.statusCode === 429) return reply.code(429).send({ error: 'Too many attempts. Wait a minute and try again.' });
    if (error.statusCode && error.statusCode < 500) return reply.code(error.statusCode).send({ error: error.message });
    request.log.error(error);
    return reply.code(500).send({ error: 'Something went wrong on the server. Try again.' });
  });

  const events = new MatchEvents();
  const queue = new MatchQueue(options.db, options.runner, events, (error) => app.log.error(error));
  app.addHook('onReady', () => queue.recover());
  app.addHook('onClose', () => queue.stop());

  app.get('/api/health', async () => ({ ok: true }));
  app.register(async (scope) => authRoutes(scope, options));
  app.register(async (scope) => engineRoutes(scope, options));
  app.register(async (scope) => matchRoutes(scope, options, queue, events));

  return app;
}
