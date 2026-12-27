import { describe, expect, it } from 'vitest';
import { match } from '../test/fixtures.ts';
import { describeMatch } from './describeMatch.ts';

describe('describeMatch', () => {
  it.each([
    [{ status: 'queued' }, 'Waiting to start'],
    [{ status: 'running' }, 'Playing now'],
    [{ status: 'cancelled' }, 'Cancelled'],
    [{ status: 'failed' }, 'Could not finish'],
    [{ result: 'white', termination: 'checkmate' }, 'Alpha won by checkmate'],
    [{ result: 'white', termination: 'timeout' }, 'Alpha won because Beta ran out of time'],
    [{ result: 'black', termination: 'crash' }, 'Beta won because Alpha crashed'],
    [{ result: 'black', termination: 'illegal_move' }, 'Beta won because Alpha made an illegal move'],
    [{ result: 'draw', termination: 'stalemate' }, 'Draw by stalemate'],
    [{ result: 'draw', termination: 'threefold_repetition' }, 'Draw by threefold repetition'],
    [{ result: 'draw', termination: 'fifty_moves' }, 'Draw by the fifty-move rule'],
    [{ result: 'draw', termination: 'insufficient_material' }, 'Draw because neither side can checkmate'],
    [{ result: 'draw', termination: 'move_limit' }, 'Draw because the game reached 300 moves'],
  ] as const)('%j reads "%s"', (fields, text) => {
    expect(describeMatch(match(fields))).toBe(text);
  });
});
