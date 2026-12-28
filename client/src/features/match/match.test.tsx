import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FakeApi } from '../../test/fakeApi.ts';
import { FOOLS_MATE, match, SCANDINAVIAN, thinkingLine } from '../../test/fixtures.ts';
import { renderApp } from '../../test/renderApp.tsx';

const live = (moves = 0) => match({ status: 'running', result: null, termination: null, moves: FOOLS_MATE.slice(0, moves) });
const board = (name: string) => screen.findByRole('img', { name });

async function open(shown: ReturnType<typeof match>) {
  const api = new FakeApi();
  api.matches = [shown];
  const app = renderApp(`/matches/${shown.id}`);
  await screen.findByRole('heading', { level: 1 });
  return { api, ...app };
}

describe('watching a match', () => {
  it('adds moves as they are played and ends with the result', async () => {
    const shown = live(1);
    const { api } = await open(shown);
    await board('Board after 1. f3');
    await waitFor(() => expect(api.streams).toHaveLength(1));
    const stream = api.streams[0]!;
    expect(stream.url).toBe(`/api/matches/${shown.id}/events`);

    act(() => stream.emit({ type: 'match', match: shown }));
    act(() => stream.emit({ type: 'move', index: 1, move: FOOLS_MATE[1]! }));
    await board('Board after 1... e5');
    // The same move twice, as can happen while connecting.
    act(() => stream.emit({ type: 'move', index: 1, move: FOOLS_MATE[1]! }));
    expect(within(screen.getByRole('list', { name: 'Moves' })).getAllByRole('button')).toHaveLength(2);

    act(() =>
      stream.emit({ type: 'match', match: { ...shown, status: 'finished', result: 'black', termination: 'checkmate', moves: FOOLS_MATE } }),
    );
    expect(await screen.findByText('Beta won by checkmate')).toBeInTheDocument();
    await board('Board after 2... Qh4#');
    expect(stream.closed).toBe(true);
  });

  it('stays on the move being looked at while new ones arrive, until asked to go back to live', async () => {
    const shown = live(2);
    const { api, user } = await open(shown);
    await user.click(await screen.findByRole('button', { name: 'f3' }));
    await board('Board after 1. f3');
    act(() => api.streams[0]!.emit({ type: 'move', index: 2, move: FOOLS_MATE[2]! }));
    await screen.findByRole('button', { name: 'g4' });
    await board('Board after 1. f3');
    await user.click(screen.getByRole('button', { name: 'Last move' }));
    await board('Board after 2. g4');
  });

  it('stays at the start after the up arrow while new moves arrive, until the down arrow goes back to live', async () => {
    const { api, user } = await open(live(2));
    await board('Board after 1... e5');
    await user.keyboard('{ArrowUp}');
    await board('Board at the start');
    act(() => api.streams[0]!.emit({ type: 'move', index: 2, move: FOOLS_MATE[2]! }));
    await screen.findByRole('button', { name: 'g4' });
    await board('Board at the start');
    await user.keyboard('{ArrowDown}');
    await board('Board after 2. g4');
    act(() => api.streams[0]!.emit({ type: 'move', index: 3, move: FOOLS_MATE[3]! }));
    await board('Board after 2... Qh4#');
  });

  it('cancels a match', async () => {
    const { api, user } = await open(live(1));
    await user.click(await screen.findByRole('button', { name: 'Cancel match' }));
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel match' })).not.toBeInTheDocument();
    expect(api.streams[0]!.closed).toBe(true);
  });

  it('connects again after the server has been away', async () => {
    const { api } = await open(live(1));
    await waitFor(() => expect(api.streams).toHaveLength(1));
    api.streams[0]!.readyState = 2;
    act(() => api.streams[0]!.onerror?.());
    await waitFor(() => expect(api.streams).toHaveLength(2), { timeout: 4_000 });
  });

  it('stops listening when leaving the page', async () => {
    const { api, user } = await open(live(1));
    await waitFor(() => expect(api.streams).toHaveLength(1));
    await user.click(screen.getByRole('link', { name: 'Engines' }));
    await waitFor(() => expect(api.streams[0]!.closed).toBe(true));
  });
});

