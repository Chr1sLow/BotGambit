import type { Chess } from 'chess.js';

/** Whether this is written like a move in engine notation, such as "e7e8q". It may still be illegal. */
export const looksLikeMove = (text: string) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(text);

/** Plays the move and returns its human notation, or null when it is not legal. */
export function playUci(chess: Chess, uci: string): string | null {
  if (!looksLikeMove(uci)) return null;
  try {
    return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
  } catch {
    return null;
  }
}
