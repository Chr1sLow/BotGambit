import type { EngineCheck, RunnerEvent } from '@botgambit/shared';
import type { PlayRequest, Runner } from '../runnerClient.ts';

interface Game extends PlayRequest {
  emit: (event: RunnerEvent) => void;
  end: () => void;
}

/** Stands in for the engine runner. Each game waits for the test to say what happens. */
export class FakeRunner implements Runner {
  checkResult: EngineCheck | { error: string } | Error = { platform: 'linux', reportedName: 'Fake 1.0', author: 'Someone' };
  checked: Buffer[] = [];
  games: Game[] = [];

  async check(file: Buffer) {
    this.checked.push(file);
    if (this.checkResult instanceof Error) throw this.checkResult;
    return this.checkResult;
  }

  async *play(request: PlayRequest): AsyncGenerator<RunnerEvent> {
    const events: (RunnerEvent | null)[] = [];
    let wake = () => {};
    const push = (event: RunnerEvent | null) => {
      events.push(event);
      wake();
    };
    this.games.push({ ...request, emit: push, end: () => push(null) });
    request.signal.addEventListener('abort', () => wake());
    for (;;) {
      request.signal.throwIfAborted();
      const event = events.shift();
      if (event === null) return;
      if (event) yield event;
      else await new Promise<void>((resolve) => (wake = resolve));
    }
  }
}
