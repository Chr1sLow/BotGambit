import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function testDatabaseUrl(): string {
  const envFile = fileURLToPath(new URL('../../../.env', import.meta.url));
  if (!process.env.TEST_DATABASE_URL && existsSync(envFile)) process.loadEnvFile(envFile);
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is not set. Copy .env.example to .env.');
  // The tests wipe this database, so never accept one that could be real.
  if (!new URL(url).pathname.endsWith('_test')) throw new Error('TEST_DATABASE_URL must name a database ending in _test.');
  return url;
}
