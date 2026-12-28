import type { ThinkingLine } from '@botgambit/shared';

const UNKNOWN = '–';
const BOUND = { lower: '≥', upper: '≤' };

/** In pawns, or "M" and the moves to mate. A plus means the engine likes its own side. */
export function formatScore({ unit, value, bound }: ThinkingLine['score']): string {
  const mark = bound ? BOUND[bound] : '';
  // Mate in 0 is what an engine says when it has already been mated.
  if (unit === 'mate') return `${mark}${value > 0 ? '+' : '-'}M${Math.abs(value)}`;
  return `${mark}${value > 0 ? '+' : ''}${(value / 100).toFixed(2)}`;
}

const compact = new Intl.NumberFormat('en', { notation: 'compact' });
export const formatCount = (count: number | null) => (count === null ? UNKNOWN : compact.format(count).replace('K', 'k'));

export function formatSearchTime(ms: number | null): string {
  if (ms === null) return UNKNOWN;
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}

/** "23/45": the depth, then how deep it looked along some lines. */
export const formatDepth = ({ depth, selDepth }: Pick<ThinkingLine, 'depth' | 'selDepth'>) =>
  selDepth === null ? `${depth}` : `${depth}/${selDepth}`;
