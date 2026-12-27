import { useState } from 'react';
import { Page } from '../../../components/Page/Page.tsx';
import { EngineList } from '../EngineList/EngineList.tsx';
import { UploadEngineForm } from '../UploadEngineForm/UploadEngineForm.tsx';
import styles from './EnginesPage.module.scss';

export function EnginesPage() {
  const [addedId, setAddedId] = useState<string>();

  return (
    <Page title="Engines">
      <div className={styles.columns}>
        <EngineList addedId={addedId} />
        <UploadEngineForm onUploaded={(engine) => setAddedId(engine.id)} />
      </div>
    </Page>
  );
}
