import type { Side } from '@botgambit/shared';
import { SideMark } from '../../../components/SideMark/SideMark.tsx';
import { formatCount, formatDepth, formatScore, formatSearchTime } from '../../../lib/formatThinking.ts';
import type { BotThinking } from '../pickThinking.ts';
import styles from './ThinkingSection.module.scss';

export interface ThinkingSectionProps {
  side: Side;
  name: string;
  thinking: BotThinking;
  /** What the rows are about: "Thinking", or the move that came of it. Null before the first move. */
  about: string | null;
}

const SIDE_NAME = { white: 'White', black: 'Black' };

/** One bot's half of the thinking panel: its name, where its search stands, and a row for each depth. */
export function ThinkingSection({ side, name, thinking, about }: ThinkingSectionProps) {
  const label = `${SIDE_NAME[side]}: ${name}`;
  const lines = thinking.kind === 'none' ? [] : thinking.lines;
  const deepest = lines[0];

  return (
    <section aria-label={label} className={styles.section}>
      <header className={styles.heading}>
        <SideMark side={side} bare />
        <h2 className={styles.name} title={name}>
          {name}
        </h2>
        {about && (
          <span className={styles.about} data-live={thinking.kind === 'live' || undefined}>
            {about}
          </span>
        )}
        {deepest && (
          <p className={styles.summary}>
            <span>depth {deepest.depth}</span>
            <strong>{formatScore(deepest.score)}</strong>
            {deepest.nodes !== null && <span className={styles.extra}>{formatCount(deepest.nodes)} nodes</span>}
            {deepest.nodesPerSecond !== null && <span className={styles.extra}>{formatCount(deepest.nodesPerSecond)}/s</span>}
          </p>
        )}
      </header>

      {deepest ? (
        <div role="group" aria-label={`Search by ${label}`} tabIndex={0} className={styles.rows}>
          <table>
            <thead>
              <tr>
                <th scope="col">Depth</th>
                <th scope="col">Time</th>
                <th scope="col">Nodes</th>
                <th scope="col">Nodes/s</th>
                <th scope="col">Score</th>
                <th scope="col">Best line</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => (
                <tr key={line.depth}>
                  <td>{formatDepth(line)}</td>
                  <td>{formatSearchTime(line.timeMs)}</td>
                  <td>{formatCount(line.nodes)}</td>
                  <td>{formatCount(line.nodesPerSecond)}</td>
                  <td>{formatScore(line.score)}</td>
                  <td title={line.line.join(' ')}>{line.line.join(' ') || '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.rows}>
          {thinking.kind === 'none' ? 'No thinking yet.' : 'This engine did not say what it was thinking.'}
        </p>
      )}
    </section>
  );
}
