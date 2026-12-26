/**
 * The jester's sealed list, opened once every team's list is in.
 *
 * Every title here costs the team that wrote it one from its count, so a
 * count can go below zero. The list is content, not code: it comes from
 * `final.json`'s `obviousList`.
 *
 * The deck is shuffled, the ten cards are dealt off it face down — the outer
 * columns first, the middle column last, over the emptying deck — and then
 * they turn over one at a time in list order. Their RESTING state is the
 * finished one — dealt, face up, in place — so a reload, or a browser that
 * has been told to leave motion alone, lands on the opened hand rather than
 * on an empty table.
 *
 * The deal order is a matter of timing only: the list keeps the order the
 * data gives it, and `data-seat` says where each card belongs.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useState } from 'react';
import { RiffleDeck } from './RiffleDeck';

interface JesterHandProps {
  /** The titles on the sealed list, in the order they are read out. */
  titles: readonly string[];
  /**
   * Play the shuffle and the deal. False when the host arrived here
   * backwards — by Undo, or by the step bar — in which case the hand is
   * simply already on the table.
   */
  animate: boolean;
  onCount: () => void;
}

export function JesterHand({ titles, animate, onCount }: JesterHandProps) {
  const [skipped, setSkipped] = useState(false);
  const dealing = animate && !skipped;

  return (
    <section
      className="jester-hand"
      data-deal={dealing ? 'running' : 'done'}
      aria-labelledby="jester-hand-heading"
    >
      <div className="jester-hand__head">
        <span className="jester-hand__eyebrow">Dessert · the jester&rsquo;s table</span>
        <h3 className="jester-hand__title" id="jester-hand-heading">
          The jester&rsquo;s final hand
        </h3>
        <p className="jester-hand__lead">
          He saw your answers coming. Anything on his list does not count.
        </p>
      </div>

      <ol className="jester-hand__cards" data-count={titles.length}>
        {/* The deck the hand comes off. It takes no slot in the grid. */}
        <RiffleDeck size="full" />
        {titles.map((title, i) => (
          <li className="jester-hand__card" key={`${title}-${i}`} data-seat={i + 1}>
            {/* Two faces on one card: the li places it, this span turns it.
                They are separate elements because the deal moves the card
                and the turn rotates it, and one element cannot run two
                animations on the same transform. */}
            <span className="jester-hand__turn">
              <span className="jester-hand__face" data-face="back" aria-hidden="true" />
              <span className="jester-hand__face" data-face="front" data-seat={i + 1}>
                <span className="jester-hand__pip" aria-hidden="true" />
                <span className="jester-hand__number" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="jester-hand__name">{title}</span>
                <span className="jester-hand__cost">&minus;1</span>
              </span>
            </span>
          </li>
        ))}
      </ol>

      {/* There is nothing to skip once the hand is down: the theme shows the
          pill only while the deal is running. */}
      <button type="button" className="riffle-skip" onClick={() => setSkipped(true)}>
        Skip &rsaquo;
      </button>

      <footer className="jester-hand__footer">
        <div className="jester-hand__note">
          <span className="jester-hand__rule-label">The sealed list, opened</span>
          <span className="jester-hand__rule">
            Every answer on this list costs one from that team&rsquo;s count
          </span>
        </div>
        <button type="button" className="jester-hand__count" onClick={onCount}>
          Count the anime →
        </button>
      </footer>
    </section>
  );
}
