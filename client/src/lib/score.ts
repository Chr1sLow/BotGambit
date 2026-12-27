import type { MatchResult, Side } from '@botgambit/shared';

/** The points a side got, or null when the match has no result. */
export function score(result: MatchResult | null, side: Side): string | null {
  if (!result) return null;
  if (result === 'draw') return '½';
  return result === side ? '1' : '0';
}
