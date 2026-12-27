import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FakeApi } from '../../test/fakeApi.ts';
import { engine } from '../../test/fixtures.ts';
import { renderApp } from '../../test/renderApp.tsx';

const file = () => new File(['MZ'], 'rook-lifter.exe');

describe('engines page', () => {
  it('lists engines with what matters about each', async () => {
    const api = new FakeApi();
    api.engines = [engine({ name: 'My bot', reportedName: 'Stockfish 19', platform: 'windows', sizeBytes: 104_857_600 })];
    renderApp('/engines');
    const row = await screen.findByRole('listitem', { name: 'My bot' });
    expect(row).toHaveTextContent('Stockfish 19');
    expect(row).toHaveTextContent('Windows');
    expect(row).toHaveTextContent('100 MB');
  });

  it('uploads an engine, adds it to the list and clears the form', async () => {
    const api = new FakeApi();
    const { user } = renderApp('/engines');
    await user.upload(await screen.findByLabelText('Engine file'), file());
    await user.type(screen.getByLabelText('Name'), 'Rook lifter');
    await user.click(screen.getByRole('button', { name: 'Upload engine' }));
    expect(await screen.findByRole('listitem', { name: 'Rook lifter' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Rook lifter is ready to play.');
    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(screen.getByLabelText<HTMLInputElement>('Engine file').files).toHaveLength(0);
    expect(api.changes()[0]!.body).toMatchObject({ name: 'Rook lifter', file: expect.objectContaining({ name: 'rook-lifter.exe' }) });
  });

  it('asks for a file before sending anything', async () => {
    const api = new FakeApi();
    const { user } = renderApp('/engines');
    await user.click(await screen.findByRole('button', { name: 'Upload engine' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose an engine file');
    expect(api.changes()).toEqual([]);
  });

  it('refuses a file that is too big without uploading it', async () => {
    const api = new FakeApi();
    const { user } = renderApp('/engines');
    const huge = file();
    Object.defineProperty(huge, 'size', { value: 151 * 1024 * 1024 });
    await user.upload(await screen.findByLabelText('Engine file'), huge);
    await user.click(screen.getByRole('button', { name: 'Upload engine' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('150 MB');
    expect(api.changes()).toEqual([]);
  });

  it('shows why an engine was rejected and keeps what was typed', async () => {
    const api = new FakeApi();
    api.failures['POST /api/engines'] = { status: 422, error: 'This is not a Windows or Linux program.' };
    const { user } = renderApp('/engines');
    await user.upload(await screen.findByLabelText('Engine file'), file());
    await user.type(screen.getByLabelText('Name'), 'Rook lifter');
    await user.click(screen.getByRole('button', { name: 'Upload engine' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This is not a Windows or Linux program.');
    expect(screen.getByLabelText('Name')).toHaveValue('Rook lifter');
  });

  it('deletes an engine only after confirming', async () => {
    const api = new FakeApi();
    api.engines = [engine({ name: 'Old bot' }), engine({ name: 'Kept bot' })];
    const { user } = renderApp('/engines');
    const remove = within(await screen.findByRole('listitem', { name: 'Old bot' })).getByRole('button', { name: 'Delete Old bot' });
    await user.click(remove);
    const dialog = screen.getByRole('dialog', { name: 'Delete Old bot?' });
    await user.click(within(dialog).getByRole('button', { name: 'Keep engine' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.changes()).toEqual([]);
    await user.click(remove);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete engine' }));
    await waitFor(() => expect(screen.queryByRole('listitem', { name: 'Old bot' })).not.toBeInTheDocument());
    expect(screen.getByRole('listitem', { name: 'Kept bot' })).toBeInTheDocument();
    // Its button is gone, so keyboard users carry on from the list and not from the top of the page.
    expect(document.body).not.toHaveFocus();
    expect(screen.getByRole('region', { name: 'Your engines' })).toContainElement(document.activeElement as HTMLElement);
  });

  it('says so when engines cannot be loaded', async () => {
    const api = new FakeApi();
    api.failures['GET /api/engines'] = { status: 500, error: 'Something went wrong on the server. Try again.' };
    renderApp('/engines');
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });
});
