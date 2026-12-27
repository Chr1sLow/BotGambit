import type { Side } from '@botgambit/shared';
import { EngineIcon } from '../../../components/EngineIcon/EngineIcon.tsx';
import { SideMark } from '../../../components/SideMark/SideMark.tsx';
import type { PieceCode } from '../../../lib/position.ts';
import { CapturedPieces } from '../CapturedPieces/CapturedPieces.tsx';
import styles from './PlayerPlate.module.scss';

export interface PlayerPlateProps {
  side: Side;
  name: string;
  won: boolean;
  captured: PieceCode[];
  /** How far this side is ahead, counting a pawn as 1. */
  lead: number;
}

/** One player, above or below the board. */
export function PlayerPlate({ side, name, won, captured, lead }: PlayerPlateProps) {
  return (
    <div className={styles.plate}>
      <EngineIcon name={name} side={side} />
      <div className={styles.text}>
        <div className={styles.title}>
          <p className={styles.name} title={name}>
            {name}
          </p>
          {won && <span className={styles.won}>Won</span>}
        </div>
        <div className={styles.detail}>
          <SideMark side={side} />
          <CapturedPieces side={side} pieces={captured} />
          {lead > 0 && <span className={styles.lead}>+{lead}</span>}
        </div>
      </div>
    </div>
  );
}
