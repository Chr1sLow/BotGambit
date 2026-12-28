import type { Engine, Match, Move, ThinkingLine } from '@botgambit/shared';

let nextId = 1;
const id = () => `00000000-0000-4000-8000-${String(nextId++).padStart(12, '0')}`;

export const engine = (fields: Partial<Engine> = {}): Engine => ({
  id: id(),
  name: 'Alpha',
  reportedName: 'Alpha 1.0',
  author: 'A. Author',
  fileName: 'alpha.exe',
  platform: 'windows',
  sizeBytes: 2_500_000,
  createdAt: '2026-12-26T10:00:00.000Z',
  ...fields,
});

export const match = (fields: Partial<Match> = {}): Match => ({
  id: id(),
  whiteName: 'Alpha',
  blackName: 'Beta',
  moveTimeMs: 500,
  status: 'finished',
  result: 'black',
  termination: 'checkmate',
  error: null,
  createdAt: '2026-12-26T10:00:00.000Z',
  moves: [],
  ...fields,
});

export const thinkingLine = (fields: Partial<ThinkingLine> = {}): ThinkingLine => ({
  depth: 23,
  selDepth: 45,
  timeMs: 4106,
  nodes: 5_694_000,
  nodesPerSecond: 1_411_000,
  score: { unit: 'cp', value: 92, bound: null },
  line: ['Nxf6+', 'Rxf6'],
  ...fields,
});

/** 1. f3 e5 2. g4 Qh4# */
export const FOOLS_MATE: Move[] = [
  { uci: 'f2f3', san: 'f3', fen: 'rnbqkbnr/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1' },
  { uci: 'e7e5', san: 'e5', fen: 'rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2' },
  { uci: 'g2g4', san: 'g4', fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2' },
  { uci: 'd8h4', san: 'Qh4#', fen: 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3' },
];

/** 1. e4 d5 2. exd5 Qxd5 */
export const SCANDINAVIAN: Move[] = [
  { uci: 'e2e4', san: 'e4', fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1' },
  { uci: 'd7d5', san: 'd5', fen: 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2' },
  { uci: 'e4d5', san: 'exd5', fen: 'rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2' },
  { uci: 'd8d5', san: 'Qxd5', fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3' },
];
