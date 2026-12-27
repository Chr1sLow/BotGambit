import { START_FEN } from '@botgambit/shared';
import { useEngines } from '../../../api/engines.ts';
import { Board } from '../../../components/Board/Board.tsx';
import { ErrorNote } from '../../../components/ErrorNote/ErrorNote.tsx';
import { Page } from '../../../components/Page/Page.tsx';
import { PageSkeleton } from '../../../components/PageSkeleton/PageSkeleton.tsx';
import { Panel } from '../../../components/Panel/Panel.tsx';
import { FirstEngine } from '../FirstEngine/FirstEngine.tsx';
import { MatchHistory } from '../MatchHistory/MatchHistory.tsx';
import { NewMatchForm } from '../NewMatchForm/NewMatchForm.tsx';
import styles from './MatchesPage.module.scss';

export function MatchesPage() {
  const engines = useEngines();

  return (
    <Page title="Matches">
      <div className={styles.start}>
        <div className={styles.board}>
          <Board fen={START_FEN} lastMove={null} label="Board at the start" />
        </div>
        <Panel title="New match">
          {engines.isPending && <PageSkeleton label="Loading engines" />}
          <ErrorNote message={engines.error?.message} />
          {engines.data?.length === 0 && <FirstEngine />}
          {engines.data && engines.data.length > 0 && <NewMatchForm engines={engines.data} />}
        </Panel>
      </div>
      <MatchHistory />
    </Page>
  );
}
