/**
 * The house pays out: every card is face up, the pot has been paid, and the
 * night has a winner.
 *
 * Two different prizes are on this screen, and keeping them apart is the
 * whole point of it. THE POT goes to whoever counted the most anime. THE
 * GALA goes to whoever is in front once the pot has been paid — which may
 * well be a team that never took a chip, or one that folded at the Offer.
 * The pedestal, the standings' gold rows and the line in the footer are all
 * the Gala. The pot is a smaller, separate fact: a chip under the plinth and
 * a tag on one row.
 *
 * Nothing here decides anything. The reducer applied the settlement when the
 * host paid out, and `selectGalaWinners` works out who is in front; this is
 * the record of what happened.
 *
 * What a losing team paid is read off the settlement the engine returned,
 * not worked out again here: `awards` is the net the reducer moved. With one
 * pot winner that net IS what was paid to them and the line can say so; when
 * the pot is split the engine's per-winner transfers are not in the net, so
 * the line says the total went into the split rather than inventing a
 * breakdown.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { formatScore, galaPedestal } from '../engine';
import type { Award, Team } from '../engine';
import { numberWordCapitalised } from './words';

/** The suits that drift down over the payout. Decoration, nothing more. */
const FLECKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

interface DessertWinnerProps {
  teams: Team[];
  bets: Readonly<Record<string, number>>;
  counts: Readonly<Record<string, number>>;
  folded: readonly string[];
  /** Every team on the top count: who took the pot. More than one is a split. */
  potWinners: readonly string[];
  /** Every team on the highest final score: who wins the Gala. */
  galaWinners: readonly string[];
  /** What the settlement moved, as the engine worked it out. */
  awards: readonly Award[] | null;
  /** Back to the cards. */
  onBack: () => void;
  /** The Gala is over: mark Dessert played and drop the curtain. */
  onEndGala: () => void;
}

/** "+8,100", "−2,000", "±0". */
function withSign(amount: number): string {
  if (amount === 0) return '±0';
  return amount > 0 ? `+${formatScore(amount)}` : formatScore(amount);
}

