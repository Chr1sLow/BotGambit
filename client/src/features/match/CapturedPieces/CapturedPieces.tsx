import type { Side } from '@botgambit/shared';
import { Piece } from '../../../components/Piece/Piece.tsx';
import type { PieceCode } from '../../../lib/position.ts';
import { describeCaptures } from '../describeCaptures.ts';
import styles from './CapturedPieces.module.scss';

export interface CapturedPiecesProps {
  /** The side that took them. */
  side: Side;
  /** Pieces of the same kind next to each other. */
  pieces: PieceCode[];
}

export function CapturedPieces({ side, pieces }: CapturedPiecesProps) {
  if (pieces.length === 0) return null;
  return (
    <span role="img" aria-label={describeCaptures(side, pieces)} className={styles.pieces}>
      {pieces.map((piece, index) => (
        <span key={index} data-repeat={piece === pieces[index - 1] || undefined}>
          <Piece piece={piece} />
        </span>
      ))}
    </span>
  );
}
