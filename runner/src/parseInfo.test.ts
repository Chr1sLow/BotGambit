import { describe, expect, it } from 'vitest';
import { parseInfo } from './parseInfo.ts';

describe('parseInfo', () => {
  it('reads every field', () => {
    const line =
      'info depth 23 seldepth 45 multipv 1 score cp 92 nodes 5694000 nps 1411000 hashfull 400 tbhits 0 time 4106 pv e2e4 e7e5';
    expect(parseInfo(line)).toEqual({
      depth: 23,
      selDepth: 45,
      timeMs: 4106,
      nodes: 5_694_000,
      nodesPerSecond: 1_411_000,
      score: { unit: 'cp', value: 92, bound: null },
      pv: ['e2e4', 'e7e5'],
    });
  });

  it('uses null for what is missing or malformed', () => {
    expect(parseInfo('info depth 5 score cp -10 nodes lots time -3')).toEqual({
      depth: 5,
      selDepth: null,
      timeMs: null,
      nodes: null,
      nodesPerSecond: null,
      score: { unit: 'cp', value: -10, bound: null },
      pv: [],
    });
  });

  it.each([
    ['info depth 9 score mate -3 pv e2e4', { unit: 'mate', value: -3, bound: null }],
    ['info depth 9 score cp 20 lowerbound pv e2e4', { unit: 'cp', value: 20, bound: 'lower' }],
    ['info depth 9 score cp 20 upperbound pv e2e4', { unit: 'cp', value: 20, bound: 'upper' }],
  ])('reads the score of "%s"', (line, score) => {
    expect(parseInfo(line)?.score).toEqual(score);
  });

  it('finds fields that come after the line', () => {
    expect(parseInfo('info pv e2e4 e7e5 depth 4 score cp 1')).toMatchObject({ depth: 4, pv: ['e2e4', 'e7e5'] });
  });

  it.each([
    '',
    'info',
    'bestmove e2e4',
    'info string depth 5 score cp 10',
    'info depth 5 currmove e2e4 currmovenumber 1',
    'info depth 0 score cp 1',
    'info depth 256 score cp 1',
    'info depth x score cp 1',
    'info depth 5 score cp',
    'info depth 5 score cp NaN',
    'info depth 5 multipv 2 score cp 10 pv e2e4',
  ])('ignores "%s"', (line) => {
    expect(parseInfo(line)).toBeNull();
  });

  it('keeps at most 12 moves', () => {
    expect(parseInfo(`info depth 5 score cp 1 pv ${'e2e4 '.repeat(500)}`)?.pv).toHaveLength(12);
  });
});
