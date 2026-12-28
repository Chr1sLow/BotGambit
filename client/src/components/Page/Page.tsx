import type { ReactNode } from 'react';
import { useDocumentTitle } from '../../lib/useDocumentTitle.ts';
import styles from './Page.module.scss';

export interface PageProps {
  title: string;
  /** For a page that has more to show side by side than the usual width holds. AppShell makes the room. */
  wide?: boolean;
  children: ReactNode;
}

/**
 * A page's title and vertical rhythm. The heading is there for screen readers only: the menu, the
 * browser tab and the panels already say where you are.
 */
export function Page({ title, wide = false, children }: PageProps) {
  useDocumentTitle(title);
  return (
    <div className={styles.page} data-wide={wide || undefined}>
      <h1 className={styles.title}>{title}</h1>
      {children}
    </div>
  );
}
