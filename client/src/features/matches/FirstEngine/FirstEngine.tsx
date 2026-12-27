import { ButtonLink } from '../../../components/ButtonLink/ButtonLink.tsx';
import styles from './FirstEngine.module.scss';

/** Takes the place of the new match form until there is an engine to play with. */
export function FirstEngine() {
  return (
    <div className={styles.first}>
      <p className={styles.lead}>Bring your first engine</p>
      <p className={styles.text}>A match needs a chess engine on each side. One engine can also play itself.</p>
      <ButtonLink to="/engines" variant="primary" size="large">
        Upload an engine
      </ButtonLink>
    </div>
  );
}
