import { fileURLToPath } from 'node:url';
import type { LaunchSpec } from '../uciEngine.ts';

const script = fileURLToPath(new URL('./fakeEngine.ts', import.meta.url));

export function fake(behaviour: string, moves: string[] = []): LaunchSpec {
  return { command: process.execPath, args: ['--disable-warning=ExperimentalWarning', script, behaviour, moves.join(',')] };
}
