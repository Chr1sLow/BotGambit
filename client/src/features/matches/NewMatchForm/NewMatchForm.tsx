import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import type { Engine, Side } from '@botgambit/shared';
import { useStartMatch } from '../../../api/matches.ts';
import { Button } from '../../../components/Button/Button.tsx';
import { ErrorNote } from '../../../components/ErrorNote/ErrorNote.tsx';
import { SegmentedControl } from '../../../components/SegmentedControl/SegmentedControl.tsx';
import { EnginePicker } from '../EnginePicker/EnginePicker.tsx';
import { SidePicker } from '../SidePicker/SidePicker.tsx';
import styles from './NewMatchForm.module.scss';

export interface NewMatchFormProps {
  /** At least one. */
  engines: Engine[];
}

const THINKING_TIMES = [100, 500, 1000, 5000].map((ms) => ({ value: ms, label: String(ms / 1000) }));

export function NewMatchForm({ engines }: NewMatchFormProps) {
  const [chosen, setChosen] = useState<Partial<Record<Side, string>>>({});
  const [side, setSide] = useState<Side>('white');
  const [moveTimeMs, setMoveTimeMs] = useState(500);
  const start = useStartMatch();
  const navigate = useNavigate();

  // Falls back to the first two engines, also when a chosen one has since been deleted.
  const find = (id: string | undefined) => engines.find((engine) => engine.id === id);
  const white = find(chosen.white) ?? engines[0]!;
  const black = find(chosen.black) ?? engines[1] ?? engines[0]!;
  const players = { white, black };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    start.mutate(
      { whiteEngineId: white.id, blackEngineId: black.id, moveTimeMs },
      { onSuccess: (match) => navigate(`/matches/${match.id}`, { viewTransition: true }) },
    );
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <SidePicker
        players={players}
        side={side}
        onChange={setSide}
        onSwap={() => setChosen({ white: black.id, black: white.id })}
      />
      <EnginePicker
        side={side}
        engines={engines}
        value={players[side].id}
        onChange={(id) => setChosen({ white: white.id, black: black.id, [side]: id })}
      />
      <SegmentedControl label="Seconds per move" options={THINKING_TIMES} value={moveTimeMs} onChange={setMoveTimeMs} />
      <ErrorNote message={start.error?.message} />
      <Button type="submit" variant="primary" size="large" disabled={start.isPending}>
        Start match
      </Button>
    </form>
  );
}
