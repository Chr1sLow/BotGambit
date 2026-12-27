import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FakeApi } from '../../test/fakeApi.ts';
import { engine } from '../../test/fixtures.ts';
import { renderApp } from '../../test/renderApp.tsx';

describe('signing in', () => {
  it('sends a visitor to sign in, then back to the page they wanted', async () => {
    const api = new FakeApi();
    api.user = null;
    const { user, location } = renderApp('/engines');
    await user.type(await screen.findByLabelText('Email'), 'ada@example.com');
    expect(location()).toBe('/signin?next=%2Fengines');
    await user.type(screen.getByLabelText('Password'), 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Engines' })).toBeInTheDocument();
    expect(location()).toBe('/engines');
    expect(api.changes()).toEqual([
      { method: 'POST', path: '/api/auth/login', body: { email: 'ada@example.com', password: 'correct horse' } },
    ]);
  });

  it('says what the site is for on both the sign-in and sign-up pages', async () => {
    const api = new FakeApi();
    api.user = null;
    const { user } = renderApp('/signin');
    const tagline = 'Battle two chess engines against each other and watch them play.';
    expect(await screen.findByText(tagline)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Create an account' }));
    expect(await screen.findByRole('button', { name: 'Create account' })).toBeInTheDocument();
    expect(screen.getByText(tagline)).toBeInTheDocument();
  });

  it('never sends someone to another site after signing in', async () => {
    const api = new FakeApi();
    api.user = null;
    const { user, location } = renderApp('/signin?next=//evil.example');
    await user.type(await screen.findByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(location()).toBe('/'));
  });

  it('shows why signing in failed', async () => {
    const api = new FakeApi();
    api.user = null;
    api.failures['POST /api/auth/login'] = { status: 401, error: 'That email and password do not match.' };
    const { user } = renderApp('/signin');
    await user.type(await screen.findByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('That email and password do not match.');
  });

  it('creates an account, keeping the page the visitor wanted', async () => {
    const api = new FakeApi();
    api.user = null;
    const { user, location } = renderApp('/signin?next=%2Fengines');
    await user.click(await screen.findByRole('link', { name: 'Create an account' }));
    expect(location()).toBe('/signup?next=%2Fengines');
    await user.type(screen.getByLabelText('Email'), 'new@example.com');
    await user.type(screen.getByLabelText('Password'), 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(location()).toBe('/engines'));
    expect(api.changes()[0]).toMatchObject({ path: '/api/auth/register', body: { email: 'new@example.com' } });
  });

  it('skips the form for someone already signed in', async () => {
    new FakeApi();
    const { location } = renderApp('/signin');
    await waitFor(() => expect(location()).toBe('/'));
  });

  it('signs out and forgets what the last person could see', async () => {
    const api = new FakeApi();
    api.engines = [engine({ name: 'Secret bot' })];
    const { user } = renderApp('/engines');
    expect(await screen.findByText('Secret bot')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await user.type(await screen.findByLabelText('Email'), 'bob@example.com');
    api.engines = [];
    await user.type(screen.getByLabelText('Password'), 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    await user.click(await screen.findByRole('link', { name: 'Engines' }));
    expect(await screen.findByText(/No engines yet/)).toBeInTheDocument();
    expect(screen.queryByText('Secret bot')).not.toBeInTheDocument();
  });

  it('asks to sign in again when the session ends', async () => {
    const api = new FakeApi();
    api.engines = [engine()];
    const { user } = renderApp('/');
    const start = await screen.findByRole('button', { name: 'Start match' });
    api.user = null;
    await user.click(start);
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });
});
