/**
 * The deck, shuffled before it is dealt.
 *
 * Ten face-down cards squared into a stack, which cut, bend, riffle back
 * together and tap square — twice — before the hand goes out. Both tables
 * that deal use this one deck: the clue deals three prompts off it, the
 * jester's hand ten.
 *
 * It is a `<li>` because both lists it sits in are `<ol>`s; it takes no slot
 * in either, because the theme lifts it out of the flow and onto the middle
 * of the table.
 *
 * Nothing here says when or how anything moves: the shuffle, the stagger and
 * the moment each card is taken for the deal are all in
 * `src/theme/parts/riffle.css`. The deck RESTS spent — every card gone — so a
 * reload, or a browser told to leave motion alone, lands on the dealt table.
 */

/** Ten cards, as the design draws it. Card 0 is the bottom of the stack. */
const CARDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

interface RiffleDeckProps {
  /**
   * `full` is a card of the hand's own size, in the middle of the grid;
   * `half` is the smaller deck the clue deals its three prompts from.
   */
  size: 'full' | 'half';
}

export function RiffleDeck({ size }: RiffleDeckProps) {
  return (
    <li className="riffle" data-size={size} aria-hidden="true">
      {CARDS.map((card) => (
        <span className="riffle__card" key={card} data-card={card}>
          <span className="riffle__take" />
        </span>
      ))}
    </li>
  );
}
