import type { Match } from '@botgambit/shared';
import { isOver } from '../../../lib/isOver.ts';
import { CancelMatch } from '../CancelMatch/CancelMatch.tsx';
import { MatchStatus } from '../MatchStatus/MatchStatus.tsx';
import { MoveList } from '../MoveList/MoveList.tsx';
import { PlaybackControls } from '../PlaybackControls/PlaybackControls.tsx';
import { ThinkingPanel } from '../ThinkingPanel/ThinkingPanel.tsx';
import type { Playback } from '../usePlayback.ts';
import styles from './MatchPanel.module.scss';

export interface MatchPanelProps {
  match: Match;
  playback: Playback;
}

/** Everything beside the board: how the match stands, its moves, the buttons to step through them, and what the bots think. */
export function MatchPanel({ match, playback }: MatchPanelProps) {
  return (
    <section aria-label="Game" className={styles.panel}>
      <MatchStatus match={match} />
      <div className={styles.actions}>
        <PlaybackControls ply={playback.ply} last={playback.last} onGoTo={playback.goTo} />
      </div>
      <div className={styles.thinking}>
        <ThinkingPanel match={match} ply={playback.ply} />
      </div>
      {!isOver(match.status) && (
        <div className={styles.cancel}>
          <CancelMatch id={match.id} />
        </div>
      )}
      <MoveList moves={match.moves} ply={playback.ply} onSelect={playback.goTo} />
    </section>
  );
}
