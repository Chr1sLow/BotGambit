import { EventEmitter } from 'node:events';
import type { MatchEvent } from '@botgambit/shared';

/** Passes live match events from the queue to the browsers watching that match. */
export class MatchEvents {
  readonly #emitter = new EventEmitter().setMaxListeners(0);

  publish(matchId: string, event: MatchEvent): void {
    this.#emitter.emit(matchId, event);
  }

  /** Returns a function that stops listening. */
  subscribe(matchId: string, listener: (event: MatchEvent) => void): () => void {
    this.#emitter.on(matchId, listener);
    return () => this.#emitter.off(matchId, listener);
  }
}
