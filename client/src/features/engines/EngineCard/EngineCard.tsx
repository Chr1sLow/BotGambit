import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Engine } from '@botgambit/shared';
import { useDeleteEngine } from '../../../api/engines.ts';
import { Button } from '../../../components/Button/Button.tsx';
import { ConfirmDialog } from '../../../components/ConfirmDialog/ConfirmDialog.tsx';
import { EngineIcon } from '../../../components/EngineIcon/EngineIcon.tsx';
import { ErrorNote } from '../../../components/ErrorNote/ErrorNote.tsx';
import { formatSize } from '../../../lib/format.ts';
import styles from './EngineCard.module.scss';

export interface EngineCardProps {
  engine: Engine;
  /** Uploaded just now, so it makes an entrance. */
  added: boolean;
}

const PLATFORM = { windows: 'Windows', linux: 'Linux' };

export function EngineCard({ engine, added }: EngineCardProps) {
  const [confirming, setConfirming] = useState(false);
  const remove = useDeleteEngine();
  const reported = engine.author ? `${engine.reportedName} by ${engine.author}` : engine.reportedName;

  const confirmDelete = () => {
    setConfirming(false);
    remove.mutate(engine.id);
  };

  return (
    <li aria-label={engine.name} className={styles.card} data-added={added || undefined}>
      <EngineIcon name={engine.name} size="large" />
      <div className={styles.text}>
        <p className={styles.name}>{engine.name}</p>
        <p className={styles.detail}>{reported}</p>
        <p className={styles.detail}>
          {PLATFORM[engine.platform]}, {formatSize(engine.sizeBytes)}
        </p>
      </div>
      <Button
        variant="quiet"
        size="icon"
        aria-label={`Delete ${engine.name}`}
        disabled={remove.isPending}
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden />
      </Button>
      <ErrorNote message={remove.error?.message} />
      <ConfirmDialog
        open={confirming}
        title={`Delete ${engine.name}?`}
        confirmLabel="Delete engine"
        cancelLabel="Keep engine"
        onConfirm={confirmDelete}
        onClose={() => setConfirming(false)}
      >
        The file is deleted for good. Matches it has played are kept.
      </ConfirmDialog>
    </li>
  );
}
