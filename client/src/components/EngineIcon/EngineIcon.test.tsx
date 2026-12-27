import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PieceCode } from '../../lib/position.ts';
import { Piece } from '../Piece/Piece.tsx';
import { EngineIcon } from './EngineIcon.tsx';

const draw = (name: string) => render(<EngineIcon name={name} />).container.innerHTML;

describe('EngineIcon', () => {
  it('always looks the same for a name, and differs between names', () => {
    expect(draw('Stockfish 17')).toBe(draw('Stockfish 17'));
    const names = ['Stockfish 17', 'Kingfisher 4', 'Pinecone', 'Old Tortoise', 'Lc0', 'Komodo'];
    expect(new Set(names.map(draw)).size).toBe(names.length);
  });

  it('shows a piece of the colour being played, on the same background', () => {
    const drawings = (pieces: PieceCode[]) => pieces.map((piece) => render(<Piece piece={piece} />).container.innerHTML);
    const white = drawings(['wP', 'wN', 'wB', 'wR', 'wQ']);
    const black = drawings(['bP', 'bN', 'bB', 'bR', 'bQ']);
    for (const name of ['Stockfish 17', 'Kingfisher 4', 'Pinecone', 'Old Tortoise']) {
      const asWhite = render(<EngineIcon name={name} side="white" />).container.firstElementChild!;
      const asBlack = render(<EngineIcon name={name} side="black" />).container.firstElementChild!;
      expect(white).toContain(asWhite.innerHTML);
      expect(black).toContain(asBlack.innerHTML);
      expect(asWhite.getAttribute('data-shade')).toBe(asBlack.getAttribute('data-shade'));
    }
  });

  it('is decoration, so screen readers skip it', () => {
    const { container } = render(<EngineIcon name="Pinecone" />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });
});
