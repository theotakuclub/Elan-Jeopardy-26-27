/**
 * The answer to a matching question, shown as the pairs themselves: each
 * numbered picture or option lined up with the lettered one it goes with,
 * an arrow between them. Clearer in a room than reading out "1 D · 2 F".
 *
 * The two sides are not interchangeable. The left is the clue — the thing
 * the room has been staring at — and the right is what it turned out to go
 * with, drawn smaller underneath. They render identically otherwise, so each
 * side says which it is through `data-role` and the theme tells them apart.
 */
import { pairsKind } from '../engine';
import type { ImageLayout, MatchCell, MatchPair } from '../engine';
import { mediaUrl } from './paths';

type Block = 'question-view' | 'final-view';

/** Which half of the pair this is: the clue, or the thing it matches. */
type Role = 'clue' | 'match';

function PairSide({ cell, block, role }: { cell: MatchCell; block: Block; role: Role }) {
  return (
    <span className={`${block}__pair-side`} data-kind={cell.kind} data-role={role}>
      <span className={`${block}__pair-label`}>{cell.label}</span>
      {cell.kind === 'image' ? (
        <img className={`${block}__pair-image`} src={mediaUrl(cell.image.src)} alt={cell.image.alt} />
      ) : (
        <span className={`${block}__pair-text`}>{cell.text}</span>
      )}
    </span>
  );
}

interface MatchPairsProps {
  pairs: MatchPair[];
  block: Block;
  /**
   * The gallery layout this answer is standing under, so the answer cards
   * can take the same shape as the question's. Defaults to "box", which is
   * also what a question without a gallery gets.
   */
  layout?: ImageLayout;
}

export function MatchPairs({ pairs, block, layout = 'box' }: MatchPairsProps) {
  return (
    <div
      className={`${block}__pairs`}
      data-kind={pairsKind(pairs)}
      data-image-layout={layout}
      data-count={pairs.length}
    >
      {pairs.map((pair) => (
        <span className={`${block}__pair`} key={`${pair.left.label}-${pair.right.label}`}>
          <PairSide cell={pair.left} block={block} role="clue" />
          <span className={`${block}__pair-arrow`} aria-hidden="true">
            ↓
          </span>
          <PairSide cell={pair.right} block={block} role="match" />
        </span>
      ))}
    </div>
  );
}
