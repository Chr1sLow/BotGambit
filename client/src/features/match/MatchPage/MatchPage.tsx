import { useParams } from 'react-router';
import { ApiRequestError } from '../../../api/http.ts';
import { useMatch } from '../../../api/matches.ts';
import { useMatchEvents } from '../../../api/useMatchEvents.ts';
import { Board } from '../../../components/Board/Board.tsx';
import { ErrorNote } from '../../../components/ErrorNote/ErrorNote.tsx';
import { NotFound } from '../../../components/NotFound/NotFound.tsx';
import { Page } from '../../../components/Page/Page.tsx';
import { PageSkeleton } from '../../../components/PageSkeleton/PageSkeleton.tsx';
import { isOver } from '../../../lib/isOver.ts';
import { matedKing } from '../../../lib/position.ts';
import { MatchPanel } from '../MatchPanel/MatchPanel.tsx';
import { PlayerPlate } from '../PlayerPlate/PlayerPlate.tsx';
import { useCaptures } from '../useCaptures.ts';
import { usePlayback } from '../usePlayback.ts';
import styles from './MatchPage.module.scss';

const NO_MOVES: never[] = [];

export function MatchPage() {
  const { id = '' } = useParams();
  const { data: match, error, isPending } = useMatch(id);
  useMatchEvents(id, match !== undefined && !isOver(match.status));
  const moves = match?.moves ?? NO_MOVES;
  const playback = usePlayback(moves);
  const captures = useCaptures(moves, playback.ply);

  if (isPending) return <PageSkeleton label="Loading match" />;
  if (error instanceof ApiRequestError && error.status === 404) return <NotFound what="Match" />;
  if (!match) {
    return (
      <Page title="Match">
        <ErrorNote message={error?.message} />
      </Page>
    );
  }

  return (
    <Page title={`${match.whiteName} against ${match.blackName}`} wide>
      <div className={styles.columns}>
        <div className={styles.table}>
          <PlayerPlate side="black" name={match.blackName} won={match.result === 'black'} {...captures.black} />
          <Board
            fen={playback.fen}
            lastMove={playback.lastMove}
            mated={matedKing(moves[playback.ply - 1])}
            animate={playback.animate}
            label={playback.label}
          />
          <PlayerPlate side="white" name={match.whiteName} won={match.result === 'white'} {...captures.white} />
        </div>
        <MatchPanel match={match} playback={playback} />
      </div>
    </Page>
  );
}
