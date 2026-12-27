import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Brand } from './Brand.tsx';

describe('Brand', () => {
  it('shows the name', () => {
    render(<Brand />);
    expect(screen.getByText('BotGambit')).toBeInTheDocument();
  });
});
