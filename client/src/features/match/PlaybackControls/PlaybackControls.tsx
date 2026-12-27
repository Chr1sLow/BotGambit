import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../../../components/Button/Button.tsx';
import styles from './PlaybackControls.module.scss';

export interface PlaybackControlsProps {
  ply: number;
  last: number;
  onGoTo: (ply: number) => void;
}

export function PlaybackControls({ ply, last, onGoTo }: PlaybackControlsProps) {
  const atStart = ply === 0;
  const atEnd = ply === last;
  return (
    <div role="group" aria-label="Step through the game" className={styles.controls}>
      <Button size="icon" aria-label="First position" disabled={atStart} onClick={() => onGoTo(0)}>
        <ChevronFirst aria-hidden />
      </Button>
      <Button size="icon" aria-label="Previous move" disabled={atStart} onClick={() => onGoTo(ply - 1)}>
        <ChevronLeft aria-hidden />
      </Button>
      <Button size="icon" aria-label="Next move" disabled={atEnd} onClick={() => onGoTo(ply + 1)}>
        <ChevronRight aria-hidden />
      </Button>
      <Button size="icon" aria-label="Last move" disabled={atEnd} onClick={() => onGoTo(last)}>
        <ChevronLast aria-hidden />
      </Button>
    </div>
  );
}
