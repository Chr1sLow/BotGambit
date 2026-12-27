import { useMemo } from 'react';
import { START_FEN, type Move } from '@botgambit/shared';
import { capturedPieces, materialLead } from '../../lib/position.ts';

/** What each side has taken, and how far it is ahead, at the position on the board. */
export function useCaptures(moves: Move[], ply: number) {
  return useMemo(() => {
    const captured = capturedPieces(moves, ply);
    const lead = materialLead(moves[ply - 1]?.fen ?? START_FEN);
    return {
      white: { captured: captured.white, lead },
      black: { captured: captured.black, lead: -lead },
    };
  }, [moves, ply]);
}
