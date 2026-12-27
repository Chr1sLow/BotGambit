import { useCancelMatch } from '../../../api/matches.ts';
import { Button } from '../../../components/Button/Button.tsx';
import { ErrorNote } from '../../../components/ErrorNote/ErrorNote.tsx';

export interface CancelMatchProps {
  /** A match that is waiting or being played. */
  id: string;
}

export function CancelMatch({ id }: CancelMatchProps) {
  const cancel = useCancelMatch(id);
  return (
    <>
      <Button variant="quiet" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
        Cancel match
      </Button>
      <ErrorNote message={cancel.error?.message} />
    </>
  );
}
