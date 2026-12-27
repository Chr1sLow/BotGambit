import { useEffect, useRef } from 'react';
import { useEngines } from '../../../api/engines.ts';
import { EmptyState } from '../../../components/EmptyState/EmptyState.tsx';
import { ErrorNote } from '../../../components/ErrorNote/ErrorNote.tsx';
import { PageSkeleton } from '../../../components/PageSkeleton/PageSkeleton.tsx';
import { Panel } from '../../../components/Panel/Panel.tsx';
import { EngineCard } from '../EngineCard/EngineCard.tsx';
import styles from './EngineList.module.scss';

export interface EngineListProps {
  /** The engine uploaded just now, if any. */
  addedId: string | undefined;
}

export function EngineList({ addedId }: EngineListProps) {
  const engines = useEngines();
  const content = useRef<HTMLDivElement>(null);
  const count = engines.data?.length ?? 0;
  const previousCount = useRef(count);

  // Deleting an engine removes the button that had the focus, so the list takes it over.
  useEffect(() => {
    if (count < previousCount.current && document.activeElement === document.body) content.current?.focus();
    previousCount.current = count;
  }, [count]);

  return (
    <Panel title="Your engines">
      <div ref={content} tabIndex={-1}>
        {engines.isPending && <PageSkeleton label="Loading engines" />}
        <ErrorNote message={engines.error?.message} />
        {engines.data?.length === 0 && <EmptyState message="No engines yet. Upload one to play your first match." />}
        {engines.data && engines.data.length > 0 && (
          <ul className={styles.list}>
            {engines.data.map((engine) => (
              <EngineCard key={engine.id} engine={engine} added={engine.id === addedId} />
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
