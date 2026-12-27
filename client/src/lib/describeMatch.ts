import { MAX_GAME_PLIES, type MatchStatus, type MatchSummary, type Termination } from '@botgambit/shared';

const UNFINISHED: Record<Exclude<MatchStatus, 'finished'>, string> = {
  queued: 'Waiting to start',
  running: 'Playing now',
  cancelled: 'Cancelled',
  failed: 'Could not finish',
};

const DRAWS: Partial<Record<Termination, string>> = {
  stalemate: 'Draw by stalemate',
  threefold_repetition: 'Draw by threefold repetition',
  fifty_moves: 'Draw by the fifty-move rule',
  insufficient_material: 'Draw because neither side can checkmate',
  move_limit: `Draw because the game reached ${MAX_GAME_PLIES / 2} moves`,
};

const LOSSES: Partial<Record<Termination, string>> = {
  timeout: 'ran out of time',
  crash: 'crashed',
  illegal_move: 'made an illegal move',
};

/** One sentence on where a match stands or how it ended. */
export function describeMatch(match: Pick<MatchSummary, 'status' | 'result' | 'termination' | 'whiteName' | 'blackName'>): string {
  if (match.status !== 'finished') return UNFINISHED[match.status];
  if (match.result === 'draw' || !match.termination) return (match.termination && DRAWS[match.termination]) ?? 'Draw';
  const [winner, loser] = match.result === 'white' ? [match.whiteName, match.blackName] : [match.blackName, match.whiteName];
  const loss = LOSSES[match.termination];
  return loss ? `${winner} won because ${loser} ${loss}` : `${winner} won by checkmate`;
}
