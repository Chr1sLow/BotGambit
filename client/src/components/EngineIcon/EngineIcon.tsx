import type { Side } from '@botgambit/shared';
import type { PieceCode } from '../../lib/position.ts';
import { Piece } from '../Piece/Piece.tsx';
import styles from './EngineIcon.module.scss';

export interface EngineIconProps {
  /** The engine's name decides its piece and background, so it can be recognised everywhere. */
  name: string;
  /** The side it plays, which decides the colour of the piece. Without one, the name does. */
  side?: Side;
  size?: 'small' | 'medium' | 'large';
}

const SHADES = 8;
const PIECES = ['N', 'B', 'R', 'Q', 'P'] as const;

/** Spreads similar names far apart (FNV-1a with a final mix). */
function hash(text: string): number {
  let value = 2166136261;
  for (const letter of text) value = Math.imul(value ^ letter.charCodeAt(0), 16777619);
  return Math.imul(value ^ (value >>> 15), 2246822507) >>> 0;
}

export function EngineIcon({ name, side, size = 'medium' }: EngineIconProps) {
  const number = hash(name);
  const shade = (number % SHADES) + 1;
  const colour = side ?? (shade % 2 === 1 ? 'white' : 'black');
  const piece: PieceCode = `${colour === 'white' ? 'w' : 'b'}${PIECES[(number >>> 8) % PIECES.length]!}`;
  return (
    <span aria-hidden="true" className={styles.icon} data-size={size} data-shade={shade}>
      <Piece piece={piece} />
    </span>
  );
}
