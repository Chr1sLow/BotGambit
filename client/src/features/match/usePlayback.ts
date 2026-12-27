import { useEffect, useState } from 'react';
import { START_FEN, type Move } from '@botgambit/shared';

/** "1. e4" for White's first move, "1... e5" for Black's. */
const moveLabel = (moves: Move[], ply: number) => `${Math.ceil(ply / 2)}${ply % 2 === 1 ? '.' : '...'} ${moves[ply - 1]!.san}`;

export type Playback = ReturnType<typeof usePlayback>;

/**
 * Which position of the game is on the board. `ply` counts half-moves, with 0 for the start.
 * Until the viewer goes back to an earlier move, it follows the newest one.
 */
export function usePlayback(moves: Move[]) {
  const [selected, setSelected] = useState<number | null>(null);
  /** The position reached with an arrow key. It appears at once, so holding the key down keeps up. */
  const [keyed, setKeyed] = useState<number | null>(null);
  const last = moves.length;
  const ply = Math.min(selected ?? last, last);
  const move = moves[ply - 1];
  const goTo = (target: number) => {
    setKeyed(null);
    setSelected(target >= last ? null : Math.max(0, target));
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

      let target: number | null = null;

      if (event.key === 'ArrowRight') target = Math.min(last, ply + 1);
      else if (event.key === 'ArrowLeft') target = Math.max(0, ply - 1);
      else if (event.key === 'ArrowUp') target = 0;
      else if (event.key === 'ArrowDown') target = last;

      // const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (target === null) return;
      event.preventDefault();
      setKeyed(target);
      setSelected(target === last ? null : target);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [last, ply]);

  return {
    ply,
    last,
    goTo,
    animate: ply !== keyed,
    fen: move?.fen ?? START_FEN,
    lastMove: move?.uci ?? null,
    label: move ? `Board after ${moveLabel(moves, ply)}` : 'Board at the start',
  };
}
