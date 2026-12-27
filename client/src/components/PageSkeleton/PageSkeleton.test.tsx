import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageSkeleton } from './PageSkeleton.tsx';

describe('PageSkeleton', () => {
  it('announces what is loading', () => {
    render(<PageSkeleton label="Loading engines" />);
    expect(screen.getByRole('status', { name: 'Loading engines' })).toBeInTheDocument();
  });
});
