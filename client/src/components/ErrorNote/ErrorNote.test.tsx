import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ErrorNote } from './ErrorNote.tsx';

describe('ErrorNote', () => {
  it('announces the message, and shows nothing without one', () => {
    const { rerender } = render(<ErrorNote message="It broke." />);
    expect(screen.getByRole('alert')).toHaveTextContent('It broke.');
    rerender(<ErrorNote message={undefined} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
