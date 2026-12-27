import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog.tsx';

describe('ConfirmDialog', () => {
  it('stays closed until opened, then reports the answer', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const dialog = (open: boolean) => (
      <ConfirmDialog open={open} title="Delete Alpha?" confirmLabel="Delete engine" cancelLabel="Keep engine" onConfirm={onConfirm} onClose={onClose}>
        Its matches are kept.
      </ConfirmDialog>
    );
    const { rerender } = render(dialog(false));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    rerender(dialog(true));
    expect(screen.getByRole('dialog', { name: 'Delete Alpha?' })).toHaveAccessibleDescription('Its matches are kept.');
    await userEvent.click(screen.getByRole('button', { name: 'Keep engine' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Delete engine' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