/** "Team 3", "Team 3 and Team 6", "Team 3, Team 6 and Team 1". */
function nameList(names: string[]): string {
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function DessertWinner({
  teams,
  bets,
  counts,
  folded,
  potWinners,
  galaWinners,
  awards,
  onBack,
  onEndGala,
}: DessertWinnerProps) {
  const byId = new Map(teams.map((t) => [t.id, t]));
  const seats = new Map(teams.map((team, i) => [team.id, i + 1]));
  const paid = new Map((awards ?? []).map((a) => [a.teamId, a.amount]));
  const nameOf = (id: string) => byId.get(id)?.name ?? '';

  // The Gala: the pedestal, and whether it is shared. A whole table can tie,
  // and eight cards side by side would be unreadable, so three stand up and
  // the rest are counted.
  const { shown, more } = galaPedestal(galaWinners);
  const champions = shown.map((id) => byId.get(id)).filter((t): t is Team => Boolean(t));
  const shared = galaWinners.length > 1;
  const galaNames = galaWinners.map(nameOf);

  // The pot: a separate, smaller fact.
  const potNames = potWinners.map(nameOf);
  const potSplit = potWinners.length > 1;
  const potTaken = potWinners.length > 0;
  const potCount = potTaken ? counts[potWinners[0]] : undefined;
  const potAmount = potTaken ? (paid.get(potWinners[0]) ?? 0) : 0;

  // The room as it finished: richest first, and a tie on points keeps the
  // board's own order so the list never shuffles between renders.
  const order = teams
    .map((t, i) => ({ team: t, i }))
    .sort((a, b) => {
      const byScore = b.team.score - a.team.score;
      return byScore !== 0 ? byScore : a.i - b.i;
    });

  // Places, not positions: teams level on points share a place, and the next
  // team down takes the place its position says — 1, 1, 3.
  const places: number[] = [];
  order.forEach(({ team }, i) => {
    const previous = order[i - 1];
    places.push(previous && previous.team.score === team.score ? places[i - 1] : i + 1);
  });

  const noteFor = (team: Team): string => {
    if (potWinners.includes(team.id)) {
      const each = potSplit ? ' each' : '';
      return `${counts[team.id]} anime${each} · bet ${formatScore(bets[team.id] ?? 0)}`;
    }
    if (folded.includes(team.id)) return 'Folded · bet returned';
    const delta = paid.get(team.id) ?? 0;
    if (delta < 0) {
      return potSplit
        ? `Paid ${formatScore(-delta)} into the split pot`
        : `Paid ${formatScore(-delta)} to ${potNames[0] ?? 'the winner'}`;
    }
    if (delta > 0) return `Took ${formatScore(delta)} from the pot`;
    return 'Level · nothing changed hands';
  };

  return (
    <section className="dessert-winner" data-shared={shared ? 'true' : undefined} aria-labelledby="payout-heading">
      <div className="dessert-winner__fall" aria-hidden="true">
        {FLECKS.map((n) => (
          <span className="dessert-winner__fleck" key={n} data-fleck={n} />
        ))}
      </div>

      <div className="dessert-winner__head">
        <span className="dessert-winner__eyebrow">Dessert · the jester&rsquo;s table</span>
        <h3 className="dessert-winner__title" id="payout-heading">
          The house pays out
        </h3>
        <p className="dessert-winner__lead">
          {shared
            ? `${numberWordCapitalised(galaWinners.length)} teams finish level at the top. The jester bows to each: they share the Gala.`
            : 'The pot is paid and the last plate is cleared. The highest score takes the Gala.'}
        </p>
      </div>

      <div className="dessert-winner__body">
        <div className="dessert-winner__pedestal">
          <div className="dessert-winner__champions" data-count={champions.length}>
            {champions.map((team) => (
              <div className="dessert-winner__champion" key={team.id} data-seat={seats.get(team.id)}>
                <span className="dessert-winner__crown" aria-hidden="true" />
                <div className="dessert-winner__card" data-seat={seats.get(team.id)}>
                  <span className="dessert-winner__takes">
                    {shared ? 'Shares the Gala' : 'Wins the Gala'}
                  </span>
                  <span className="dessert-winner__name">{team.name}</span>
                  <span className="dessert-winner__line">Final score</span>
                  <span className="dessert-winner__score">{formatScore(team.score)}</span>
                </div>
              </div>
            ))}
            {champions.length === 0 ? (
              <p className="dessert-winner__nobody">Nobody was left standing.</p>
            ) : null}
          </div>

          <span className="dessert-winner__plinth" aria-hidden="true" />

          {more > 0 ? (
            <span className="dessert-winner__more">and {more} more on the same score</span>
          ) : null}

          {/* The pot, under the pedestal: who took it and what it was worth.
              Not the Gala, and deliberately smaller than it. */}
          {potTaken ? (
            <div className="dessert-winner__pot">
              <span className="dessert-winner__pot-coin" aria-hidden="true" />
              <span className="dessert-winner__pot-who">
                <span className="dessert-winner__pot-label">The pot</span>
                <span className="dessert-winner__pot-line">
                  {potSplit
                    ? `${nameList(potNames)} split it · ${potCount} anime each`
                    : `${potNames[0]} took it · ${potCount} anime`}
                </span>
              </span>
              <span className="dessert-winner__pot-amount">
                {withSign(potAmount)}
                {potSplit ? ' each' : ''}
              </span>
            </div>
          ) : null}
        </div>

        <div className="dessert-winner__standings">
          <span className="dessert-winner__standings-label">
            Final standings · highest score wins the Gala
          </span>
          <ol className="dessert-winner__list">
            {order.map(({ team }, i) => (
              <li
                className="dessert-winner__row"
                key={team.id}
                data-gala={galaWinners.includes(team.id) ? 'true' : undefined}
                data-pot={potWinners.includes(team.id) ? 'true' : undefined}
                data-folded={folded.includes(team.id) ? 'true' : undefined}
              >
                <span className="dessert-winner__rank">{places[i]}</span>
                <span className="dessert-winner__who">
                  <span className="dessert-winner__row-head">
                    <span className="dessert-winner__row-name">{team.name}</span>
                    {potWinners.includes(team.id) ? (
                      <span className="dessert-winner__tag">
                        <span className="dessert-winner__pip-mark" aria-hidden="true">
                          ♦
                        </span>{' '}
                        {potSplit ? 'Split the pot' : 'Took the pot'}
                      </span>
                    ) : null}
                  </span>
                  <span className="dessert-winner__row-note">{noteFor(team)}</span>
                </span>
                <span
                  className="dessert-winner__row-delta"
                  data-negative={(paid.get(team.id) ?? 0) < 0 ? 'true' : undefined}
                >
                  {withSign(paid.get(team.id) ?? 0)}
                </span>
                <span
                  className="dessert-winner__row-score"
                  data-negative={team.score < 0 ? 'true' : undefined}
                >
                  {formatScore(team.score)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <footer className="dessert-winner__footer">
        <div className="dessert-winner__note">
          <span className="dessert-winner__eyebrow">The Gala is over</span>
          <span className="dessert-winner__verdict">
            {galaWinners.length === 0
              ? 'Nobody was left standing at the jester’s table'
              : shared
                ? `${nameList(galaNames)} share the Gala of the Grotesque`
                : `${galaNames[0]} wins the Gala of the Grotesque`}
          </span>
        </div>
        <button type="button" className="dessert-winner__back" onClick={onBack}>
          Back to the reveal
        </button>
        <button type="button" className="dessert-winner__end" onClick={onEndGala}>
          <span className="dessert-winner__pip-mark" aria-hidden="true">
            ♠
          </span>{' '}
          End the Gala
        </button>
      </footer>
    </section>
  );
}
