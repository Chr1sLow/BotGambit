import { buildApp } from './app.ts';
import { connect, migrateDatabase } from './db/client.ts';
import { createRunnerClient } from './runnerClient.ts';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

const { db, close } = connect(required('DATABASE_URL'));
await migrateDatabase(db);

const app = buildApp({
  db,
  runner: createRunnerClient(required('RUNNER_URL'), required('RUNNER_TOKEN')),
  origin: required('APP_ORIGIN'),
  logger: true,
});
await app.listen({ host: process.env.HOST ?? '127.0.0.1', port: Number(process.env.PORT ?? 3001) });

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, async () => {
    await app.close();
    await close();
    process.exit(0);
  });
}
