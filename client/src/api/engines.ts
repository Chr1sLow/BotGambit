import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Engine } from '@botgambit/shared';
import { api } from './http.ts';

const ENGINES = ['engines'];

export function useEngines() {
  return useQuery({ queryKey: ENGINES, queryFn: () => api<Engine[]>('GET', '/api/engines') });
}

export function useUploadEngine() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ file, name }: { file: File; name: string }) => {
      const form = new FormData();
      form.append('name', name);
      form.append('file', file);
      return api<Engine>('POST', '/api/engines', form);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ENGINES }),
  });
}

export function useDeleteEngine() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api<void>('DELETE', `/api/engines/${id}`),
    // Also after a failure: the engine may already be gone.
    onSettled: () => client.invalidateQueries({ queryKey: ENGINES }),
  });
}
