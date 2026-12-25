/**
 * The jester's sealed list, opened once every team's list is in.
 *
 * Every title here costs the team that wrote it one from its count, so a
 * count can go below zero. The list is content, not code: it comes from
 * `final.json`'s `obviousList`.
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
      <h3 className="jester-hand__title" id="jester-hand-heading">
        The jester&rsquo;s final hand
      </h3>
      <p className="jester-hand__lead">
        He saw your answers coming. Anything on his list does not count.
      </p>

      <ol className="jester-hand__cards" data-count={titles.length}>
        {titles.map((title, i) => (
          <li className="jester-hand__card" key={`${title}-${i}`}>
            <span className="jester-hand__number" aria-hidden="true">
              {i + 1}
            </span>
            <span className="jester-hand__name">{title}</span>
            <span className="jester-hand__cost">&minus;1</span>
          </li>
        ))}
      </ol>

      <p className="jester-hand__rule">
        <span className="jester-hand__rule-label">The sealed list, opened</span>
        Every answer on this list costs one from that team&rsquo;s count.
      </p>

      <button type="button" className="jester-hand__count" onClick={onCount}>
        Count the anime &rarr;
      </button>
    </section>
  );
}
