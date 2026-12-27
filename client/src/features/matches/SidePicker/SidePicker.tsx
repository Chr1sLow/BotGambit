import { ArrowLeftRight } from 'lucide-react';
import type { MouseEvent } from 'react';
import type { Engine, Side } from '@botgambit/shared';
import { Button } from '../../../components/Button/Button.tsx';
import { PlayerSlot } from '../PlayerSlot/PlayerSlot.tsx';
import { useSwapMotion } from '../useSwapMotion.ts';
import styles from './SidePicker.module.scss';

export interface SidePickerProps {
  players: Record<Side, Engine>;
  /** The side whose engine is being chosen. */
  side: Side;
  onChange: (side: Side) => void;
  onSwap: () => void;
}

/** The two sides of the new match. Picking one says whose engine the list below is for. */
export function SidePicker({ players, side, onChange, onSwap }: SidePickerProps) {
  const { white, black, start } = useSwapMotion();

  const swap = (event: MouseEvent) => {
    // A click made with the keyboard has no count. Those changes are not animated.
    if (event.detail > 0) start();
    onSwap();
  };

  return (
    <div className={styles.sides}>
      <PlayerSlot side="white" name={players.white.name} active={side === 'white'} contentRef={white} onClick={() => onChange('white')} />
      <Button size="icon" aria-label="Swap sides" onClick={swap}>
        <ArrowLeftRight aria-hidden />
      </Button>
      <PlayerSlot side="black" name={players.black.name} active={side === 'black'} contentRef={black} onClick={() => onChange('black')} />
    </div>
  );
}
