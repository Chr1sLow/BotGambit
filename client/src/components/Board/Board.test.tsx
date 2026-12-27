import { render, screen } from '@testing-library/react';
import { START_FEN } from '@botgambit/shared';
import { describe, expect, it } from 'vitest';
import { Board } from './Board.tsx';

describe('Board', () => {
  it('describes the position and draws every piece', () => {
    render(<Board fen={START_FEN} lastMove={null} label="Board at the start" />);
    const board = screen.getByRole('img', { name: 'Board at the start' });
    expect(board.querySelectorAll('[data-piece]')).toHaveLength(32);
  });

  it('is a picture, so its pieces are not stops for the Tab key', () => {
    render(<Board fen={START_FEN} lastMove={null} label="Board at the start" />);
    const reachable = [...document.querySelectorAll('[tabindex="0"], button, a')].filter((element) => !element.closest('[inert]'));
    expect(reachable).toEqual([]);
  });

  it('marks the last move and a checkmated king', () => {
    const fen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
    render(<Board fen={fen} lastMove="d8h4" mated="e1" label="Checkmate" />);
    const marked = (colour: string) =>
      [...document.querySelectorAll('[data-square]')]
        .filter((square) => square.innerHTML.includes(colour) || square.getAttribute('style')?.includes(colour))
        .map((square) => square.getAttribute('data-square'));
    expect(marked('--last-move')).toEqual(['d8', 'h4']);
    expect(marked('--mated')).toEqual(['e1']);
  });
});
