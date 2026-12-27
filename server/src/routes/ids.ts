import { z } from 'zod';

const params = z.object({ id: z.uuid() });

/** Reads the :id of a route. Null means it cannot match any row, so answer 404. */
export function readId(rawParams: unknown): string | null {
  const parsed = params.safeParse(rawParams);
  return parsed.success ? parsed.data.id : null;
}
