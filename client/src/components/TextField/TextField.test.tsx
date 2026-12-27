import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TextField } from './TextField.tsx';

describe('TextField', () => {
  it('ties the label and hint to the input', () => {
    render(<TextField label="Name" hint="Optional" name="name" />);
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Optional');
  });
});
