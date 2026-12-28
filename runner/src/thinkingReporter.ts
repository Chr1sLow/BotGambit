import { Chess } from 'chess.js';
import { MAX_SAVED_THINKING_LINES, type ThinkingLine } from '@botgambit/shared';
import { parseInfo, type EngineInfo } from './parseInfo.ts';
import { playUci } from './playUci.ts';

/**
 * Collects what the engines of one game say while they think, one row per depth, and reports the
 * rows that changed. It reports at most once per interval, however much an engine prints.
 */
export class ThinkingReporter {
  #fen: string | null = null;
  readonly #rows = new Map<number, EngineInfo>();
  readonly #changed = new Set<number>();
  #timer: ReturnType<typeof setTimeout> | null = null;
  #lastReport = -Infinity;

  constructor(
    private readonly report: (lines: ThinkingLine[]) => void,
    private readonly intervalMs = 100,
  ) {}

  /** Call when an engine is asked for its move in this position. */
  begin(fen: string): void {
    this.end();
    this.#fen = fen;
  }

  /** Takes any line the engine prints. */
  read(line: string): void {
    if (this.#fen === null) return;
    const info = parseInfo(line);
    if (!info) return;
    this.#rows.set(info.depth, info);
    this.#changed.add(info.depth);
    if (this.#timer) return;
    const wait = this.#lastReport + this.intervalMs - performance.now();
    if (wait <= 0) this.#send();
    else this.#timer = setTimeout(() => this.#send(), wait);
  }

  /** Stops reporting, and returns the deepest rows of the search, deepest first. */
  end(): ThinkingLine[] {
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
    const deepest = this.#lines([...this.#rows.keys()], MAX_SAVED_THINKING_LINES);
    this.#fen = null;
    this.#rows.clear();
    this.#changed.clear();
    return deepest;
  }

  #send(): void {
    this.#timer = null;
    this.#lastReport = performance.now();
    const lines = this.#lines([...this.#changed]);
    this.#changed.clear();
    this.report(lines);
  }

  #lines(depths: number[], limit = Infinity): ThinkingLine[] {
    return depths
      .sort((a, b) => b - a)
      .slice(0, limit)
      .map((depth) => {
        const { pv, ...row } = this.#rows.get(depth)!;
        return { ...row, line: this.#humanNotation(pv) };
      });
  }

  /** The expected line up to the first move that is not legal. */
  #humanNotation(pv: string[]): string[] {
    const chess = new Chess(this.#fen!);
    const line: string[] = [];
    for (const uci of pv) {
      const san = playUci(chess, uci);
      if (san === null) break;
      line.push(san);
    }
    return line;
  }
}
