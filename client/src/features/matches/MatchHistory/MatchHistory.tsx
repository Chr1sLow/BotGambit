import { useMatches } from '../../../api/matches.ts';
import { ErrorNote } from '../../../components/ErrorNote/ErrorNote.tsx';
import { PageSkeleton } from '../../../components/PageSkeleton/PageSkeleton.tsx';
import { Panel } from '../../../components/Panel/Panel.tsx';
import { MatchRow } from '../MatchRow/MatchRow.tsx';
import styles from './MatchHistory.module.scss';

const TITLE = 'Your matches';

export function MatchHistory() {
  const matches = useMatches();

  if (matches.data && matches.data.length > 0) {
    return (
      <Panel title={TITLE} flush>
        <ul aria-label={TITLE} className={styles.list}>
          {matches.data.map((match) => (
            <MatchRow key={match.id} match={match} />
          ))}
        </ul>
      </Panel>
    );
  }

  return (
    <Panel title={TITLE}>
      {matches.isPending && <PageSkeleton label="Loading matches" />}
      <ErrorNote message={matches.error?.message} />
      {matches.data && <p className={styles.none}>Matches you start are kept here, so you can replay them.</p>}
    </Panel>
  );
}
