import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { Match, MatchEvent } from '@botgambit/shared';
import { isOver } from '../lib/isOver.ts';
import { mergeThinking, type LiveThinking } from '../lib/mergeThinking.ts';
import { matchKey, MATCHES } from './matches.ts';
import { thinkingKey } from './thinking.ts';

const RECONNECT_MS = 2_000;
/** EventSource.CLOSED: the browser has given up, which it does when a proxy answers with an error. */
const CLOSED = 2;

/** Follows a match live by writing each event into the query cache. A search in progress has its own entry. */
export function useMatchEvents(id: string, live: boolean) {
  const client = useQueryClient();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!live) return;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    const source = new EventSource(`/api/matches/${id}/events`);
    source.onmessage = (message: MessageEvent<string>) => {
      const event = JSON.parse(message.data) as MatchEvent;
      if (event.type === 'thinking') {
        client.setQueryData<LiveThinking | null>(thinkingKey(id), (current) => mergeThinking(current ?? null, event));
        return;
      }
      client.setQueryData<Match>(matchKey(id), (match) => applyEvent(match, event));
      if (event.type === 'move') client.setQueryData(thinkingKey(id), null);
      if (event.type === 'match' && isOver(event.match.status)) {
        source.close();
        void client.invalidateQueries({ queryKey: MATCHES });
      }
    };
    source.onerror = () => {
      if (source.readyState === CLOSED) reconnect = setTimeout(() => setAttempt((count) => count + 1), RECONNECT_MS);
    };
    return () => {
      clearTimeout(reconnect);
      source.close();
      client.setQueryData(thinkingKey(id), null);
    };
  }, [client, id, live, attempt]);
}

function applyEvent(match: Match | undefined, event: Exclude<MatchEvent, { type: 'thinking' }>): Match | undefined {
  if (event.type === 'match') return event.match;
  // A tab opened before the server was updated can be sent kinds of events that it does not know.
  if (event.type !== 'move') return match;
  // Moves can arrive twice while connecting. The index says whether this one is new.
  if (!match || event.index !== match.moves.length) return match;
  return { ...match, moves: [...match.moves, event.move] };
}
