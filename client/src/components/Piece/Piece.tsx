import { defaultPieces } from 'react-chessboard';
import type { PieceCode } from '../../lib/position.ts';

export interface PieceProps {
  piece: PieceCode;
}

/** One chess piece, drawn like the ones on the board. It fills whatever it is put in. */
export function Piece({ piece }: PieceProps) {
  return defaultPieces[piece]!();
}
