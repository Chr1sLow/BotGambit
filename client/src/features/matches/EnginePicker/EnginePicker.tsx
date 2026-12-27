import { useId } from 'react';
import type { Engine, Side } from '@botgambit/shared';
import { EngineIcon } from '../../../components/EngineIcon/EngineIcon.tsx';
import styles from './EnginePicker.module.scss';

export interface EnginePickerProps {
  side: Side;
  engines: Engine[];
  /** The id of the engine this side has now. */
  value: string;
  onChange: (id: string) => void;
}

const LEGEND = { white: 'Choose the engine for White', black: 'Choose the engine for Black' };

export function EnginePicker({ side, engines, value, onChange }: EnginePickerProps) {
  const name = useId();
  return (
    <fieldset className={styles.picker}>
      <legend>{LEGEND[side]}</legend>
      <div className={styles.engines}>
        {engines.map((engine) => (
          <label key={engine.id} className={styles.engine}>
            <input type="radio" name={name} checked={engine.id === value} onChange={() => onChange(engine.id)} />
            <EngineIcon name={engine.name} />
            <span>{engine.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
