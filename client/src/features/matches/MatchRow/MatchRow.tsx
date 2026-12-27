import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import type { MatchSummary } from '@botgambit/shared';
import { LiveDot } from '../../../components/LiveDot/LiveDot.tsx';
import { describeMatch } from '../../../lib/describeMatch.ts';
import { formatDate, formatThinkingTime } from '../../../lib/format.ts';
import { ScoreLine } from '../ScoreLine/ScoreLine.tsx';
import styles from './MatchRow.module.scss';

export interface MatchRowProps {
  match: MatchSummary;
}

export function MatchRow({ match }: MatchRowProps) {
  return (
    <li className={styles.row}>
      <Link to={`/matches/${match.id}`} className={styles.players}>
        <ScoreLine side="white" name={match.whiteName} result={match.result} />{' '}
        <ScoreLine side="black" name={match.blackName} result={match.result} />
      </Link>
      <p className={styles.outcome}>
        {match.status === 'running' && <LiveDot />}
        {describeMatch(match)}
      </p>
      <p className={styles.time}>{formatThinkingTime(match.moveTimeMs)} per move</p>
      <time dateTime={match.createdAt} className={styles.date}>
        {formatDate(match.createdAt)}
      </time>
      <ChevronRight aria-hidden className={styles.open} />
    </li>
  );
}
