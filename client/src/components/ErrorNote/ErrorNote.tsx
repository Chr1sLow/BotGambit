import styles from './ErrorNote.module.scss';

export interface ErrorNoteProps {
  message: string | undefined;
}

export function ErrorNote({ message }: ErrorNoteProps) {
  if (!message) return null;
  return (
    <p role="alert" className={styles.note}>
      {message}
    </p>
  );
}
