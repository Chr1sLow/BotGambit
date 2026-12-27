import { describe, expect, it } from 'vitest';
import { score } from './score.ts';

describe('score', () => {
  it('gives each side its points', () => {
    expect([score('white', 'white'), score('white', 'black')]).toEqual(['1', '0']);
    expect([score('black', 'white'), score('black', 'black')]).toEqual(['0', '1']);
    expect(score('draw', 'white')).toBe('½');
    expect(score(null, 'white')).toBeNull();
  });
});
