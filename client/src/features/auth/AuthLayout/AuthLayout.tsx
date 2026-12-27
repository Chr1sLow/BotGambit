import { Outlet } from 'react-router';
import { Brand } from '../../../components/Brand/Brand.tsx';
import { OpeningBoard } from '../OpeningBoard/OpeningBoard.tsx';
import styles from './AuthLayout.module.scss';

/** What a visitor sees around the sign-in and sign-up forms. */
export function AuthLayout() {
  return (
    <main className={styles.page}>
      <div className={styles.board}>
        <OpeningBoard />
      </div>
      <div className={styles.side}>
        <Brand />
        <p className={styles.tagline}>Battle two chess engines against each other and watch them play.</p>
        <Outlet />
      </div>
    </main>
  );
}
