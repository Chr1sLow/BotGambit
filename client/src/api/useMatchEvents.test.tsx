import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import type { Match, MatchEvent } from '@botgambit/shared';
import { FakeApi } from '../test/fakeApi.ts';
import { FOOLS_MATE, match, thinkingLine } from '../test/fixtures.ts';
import { matchKey } from './matches.ts';
import { useLiveThinking } from './thinking.ts';
import { useMatchEvents } from './useMatchEvents.ts';

const shown = match({ status: 'running', result: null, termination: null, moves: FOOLS_MATE.slice(0, 2) });
const deep = thinkingLine({ depth: 9 });
const deeper = thinkingLine({ depth: 10 });

function follow() {
  const api = new FakeApi();
  const client = new QueryClient();
  client.setQueryData<Match>(matchKey(shown.id), shown);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = renderHook(
    ({ live }) => {
      useMatchEvents(shown.id, live);
      return useLiveThinking(shown.id);
    },
    { wrapper, initialProps: { live: true } },
  );
  const emit = (event: MatchEvent) => act(() => api.streams[0]!.emit(event));
  return { client, emit, ...hook };
}

describe('live thinking', () => {
  it('collects the rows of a search, without touching the match', async () => {
    const { client, emit, result } = follow();
    const before = client.getQueryData(matchKey(shown.id));
    expect(result.current).toBeNull();
    emit({ type: 'thinking', index: 2, lines: [deep] });
    emit({ type: 'thinking', index: 2, lines: [deeper] });
    await waitFor(() => expect(result.current).toEqual({ index: 2, lines: [deeper, deep] }));
    expect(client.getQueryData(matchKey(shown.id))).toBe(before);
  });

  it('is cleared when the move arrives', async () => {
    const { emit, result } = follow();
    emit({ type: 'thinking', index: 2, lines: [deep] });
    await waitFor(() => expect(result.current).not.toBeNull());
    emit({ type: 'move', index: 2, move: FOOLS_MATE[2]! });
    await waitFor(() => expect(result.current).toBeNull());
  });

  it('is cleared when the match is no longer followed', async () => {
    const { emit, result, rerender } = follow();
    emit({ type: 'thinking', index: 2, lines: [deep] });
    await waitFor(() => expect(result.current).not.toBeNull());
    rerender({ live: false });
    await waitFor(() => expect(result.current).toBeNull());
  });
});

describe('a tab left open while the server is updated', () => {
  it('ignores a kind of event it does not know, instead of taking it for a move', () => {
    const { client, emit } = follow();
    emit({ type: 'something new', index: 2 } as unknown as MatchEvent);
    expect(client.getQueryData<Match>(matchKey(shown.id))?.moves).toEqual(shown.moves);
  });
});
