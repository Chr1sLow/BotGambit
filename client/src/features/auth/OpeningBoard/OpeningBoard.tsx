import { useEffect, useState } from 'react';
import { START_FEN } from '@botgambit/shared';
import { Board } from '../../../components/Board/Board.tsx';
import { prefersReducedMotion } from '../../../lib/prefersReducedMotion.ts';

/** The King's Gambit: 1. e4 e5 2. f4 */
const GAMBIT = [
  { fen: START_FEN, lastMove: null },
  { fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', lastMove: 'e2e4' },
  { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', lastMove: 'e7e5' },
  { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4PP2/8/PPPP2PP/RNBQKBNR b KQkq - 0 2', lastMove: 'f2f4' },
];
const LAST = GAMBIT.length - 1;
const MOVE_MS = 600;

/** A board that plays the opening the site is named after, once. */
export function OpeningBoard() {
  const [step, setStep] = useState(() => (prefersReducedMotion() ? LAST : 0));

  useEffect(() => {
    if (step === LAST) return;
    const next = setTimeout(() => setStep(step + 1), MOVE_MS);
    return () => clearTimeout(next);
  }, [step]);

  return <Board {...GAMBIT[step]!} label="A chessboard showing the King's Gambit" />;
}
