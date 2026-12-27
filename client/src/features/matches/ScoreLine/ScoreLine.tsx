import type { MatchResult, Side } from '@botgambit/shared';
import { EngineIcon } from '../../../components/EngineIcon/EngineIcon.tsx';
import { SideMark } from '../../../components/SideMark/SideMark.tsx';
import { score } from '../../../lib/score.ts';
import styles from './ScoreLine.module.scss';

export interface ScoreLineProps {
  side: Side;
  name: string;
  result: MatchResult | null;
}

/** One player of a match in the list, with the points they got. */
export function ScoreLine({ side, name, result }: ScoreLineProps) {
  return (
    <span className={styles.line} data-won={result === side || undefined}>
      <SideMark side={side} bare />
      <EngineIcon name={name} side={side} size="small" />
      <span className={styles.name} title={name}>
        {name}
      </span>
      <span className={styles.score}>{score(result, side)}</span>
    </span>
  );
}
