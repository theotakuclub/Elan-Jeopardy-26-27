/**
 * Dessert's bet sheet: one typed amount per team, collected in secret before
 * the prompt is shown. NOTHING is applied here — the bets only change hands
 * when the counts are in and the host applies the settlement.
 *
 * What counts as a legal bet is the engine's judgement, not this sheet's:
 * betProblem() words every refusal, so the host is told exactly the same
 * thing the reducer would enforce.
 */
import { useMemo, useState } from 'react';
import type { Team } from '../engine';
import { DESSERT_BROKE_MAX_BET, betProblem, formatScore, parseAmount } from '../engine';

interface ScoringPanelProps {
  teams: Team[];
  /** Shown beside the title, e.g. "Dessert · Fit the Brief". */
  context: string;
  /** Bets already entered, used to prefill the boxes when editing them. */
  wagers?: Record<string, number>;
  onSubmitWagers: (wagers: Record<string, number>) => void;
}

export function ScoringPanel({ teams, context, wagers, onSubmitWagers }: ScoringPanelProps) {
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(teams.map((t) => [t.id, wagers?.[t.id] !== undefined ? String(wagers[t.id]) : ''])),
  );
  const [showErrors, setShowErrors] = useState(false);

  /** Every refusal, in the engine's own words, by team id. */
  const problems = useMemo(() => {
    const found: Record<string, string> = {};
    for (const team of teams) {
      const parsed = parseAmount(amounts[team.id] ?? '');
      if (parsed === null) {
        found[team.id] = `${team.name}'s bet must be a whole number`;
        continue;
      }
      const problem = betProblem(team, parsed);
      if (problem) found[team.id] = problem;
    }
    return found;
  }, [amounts, teams]);

  const invalid = new Set(Object.keys(problems));
  const firstProblem = teams.map((t) => problems[t.id]).find(Boolean);

  /*
   * A bet that cannot stand is refused the moment it is typed, not when the
   * host finally presses Submit: a host who types 9,000 for a team with
   * 2,400 and gets no answer until the end of the table has no idea which
   * box is wrong. Only boxes the host has actually typed into speak up —
   * an empty sheet would otherwise open shouting at all eight teams.
   */
  const typedIn = (teamId: string) => (amounts[teamId] ?? '').trim() !== '';
  const liveProblem = teams.map((t) => (typedIn(t.id) ? problems[t.id] : undefined)).find(Boolean);
  const shownProblem = showErrors ? firstProblem : liveProblem;

  // How many are in. A box the host has typed into is sealed, whatever the
  // figure behind it: the count says how far round the table they have got,
  // and nothing about anybody's bet.
  const sealed = teams.filter((t) => typedIn(t.id)).length;

  const summary = shownProblem ?? `${sealed} of ${teams.length} · bets stay hidden until the reveal`;

  const submit = () => {
    if (invalid.size > 0) {
      setShowErrors(true);
      return;
    }
    const parsed: Record<string, number> = {};
    for (const team of teams) parsed[team.id] = parseAmount(amounts[team.id] ?? '') ?? 0;
    onSubmitWagers(parsed);
  };

  return (
    <section
      className="scoring-panel"
      data-mode="wager"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scoring-heading"
    >
      <div className="scoring-panel__sheet">
        <header className="scoring-panel__header">
          <h2 className="scoring-panel__title" id="scoring-heading">
            Enter bets
          </h2>
          <span className="scoring-panel__context">{context}</span>
        </header>

        <div className="scoring-panel__rows">
          {teams.map((team) => {
            const isInvalid = (showErrors || typedIn(team.id)) && invalid.has(team.id);
            return (
              <div className="scoring-panel__row" key={team.id}>
                <label className="scoring-panel__team" htmlFor={`amount-${team.id}`}>
                  <span className="scoring-panel__name">{team.name}</span>
                  <span className="scoring-panel__score" data-negative={team.score < 0 ? 'true' : undefined}>
                    {formatScore(team.score)}
                  </span>
                </label>
                <input
                  className="scoring-panel__custom-input"
                  id={`amount-${team.id}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]+"
                  placeholder="Type the bet"
                  autoComplete="off"
                  data-invalid={isInvalid ? 'true' : undefined}
                  aria-invalid={isInvalid || undefined}
                  value={amounts[team.id] ?? ''}
                  onChange={(e) => setAmounts((prev) => ({ ...prev, [team.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submit();
                  }}
                />
                {/* What this team may stake, in the same terms betProblem()
                    would refuse it: a team at or below zero bets on credit. */}
                <span className="scoring-panel__limit">
                  {team.score > 0
                    ? `Up to ${formatScore(team.score)}`
                    : `Out of points · may bet up to ${formatScore(DESSERT_BROKE_MAX_BET)}`}
                </span>
              </div>
            );
          })}
        </div>

        <footer className="scoring-panel__footer">
          {/* The counts sheet words its footer the same way, and for the same
              reason: the only thing the room may learn from this screen is
              how many bets are in. There is no Cancel — the design draws one
              way out of the bet sheet, and it is Board, in the header. */}
          <div className="scoring-panel__note">
            <span className="scoring-panel__eyebrow">Bets sealed</span>
            <span
              className="scoring-panel__summary"
              data-invalid={shownProblem ? 'true' : undefined}
            >
              {summary}
            </span>
          </div>
          <button type="button" className="scoring-panel__submit" onClick={submit}>
            Reveal the Offer →
          </button>
        </footer>
      </div>
    </section>
  );
}
