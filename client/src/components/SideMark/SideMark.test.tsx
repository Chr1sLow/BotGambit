import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SideMark } from './SideMark.tsx';

describe('SideMark', () => {
  it('names the side, or shows only its colour', () => {
    const { container, rerender } = render(<SideMark side="black" />);
    expect(screen.getByText('Black')).toBeInTheDocument();
    rerender(<SideMark side="white" bare />);
    expect(container).toHaveTextContent('');
    expect(container.firstChild).toHaveAttribute('data-side', 'white');
  });
});
