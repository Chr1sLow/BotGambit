import { Cpu, Grid2x2, LogOut } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { Brand } from '../../Brand/Brand.tsx';
import { Button } from '../../Button/Button.tsx';
import styles from './Sidebar.module.scss';

export interface SidebarProps {
  email: string;
  signingOut: boolean;
  onSignOut: () => void;
}

const LINKS = [
  {
    to: '/',
    label: 'Matches',
    Icon: Grid2x2,
    section: '/matches/',
  },
  {
    to: '/engines',
    label: 'Engines',
    Icon: Cpu,
    section: '/engines/',
  },
];

/** The main menu. On phones the name goes to the top of the page and the links to the bottom of the screen. */
export function Sidebar({ email, signingOut, onSignOut }: SidebarProps) {
  const { pathname } = useLocation();
  const current = (to: string, section: string) => (pathname === to ? 'page' : pathname.startsWith(section) || undefined);

  return (
    <header className={styles.sidebar}>
      <Brand />
      <nav aria-label="Main" className={styles.nav}>
        {LINKS.map(({ to, label, Icon, section }) => (
          <Link key={to} to={to} aria-current={current(to, section)}>
            <Icon aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
      <div className={styles.account}>
        <span className={styles.email} title={email}>
          {email}
        </span>
        <Button variant="quiet" onClick={onSignOut} disabled={signingOut}>
          <LogOut aria-hidden />
          Sign out
        </Button>
      </div>
    </header>
  );
}
