import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import type { Match, MatchStatus, Move, RunnerEvent } from '@botgambit/shared';
import type { Db } from '../db/client.ts';
import { engineFiles, matches } from '../db/schema.ts';
import type { Runner } from '../runnerClient.ts';
import type { MatchEvents } from './matchEvents.ts';
import { matchColumns, toMatch } from './matchView.ts';

type Changes = Partial<Pick<typeof matches.$inferInsert, 'status' | 'result' | 'termination' | 'error'>>;

const RUNNER_PROBLEM = 'The engine runner stopped responding, so the match could not finish.';

/**
 * Plays queued matches one at a time, oldest first. The queue is the `matches` table itself, so
 * waiting matches survive a restart. Every update names the status it expects, which is what stops
 * a cancelled match from being changed by a game that is still winding down.
 */
export class MatchQueue {
  #loop: Promise<void> | null = null;
  #wakeAgain = false;
  #stopped = false;
  #current: { id: string; abort: AbortController } | null = null;

  constructor(
    private readonly db: Db,
    private readonly runner: Runner,
    private readonly events: MatchEvents,
    private readonly logError: (error: unknown) => void,
  ) {}

  /** Call once at startup. A match that was being played when the server stopped cannot be resumed. */
  async recover(): Promise<void> {
    await this.db
      .update(matches)
      .set({ status: 'failed', error: 'The server restarted while this match was being played.' })
      .where(eq(matches.status, 'running'));
    this.wake();
  }

  /** Call after adding a match. */
  wake(): void {
    if (this.#loop) {
      this.#wakeAgain = true;
      return;
    }
    this.#loop = this.#run()
      .catch(this.logError)
      .finally(() => {
        this.#loop = null;
        if (this.#wakeAgain && !this.#stopped) this.wake();
      });
  }

  /** Resolves with the cancelled match, or null when it was already over. */
  async cancel(id: string): Promise<Match | null> {
    const match = await this.#update(id, ['queued', 'running'], { status: 'cancelled' });
    if (match && this.#current?.id === id) this.#current.abort.abort();
    return match;
  }

  async stop(): Promise<void> {
    this.#stopped = true;
    this.#current?.abort.abort();
    await this.#loop;
  }

  async #run(): Promise<void> {
    while (!this.#stopped) {
      this.#wakeAgain = false;
      const [next] = await this.db
        .select({
          id: matches.id,
          whiteEngineId: matches.whiteEngineId,
          blackEngineId: matches.blackEngineId,
          moveTimeMs: matches.moveTimeMs,
        })
        .from(matches)
        .where(eq(matches.status, 'queued'))
        .orderBy(asc(matches.createdAt))
        .limit(1);
      if (!next) return;

      const abort = new AbortController();
      this.#current = { id: next.id, abort };
      try {
        // Nothing comes back if it was cancelled a moment ago.
        if (await this.#update(next.id, ['queued'], { status: 'running' })) await this.#play(next, abort);
      } finally {
        this.#current = null;
      }
    }
  }

  async #play(
    match: { id: string; whiteEngineId: string | null; blackEngineId: string | null; moveTimeMs: number },
    abort: AbortController,
  ): Promise<void> {
    const finish = (changes: Changes) => this.#update(match.id, ['running'], changes);
    try {
      const white = await this.#readFile(match.whiteEngineId);
      const black = match.blackEngineId === match.whiteEngineId ? white : await this.#readFile(match.blackEngineId);
      if (!white || !black) {
        await finish({ status: 'failed', error: 'An engine was deleted before the match began.' });
        return;
      }

      let index = 0;
      let last: RunnerEvent | null = null;
      for await (const event of this.runner.play({ white, black, moveTimeMs: match.moveTimeMs, signal: abort.signal })) {
        last = event;
        if (event.type === 'thinking') {
          // Only for whoever is watching now. The deepest rows come again with the move, and are saved then.
          this.events.publish(match.id, { type: 'thinking', index, lines: event.lines });
          continue;
        }
        if (event.type !== 'move') break;
        // Nothing to update means the match was cancelled or deleted. Leaving the loop stops the engines.
        if (!(await this.#addMove(match.id, event.move))) return;
        this.events.publish(match.id, { type: 'move', index: index++, move: event.move });
      }

      if (last?.type === 'result') {
        await finish({ status: 'finished', result: last.result, termination: last.termination });
      } else {
        await finish({ status: 'failed', error: last?.type === 'error' ? last.error : RUNNER_PROBLEM });
      }
    } catch (error) {
      if (abort.signal.aborted) return;
      this.logError(error);
      await finish({ status: 'failed', error: RUNNER_PROBLEM });
    }
  }

  async #readFile(engineId: string | null): Promise<Buffer | null> {
    if (!engineId) return null;
    const [file] = await this.db.select({ data: engineFiles.data }).from(engineFiles).where(eq(engineFiles.engineId, engineId));
    return file?.data ?? null;
  }

  async #addMove(id: string, move: Move): Promise<boolean> {
    const rows = await this.db
      .update(matches)
      .set({ moves: sql`${matches.moves} || ${JSON.stringify([move])}::jsonb` })
      .where(and(eq(matches.id, id), eq(matches.status, 'running')))
      .returning({ id: matches.id });
    return rows.length > 0;
  }

  /** Changes a match only if it is in one of the `from` states, and tells everyone watching. */
  async #update(id: string, from: MatchStatus[], changes: Changes): Promise<Match | null> {
    const [row] = await this.db
      .update(matches)
      .set(changes)
      .where(and(eq(matches.id, id), inArray(matches.status, from)))
      .returning(matchColumns);
    if (!row) return null;
    const match = toMatch(row);
    this.events.publish(id, { type: 'match', match });
    return match;
  }
}
