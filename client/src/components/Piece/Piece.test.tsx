import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Piece } from './Piece.tsx';

describe('Piece', () => {
  it('draws the piece asked for', () => {
    const { container, rerender } = render(<Piece piece="wK" />);
    const king = container.innerHTML;
    expect(container.querySelector('svg')).toBeInTheDocument();
    rerender(<Piece piece="bN" />);
    expect(container.innerHTML).not.toBe(king);
  });
});
