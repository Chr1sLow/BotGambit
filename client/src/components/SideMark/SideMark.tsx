import type { Side } from '@botgambit/shared';
import styles from './SideMark.module.scss';

export interface SideMarkProps {
  side: Side;
  /** Only the coloured square, where the order already says which side is which. */
  bare?: boolean;
}

const NAME = { white: 'White', black: 'Black' };

export function SideMark({ side, bare = false }: SideMarkProps) {
  return (
    <span className={styles.mark} data-side={side}>
      {bare ? null : NAME[side]}
    </span>
  );
}
