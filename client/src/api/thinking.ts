import { skipToken, useQuery } from '@tanstack/react-query';
import type { LiveThinking } from '../lib/mergeThinking.ts';

export const thinkingKey = (id: string) => ['thinking', id];

/**
 * The search in progress in a match, or null. useMatchEvents writes it. It is apart from the match
 * because it changes many times a second, and the board should not redraw for that.
 */
export function useLiveThinking(id: string): LiveThinking | null {
  return useQuery<LiveThinking | null>({ queryKey: thinkingKey(id), queryFn: skipToken }).data ?? null;
}
