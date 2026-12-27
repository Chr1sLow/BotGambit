import { sql } from 'drizzle-orm';
import { connect, migrateDatabase } from '../db/client.ts';
import { testDatabaseUrl } from './testDatabaseUrl.ts';

export default async function setup() {
  const { db, close } = connect(testDatabaseUrl());
  await db.execute(sql`DROP SCHEMA IF EXISTS public CASCADE`);
  await db.execute(sql`DROP SCHEMA IF EXISTS drizzle CASCADE`);
  await db.execute(sql`CREATE SCHEMA public`);
  await migrateDatabase(db);
  await close();
}
