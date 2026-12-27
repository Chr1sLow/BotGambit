import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FakeApi } from '../../test/fakeApi.ts';
import { renderApp } from '../../test/renderApp.tsx';

describe('AppShell', () => {
  it('offers keyboard users a way past the menu first', async () => {
    new FakeApi();
    const { user } = renderApp('/');
    await screen.findByRole('navigation', { name: 'Main' });
    await user.tab();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveFocus();
  });

  it('marks the current page and moves focus to a newly opened one', async () => {
    new FakeApi();
    const { user } = renderApp('/');
    const engines = await screen.findByRole('link', { name: 'Engines' });
    expect(screen.getByRole('link', { name: 'Matches' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('main')).not.toHaveFocus();
    await user.click(engines);
    expect(engines).toHaveAttribute('aria-current', 'page');
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus());
  });

  it('still looks like the site when the server cannot be reached', async () => {
    const api = new FakeApi();
    api.failures['GET /api/auth/me'] = { status: 500, error: 'Something went wrong on the server. Try again.' };
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('main')).toHaveTextContent('BotGambit');
  });

  it('names a page that does not exist, and offers a way back', async () => {
    new FakeApi();
    renderApp('/nowhere');
    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(document.title).toBe('Page not found | BotGambit');
    expect(screen.getByRole('link', { name: 'Back to matches' })).toHaveAttribute('href', '/');
  });
});
