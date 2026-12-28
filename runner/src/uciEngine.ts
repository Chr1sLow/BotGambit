import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';

export interface LaunchSpec {
  command: string;
  args: string[];
  cwd?: string;
  /** The engine's whole environment. The runner's own variables are never passed on. */
  env?: Record<string, string>;
  uid?: number;
  gid?: number;
}

export type EngineErrorKind = 'timeout' | 'crash';

export class EngineError extends Error {
  constructor(
    readonly kind: EngineErrorKind,
    message: string,
  ) {
    super(message);
  }
}

/** An engine that prints this much without a line break is broken or hostile. */
const MAX_LINE_CHARS = 1024 * 1024;

interface Waiter {
  onLine: (line: string) => void;
  onError: (error: EngineError) => void;
}

/** One running engine process, spoken to over the UCI protocol. Ask one thing at a time. */
export class UciEngine {
  readonly #child: ChildProcessWithoutNullStreams;
  #buffer = '';
  #waiter: Waiter | null = null;
  #failure: EngineError | null = null;

  constructor(spec: LaunchSpec) {
    this.#child = spawn(spec.command, spec.args, {
      cwd: spec.cwd,
      env: spec.env ?? { PATH: process.env.PATH ?? '' },
      uid: spec.uid,
      gid: spec.gid,
      windowsHide: true,
    });
    this.#child.on('error', () => this.#fail('The engine could not be started.'));
    this.#child.on('exit', () => this.#fail('The engine stopped running.'));
    // Writing to a process that has just died raises EPIPE here. The exit event reports it.
    this.#child.stdin.on('error', () => {});
    this.#child.stderr.resume();
    this.#child.stdout.setEncoding('utf8');
    this.#child.stdout.on('data', (chunk: string) => this.#read(chunk));
  }

  /** Does the UCI handshake and returns what the engine calls itself. */
  async start(timeoutMs: number): Promise<{ name: string; author: string | null }> {
    let name = '';
    let author: string | null = null;
    await this.ask(
      'uci',
      (line) => {
        if (line.startsWith('id name ')) name = line.slice('id name '.length).trim();
        if (line.startsWith('id author ')) author = line.slice('id author '.length).trim();
        return line === 'uciok';
      },
      timeoutMs,
    );
    await this.ask('isready', (line) => line === 'readyok', timeoutMs);
    return { name, author };
  }

  /**
   * Returns the engine's move for the position reached by `moves`, in UCI notation. `onLine` is given
   * everything the engine prints before that.
   */
  async bestMove(moves: string[], moveTimeMs: number, limitMs: number, onLine?: (line: string) => void): Promise<string> {
    this.send(`position startpos${moves.length > 0 ? ` moves ${moves.join(' ')}` : ''}`);
    const reply = await this.ask(
      `go movetime ${moveTimeMs}`,
      (line) => {
        if (line.startsWith('bestmove')) return true;
        onLine?.(line);
        return false;
      },
      limitMs,
    );
    return reply.split(/\s+/)[1] ?? '';
  }

  /** Sends a command and resolves with the first line `isAnswer` accepts. */
  ask(command: string, isAnswer: (line: string) => boolean, timeoutMs: number): Promise<string> {
    return new Promise((resolve, reject) => {
      if (this.#failure) return reject(this.#failure);
      const finish = (settle: () => void) => {
        clearTimeout(timer);
        this.#waiter = null;
        settle();
      };
      const timer = setTimeout(
        () => finish(() => reject(new EngineError('timeout', 'The engine took too long to answer.'))),
        timeoutMs,
      );
      this.#waiter = {
        onLine: (line) => {
          if (isAnswer(line)) finish(() => resolve(line));
        },
        onError: (error) => finish(() => reject(error)),
      };
      this.send(command);
    });
  }

  send(command: string): void {
    this.#child.stdin.write(`${command}\n`);
  }

  kill(): void {
    this.#child.kill('SIGKILL');
  }

  #read(chunk: string): void {
    const lines = (this.#buffer + chunk).split(/\r?\n/);
    this.#buffer = lines.pop() ?? '';
    if (this.#buffer.length > MAX_LINE_CHARS) {
      this.#buffer = '';
      this.#fail('The engine printed too much output.');
      this.kill();
      return;
    }
    for (const line of lines) this.#waiter?.onLine(line.trim());
  }

  #fail(message: string): void {
    this.#failure ??= new EngineError('crash', message);
    this.#waiter?.onError(this.#failure);
  }
}
