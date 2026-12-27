import { useId } from 'react';
import styles from './SegmentedControl.module.scss';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string | number> {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** A row of choices where exactly one is picked. A marker slides to it. */
export function SegmentedControl<T extends string | number>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  const name = useId();
  const picked = options.findIndex((option) => option.value === value);
  const marker = { width: `${100 / options.length}%`, transform: `translateX(${picked * 100}%)` };
  return (
    <fieldset className={styles.group}>
      <legend>{label}</legend>
      <div className={styles.options}>
        <span aria-hidden="true" className={styles.marker} style={marker} />
        {options.map((option) => (
          <label key={option.value} className={styles.option}>
            <input type="radio" name={name} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
