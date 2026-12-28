// Request/response types and limits used by more than one workspace. Never redeclare these elsewhere.

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Largest engine file accepted. Current Stockfish builds are around 100 MB. */
export const MAX_ENGINE_BYTES = 150 * 1024 * 1024;

export const MIN_MOVE_TIME_MS = 50;
export const MAX_MOVE_TIME_MS = 30_000;

/** Half-moves before a game is called a draw: 300 moves by each side. */
export const MAX_GAME_PLIES = 600;

/** How many rows of an engine's thinking are kept with each move: the deepest ones. */
export const MAX_SAVED_THINKING_LINES = 3;
/** Half-moves kept of the line an engine expects. */
export const MAX_THINKING_LINE_PLIES = 12;

export const MIN_PASSWORD_LENGTH = 8;

export type Platform = 'windows' | 'linux';
export type Side = 'white' | 'black';

export interface User {
  id: string;
  email: string;
}

export interface Engine {
  id: string;
  name: string;
  /** What the engine calls itself, e.g. "Stockfish 17". */
  reportedName: string;
  author: string | null;
  fileName: string;
  platform: Platform;
  sizeBytes: number;
  createdAt: string;
}

/** What an engine said about its search at one depth. Numbers it did not give are null. */
export interface ThinkingLine {
  depth: number;
  /** The deepest it looked along some lines. */
  selDepth: number | null;
  timeMs: number | null;
  nodes: number | null;
  nodesPerSecond: number | null;
  /** From the thinking engine's own point of view. `cp` is hundredths of a pawn, `mate` is moves to mate. */
  score: { unit: 'cp' | 'mate'; value: number; bound: 'lower' | 'upper' | null };
  /** The moves it expects, in human notation. */
  line: string[];
}

export interface Move {
  /** Engine notation, e.g. "e7e8q". */
  uci: string;
  /** Human notation, e.g. "e8=Q+". */
  san: string;
  /** The position after the move. */
  fen: string;
  /** The deepest rows of the search that chose this move, deepest first. Left out when the engine reported none. */
  thinking?: ThinkingLine[];
}

export type MatchStatus = 'queued' | 'running' | 'finished' | 'failed' | 'cancelled';
export type MatchResult = Side | 'draw';

export type Termination =
  | 'checkmate'
  | 'stalemate'
  | 'threefold_repetition'
  | 'fifty_moves'
  | 'insufficient_material'
  | 'move_limit'
  | 'illegal_move'
  | 'timeout'
  | 'crash';

export interface MatchSummary {
  id: string;
  /** Names are copied when the match is created, so they survive the engine being deleted. */
  whiteName: string;
  blackName: string;
  moveTimeMs: number;
  status: MatchStatus;
  result: MatchResult | null;
  termination: Termination | null;
  /** Why a match failed, in words for the user. */
  error: string | null;
  createdAt: string;
}

export interface Match extends MatchSummary {
  moves: Move[];
}

export interface CreateMatchRequest {
  whiteEngineId: string;
  blackEngineId: string;
  moveTimeMs: number;
}

export interface CredentialsRequest {
  email: string;
  password: string;
}

export interface ApiError {
  error: string;
}

/**
 * Sent to the browser over server-sent events. `thinking` is a search in progress: `index` is the
 * index its move will have, and `lines` holds only the depths that changed.
 */
export type MatchEvent =
  | { type: 'match'; match: Match }
  | { type: 'move'; index: number; move: Move }
  | { type: 'thinking'; index: number; lines: ThinkingLine[] };

// ---- Between the server and the engine runner ----

export interface EngineCheck {
  platform: Platform;
  reportedName: string;
  author: string | null;
}

/** The runner streams these, one JSON object per line. */
export type RunnerEvent =
  | { type: 'thinking'; lines: ThinkingLine[] }
  | { type: 'move'; move: Move }
  | { type: 'result'; result: MatchResult; termination: Termination }
  | { type: 'error'; error: string };
