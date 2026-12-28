import { describe, expect, it } from 'vitest';
import { thinkingLine } from '../test/fixtures.ts';
import { mergeThinking } from './mergeThinking.ts';

const row = (depth: number, nodes: number) => thinkingLine({ depth, nodes });

describe('mergeThinking', () => {
  it('adds new depths and replaces the ones that changed, deepest first', () => {
    const merged = mergeThinking({ index: 2, lines: [row(3, 10), row(2, 5)] }, { index: 2, lines: [row(4, 20), row(3, 15)] });
    expect(merged).toEqual({ index: 2, lines: [row(4, 20), row(3, 15), row(2, 5)] });
  });

  it('starts again when the search is for another move', () => {
    expect(mergeThinking({ index: 2, lines: [row(3, 10)] }, { index: 3, lines: [row(1, 0)] })).toEqual({
      index: 3,
      lines: [row(1, 0)],
    });
  });

  it('starts with the first rows', () => {
    expect(mergeThinking(null, { index: 0, lines: [row(1, 0)] })).toEqual({ index: 0, lines: [row(1, 0)] });
  });
});
