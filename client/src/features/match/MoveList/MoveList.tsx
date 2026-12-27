import { useEffect, useRef } from 'react';
import type { Move } from '@botgambit/shared';
import styles from './MoveList.module.scss';

export interface MoveListProps {
  moves: Move[];
  /** The half-move on the board, with 0 for the start. */
  ply: number;
  onSelect: (ply: number) => void;
}

/** Kept clear above and below the current move, in pixels. */
const EDGE = 8;

export function MoveList({ moves, ply, onSelect }: MoveListProps) {
  const list = useRef<HTMLOListElement>(null);

  // Scrolls the list itself. scrollIntoView would also drag the page along with every move.
  useEffect(() => {
    const box = list.current;
    const current = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box) return;
    if (!current) box.scrollTop = 0;
    else if (current.offsetTop < box.scrollTop + EDGE) box.scrollTop = current.offsetTop - EDGE;
    else if (current.offsetTop + current.offsetHeight + EDGE > box.scrollTop + box.clientHeight) {
      box.scrollTop = current.offsetTop + current.offsetHeight + EDGE - box.clientHeight;
    }
  }, [ply]);

  if (moves.length === 0) return <p className={styles.none}>No moves yet.</p>;

  return (
    <ol ref={list} aria-label="Moves" className={styles.list}>
      {moves.map((move, index) => (
        <li key={index} data-number={index % 2 === 0 ? `${index / 2 + 1}.` : undefined}>
          <button type="button" aria-current={index + 1 === ply || undefined} onClick={() => onSelect(index + 1)}>
            {move.san}
          </button>
        </li>
      ))}
    </ol>
  );
}
