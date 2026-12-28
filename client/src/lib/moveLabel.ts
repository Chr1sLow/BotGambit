import type { Move } from '@botgambit/shared';

/** "1. e4" for White's first move, "1... e5" for Black's. */
export const moveLabel = (moves: Move[], ply: number) =>
  `${Math.ceil(ply / 2)}${ply % 2 === 1 ? '.' : '...'} ${moves[ply - 1]!.san}`;
