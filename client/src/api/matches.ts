import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateMatchRequest, Match, MatchSummary } from '@botgambit/shared';
import { isOver } from '../lib/isOver.ts';
import { api } from './http.ts';

export const MATCHES = ['matches'];
export const matchKey = (id: string) => ['match', id];

export function useMatches() {
  return useQuery({
    queryKey: MATCHES,
    queryFn: () => api<MatchSummary[]>('GET', '/api/matches'),
    // Keep checking while something is waiting or being played.
    refetchInterval: (query) => (query.state.data?.some((match) => !isOver(match.status)) ? 3_000 : false),
  });
}

/** One match with its moves. While it is being played, useMatchEvents keeps it up to date. */
export function useMatch(id: string) {
  return useQuery({ queryKey: matchKey(id), queryFn: () => api<Match>('GET', `/api/matches/${id}`) });
}

export function useStartMatch() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (request: CreateMatchRequest) => api<Match>('POST', '/api/matches', request),
    onSuccess: (match) => {
      client.setQueryData(matchKey(match.id), match);
      return client.invalidateQueries({ queryKey: MATCHES });
    },
  });
}

export function useCancelMatch(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api<Match>('POST', `/api/matches/${id}/cancel`),
    onSuccess: (match) => {
      client.setQueryData(matchKey(id), match);
      return client.invalidateQueries({ queryKey: MATCHES });
    },
  });
}
