import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { CredentialsRequest, User } from '@botgambit/shared';
import { api, ApiRequestError } from './http.ts';

export const ME = ['me'];

/** The signed-in user, or null. */
export function useMe() {
  return useQuery({
    queryKey: ME,
    queryFn: () =>
      api<User>('GET', '/api/auth/me').catch((error: unknown) => {
        if (error instanceof ApiRequestError && error.status === 401) return null;
        throw error;
      }),
    staleTime: Infinity,
  });
}

/** Also drops everything the previous person could see. */
function changeUser(client: QueryClient, user: User | null) {
  client.setQueryData(ME, user);
  client.removeQueries({ predicate: (query) => query.queryKey[0] !== ME[0] });
}

export function useSignIn(kind: 'login' | 'register') {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (credentials: CredentialsRequest) => api<User>('POST', `/api/auth/${kind}`, credentials),
    onSuccess: (user) => changeUser(client, user),
  });
}

export function useSignOut() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>('POST', '/api/auth/logout'),
    onSuccess: () => changeUser(client, null),
  });
}
