import { useId, type ReactNode } from 'react';
import styles from './Panel.module.scss';

export interface PanelProps {
  title: string;
  /** 1 when this is the page's only heading. */
  headingLevel?: 1 | 2;
  /** Lets the content reach the panel's edges, for lists. */
  flush?: boolean;
  children: ReactNode;
}

/** A titled block of a page. The content grows to fill the panel when it is stretched. */
export function Panel({ title, headingLevel = 2, flush = false, children }: PanelProps) {
  const id = useId();
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <section aria-labelledby={id} className={styles.panel} data-flush={flush || undefined}>
      <Heading id={id}>{title}</Heading>
      <div className={styles.content}>{children}</div>
    </section>
  );
}
