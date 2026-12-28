import { Chess } from 'chess.js';
import { MAX_GAME_PLIES, type MatchResult, type Move, type Side, type Termination, type ThinkingLine } from '@botgambit/shared';
import { playUci } from './playUci.ts';
import { ThinkingReporter } from './thinkingReporter.ts';
import { EngineError, UciEngine, type LaunchSpec } from './uciEngine.ts';

export interface GameOptions {
  white: LaunchSpec;
  black: LaunchSpec;
  moveTimeMs: number;
  /** Extra time allowed on top of moveTimeMs before an engine loses on time. */
  graceMs: number;
  startTimeoutMs: number;
  /** Half-moves before the game is called a draw. */
  maxPlies?: number;
  onMove: (move: Move) => void;
  /** Told what the engine to move is thinking: the depths that changed since the last call. */
  onThinking?: (lines: ThinkingLine[]) => void;
  signal?: AbortSignal;
}

export interface GameOutcome {
  result: MatchResult;
  termination: Termination;
}

const other = (side: Side): Side => (side === 'white' ? 'black' : 'white');

/** Referees one game. An engine that crashes, stalls or plays an illegal move loses. */
export async function playGame(options: GameOptions): Promise<GameOutcome> {
  const { moveTimeMs, graceMs, startTimeoutMs, maxPlies = MAX_GAME_PLIES, onMove, onThinking, signal } = options;
  signal?.throwIfAborted();

  const engines = { white: new UciEngine(options.white), black: new UciEngine(options.black) };
  const reporter = new ThinkingReporter((lines) => onThinking?.(lines));
  const stop = () => {
    reporter.end();
    engines.white.kill();
    engines.black.kill();
  };
  signal?.addEventListener('abort', stop);

  try {
    // Wait for both, so that neither is still starting up when the first move is timed.
    const starts = await Promise.allSettled([engines.white.start(startTimeoutMs), engines.black.start(startTimeoutMs)]);
    signal?.throwIfAborted();
    if (starts[0].status === 'rejected') return lossFor('white', starts[0].reason);
    if (starts[1].status === 'rejected') return lossFor('black', starts[1].reason);

    const chess = new Chess();
    const played: string[] = [];
    for (;;) {
      const side: Side = chess.turn() === 'w' ? 'white' : 'black';
      let uci: string;
      try {
        reporter.begin(chess.fen());
        uci = await engines[side].bestMove(played, moveTimeMs, moveTimeMs + graceMs, (line) => reporter.read(line));
      } catch (error) {
        signal?.throwIfAborted();
        return lossFor(side, error);
      }

      const thinking = reporter.end();
      const san = playUci(chess, uci);
      if (san === null) return { result: other(side), termination: 'illegal_move' };
      played.push(uci);
      onMove({ uci, san, fen: chess.fen(), ...(thinking.length > 0 && { thinking }) });

      const outcome = gameOver(chess, side);
      if (outcome) return outcome;
      if (played.length >= maxPlies) return { result: 'draw', termination: 'move_limit' };
    }
  } finally {
    signal?.removeEventListener('abort', stop);
    stop();
  }
}

function lossFor(side: Side, error: unknown): GameOutcome {
  if (!(error instanceof EngineError)) throw error;
  return { result: other(side), termination: error.kind };
}

function gameOver(chess: Chess, mover: Side): GameOutcome | null {
  if (chess.isCheckmate()) return { result: mover, termination: 'checkmate' };
  if (chess.isStalemate()) return { result: 'draw', termination: 'stalemate' };
  if (chess.isInsufficientMaterial()) return { result: 'draw', termination: 'insufficient_material' };
  if (chess.isThreefoldRepetition()) return { result: 'draw', termination: 'threefold_repetition' };
  if (chess.isDrawByFiftyMoves()) return { result: 'draw', termination: 'fifty_moves' };
  return null;
}
