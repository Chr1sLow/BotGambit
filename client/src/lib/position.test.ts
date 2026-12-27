import { START_FEN, type Move } from '@botgambit/shared';
import { describe, expect, it } from 'vitest';
import { FOOLS_MATE, SCANDINAVIAN } from '../test/fixtures.ts';
import { capturedPieces, materialLead, matedKing, readFen } from './position.ts';

describe('readFen', () => {
  it('says what stands on each square', () => {
    const position = readFen(START_FEN);
    expect(position.size).toBe(32);
    expect(position.get('e1')).toBe('wK');
    expect(position.get('d8')).toBe('bQ');
    expect(position.get('e4')).toBeUndefined();
  });
});

describe('capturedPieces', () => {
  it('lists what each side has taken up to a move', () => {
    expect(capturedPieces(SCANDINAVIAN, 2)).toEqual({ white: [], black: [] });
    expect(capturedPieces(SCANDINAVIAN, 3)).toEqual({ white: ['bP'], black: [] });
    expect(capturedPieces(SCANDINAVIAN, 4)).toEqual({ white: ['bP'], black: ['wP'] });
  });

  it('counts a pawn taken in passing, which is not on the square moved to', () => {
    const moves: Move[] = [
      { uci: 'd7d5', san: 'd5', fen: 'rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3' },
      { uci: 'e5d6', san: 'exd6', fen: 'rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 3' },
    ];
    expect(capturedPieces(moves, 2)).toEqual({ white: ['bP'], black: [] });
  });

  it('does not count a promoted pawn as taken, and puts the most valuable pieces first', () => {
    const moves: Move[] = [
      { uci: 'h7h6', san: 'h6', fen: 'rnbqkbnr/P7/7p/8/8/8/8/4K3 w kq - 0 1' },
      { uci: 'a7b8q', san: 'axb8=Q', fen: 'rQbqkbnr/8/7p/8/8/8/8/4K3 b kq - 0 1' },
      { uci: 'a8b8', san: 'Rxb8', fen: '1rbqkbnr/8/7p/8/8/8/8/4K3 w k - 0 2' },
    ];
    expect(capturedPieces(moves, 2)).toEqual({ white: ['bN'], black: [] });
    expect(capturedPieces(moves, 3)).toEqual({ white: ['bN'], black: ['wQ'] });
  });
});

describe('materialLead', () => {
  it('is how far White is ahead, counting a pawn as 1', () => {
    expect(materialLead(START_FEN)).toBe(0);
    expect(materialLead('4k3/8/8/8/8/8/8/R3K3 w - - 0 1')).toBe(5);
    expect(materialLead('q3k3/8/8/8/8/8/P7/4K3 w - - 0 1')).toBe(-8);
  });
});

describe('matedKing', () => {
  it('finds the king that was checkmated', () => {
    expect(matedKing(FOOLS_MATE[3])).toBe('e1');
    expect(matedKing(FOOLS_MATE[2])).toBeNull();
    expect(matedKing(undefined)).toBeNull();
  });
});
