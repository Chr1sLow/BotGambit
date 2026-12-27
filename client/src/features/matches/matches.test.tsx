import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FakeApi } from '../../test/fakeApi.ts';
import { engine, match } from '../../test/fixtures.ts';
import { renderApp } from '../../test/renderApp.tsx';

describe('matches page', () => {
  it('starts a match between the chosen engines and opens it', async () => {
    const api = new FakeApi();
    const [alpha, beta, gamma] = [engine({ name: 'Alpha' }), engine({ name: 'Beta' }), engine({ name: 'Gamma' })];
    api.engines = [alpha, beta, gamma];
    const { user, location } = renderApp('/');
    await user.click(await screen.findByRole('radio', { name: 'Gamma' }));
    await user.click(screen.getByRole('button', { name: 'Black Beta' }));
    await user.click(screen.getByRole('radio', { name: 'Alpha' }));
    await user.click(within(screen.getByRole('group', { name: 'Seconds per move' })).getByRole('radio', { name: '1' }));
    await user.click(screen.getByRole('button', { name: 'Start match' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Gamma against Alpha' })).toBeInTheDocument();
    expect(location()).toBe(`/matches/${api.matches[0]!.id}`);
    expect(api.changes()).toEqual([
      { method: 'POST', path: '/api/matches', body: { whiteEngineId: gamma.id, blackEngineId: alpha.id, moveTimeMs: 1000 } },
    ]);
  });

  it('picks two different engines to begin with, and can swap them', async () => {
    const api = new FakeApi();
    api.engines = [engine({ name: 'Alpha' }), engine({ name: 'Beta' })];
    const { user } = renderApp('/');
    expect(await screen.findByRole('button', { name: 'White Alpha' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Black Beta' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Swap sides' }));
    expect(screen.getByRole('button', { name: 'White Beta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Black Alpha' })).toBeInTheDocument();
  });

  it('says which side is being chosen, and shows the engine that side has', async () => {
    const api = new FakeApi();
    api.engines = [engine({ name: 'Alpha' }), engine({ name: 'Beta' })];
    const { user } = renderApp('/');
    expect(await screen.findByRole('group', { name: 'Choose the engine for White' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'White Alpha' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('radio', { name: 'Alpha' })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Black Beta' }));
    expect(screen.getByRole('group', { name: 'Choose the engine for Black' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'White Alpha' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('radio', { name: 'Beta' })).toBeChecked();
  });

  it('lets one engine play itself', async () => {
    const api = new FakeApi();
    const only = engine({ name: 'Alpha' });
    api.engines = [only];
    const { user } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: 'Start match' }));
    await screen.findByRole('heading', { level: 1, name: 'Alpha against Alpha' });
    expect(api.changes()[0]!.body).toMatchObject({ whiteEngineId: only.id, blackEngineId: only.id });
  });

  it('points to the engines page when there is nothing to play with', async () => {
    new FakeApi();
    const { user, location } = renderApp('/');
    await user.click(await screen.findByRole('link', { name: 'Upload an engine' }));
    expect(location()).toBe('/engines');
  });

  it('shows why a match could not start', async () => {
    const api = new FakeApi();
    api.engines = [engine()];
    api.failures['POST /api/matches'] = { status: 404, error: 'One of those engines no longer exists.' };
    const { user } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: 'Start match' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('One of those engines no longer exists.');
  });

  it('lists past matches with how each one ended', async () => {
    const api = new FakeApi();
    api.matches = [
      match({ whiteName: 'Alpha', blackName: 'Beta', result: 'black', termination: 'checkmate' }),
      match({ whiteName: 'Gamma', blackName: 'Delta', status: 'queued', result: null, termination: null }),
    ];
    const { user } = renderApp('/');
    const list = await screen.findByRole('list', { name: 'Your matches' });
    const [first, second] = within(list).getAllByRole('listitem');
    expect(first).toHaveTextContent('Beta won by checkmate');
    expect(first).toHaveTextContent('Alpha0');
    expect(first).toHaveTextContent('Beta1');
    expect(second).toHaveTextContent('Waiting to start');
    await user.click(within(first!).getByRole('link', { name: /Alpha.*Beta/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Alpha against Beta' })).toBeInTheDocument();
  });
});
