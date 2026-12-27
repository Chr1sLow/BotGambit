import { buildApp } from './app.ts';
import { prepare } from './sandbox.ts';

const token = process.env.RUNNER_TOKEN;
if (!token) throw new Error('RUNNER_TOKEN is not set.');

const app = buildApp({ token, prepare });
await app.listen({ host: '0.0.0.0', port: 4000 });

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => process.exit(0));
}
