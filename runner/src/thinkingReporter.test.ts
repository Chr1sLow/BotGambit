import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { START_FEN, type ThinkingLine } from '@botgambit/shared';
import { ThinkingReporter } from './thinkingReporter.ts';

const info = (depth: number, cp = 0, pv = 'e2e4') => `info depth ${depth} score cp ${cp} pv ${pv}`;
const depths = (lines: ThinkingLine[]) => lines.map((line) => line.depth);

describe('ThinkingReporter', () => {
  let sent: ThinkingLine[][];
  let reporter: ThinkingReporter;

  beforeEach(() => {
    vi.useFakeTimers();
    sent = [];
    reporter = new ThinkingReporter((lines) => sent.push(lines));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends the first row at once and the rest together 100 ms later', () => {
    reporter.begin(START_FEN);
    [info(1), info(2), info(3), info(3, 50)].forEach((line) => reporter.read(line));
    expect(sent.map(depths)).toEqual([[1]]);
    vi.advanceTimersByTime(99);
    expect(sent).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(sent.map(depths)).toEqual([[1], [3, 2]]);
    expect(sent[1]![0]!.score.value).toBe(50);
  });

  it('keeps to the limit from one search to the next', () => {
    reporter.begin(START_FEN);
    reporter.read(info(1));
    reporter.end();
    reporter.begin(START_FEN);
    reporter.read(info(1));
    expect(sent).toHaveLength(1);
    vi.advanceTimersByTime(100);
    expect(sent).toHaveLength(2);
  });

  it('returns the 3 deepest rows, one per depth, and sends nothing more', () => {
    reporter.begin(START_FEN);
    for (const depth of [1, 2, 3, 4, 5, 1, 2]) reporter.read(info(depth));
    expect(depths(reporter.end())).toEqual([5, 4, 3]);
    reporter.read(info(9));
    vi.advanceTimersByTime(1_000);
    expect(sent).toHaveLength(1);
    expect(reporter.end()).toEqual([]);
  });

  it.each([
    { fen: START_FEN, pv: 'g1f3 g8f6 e2e5 d7d5', line: ['Nf3', 'Nf6'] },
    { fen: START_FEN, pv: '0000', line: [] },
    { fen: '4k3/P7/8/8/8/8/8/4K2R w K - 0 1', pv: 'a7a8q e8e7 e1g1', line: ['a8=Q+', 'Ke7', 'O-O'] },
    { fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', pv: 'c7c5', line: ['c5'] },
  ])('writes "$pv" in human notation, up to a move that is not legal', ({ fen, pv, line }) => {
    reporter.begin(fen);
    reporter.read(info(1, 0, pv));
    expect(sent[0]![0]!.line).toEqual(line);
    expect(reporter.end()[0]!.line).toEqual(line);
  });
});
