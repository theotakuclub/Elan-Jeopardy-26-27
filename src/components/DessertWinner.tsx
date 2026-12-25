/**
 * The house pays out: every card is face up, the pot has found its owner.
 *
 * Nothing here decides anything. The reducer applied the settlement when the
 * host settled the pot, so this is the record of what happened — the winner
 * (or the winners, sharing one pedestal), and the whole room in the order it
 * finished.
 *
 * What a losing team paid is read off the settlement the engine returned, not
 * worked out again here: `awards` is the net the reducer moved. With one
 * winner that net IS what was paid to them and the line can say so; when the
 * pot is split the engine's per-winner transfers are not in the net, so the
 * line says the total went into the split rather than inventing a breakdown.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { formatScore } from '../engine';
import type { Award, Team } from '../engine';

/** The suits that drift down over the payout. Decoration, nothing more. */
const FLECKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

interface DessertWinnerProps {
  teams: Team[];
  bets: Readonly<Record<string, number>>;
  counts: Readonly<Record<string, number>>;
  folded: readonly string[];
  /** Every team on the top count. More than one is a tie. */
  winners: readonly string[];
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
  winners,
  awards,
  onBack,
  onEndGala,
}: DessertWinnerProps) {
  const byId = new Map(teams.map((t) => [t.id, t]));
  const seats = new Map(teams.map((team, i) => [team.id, i + 1]));
  const paid = new Map((awards ?? []).map((a) => [a.teamId, a.amount]));

  const champions = winners.map((id) => byId.get(id)).filter((t): t is Team => Boolean(t));
  const shared = champions.length > 1;
  const topCount = champions.length > 0 ? counts[champions[0].id] : undefined;
  const winnerNames = champions.map((t) => t.name);

  // The room as it finished: richest first, and a tie on points keeps the
  // board's own order so the list never shuffles between renders.
  const order = teams.map((t, i) => ({ team: t, i })).sort((a, b) => {
    const byScore = b.team.score - a.team.score;
    return byScore !== 0 ? byScore : a.i - b.i;
  });

  const noteFor = (team: Team): string => {
    if (winners.includes(team.id)) {
      if (!shared) return 'Took the pot';
      const others = winnerNames.filter((name) => name !== team.name);
      return `Shared the pot with ${nameList(others)}`;
    }
    if (folded.includes(team.id)) return 'Folded · bet returned';
    const delta = paid.get(team.id) ?? 0;
    if (delta < 0) {
      return shared
        ? `Paid ${formatScore(-delta)} into the split pot`
        : `Paid ${formatScore(-delta)} to ${winnerNames[0] ?? 'the winner'}`;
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
            ? 'Two hands alike. The jester bows twice and splits the pot between them.'
            : 'The jester bows. The last plate is cleared and the pot has found its owner.'}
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
                    {shared ? 'Shares the pot' : 'Takes the pot'}
                  </span>
                  <span className="dessert-winner__name">{team.name}</span>
                  <span className="dessert-winner__line">
                    {counts[team.id]} anime · bet {formatScore(bets[team.id] ?? 0)}
                  </span>
                  <span className="dessert-winner__delta">{withSign(paid.get(team.id) ?? 0)}</span>
                </div>
              </div>
            ))}
            {champions.length === 0 ? (
              <p className="dessert-winner__nobody">Nobody was left standing.</p>
            ) : null}
          </div>

          {shared ? (
            <>
              <span className="dessert-winner__plinth" aria-hidden="true" />
              <span className="dessert-winner__tie">
                A tie at {topCount} anime · the pot is split
              </span>
            </>
          ) : null}
        </div>

        <div className="dessert-winner__standings">
          <span className="dessert-winner__standings-label">Final standings</span>
          <ol className="dessert-winner__list">
            {order.map(({ team }, rank) => (
              <li
                className="dessert-winner__row"
                key={team.id}
                data-winner={winners.includes(team.id) ? 'true' : undefined}
                data-folded={folded.includes(team.id) ? 'true' : undefined}
              >
                <span className="dessert-winner__rank">{rank + 1}</span>
                <span className="dessert-winner__who">
                  <span className="dessert-winner__row-name">{team.name}</span>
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
            {champions.length === 0
              ? 'Nobody was left standing at the jester’s table'
              : shared
                ? `${nameList(winnerNames)} share the Gala of the Grotesque`
                : `${winnerNames[0]} wins the Gala of the Grotesque`}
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
