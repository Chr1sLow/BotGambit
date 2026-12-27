import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './EmptyState.tsx';

describe('EmptyState', () => {
  it('shows the message and what to do next', () => {
    render(<EmptyState message="Nothing here." action={<button>Add one</button>} />);
    expect(screen.getByText('Nothing here.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add one' })).toBeInTheDocument();
  });
});
