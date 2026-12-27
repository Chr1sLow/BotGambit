import type { Match } from '@botgambit/shared';
import { LiveDot } from '../../../components/LiveDot/LiveDot.tsx';
import { describeMatch } from '../../../lib/describeMatch.ts';
import { formatThinkingTime } from '../../../lib/format.ts';
import styles from './MatchStatus.module.scss';

export interface MatchStatusProps {
  match: Match;
}

export function MatchStatus({ match }: MatchStatusProps) {
  return (
    <div className={styles.status}>
      <p role="status" className={styles.sentence}>
        {match.status === 'running' && <LiveDot />}
        {describeMatch(match)}
      </p>
      {match.error && <p>{match.error}</p>}
      <p className={styles.detail}>{formatThinkingTime(match.moveTimeMs)} per move</p>
    </div>
  );
}
