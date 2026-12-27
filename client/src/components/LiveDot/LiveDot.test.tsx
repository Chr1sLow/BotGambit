import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LiveDot } from './LiveDot.tsx';

describe('LiveDot', () => {
  it('is decoration, so screen readers skip it', () => {
    const { container } = render(<LiveDot />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });
});
