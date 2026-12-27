import { act, fireEvent, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FOOLS_MATE } from '../../test/fixtures.ts';
import { usePlayback } from './usePlayback.ts';

describe('usePlayback', () => {
  it.each([
    { key: 'ArrowUp', from: 2, to: 0 },
    { key: 'ArrowDown', from: 2, to: 4 },
  ])('shows the position reached with $key at once, without sliding the pieces', ({ key, from, to }) => {
    const { result } = renderHook(() => usePlayback(FOOLS_MATE));
    act(() => result.current.goTo(from));
    expect(result.current).toMatchObject({ ply: from, animate: true });
    fireEvent.keyDown(window, { key });
    expect(result.current).toMatchObject({ ply: to, animate: false });
  });
});
