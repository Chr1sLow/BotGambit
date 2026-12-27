import { Chessboard, type ChessboardOptions } from 'react-chessboard';
import styles from './Board.module.scss';

export interface BoardProps {
  fen: string;
  /** The move to highlight, in engine notation such as "e2e4". */
  lastMove: string | null;
  /** The square of a checkmated king. */
  mated?: string | null;
  /** Whether pieces slide to their new squares. */
  animate?: boolean;
  /** Says what the position is, for people who cannot see the board. */
  label: string;
}

const LAST_MOVE = { background: 'var(--last-move)' };
const MATED = { background: 'var(--mated)' };
/** Small enough on phones to stay clear of the pieces. */
const COORDINATE = { fontSize: 'clamp(8px, 1vw, 12px)', fontWeight: 600, lineHeight: 1 };

export function Board({ fen, lastMove, mated, animate = true, label }: BoardProps) {
  const options: ChessboardOptions = {
    position: fen,
    allowDragging: false,
    allowDrawingArrows: false,
    // Not `showAnimations`: switching that off halfway through a move leaves the piece stuck.
    animationDurationInMs: animate ? 180 : 0,
    lightSquareStyle: { backgroundColor: 'var(--square-light)' },
    darkSquareStyle: { backgroundColor: 'var(--square-dark)' },
    lightSquareNotationStyle: { color: 'var(--on-square-light)' },
    darkSquareNotationStyle: { color: 'var(--on-square-dark)' },
    alphaNotationStyle: { ...COORDINATE, position: 'absolute', bottom: 3, right: 3, userSelect: 'none' },
    numericNotationStyle: { ...COORDINATE, position: 'absolute', top: 3, left: 3, userSelect: 'none' },
    squareStyles: {
      ...(lastMove ? { [lastMove.slice(0, 2)]: LAST_MOVE, [lastMove.slice(2, 4)]: LAST_MOVE } : {}),
      ...(mated ? { [mated]: MATED } : {}),
    },
  };
  return (
    <div role="img" aria-label={label} className={styles.board}>
      {/* The library makes every piece a stop for the Tab key, even when none can be moved. */}
      <div inert>
        <Chessboard options={options} />
      </div>
    </div>
  );
}
