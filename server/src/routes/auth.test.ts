import { describe, expect, it } from 'vitest';
import { sessions, users } from '../db/schema.ts';
import { Client, ORIGIN, sessionCookie, signUp, useApp } from '../test/harness.ts';

const credentials = { email: 'ada@example.com', password: 'correct horse' };

describe('auth', () => {
  const t = useApp();

  it('registers, signs in and knows who is asking', async () => {
    const response = await new Client(t.app).post('/api/auth/register', { ...credentials, email: ' Ada@Example.com ' });
    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ id: expect.any(String), email: 'ada@example.com' });
    const me = await new Client(t.app, sessionCookie(response.headers['set-cookie'])).get('/api/auth/me');
    expect(me.json()).toEqual(response.json());
  });

  it('keeps the session cookie away from scripts and other sites', async () => {
    const response = await new Client(t.app).post('/api/auth/register', credentials);
    expect(response.headers['set-cookie']).toMatch(/HttpOnly/);
    expect(response.headers['set-cookie']).toMatch(/SameSite=Lax/);
  });

  it('stores neither the password nor the session cookie as they are', async () => {
    const client = await signUp(t.app);
    const [user] = await t.db.select().from(users);
    const [session] = await t.db.select().from(sessions);
    expect(user!.passwordHash).toMatch(/^\$argon2id\$/);
    expect(client.cookie).not.toContain(session!.tokenHash);
  });

  it('refuses a second account with the same email', async () => {
    await signUp(t.app);
    const response = await new Client(t.app).post('/api/auth/register', { ...credentials, email: 'ADA@example.com' });
    expect(response.statusCode).toBe(409);
  });

  it.each([
    [{ email: 'not-an-email', password: 'correct horse' }, /email/],
    [{ email: 'a@example.com', password: 'short' }, /8 characters/],
    [{}, /email/],
  ])('explains invalid details %j', async (body, message) => {
    const response = await new Client(t.app).post('/api/auth/register', body);
    expect(response.statusCode).toBe(400);
    expect(response.json().error).toMatch(message);
  });

  it('signs in with the right password only, without saying which part was wrong', async () => {
    await signUp(t.app);
    const good = await new Client(t.app).post('/api/auth/login', credentials);
    const badPassword = await new Client(t.app).post('/api/auth/login', { ...credentials, password: 'wrong password' });
    const unknown = await new Client(t.app).post('/api/auth/login', { ...credentials, email: 'bob@example.com' });
    expect([good.statusCode, badPassword.statusCode, unknown.statusCode]).toEqual([200, 401, 401]);
    expect(badPassword.json()).toEqual(unknown.json());
  });

  it('ends the session when signing out', async () => {
    const client = await signUp(t.app);
    expect((await client.post('/api/auth/logout')).statusCode).toBe(204);
    expect((await client.get('/api/auth/me')).statusCode).toBe(401);
  });

  it('ignores an expired session', async () => {
    const client = await signUp(t.app);
    await t.db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) });
    expect((await client.get('/api/auth/me')).statusCode).toBe(401);
  });

  it('refuses changes requested by another site', async () => {
    const send = (origin: string | undefined) =>
      t.app.inject({ method: 'POST', url: '/api/auth/register', payload: credentials, headers: origin ? { origin } : {} });
    expect((await send('https://evil.example')).statusCode).toBe(403);
    expect((await send(undefined)).statusCode).toBe(403);
    expect((await send(ORIGIN)).statusCode).toBe(201);
  });
});

describe('sign-in limit', () => {
  const t = useApp({ loginAttemptsPerMinute: 3 });

  it('slows down password guessing', async () => {
    const codes: number[] = [];
    for (let i = 0; i < 4; i++) codes.push((await new Client(t.app).post('/api/auth/login', credentials)).statusCode);
    expect(codes).toEqual([401, 401, 401, 429]);
  });
});
