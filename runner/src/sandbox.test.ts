import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it } from 'vitest';
import type { Prepared } from './app.ts';
import { prepare } from './sandbox.ts';
import { UciEngine, type LaunchSpec } from './uciEngine.ts';

const run = promisify(execFile);
const WINDOWS_CMD = '/opt/wine-template/drive_c/windows/system32/cmd.exe';

// Needs the runner image: root, Wine and the engine users. Run with `npm run test:sandbox`.
/** Set by `npm run test:sandbox -- path/to/engine.exe`. */
const REAL_ENGINE = '/engine.exe';
const inRunnerImage = existsSync(WINDOWS_CMD);

let prepared: Prepared | undefined;
afterEach(async () => {
  await prepared?.cleanup();
  prepared = undefined;
});

/** Runs the prepared program with extra arguments, exactly as an engine would be run. */
async function output(spec: LaunchSpec, args: string[]): Promise<string> {
  const { stdout } = await run(spec.command, [...spec.args, ...args], spec);
  return stdout.trim();
}

const shell = () => prepare('white', 'linux', readFileSync('/bin/sh'));

describe.skipIf(!inRunnerImage)('sandbox', () => {
  it('runs a Linux program as an unprivileged user', async () => {
    prepared = await shell();
    expect(await output(prepared.spec, ['-c', 'id -u'])).toBe('2001');
    expect(await output(prepared.spec, ['-c', 'grep CapEff /proc/self/status'])).toMatch(/0000000000000000$/);
  });

  it('runs a Windows program through Wine', async () => {
    prepared = await prepare('black', 'windows', readFileSync(WINDOWS_CMD));
    expect(await output(prepared.spec, ['/c', 'echo hello'])).toBe('hello');
  });

  it.skipIf(!existsSync(REAL_ENGINE))('plays a move with a real Windows engine', async () => {
    prepared = await prepare('black', 'windows', readFileSync(REAL_ENGINE));
    const engine = new UciEngine(prepared.spec);
    expect((await engine.start(30_000)).name).not.toBe('');
    expect(await engine.bestMove(['e2e4'], 200, 5_000)).toMatch(/^[a-h][1-8][a-h][1-8]$/);
    engine.kill();
  });

  it("keeps the runner's secrets away from engines", async () => {
    prepared = await shell();
    expect(await output(prepared.spec, ['-c', 'env'])).not.toMatch(/TOKEN/);
    expect(await output(prepared.spec, ['-c', `cat /proc/${process.pid}/environ 2>&1 || true`])).toMatch(/Permission denied/);
  });

  it("keeps one engine out of the other engine's folder", async () => {
    prepared = await shell();
    const opponent = await prepare('black', 'linux', readFileSync('/bin/sh'));
    const listing = await output(prepared.spec, ['-c', `ls ${opponent.spec.cwd} 2>&1 || true`]);
    await opponent.cleanup();
    expect(listing).toMatch(/Permission denied/);
  });

  it('kills background processes and deletes every file an engine leaves behind', async () => {
    const leftover = await shell();
    await output(leftover.spec, ['-c', 'sleep 300 >/dev/null 2>&1 & touch /tmp/leftover; mkdir locked; touch locked/x; chmod 000 locked']);
    await leftover.cleanup();
    expect(await readdir('/work')).toEqual([]);
    expect(await readdir('/tmp')).not.toContain('leftover');
    const { stdout } = await run('ps', ['-eo', 'user:20,args']);
    expect(stdout).not.toMatch(/sleep 300/);
  });
});
