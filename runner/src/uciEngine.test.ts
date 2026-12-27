import { afterEach, describe, expect, it } from 'vitest';
import { fake } from './test/launchFake.ts';
import { UciEngine } from './uciEngine.ts';

let engine: UciEngine | undefined;
afterEach(() => engine?.kill());

describe('UciEngine', () => {
  it('reads the name and author an engine reports', async () => {
    engine = new UciEngine(fake('script'));
    expect(await engine.start(10_000)).toEqual({ name: 'Fake 1.0', author: 'Test Author' });
  });

  it('asks for a move and returns it without the ponder part', async () => {
    engine = new UciEngine(fake('script', ['e2e4']));
    await engine.start(10_000);
    expect(await engine.bestMove([], 50, 5_000)).toBe('e2e4');
  });

  it('reports a program that never answers "uci" as a timeout', async () => {
    engine = new UciEngine(fake('not-uci'));
    await expect(engine.start(1_500)).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('reports a program that exits as a crash', async () => {
    engine = new UciEngine(fake('exit-at-start'));
    await expect(engine.start(10_000)).rejects.toMatchObject({ kind: 'crash' });
  });

  it('reports a program that cannot be started as a crash', async () => {
    engine = new UciEngine({ command: 'no-such-program-here', args: [] });
    await expect(engine.start(10_000)).rejects.toMatchObject({ kind: 'crash' });
  });

  it('reports an engine that thinks past its limit as a timeout', async () => {
    engine = new UciEngine(fake('hang-on-go'));
    await engine.start(10_000);
    await expect(engine.bestMove([], 50, 300)).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('stops an engine that floods output without line breaks, instead of filling memory', async () => {
    engine = new UciEngine(fake('flood'));
    await engine.start(10_000);
    await expect(engine.bestMove([], 50, 10_000)).rejects.toMatchObject({ kind: 'crash' });
  });

  it('does not pass the runner\'s environment to the engine', async () => {
    process.env.RUNNER_TOKEN = 'top-secret';
    engine = new UciEngine(fake('script'));
    await engine.start(10_000);
    const line = await engine.ask('env', (reply) => reply.startsWith('env '), 5_000);
    expect(line).not.toContain('top-secret');
    delete process.env.RUNNER_TOKEN;
  });
});
