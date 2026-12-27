import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl } from './SegmentedControl.tsx';

const options = [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }];

describe('SegmentedControl', () => {
  it('is a labelled group of choices that reports the chosen value', async () => {
    const onChange = vi.fn();
    render(<SegmentedControl label="Speed" options={options} value={1} onChange={onChange} />);
    expect(screen.getByRole('group', { name: 'Speed' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'One' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Two' }));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});
