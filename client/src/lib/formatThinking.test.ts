import { describe, expect, it } from 'vitest';
import type { ThinkingLine } from '@botgambit/shared';
import { formatCount, formatDepth, formatScore, formatSearchTime } from './formatThinking.ts';

const score = (unit: 'cp' | 'mate', value: number, bound: ThinkingLine['score']['bound'] = null) => ({ unit, value, bound });

describe('formatThinking', () => {
  it.each([
    [score('cp', 92), '+0.92'],
    [score('cp', 0), '0.00'],
    [score('cp', -33), '-0.33'],
    [score('cp', 1250, 'lower'), '≥+12.50'],
    [score('cp', -5, 'upper'), '≤-0.05'],
    [score('mate', 5), '+M5'],
    [score('mate', -3), '-M3'],
    [score('mate', 0), '-M0'],
  ])('writes the score %o as %s', (value, text) => {
    expect(formatScore(value)).toBe(text);
  });

  it.each([
    [null, '–'],
    [0, '0'],
    [541, '541'],
    [1_500, '1.5k'],
    [929_000, '929k'],
    [999_950, '1M'],
    [5_694_000, '5.7M'],
    [23_400_000, '23M'],
    [1_200_000_000, '1.2B'],
  ])('shortens %s to %s', (count, text) => {
    expect(formatCount(count)).toBe(text);
  });

  it.each([
    [null, '–'],
    [0, '0 ms'],
    [87, '87 ms'],
    [4106, '4.1 s'],
  ])('writes a search time of %s as %s', (ms, text) => {
    expect(formatSearchTime(ms)).toBe(text);
  });

  it('writes the selective depth after the depth when there is one', () => {
    expect(formatDepth({ depth: 23, selDepth: 45 })).toBe('23/45');
    expect(formatDepth({ depth: 23, selDepth: null })).toBe('23');
  });
});
