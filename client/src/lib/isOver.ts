import type { MatchStatus } from '@botgambit/shared';

export const isOver = (status: MatchStatus) => status !== 'queued' && status !== 'running';
