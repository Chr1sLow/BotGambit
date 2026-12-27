import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Page } from './Page.tsx';

describe('Page', () => {
  it('names the page in its heading and the browser tab', () => {
    render(<Page title="Engines">content</Page>);
    expect(screen.getByRole('heading', { level: 1, name: 'Engines' })).toBeInTheDocument();
    expect(document.title).toBe('Engines | BotGambit');
  });
});
