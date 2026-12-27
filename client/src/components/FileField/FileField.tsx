import { Upload } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { formatSize } from '../../lib/format.ts';
import styles from './FileField.module.scss';

export interface FileFieldProps {
  label: string;
  hint: string;
  file: File | null;
  onChange: (file: File | null) => void;
}

export function FileField({ label, hint, file, onChange }: FileFieldProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  // Browsers do not let a file input's value be set, only emptied.
  useEffect(() => {
    if (!file && input.current) input.current.value = '';
  }, [file]);

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.drop}>
        <input
          ref={input}
          id={id}
          type="file"
          aria-describedby={`${id}-hint`}
          onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        />
        <Upload aria-hidden />
        <span className={styles.name}>{file ? file.name : 'Choose a file or drop it here'}</span>
        <span id={`${id}-hint`} className={styles.hint}>
          {file ? formatSize(file.size) : hint}
        </span>
      </div>
    </div>
  );
}
