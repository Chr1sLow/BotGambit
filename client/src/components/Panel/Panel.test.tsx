import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Panel } from './Panel.tsx';

describe('Panel', () => {
  it('is a region named by its heading', () => {
    render(<Panel title="Your engines">content</Panel>);
    expect(screen.getByRole('region', { name: 'Your engines' })).toHaveTextContent('content');
    expect(screen.getByRole('heading', { level: 2, name: 'Your engines' })).toBeInTheDocument();
  });

  it('can hold the main heading of a page', () => {
    render(<Panel title="Sign in" headingLevel={1}>content</Panel>);
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
  });
});
