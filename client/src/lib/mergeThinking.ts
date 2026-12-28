import type { ThinkingLine } from '@botgambit/shared';

/** A search in progress. `index` is the index its move will have. */
export interface LiveThinking {
  index: number;
  /** One row per depth, deepest first. */
  lines: ThinkingLine[];
}

/** Adds the rows that changed. An update about another move starts afresh. */
export function mergeThinking(current: LiveThinking | null, update: LiveThinking): LiveThinking {
  const rows = new Map(current?.index === update.index ? current.lines.map((line) => [line.depth, line]) : []);
  for (const line of update.lines) rows.set(line.depth, line);
  return { index: update.index, lines: [...rows.values()].sort((a, b) => b.depth - a.depth) };
}