describe('replaying a match', () => {
  it('steps through the moves with buttons and arrow keys', async () => {
    const { api, user } = await open(match({ moves: FOOLS_MATE }));
    await board('Board after 2... Qh4#');
    await user.click(screen.getByRole('button', { name: 'First position' }));
    await board('Board at the start');
    expect(screen.getByRole('button', { name: 'Previous move' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Next move' }));
    await board('Board after 1. f3');
    await user.keyboard('{ArrowRight}');
    await board('Board after 1... e5');
    await user.keyboard('{ArrowLeft}');
    await board('Board after 1. f3');
    await user.click(screen.getByRole('button', { name: 'Last move' }));
    await board('Board after 2... Qh4#');
    expect(screen.getByRole('button', { name: 'Next move' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Qh4#' })).toHaveAttribute('aria-current', 'true');
    expect(api.streams).toHaveLength(0);
  });

  it('jumps to the start with the up arrow and to the end with the down arrow', async () => {
    const { user } = await open(match({ moves: FOOLS_MATE }));
    // From the middle of the game, so that a single step would not reach either end.
    await user.click(await screen.findByRole('button', { name: 'e5' }));
    await board('Board after 1... e5');
    await user.keyboard('{ArrowUp}');
    await board('Board at the start');
    await user.keyboard('{ArrowUp}');
    await board('Board at the start');
    await user.keyboard('{ArrowDown}');
    await board('Board after 2... Qh4#');
    await user.keyboard('{ArrowDown}');
    await board('Board after 2... Qh4#');
    await user.keyboard('{ArrowLeft}');
    await board('Board after 2. g4');
  });

  it('keeps the up and down arrows from scrolling the page, but leaves shortcuts such as Ctrl+Up alone', async () => {
    await open(match({ moves: FOOLS_MATE }));
    await board('Board after 2... Qh4#');
    // fireEvent returns false when the page has claimed the key.
    expect(fireEvent.keyDown(document.body, { key: 'ArrowUp', ctrlKey: true })).toBe(true);
    await board('Board after 2... Qh4#');
    expect(fireEvent.keyDown(document.body, { key: 'ArrowUp' })).toBe(false);
    await board('Board at the start');
    expect(fireEvent.keyDown(document.body, { key: 'ArrowDown', ctrlKey: true })).toBe(true);
    await board('Board at the start');
    expect(fireEvent.keyDown(document.body, { key: 'ArrowDown' })).toBe(false);
    await board('Board after 2... Qh4#');
  });

  it('shows what each side has taken at the position on the board', async () => {
    const { user } = await open(match({ moves: SCANDINAVIAN }));
    expect(await screen.findByRole('img', { name: 'White has taken 1 pawn' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Black has taken 1 pawn' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous move' }));
    expect(screen.queryByRole('img', { name: /Black has taken/ })).not.toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
  });

  it('keeps Matches marked in the menu', async () => {
    await open(match());
    expect(screen.getByRole('link', { name: 'Matches' })).toHaveAttribute('aria-current', 'true');
  });

  it('explains a match that failed', async () => {
    await open(match({ status: 'failed', result: null, termination: null, error: 'An engine was deleted before the match began.' }));
    expect(await screen.findByText('An engine was deleted before the match began.')).toBeInTheDocument();
  });

  it('offers a way back from a match that does not exist', async () => {
    new FakeApi();
    renderApp('/matches/nope');
    expect(await screen.findByText('This match does not exist.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to matches' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('heading', { level: 1, name: 'Match not found' })).toBeInTheDocument();
    expect(document.title).toBe('Match not found | BotGambit');
  });
});

describe('what the bots are thinking', () => {
  const section = (name: string) => within(screen.getByRole('region', { name }));
  /** The first cell of each row, which is the depth. */
  const depths = (name: string) =>
    section(name)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell')[0]!.textContent);
  /** Fool's mate, where the moves were found at depths 11 to 14. */
  const thoughtOut = FOOLS_MATE.map((move, index) => ({ ...move, thinking: [thinkingLine({ depth: 11 + index, selDepth: null })] }));

  it('shows a bot thinking live, then settles when it moves', async () => {
    const { api } = await open(live(2));
    await waitFor(() => expect(api.streams).toHaveLength(1));
    const stream = api.streams[0]!;
    act(() => stream.emit({ type: 'thinking', index: 2, lines: [thinkingLine({ depth: 22 })] }));
    act(() => stream.emit({ type: 'thinking', index: 2, lines: [thinkingLine()] }));
    expect(await section('White: Alpha').findByText('Thinking')).toBeInTheDocument();
    expect(depths('White: Alpha')).toEqual(['23/45', '22/45']);
    expect(section('White: Alpha').getByRole('row', { name: '23/45 4.1 s 5.7M 1.4M +0.92 Nxf6+ Rxf6' })).toBeInTheDocument();
    expect(section('Black: Beta').queryByText('Thinking')).not.toBeInTheDocument();

    const played = { ...FOOLS_MATE[2]!, thinking: [thinkingLine({ depth: 30 })] };
    act(() => stream.emit({ type: 'move', index: 2, move: played }));
    expect(await section('White: Alpha').findByText('2. g4')).toBeInTheDocument();
    expect(section('White: Alpha').queryByText('Thinking')).not.toBeInTheDocument();
    expect(depths('White: Alpha')).toEqual(['30/45']);
  });

  it('does not show rows from before the connection dropped under a later move', async () => {
    const shown = live(2);
    const { api } = await open(shown);
    await waitFor(() => expect(api.streams).toHaveLength(1));
    act(() => api.streams[0]!.emit({ type: 'thinking', index: 2, lines: [thinkingLine()] }));
    expect(await section('White: Alpha').findByText('Thinking')).toBeInTheDocument();
    act(() => api.streams[0]!.emit({ type: 'match', match: { ...shown, moves: FOOLS_MATE.slice(0, 3) } }));
    expect(await section('White: Alpha').findByText('2. g4')).toBeInTheDocument();
    expect(screen.queryByText('Thinking')).not.toBeInTheDocument();
  });

  it('shows what each bot was thinking at the position on the board', async () => {
    const { user } = await open(match({ moves: thoughtOut }));
    await board('Board after 2... Qh4#');
    expect(section('White: Alpha').getByText('2. g4')).toBeInTheDocument();
    expect(section('Black: Beta').getByText('2... Qh4#')).toBeInTheDocument();
    expect([depths('White: Alpha'), depths('Black: Beta')]).toEqual([['13'], ['14']]);

    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(section('White: Alpha').getByText('1. f3')).toBeInTheDocument();
    expect(section('Black: Beta').getByText('1... e5')).toBeInTheDocument();
    expect([depths('White: Alpha'), depths('Black: Beta')]).toEqual([['11'], ['12']]);

    await user.keyboard('{ArrowUp}');
    expect(screen.getAllByText('No thinking yet.')).toHaveLength(2);
  });

  it('tells the two sides apart when a bot plays itself', async () => {
    await open(match({ blackName: 'Alpha', moves: thoughtOut }));
    await board('Board after 2... Qh4#');
    expect(depths('White: Alpha')).toEqual(['13']);
    expect(depths('Black: Alpha')).toEqual(['14']);
  });

  it('says when an engine reported nothing for a move', async () => {
    await open(match({ moves: [thoughtOut[0]!, FOOLS_MATE[1]!] }));
    await board('Board after 1... e5');
    expect(depths('White: Alpha')).toEqual(['11']);
    expect(section('Black: Beta').getByText('This engine did not say what it was thinking.')).toBeInTheDocument();
  });

  it.each([
    ['from before thinking was saved', FOOLS_MATE],
    ['without any moves', []],
  ])('says so once for a match %s', async (_when, moves) => {
    await open(match({ moves }));
    expect(await screen.findByText('No thinking was saved for this match.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'White: Alpha' })).not.toBeInTheDocument();
  });

  it('leaves out numbers an engine did not report', async () => {
    const bare = thinkingLine({ selDepth: null, timeMs: null, nodes: null, nodesPerSecond: null, line: [] });
    await open(match({ moves: [{ ...FOOLS_MATE[0]!, thinking: [bare] }] }));
    await board('Board after 1. f3');
    expect(section('White: Alpha').getByRole('row', { name: '23 – – – +0.92 –' })).toBeInTheDocument();
    expect(section('White: Alpha').queryByText(/nodes$/)).not.toBeInTheDocument();
  });
});
