import { MAX_THINKING_LINE_PLIES, type ThinkingLine } from '@botgambit/shared';
import { looksLikeMove } from './playUci.ts';

/** One `info` line about a depth. `pv` is the expected line, still in engine notation and unchecked. */
export interface EngineInfo extends Omit<ThinkingLine, 'line'> {
  pv: string[];
}

const MAX_DEPTH = 255;
/** Far longer than any real line about a depth. */
const MAX_CHARS = 4096;

type Count = 'depth' | 'selDepth' | 'timeMs' | 'nodes' | 'nodesPerSecond' | 'multiPv';
const COUNTS = new Map<string, Count>([
  ['depth', 'depth'],
  ['seldepth', 'selDepth'],
  ['time', 'timeMs'],
  ['nodes', 'nodes'],
  ['nps', 'nodesPerSecond'],
  ['multipv', 'multiPv'],
]);

/**
 * Reads what an engine prints while it thinks. Returns null for anything that is not a score at some
 * depth for its best move. Engines are strangers' programs, so any text at all can arrive here.
 */
export function parseInfo(line: string): EngineInfo | null {
  if (!line.startsWith('info ')) return null;
  const words = line.slice(0, MAX_CHARS).split(/\s+/);
  const counts: Partial<Record<Count, number>> = {};
  let score: { unit: 'cp' | 'mate'; value: number } | null = null;
  let bound: ThinkingLine['score']['bound'] = null;
  let pv: string[] = [];

  for (let at = 1; at < words.length; at++) {
    const word = words[at]!;
    const next = words[at + 1] ?? '';
    const count = COUNTS.get(word);
    // Everything after "string" is free text.
    if (word === 'string') break;
    else if (count && /^\d{1,15}$/.test(next)) counts[count] = Number(next);
    // Adding 0 turns -0 into 0.
    else if ((word === 'cp' || word === 'mate') && /^-?\d{1,9}$/.test(next)) score = { unit: word, value: Number(next) + 0 };
    else if (word === 'lowerbound') bound = 'lower';
    else if (word === 'upperbound') bound = 'upper';
    else if (word === 'pv') {
      const moves = words.slice(at + 1, at + 1 + MAX_THINKING_LINE_PLIES);
      const end = moves.findIndex((move) => !looksLikeMove(move));
      pv = end === -1 ? moves : moves.slice(0, end);
    }
  }

  const { depth = 0, selDepth = null, timeMs = null, nodes = null, nodesPerSecond = null, multiPv = 1 } = counts;
  if (!score || depth < 1 || depth > MAX_DEPTH || multiPv > 1) return null;
  return { depth, selDepth, timeMs, nodes, nodesPerSecond, score: { ...score, bound }, pv };
}
