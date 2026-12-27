import { describe, expect, it } from 'vitest';
import { describeCaptures } from './describeCaptures.ts';

describe('describeCaptures', () => {
  it('counts each kind of piece', () => {
    expect(describeCaptures('white', ['bP'])).toBe('White has taken 1 pawn');
    expect(describeCaptures('black', ['wQ', 'wR', 'wR', 'wP'])).toBe('Black has taken 1 queen, 2 rooks, and 1 pawn');
  });
});
