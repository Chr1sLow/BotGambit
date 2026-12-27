import { describe, expect, it } from 'vitest';
import type { Engine } from '@botgambit/shared';
import { engineFiles } from '../db/schema.ts';
import { Client, signUp, useApp } from '../test/harness.ts';

describe('engines', () => {
  const t = useApp();

  it('requires signing in', async () => {
    const guest = new Client(t.app);
    const responses = [await guest.get('/api/engines'), await guest.upload('x'), await guest.delete('/api/engines/x')];
    expect(responses.map((response) => response.statusCode)).toEqual([401, 401, 401]);
    expect(t.runner.checked).toEqual([]);
  });

  it('checks an uploaded engine, stores it byte for byte and lists it', async () => {
    const client = await signUp(t.app);
    const file = Buffer.from([0x4d, 0x5a, 0, 0xff, 0x0d, 0x0a, 0x80]);
    const response = await client.upload(file, { name: 'My bot', fileName: 'bot.exe' });
    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: expect.any(String),
      name: 'My bot',
      reportedName: 'Fake 1.0',
      author: 'Someone',
      fileName: 'bot.exe',
      platform: 'linux',
      sizeBytes: 7,
      createdAt: expect.any(String),
    });
    expect(t.runner.checked[0]!.equals(file)).toBe(true);
    const [stored] = await t.db.select().from(engineFiles);
    expect(stored!.data.equals(file)).toBe(true);
    expect((await client.get('/api/engines')).json()).toEqual([response.json()]);
  });

  it('uses the name the engine reports when none is given', async () => {
    const client = await signUp(t.app);
    expect((await client.upload('x', { name: '  ' })).json<Engine>().name).toBe('Fake 1.0');
  });

  it('uses the file name when the engine reports no name either', async () => {
    const client = await signUp(t.app);
    t.runner.checkResult = { platform: 'windows', reportedName: '', author: null };
    expect((await client.upload('x', { fileName: 'rook-lifter.exe' })).json<Engine>().name).toBe('rook-lifter');
  });

  it('cleans up names an engine makes up', async () => {
    const client = await signUp(t.app);
    t.runner.checkResult = { platform: 'linux', reportedName: `Bad\0\x1b[31m${'x'.repeat(500)}`, author: 'A\0B' };
    const engine = (await client.upload('x')).json<Engine>();
    expect(engine.reportedName).toMatch(/^Bad\[31mx+$/);
    expect(engine.reportedName.length).toBeLessThanOrEqual(60);
    expect(engine.author).toBe('AB');
  });

  it('passes on why the runner rejected a file, and stores nothing', async () => {
    const client = await signUp(t.app);
    t.runner.checkResult = { error: 'This is not a Windows or Linux program.' };
    const response = await client.upload('hello');
    expect(response.statusCode).toBe(422);
    expect(response.json()).toEqual({ error: 'This is not a Windows or Linux program.' });
    expect((await client.get('/api/engines')).json()).toEqual([]);
  });

  it('says so when the engine runner is not available', async () => {
    const client = await signUp(t.app);
    t.runner.checkResult = new Error('connect ECONNREFUSED');
    const response = await client.upload('x');
    expect(response.statusCode).toBe(503);
    expect(response.json().error).toMatch(/engine runner/);
  });

  it('refuses an upload without a file', async () => {
    const client = await signUp(t.app);
    expect((await client.upload('')).statusCode).toBe(400);
    expect((await client.post('/api/engines', {})).statusCode).toBe(400);
  });

  it('refuses a name already in use, whatever its capitals', async () => {
    const client = await signUp(t.app);
    await client.engine('My bot');
    const response = await client.upload('x', { name: 'MY BOT' });
    expect(response.statusCode).toBe(409);
    expect(response.json().error).toMatch(/already have an engine/);
  });

  it('deletes an engine and its file', async () => {
    const client = await signUp(t.app);
    const engine = await client.engine('My bot');
    expect((await client.delete(`/api/engines/${engine.id}`)).statusCode).toBe(204);
    expect(await t.db.select().from(engineFiles)).toEqual([]);
    expect((await client.delete(`/api/engines/${engine.id}`)).statusCode).toBe(404);
    expect((await client.delete('/api/engines/not-an-id')).statusCode).toBe(404);
  });

  it("hides one user's engines from another", async () => {
    const ada = await signUp(t.app);
    const bob = await signUp(t.app, 'bob@example.com');
    const engine = await ada.engine('My bot');
    expect((await bob.get('/api/engines')).json()).toEqual([]);
    expect((await bob.delete(`/api/engines/${engine.id}`)).statusCode).toBe(404);
    expect((await ada.get('/api/engines')).json()).toHaveLength(1);
    // Names only have to be unique per user.
    await bob.engine('My bot');
  });
});
