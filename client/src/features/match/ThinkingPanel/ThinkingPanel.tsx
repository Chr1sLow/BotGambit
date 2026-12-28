import type { Match } from '@botgambit/shared';
import { useLiveThinking } from '../../../api/thinking.ts';
import { isOver } from '../../../lib/isOver.ts';
import { moveLabel } from '../../../lib/moveLabel.ts';
import { pickThinking, type BotThinking } from '../pickThinking.ts';
import { ThinkingSection } from '../ThinkingSection/ThinkingSection.tsx';
import styles from './ThinkingPanel.module.scss';

export interface ThinkingPanelProps {
  match: Match;
  /** The half-move on the board, with 0 for the start. */
  ply: number;
}

/** What both bots are thinking, or were thinking at the position on the board. */
export function ThinkingPanel({ match, ply }: ThinkingPanelProps) {
  const live = useLiveThinking(match.id);

  if (isOver(match.status) && !match.moves.some((move) => move.thinking?.length)) {
    return <p className={styles.none}>No thinking was saved for this match.</p>;
  }

  const thinking = pickThinking(match.moves, ply, live);
  const about = (bot: BotThinking) => {
    if (bot.kind === 'none') return null;
    return bot.kind === 'live' ? 'Thinking' : moveLabel(match.moves, bot.ply);
  };
  return (
    <section aria-label="Thinking" className={styles.panel}>
      <ThinkingSection side="white" name={match.whiteName} thinking={thinking.white} about={about(thinking.white)} />
      <ThinkingSection side="black" name={match.blackName} thinking={thinking.black} about={about(thinking.black)} />
    </section>
  );
}
