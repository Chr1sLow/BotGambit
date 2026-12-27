import styles from './LiveDot.module.scss';

/** Marks a match being played now. The words next to it say the same. */
export function LiveDot() {
  return <span aria-hidden="true" className={styles.dot} />;
}
