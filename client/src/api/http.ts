import type { ApiError } from '@botgambit/shared';

/** A request the server answered with an error. The message is written for the user. */
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Sends plain objects as JSON and FormData as it is. */
export async function api<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: object): Promise<T> {
  const isForm = body instanceof FormData;
  const response = await fetch(path, {
    method,
    headers: body && !isForm ? { 'content-type': 'application/json' } : undefined,
    body: isForm ? body : body && JSON.stringify(body),
  }).catch(() => {
    throw new Error('Could not reach the server. Check that it is running, then try again.');
  });
  if (response.ok) return (response.status === 204 ? undefined : await response.json()) as T;
  const failure = (await response.json().catch(() => null)) as ApiError | null;
  throw new ApiRequestError(response.status, failure?.error ?? 'The server did not answer properly. Try again in a moment.');
}
