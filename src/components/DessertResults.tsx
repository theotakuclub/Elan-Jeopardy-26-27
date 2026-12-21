/**
 * Dessert's reveal: the counts come out lowest first, so the room climbs
 * towards the winner, and the settlement follows.
 *
 * Everything shown here has ALREADY been applied — the host pressed Apply —
 * so this is theatre over a settled result, not a step that can change it.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { formatScore } from '../engine';
import type { Award, Team } from '../engine';

interface DessertResultsProps {
  teams: Team[];
  bets: Readonly<Record<string, number>>;
  counts: Readonly<Record<string, number>>;
  folded: readonly string[];
  /** Team ids, lowest count first. */
  order: readonly string[];
  winners: readonly string[];
  /** How many of the order have been shown. */
  revealed: number;
  /** What the settlement paid, once applied. */
  awards: readonly Award[] | null;
  onRevealNext: () => void;
}

function withSign(amount: number): string {
  return amount > 0 ? `+${amount}` : String(amount);
}

export function DessertResults({
  teams,
  bets,
  counts,
  folded,
  order,
  winners,
  revealed,
  awards,
  onRevealNext,
}: DessertResultsProps) {
  const byId = new Map(teams.map((t) => [t.id, t]));
  const paid = new Map((awards ?? []).map((a) => [a.teamId, a.amount]));
  const allOut = revealed >= order.length;

  return (
    <div className="dessert-results" data-revealed={allOut ? 'all' : String(revealed)}>
      <p className="dessert-results__lead">
        {allOut
          ? 'Every count is out.'
          : `Lowest first. ${order.length - revealed} still to come.`}
      </p>

      <ol className="dessert-results__list">
        {order.map((teamId, index) => {
          const team = byId.get(teamId);
          const shown = index < revealed;
          const isWinner = winners.includes(teamId);
          return (
            <li
              className="dessert-results__row"
              key={teamId}
              data-revealed={shown ? 'true' : 'false'}
              data-winner={shown && isWinner ? 'true' : undefined}
            >
              <span className="dessert-results__name">{shown ? team?.name : '—'}</span>
              <span className="dessert-results__count">
                {shown ? `${counts[teamId]} titles` : '? titles'}
              </span>
              <span className="dessert-results__bet">bet {bets[teamId] ?? 0}</span>
              {shown && allOut ? (
                <span
                  className="dessert-results__delta"
                  data-negative={(paid.get(teamId) ?? 0) < 0 ? 'true' : undefined}
                >
                  {paid.get(teamId) ? withSign(paid.get(teamId) as number) : '—'}
                </span>
              ) : null}
              {shown && allOut ? (
                <span className="dessert-results__score">
                  now {formatScore(team?.score ?? 0)}
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>

      {folded.length > 0 ? (
        <p className="dessert-results__folded">
          Folded, and untouched:{' '}
          {folded.map((id) => byId.get(id)?.name ?? id).join(', ')}
        </p>
      ) : null}

      {allOut ? (
        <p className="dessert-results__verdict">
          {winners.length === 0
            ? 'Nobody was left standing.'
            : winners.length === 1
              ? `${byId.get(winners[0])?.name ?? 'One team'} takes it.`
              : `A tie: ${winners.map((id) => byId.get(id)?.name ?? id).join(' and ')} share it.`}
        </p>
      ) : (
        <button type="button" className="dessert-results__next" onClick={onRevealNext}>
          Reveal next
        </button>
      )}
    </div>
  );
}
