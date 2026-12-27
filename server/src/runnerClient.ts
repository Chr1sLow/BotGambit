import type { ApiError, EngineCheck, RunnerEvent } from '@botgambit/shared';

export interface PlayRequest {
  white: Buffer;
  black: Buffer;
  moveTimeMs: number;
  signal: AbortSignal;
}

export interface Runner {
  /** Test-launches a program. Resolves with an error message when it is not a usable engine. */
  check(file: Buffer): Promise<EngineCheck | ApiError>;
  /** Plays one game. Aborting the signal, or leaving the loop early, stops the engines. */
  play(request: PlayRequest): AsyncIterable<RunnerEvent>;
}

const CHECK_TIMEOUT_MS = 90_000;

const toBlob = (file: Buffer) => new Blob([file as Buffer<ArrayBuffer>]);

export function createRunnerClient(url: string, token: string): Runner {
  const post = (path: string, body: FormData, signal: AbortSignal) =>
    fetch(url + path, { method: 'POST', body, signal, headers: { authorization: `Bearer ${token}` } });

  return {
    async check(file) {
      const form = new FormData();
      form.append('engine', toBlob(file));
      const response = await post('/check', form, AbortSignal.timeout(CHECK_TIMEOUT_MS));
      if (response.ok) return (await response.json()) as EngineCheck;
      if (response.status === 422) return (await response.json()) as ApiError;
      throw new Error(`The runner answered ${response.status} to a check.`);
    },

    async *play({ white, black, moveTimeMs, signal }) {
      const form = new FormData();
      form.append('moveTimeMs', String(moveTimeMs));
      form.append('white', toBlob(white));
      form.append('black', toBlob(black));
      const response = await post('/matches', form, signal);
      if (!response.ok || !response.body) throw new Error(`The runner answered ${response.status} to a match.`);

      let unfinished = '';
      for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
        const lines = (unfinished + chunk).split('\n');
        unfinished = lines.pop() ?? '';
        for (const line of lines) yield JSON.parse(line) as RunnerEvent;
      }
    },
  };
}
