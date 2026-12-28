import { describe, expect, it } from 'vitest';
import { FOOLS_MATE, thinkingLine } from '../../test/fixtures.ts';
import { pickThinking } from './pickThinking.ts';

const row = (depth: number) => [thinkingLine({ depth })];
/** The moves at plies 1 to 4 were found at depths 11 to 14. */
const moves = FOOLS_MATE.map((move, index) => ({ ...move, thinking: row(11 + index) }));
const NONE = { kind: 'none' };
const move = (ply: number) => ({ kind: 'move', ply, lines: row(10 + ply) });

describe('pickThinking', () => {
  it('has nothing for a bot that has not moved yet', () => {
    expect(pickThinking(moves, 0, null)).toEqual({ white: NONE, black: NONE });
    expect(pickThinking(moves, 1, null)).toEqual({ white: move(1), black: NONE });
  });

  it("finds each bot's latest move at the position on the board", () => {
    expect(pickThinking(moves, 4, null)).toEqual({ white: move(3), black: move(4) });
    expect(pickThinking(moves, 3, null)).toEqual({ white: move(3), black: move(2) });
  });

  it('shows the search in progress for the bot to move', () => {
    expect(pickThinking(moves.slice(0, 2), 2, { index: 2, lines: row(5) })).toEqual({
      white: { kind: 'live', lines: row(5) },
      black: move(2),
    });
    expect(pickThinking(moves.slice(0, 1), 1, { index: 1, lines: row(5) })).toEqual({
      white: move(1),
      black: { kind: 'live', lines: row(5) },
    });
  });

  it('keeps the previous search until the next one says something', () => {
    expect(pickThinking(moves.slice(0, 2), 2, null)).toEqual({ white: move(1), black: move(2) });
  });

  it('leaves out the search in progress when looking back, and one for a move already played', () => {
    expect(pickThinking(moves.slice(0, 2), 1, { index: 2, lines: row(5) })).toEqual({ white: move(1), black: NONE });
    expect(pickThinking(moves.slice(0, 2), 2, { index: 1, lines: row(5) })).toEqual({ white: move(1), black: move(2) });
  });

  it('has a move but no rows when the engine said nothing', () => {
    expect(pickThinking(FOOLS_MATE, 1, null)).toEqual({ white: { kind: 'move', ply: 1, lines: [] }, black: NONE });
  });
});
