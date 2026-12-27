import type { FastifyReply, FastifyRequest } from 'fastify';
import type { User } from '@botgambit/shared';
import type { Db } from '../db/client.ts';
import { findSessionUser, SESSION_COOKIE } from './sessions.ts';

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by requireUser. Only read it in routes that use that hook. */
    user: User;
  }
}

/** An onRequest hook that turns away anyone who is not signed in, before their upload is read. */
export function requireUser(db: Db) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const token = request.cookies[SESSION_COOKIE];
    const user = token ? await findSessionUser(db, token) : null;
    if (!user) return reply.code(401).send({ error: 'Sign in to continue.' });
    request.user = user;
  };
}
