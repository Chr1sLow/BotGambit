import styles from './Brand.module.scss';

/** The logo and the name. */
export function Brand() {
  return (
    <span className={styles.brand}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect className={styles.tile} width="32" height="32" rx="8" />
        <path className={styles.squares} d="M7 7h9v9H7zM16 16h9v9h-9z" />
      </svg>
      BotGambit
    </span>
  );
}
