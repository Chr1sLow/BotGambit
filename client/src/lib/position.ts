import { START_FEN, type Move, type Side } from '@botgambit/shared';

/** A colour and a piece, such as "wK" for the white king. */
export type PieceCode = `${'w' | 'b'}${'P' | 'N' | 'B' | 'R' | 'Q' | 'K'}`;

const VALUE: Record<string, number> = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const valueOf = (piece: PieceCode) => VALUE[piece[1]!]!;

/** What stands on each occupied square, such as "e1" → "wK". */
export function readFen(fen: string): Map<string, PieceCode> {
  const position = new Map<string, PieceCode>();
  const ranks = fen.split(' ')[0]!.split('/');
  ranks.forEach((rank, index) => {
    let file = 0;
    for (const letter of rank) {
      if (/\d/.test(letter)) {
        file += Number(letter);
        continue;
      }
      const colour = letter === letter.toUpperCase() ? 'w' : 'b';
      position.set(`${'abcdefgh'[file]}${8 - index}`, `${colour}${letter.toUpperCase()}` as PieceCode);
      file += 1;
    }
  });
  return position;
}

/** The pieces each side has taken in the first `ply` half-moves, most valuable first. */
export function capturedPieces(moves: Move[], ply: number): Record<Side, PieceCode[]> {
  const captured: Record<Side, PieceCode[]> = { white: [], black: [] };
  moves.slice(0, ply).forEach((move, index) => {
    if (!move.san.includes('x')) return;
    const before = readFen(moves[index - 1]?.fen ?? START_FEN);
    const byWhite = before.get(move.uci.slice(0, 2))?.[0] === 'w';
    // Taking in passing is the one capture where the target square is empty.
    const taken = before.get(move.uci.slice(2, 4)) ?? (byWhite ? 'bP' : 'wP');
    captured[byWhite ? 'white' : 'black'].push(taken);
  });
  const byValue = (a: PieceCode, b: PieceCode) => valueOf(b) - valueOf(a) || a.localeCompare(b);
  return { white: captured.white.sort(byValue), black: captured.black.sort(byValue) };
}

/** How far White is ahead, counting a pawn as 1. Negative when Black is ahead. */
export function materialLead(fen: string): number {
  return [...readFen(fen).values()].reduce((lead, piece) => lead + (piece[0] === 'w' ? valueOf(piece) : -valueOf(piece)), 0);
}

/** The square of the king that this move checkmated, if it did. */
export function matedKing(move: Move | undefined): string | null {
  if (!move?.san.endsWith('#')) return null;
  const king: PieceCode = move.fen.split(' ')[1] === 'w' ? 'wK' : 'bK';
  return [...readFen(move.fen)].find(([, piece]) => piece === king)?.[0] ?? null;
}
