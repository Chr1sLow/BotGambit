import type { Side } from '@botgambit/shared';
import type { PieceCode } from '../../lib/position.ts';

const NAMES: Record<string, [one: string, many: string]> = {
  P: ['pawn', 'pawns'],
  N: ['knight', 'knights'],
  B: ['bishop', 'bishops'],
  R: ['rook', 'rooks'],
  Q: ['queen', 'queens'],
};
const SIDE = { white: 'White', black: 'Black' };
const list = new Intl.ListFormat('en');

/** Such as "White has taken 1 queen and 3 pawns". */
export function describeCaptures(side: Side, pieces: PieceCode[]): string {
  const counts = new Map<string, number>();
  for (const piece of pieces) counts.set(piece[1]!, (counts.get(piece[1]!) ?? 0) + 1);
  const parts = [...counts].map(([kind, count]) => `${count} ${NAMES[kind]![count === 1 ? 0 : 1]}`);
  return `${SIDE[side]} has taken ${list.format(parts)}`;
}
