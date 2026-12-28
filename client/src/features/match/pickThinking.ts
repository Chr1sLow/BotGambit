import type { Move, Side, ThinkingLine } from '@botgambit/shared';
import type { LiveThinking } from '../../lib/mergeThinking.ts';

export type BotThinking =
  /** It has not moved yet. */
  | { kind: 'none' }
  /** It is thinking now. */
  | { kind: 'live'; lines: ThinkingLine[] }
  /** What it was thinking when it played the move at `ply`. No lines means it reported nothing. */
  | { kind: 'move'; ply: number; lines: ThinkingLine[] };

/**
 * What each bot's half of the thinking panel shows when `ply` half-moves are on the board. The bot to
 * move keeps its previous search until the new one says something, so its rows never blink away.
 */
export function pickThinking(moves: Move[], ply: number, live: LiveThinking | null): Record<Side, BotThinking> {
  const latest = (at: number): BotThinking =>
    at < 1 ? { kind: 'none' } : { kind: 'move', ply: at, lines: moves[at - 1]?.thinking ?? [] };
  const searching = live !== null && ply === moves.length && live.index === ply;
  const toMove: BotThinking = searching ? { kind: 'live', lines: live.lines } : latest(ply - 1);
  const justMoved = latest(ply);
  return ply % 2 === 0 ? { white: toMove, black: justMoved } : { white: justMoved, black: toMove };
}
