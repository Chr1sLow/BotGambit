import type { Ref } from 'react';
import type { Side } from '@botgambit/shared';
import { EngineIcon } from '../../../components/EngineIcon/EngineIcon.tsx';
import { SideMark } from '../../../components/SideMark/SideMark.tsx';
import styles from './PlayerSlot.module.scss';

export interface PlayerSlotProps {
  side: Side;
  /** The engine playing this side. */
  name: string;
  active: boolean;
  /** The engine's icon and name, without the side, so they can move when the sides are swapped. */
  contentRef: Ref<HTMLSpanElement>;
  onClick: () => void;
}

export function PlayerSlot({ side, name, active, contentRef, onClick }: PlayerSlotProps) {
  return (
    <button type="button" aria-pressed={active} className={styles.slot} onClick={onClick}>
      <SideMark side={side} />{' '}
      <span ref={contentRef} className={styles.engine}>
        <EngineIcon name={name} side={side} />
        <span className={styles.name} title={name}>
          {name}
        </span>
      </span>
    </button>
  );
}
