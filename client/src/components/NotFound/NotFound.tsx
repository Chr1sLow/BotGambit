import { useDocumentTitle } from '../../lib/useDocumentTitle.ts';
import { ButtonLink } from '../ButtonLink/ButtonLink.tsx';
import { EmptyState } from '../EmptyState/EmptyState.tsx';
import { Panel } from '../Panel/Panel.tsx';

export interface NotFoundProps {
  /** What is missing, such as "Match". */
  what: string;
}

/** A whole page that says something is not there, with a way back. */
export function NotFound({ what }: NotFoundProps) {
  const title = `${what} not found`;
  useDocumentTitle(title);
  return (
    <Panel title={title} headingLevel={1}>
      <EmptyState
        message={`This ${what.toLowerCase()} does not exist.`}
        action={<ButtonLink to="/">Back to matches</ButtonLink>}
      />
    </Panel>
  );
}
