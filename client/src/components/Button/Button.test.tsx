import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button.tsx';
import { ButtonLink } from '../ButtonLink/ButtonLink.tsx';

describe('Button', () => {
  it('passes native attributes through and does not submit forms by accident', async () => {
    const onClick = vi.fn();
    render(<Button variant="primary" onClick={onClick} aria-label="Go">x</Button>);
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('has a link that looks the same', () => {
    render(<MemoryRouter><ButtonLink to="/engines">Engines</ButtonLink></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Engines' })).toHaveAttribute('href', '/engines');
  });
});
