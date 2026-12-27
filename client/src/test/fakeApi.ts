import { vi } from 'vitest';
import type { Engine, Match, MatchEvent, User } from '@botgambit/shared';
import { engine, match } from './fixtures.ts';

interface SentRequest {
  method: string;
  path: string;
  body: unknown;
}

/** Replaces the network. Change its fields to set the scene, and read `sent` to see what the page asked for. */
export class FakeApi {
  user: User | null = { id: 'u1', email: 'ada@example.com' };
  engines: Engine[] = [];
  matches: Match[] = [];
  /** "METHOD /path" → a failure to answer with instead. */
  failures: Record<string, { status: number; error: string }> = {};
  sent: SentRequest[] = [];
  streams: FakeEventSource[] = [];

  constructor() {
    vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => this.#answer(url, init));
    const streams = this.streams;
    vi.stubGlobal(
      'EventSource',
      class extends FakeEventSource {
        constructor(url: string) {
          super(url);
          streams.push(this);
        }
      },
    );
  }

  changes = () => this.sent.filter((request) => request.method !== 'GET');

  #answer(path: string, init: RequestInit): Response {
    const method = init.method ?? 'GET';
    const body = init.body instanceof FormData ? Object.fromEntries(init.body) : init.body ? JSON.parse(String(init.body)) : undefined;
    this.sent.push({ method, path, body });
    const key = `${method} ${path}`;

    const failure = this.failures[key];
    if (failure) return Response.json({ error: failure.error }, { status: failure.status });
    if (key === 'POST /api/auth/login' || key === 'POST /api/auth/register') {
      this.user = { id: 'u1', email: body.email };
      return Response.json(this.user);
    }
    if (!this.user) return Response.json({ error: 'Sign in to continue.' }, { status: 401 });
    if (key === 'GET /api/auth/me') return Response.json(this.user);
    if (key === 'POST /api/auth/logout') {
      this.user = null;
      return new Response(null, { status: 204 });
    }

    if (key === 'GET /api/engines') return Response.json(this.engines);
    if (key === 'POST /api/engines') {
      const added = engine({ name: body.name || 'Reported name', fileName: body.file.name });
      this.engines = [added, ...this.engines];
      return Response.json(added, { status: 201 });
    }
    if (method === 'DELETE' && path.startsWith('/api/engines/')) {
      this.engines = this.engines.filter((item) => !path.endsWith(item.id));
      return new Response(null, { status: 204 });
    }

    if (key === 'GET /api/matches') return Response.json(this.matches.map(({ moves: _moves, ...summary }) => summary));
    if (key === 'POST /api/matches') {
      const name = (id: string) => this.engines.find((item) => item.id === id)!.name;
      const added = match({
        status: 'queued',
        result: null,
        termination: null,
        whiteName: name(body.whiteEngineId),
        blackName: name(body.blackEngineId),
      });
      this.matches = [added, ...this.matches];
      return Response.json(added, { status: 201 });
    }
    const found = this.matches.find((item) => path.startsWith(`/api/matches/${item.id}`));
    if (found && method === 'POST' && path.endsWith('/cancel')) {
      found.status = 'cancelled';
      return Response.json(found);
    }
    if (found && method === 'GET') return Response.json(found);
    return Response.json({ error: 'That does not exist.' }, { status: 404 });
  }
}

class FakeEventSource {
  closed = false;
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  readyState = 1;
  constructor(readonly url: string) {}
  close() {
    this.closed = true;
  }
  emit(event: MatchEvent) {
    this.onmessage?.({ data: JSON.stringify(event) });
  }
}
