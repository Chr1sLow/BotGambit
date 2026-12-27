import { useState, type FormEvent } from 'react';
import { MAX_ENGINE_BYTES, type Engine } from '@botgambit/shared';
import { useUploadEngine } from '../../../api/engines.ts';
import { Button } from '../../../components/Button/Button.tsx';
import { ErrorNote } from '../../../components/ErrorNote/ErrorNote.tsx';
import { FileField } from '../../../components/FileField/FileField.tsx';
import { Panel } from '../../../components/Panel/Panel.tsx';
import { TextField } from '../../../components/TextField/TextField.tsx';
import { formatSize } from '../../../lib/format.ts';
import styles from './UploadEngineForm.module.scss';

export interface UploadEngineFormProps {
  onUploaded: (engine: Engine) => void;
}

const LIMIT = formatSize(MAX_ENGINE_BYTES);

export function UploadEngineForm({ onUploaded }: UploadEngineFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState<string>();
  const upload = useUploadEngine();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!file) return setProblem('Choose an engine file to upload.');
    if (file.size > MAX_ENGINE_BYTES) return setProblem(`This file is too big. Engine files can be at most ${LIMIT}.`);
    setProblem(undefined);
    upload.mutate(
      { file, name },
      {
        onSuccess: (engine) => {
          onUploaded(engine);
          setFile(null);
          setName('');
        },
      },
    );
  };

  const chooseFile = (chosen: File | null) => {
    setFile(chosen);
    setProblem(undefined);
    upload.reset();
  };

  return (
    <Panel title="Upload an engine">
      <form className={styles.form} onSubmit={submit}>
        <p className={styles.intro}>Any 64-bit UCI chess engine. BotGambit starts it once to check that it works.</p>
        <FileField label="Engine file" hint={`Windows or Linux, up to ${LIMIT}`} file={file} onChange={chooseFile} />
        <TextField
          label="Name"
          name="name"
          autoComplete="off"
          hint="Leave empty to use the name the engine gives itself"
          maxLength={60}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <ErrorNote message={problem ?? upload.error?.message} />
        <Button type="submit" variant="primary" size="large" disabled={upload.isPending}>
          {upload.isPending ? 'Uploading and checking…' : 'Upload engine'}
        </Button>
        <p role="status" className={styles.done}>
          {upload.data && `${upload.data.name} is ready to play.`}
        </p>
      </form>
    </Panel>
  );
}
