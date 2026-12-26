/**
 * The jester's sealed list, opened once every team's list is in.
 *
 * Every title here costs the team that wrote it one from its count, so a
 * count can go below zero. The list is content, not code: it comes from
 * `final.json`'s `obviousList`.
 *
 * The cards are dealt in from the deck one after another and turn face up;
 * their RESTING state is the finished one — dealt, face up, in place — so a
 * reload, or a browser that has been told to leave motion alone, lands on
 * the opened hand rather than on an empty table.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */

interface JesterHandProps {
  /** The titles on the sealed list, in the order they are read out. */
  titles: readonly string[];
  onCount: () => void;
}

export function JesterHand({ titles, onCount }: JesterHandProps) {
  return (
    <section className="jester-hand" aria-labelledby="jester-hand-heading">
      <div className="jester-hand__head">
        <span className="jester-hand__eyebrow">Dessert · the jester&rsquo;s table</span>
        <h3 className="jester-hand__title" id="jester-hand-heading">
          The jester&rsquo;s final hand
        </h3>
        <p className="jester-hand__lead">
          He saw your answers coming. Anything on his list does not count.
        </p>
      </div>

      {/* The deck the hand is dealt from. Decoration, and the theme takes it
          off the table once the last card has left it. */}
      <span className="jester-hand__deck" aria-hidden="true" />

      <ol className="jester-hand__cards" data-count={titles.length}>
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
