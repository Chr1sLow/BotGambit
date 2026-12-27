import { sql } from 'drizzle-orm';
import { customType, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import type { MatchResult, MatchStatus, Move, Platform, Termination } from '@botgambit/shared';

const bytea = customType<{ data: Buffer }>({ dataType: () => 'bytea' });
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** Always stored in lower case. */
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdAt(),
});

export const sessions = pgTable('sessions', {
  /** sha256 of the cookie value, so a leaked table cannot be used to sign in. */
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export const engines = pgTable(
  'engines',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    reportedName: text('reported_name').notNull(),
    author: text('author'),
    fileName: text('file_name').notNull(),
    platform: text('platform').$type<Platform>().notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex('engines_user_name').on(table.userId, sql`lower(${table.name})`)],
);

/** Separate from `engines` so that listing engines never reads the files, which can be 100 MB each. */
export const engineFiles = pgTable('engine_files', {
  engineId: uuid('engine_id')
    .primaryKey()
    .references(() => engines.id, { onDelete: 'cascade' }),
  data: bytea('data').notNull(),
});

export const matches = pgTable(
  'matches',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    whiteEngineId: uuid('white_engine_id').references(() => engines.id, { onDelete: 'set null' }),
    blackEngineId: uuid('black_engine_id').references(() => engines.id, { onDelete: 'set null' }),
    whiteName: text('white_name').notNull(),
    blackName: text('black_name').notNull(),
    moveTimeMs: integer('move_time_ms').notNull(),
    status: text('status').$type<MatchStatus>().notNull().default('queued'),
    result: text('result').$type<MatchResult>(),
    termination: text('termination').$type<Termination>(),
    error: text('error'),
    moves: jsonb('moves').$type<Move[]>().notNull().default([]),
    createdAt: createdAt(),
  },
  (table) => [index('matches_user_created').on(table.userId, table.createdAt), index('matches_status').on(table.status)],
);
