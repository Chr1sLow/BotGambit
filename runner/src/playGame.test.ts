import { describe, expect, it } from 'vitest';
import type { Move } from '@botgambit/shared';
import { playGame } from './playGame.ts';
import { fake } from './test/launchFake.ts';
import type { LaunchSpec } from './uciEngine.ts';

async function play(white: LaunchSpec, black: LaunchSpec, options: { maxPlies?: number; signal?: AbortSignal } = {}) {
  const moves: Move[] = [];
  const outcome = await playGame({
    white,
    black,
    moveTimeMs: 50,
    graceMs: 1_000,
    startTimeoutMs: 10_000,
    onMove: (move) => moves.push(move),
    ...options,
  });
  return { outcome, moves, san: moves.map((move) => move.san) };
}

describe('playGame', () => {
  it('plays to checkmate and reports each move as it happens', async () => {
    const { outcome, san, moves } = await play(
      fake('script', ['f2f3', 'g2g4']),
      fake('script', ['e7e5', 'd8h4']),
    );
    expect(outcome).toEqual({ result: 'black', termination: 'checkmate' });
    expect(san).toEqual(['f3', 'e5', 'g4', 'Qh4#']);
    expect(moves[0]).toEqual({ uci: 'f2f3', san: 'f3', fen: expect.stringMatching(/^rnbqkbnr\/pppppppp\/8\/8\/8\/5P2/) });
  });

  it('gives the game to the opponent when an engine plays an illegal move', async () => {
    const { outcome, san } = await play(fake('script', ['e2e5']), fake('script'));
    expect(outcome).toEqual({ result: 'black', termination: 'illegal_move' });
    expect(san).toEqual([]);
  });

  it('gives the game to the opponent when an engine crashes', async () => {
    const { outcome } = await play(fake('script', ['e2e4']), fake('crash-on-go'));
    expect(outcome).toEqual({ result: 'white', termination: 'crash' });
  });

  it('gives the game to the opponent when an engine runs out of time', async () => {
    const { outcome } = await play(fake('hang-on-go'), fake('script'));
    expect(outcome).toEqual({ result: 'black', termination: 'timeout' });
  });

  it('gives the game to the opponent when an engine does not start', async () => {
    const { outcome } = await play(fake('script'), fake('exit-at-start'));
    expect(outcome).toEqual({ result: 'white', termination: 'crash' });
  });

  it('draws by threefold repetition', async () => {
    const { outcome, san } = await play(
      fake('script', ['g1f3', 'f3g1', 'g1f3', 'f3g1']),
      fake('script', ['g8f6', 'f6g8', 'g8f6', 'f6g8']),
    );
    expect(outcome).toEqual({ result: 'draw', termination: 'threefold_repetition' });
    expect(san).toHaveLength(8);
  });

  it('draws when the move limit is reached', async () => {
    const { outcome } = await play(fake('script', ['e2e4']), fake('script', ['e7e5']), { maxPlies: 2 });
    expect(outcome).toEqual({ result: 'draw', termination: 'move_limit' });
  });

  it('accepts a promotion', async () => {
    const { san } = await play(
      fake('script', ['a2a4', 'a4a5', 'a5a6', 'a6b7', 'b7a8q']),
      fake('script', ['h7h6', 'h6h5', 'h5h4', 'h4h3']),
      { maxPlies: 9 },
    );
    expect(san.at(-1)).toBe('bxa8=Q');
  });

  it('stops when it is aborted', async () => {
    const abort = new AbortController();
    setTimeout(() => abort.abort(), 700);
    const game = playGame({
      white: fake('hang-on-go'),
      black: fake('script'),
      moveTimeMs: 50,
      graceMs: 60_000,
      startTimeoutMs: 10_000,
      onMove: () => {},
      signal: abort.signal,
    });
    await expect(game).rejects.toThrow(/aborted/i);
  });
});
