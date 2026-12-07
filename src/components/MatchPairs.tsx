/**
 * The answer to a matching question, shown as the pairs themselves: each
 * numbered picture or option lined up with the lettered one it goes with,
 * an arrow between them. Clearer in a room than reading out "1 D · 2 F".
 */
import { pairsKind } from '../engine';
import type { MatchCell, MatchPair } from '../engine';
import { mediaUrl } from './paths';

type Block = 'question-view' | 'final-view';

function PairSide({ cell, block }: { cell: MatchCell; block: Block }) {
  return (
    <span className={`${block}__pair-side`} data-kind={cell.kind}>
      <span className={`${block}__pair-label`}>{cell.label}</span>
      {cell.kind === 'image' ? (
        <img className={`${block}__pair-image`} src={mediaUrl(cell.image.src)} alt={cell.image.alt} />
      ) : (
        <span className={`${block}__pair-text`}>{cell.text}</span>
      )}
    </span>
  );
}

export function MatchPairs({ pairs, block }: { pairs: MatchPair[]; block: Block }) {
  return (
    <div className={`${block}__pairs`} data-kind={pairsKind(pairs)}>
      {pairs.map((pair) => (
        <span className={`${block}__pair`} key={`${pair.left.label}-${pair.right.label}`}>
          <PairSide cell={pair.left} block={block} />
          <span className={`${block}__pair-arrow`} aria-hidden="true">
            →
          </span>
          <PairSide cell={pair.right} block={block} />
        </span>
      ))}
    </div>
  );
}
