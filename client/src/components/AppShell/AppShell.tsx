import { useEffect, useRef } from 'react';
import { Navigate, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useMe, useSignOut } from '../../api/auth.ts';
import { Brand } from '../Brand/Brand.tsx';
import { ErrorNote } from '../ErrorNote/ErrorNote.tsx';
import { PageSkeleton } from '../PageSkeleton/PageSkeleton.tsx';
import styles from './AppShell.module.scss';
import { Sidebar } from './Sidebar/Sidebar.tsx';

/** The menu and frame around every page that needs a signed-in user. */
export function AppShell() {
  const me = useMe();
  const signOut = useSignOut();
  const { pathname, search } = useLocation();
  const main = useRef<HTMLElement>(null);
  const focusedPath = useRef(pathname);

  // A new page takes over the focus, as it would on a site that loads each page. The first one leaves it alone.
  useEffect(() => {
    if (focusedPath.current === pathname) return;
    focusedPath.current = pathname;
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  if (me.isPending) {
    return (
      <main className={styles.main}>
        <PageSkeleton label="Loading BotGambit" />
      </main>
    );
  }
  if (me.isError) {
    return (
      <main className={styles.main}>
        <Brand />
        <ErrorNote message={me.error.message} />
      </main>
    );
  }
  if (!me.data) return <Navigate to={`/signin?next=${encodeURIComponent(pathname + search)}`} replace />;

  return (
    <div className={styles.shell}>
      <a href="#content" className={styles.skip}>
        Skip to content
      </a>
      <Sidebar email={me.data.email} signingOut={signOut.isPending} onSignOut={() => signOut.mutate()} />
      <main ref={main} id="content" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}
