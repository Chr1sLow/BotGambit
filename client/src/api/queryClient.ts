import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiRequestError } from './http.ts';
import { ME } from './auth.ts';

export function createQueryClient(): QueryClient {
  // A 401 from anything means the session ended. Clearing the user sends them to the sign-in page.
  const onError = (error: Error) => {
    if (error instanceof ApiRequestError && error.status === 401) client.setQueryData(ME, null);
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 5_000,
        // Retry when the server could not be reached, not when it gave an answer.
        retry: (failures, error) => !(error instanceof ApiRequestError) && failures < 2,
      },
    },
  });
  return client;
}
