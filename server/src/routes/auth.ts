import { hash, verify } from '@node-rs/argon2';
import { eq } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { MIN_PASSWORD_LENGTH, type User } from '@botgambit/shared';
import type { AppOptions } from '../app.ts';
import { requireUser } from '../auth/requireUser.ts';
import { createSession, deleteSession, SESSION_COOKIE, SESSION_SECONDS } from '../auth/sessions.ts';
import { isUniqueViolation } from '../db/client.ts';
import { users } from '../db/schema.ts';

const email = z
  .string({ error: 'Enter your email address.' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address.' }));
const newAccount = z.object({
  email,
  password: z
    .string({ error: 'Enter a password.' })
    .min(MIN_PASSWORD_LENGTH, { error: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.` })
    .max(200, { error: 'Use at most 200 characters for your password.' }),
});
const credentials = z.object({ email, password: z.string({ error: 'Enter your password.' }).max(200) });

/** Checked when an email is unknown, so that both kinds of failure take equally long. */
const unusedHash = hash('no account has this password');

/** By email rather than address: behind the client's proxy every visitor has the same address. */
const attemptsKey = (request: FastifyRequest) => {
  const parsed = z.object({ email }).safeParse(request.body);
  return parsed.success ? parsed.data.email : request.ip;
};

export function authRoutes(app: FastifyInstance, { db, origin, loginAttemptsPerMinute = 10 }: AppOptions) {
  const signIn = async (reply: FastifyReply, user: User) => {
    reply.setCookie(SESSION_COOKIE, await createSession(db, user.id), {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: origin.startsWith('https:'),
      maxAge: SESSION_SECONDS,
    });
    return user;
  };

  app.post('/api/auth/register', async (request, reply) => {
    const body = newAccount.parse(request.body);
    try {
      const [user] = await db
        .insert(users)
        .values({ email: body.email, passwordHash: await hash(body.password) })
        .returning({ id: users.id, email: users.email });
      reply.code(201);
      return await signIn(reply, user!);
    } catch (error) {
      if (isUniqueViolation(error)) return reply.code(409).send({ error: 'That email already has an account. Sign in instead.' });
      throw error;
    }
  });

  const rateLimit = {
    max: loginAttemptsPerMinute,
    timeWindow: '1 minute',
    hook: 'preHandler' as const,
    keyGenerator: attemptsKey,
  };
  app.post('/api/auth/login', { config: { rateLimit } }, async (request, reply) => {
    const body = credentials.parse(request.body);
    const [user] = await db.select().from(users).where(eq(users.email, body.email));
    const correct = await verify(user?.passwordHash ?? (await unusedHash), body.password);
    if (!user || !correct) return reply.code(401).send({ error: 'That email and password do not match.' });
    return signIn(reply, { id: user.id, email: user.email });
  });

  app.post('/api/auth/logout', async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];
    if (token) await deleteSession(db, token);
    return reply.clearCookie(SESSION_COOKIE, { path: '/' }).code(204).send();
  });

  app.get('/api/auth/me', { onRequest: requireUser(db) }, async (request) => request.user);
}
