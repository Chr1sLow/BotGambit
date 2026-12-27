import type { Match, MatchStatus, MatchSummary } from '@botgambit/shared';
import { matches } from '../db/schema.ts';

/** The columns an API response needs. The list leaves out `moves`, which can be large. */
export const summaryColumns = {
  id: matches.id,
  whiteName: matches.whiteName,
  blackName: matches.blackName,
  moveTimeMs: matches.moveTimeMs,
  status: matches.status,
  result: matches.result,
  termination: matches.termination,
  error: matches.error,
  createdAt: matches.createdAt,
};
export const matchColumns = { ...summaryColumns, moves: matches.moves };

type Row<T extends { createdAt: string }> = Omit<T, 'createdAt'> & { createdAt: Date };

export const toSummary = (row: Row<MatchSummary>): MatchSummary => ({ ...row, createdAt: row.createdAt.toISOString() });
export const toMatch = (row: Row<Match>): Match => ({ ...row, createdAt: row.createdAt.toISOString() });

export const isOver = (status: MatchStatus) => status !== 'queued' && status !== 'running';
