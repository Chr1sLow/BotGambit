import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FileField } from './FileField.tsx';

describe('FileField', () => {
  it('reports the chosen file and shows its name', async () => {
    const onChange = vi.fn();
    const file = new File(['x'], 'bot.exe');
    const { rerender } = render(<FileField label="Engine file" hint="Up to 150 MB" file={null} onChange={onChange} />);
    expect(screen.getByLabelText('Engine file')).toHaveAccessibleDescription(/Up to 150 MB/);
    await userEvent.upload(screen.getByLabelText('Engine file'), file);
    expect(onChange).toHaveBeenCalledWith(file);
    rerender(<FileField label="Engine file" hint="Up to 150 MB" file={file} onChange={onChange} />);
    expect(screen.getByText('bot.exe')).toBeInTheDocument();
  });
});
