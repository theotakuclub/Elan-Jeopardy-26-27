/**
 * Dessert's count sheet: how many each team ended up with, after the guides
 * have struck off the jester's obvious answers.
 *
 * A count may be NEGATIVE — the penalties can take a team below zero — so
 * this does not reject a minus sign the way the bet sheet does. Folded teams
 * are shown but not asked: they are out of the round, and the card says so
 * and what came back to them.
 *
 * What is typed NEVER appears on the screen. The box wears a fixed face of
 * four pips whatever is behind it, so a rival reading the room's projector
 * cannot even count the digits. (`Dessert-Counts.jpg` draws a password field,
 * one dot per digit; that leaks, and the brief forbids it.) Nothing is
 * applied until the host sends the counts on to the reveal.
 */
import { useState } from 'react';
import { formatScore, parseAmount } from '../engine';
import type { Team } from '../engine';

interface CountsPanelProps {
  teams: Team[];
  folded: readonly string[];
  counts: Readonly<Record<string, number>>;
  /** What each team bet: a folded team is told what came back to it. */
  bets: Readonly<Record<string, number>>;
  context: string;
  /** Save the counts AND turn to the reveal, in that order.
      The pot is not paid here: the cards turn first. */
  onSettle: (counts: Record<string, number>) => void;
}

export function CountsPanel({
  teams,
  folded,
  counts,
  bets,
  context,
  onSettle,
}: CountsPanelProps) {
  const standing = teams.filter((t) => !folded.includes(t.id));
  const [entered, setEntered] = useState<Record<string, string>>(() =>
    Object.fromEntries(standing.map((t) => [t.id, counts[t.id] !== undefined ? String(counts[t.id]) : ''])),
  );
  const [showErrors, setShowErrors] = useState(false);

  const bad = new Set(standing.filter((t) => parseAmount(entered[t.id] ?? '') === null).map((t) => t.id));
  const blank = standing.filter((t) => (entered[t.id] ?? '').trim() === '').length;
  const ready = standing.length > 0 && bad.size === 0 && blank === 0;

  const summary =
    showErrors && bad.size > 0
      ? 'A count must be a whole number. It may be negative — the penalties can take a team below zero.'
      : `${standing.length - blank} of ${standing.length} entered · counts stay hidden until the reveal`;

  /** Everything typed, as numbers. Blanks and nonsense are left out. */
  const collect = (): Record<string, number> | null => {
    if (bad.size > 0) {
      setShowErrors(true);
      return null;
    }
    const parsed: Record<string, number> = {};
    for (const team of standing) {
      const value = parseAmount(entered[team.id] ?? '');
      if (value !== null && (entered[team.id] ?? '').trim() !== '') parsed[team.id] = value;
    }
    return parsed;
  };

  const settle = () => {
    const parsed = collect();
    if (parsed) onSettle(parsed);
  };

  return (
    <section
      className="scoring-panel"
      data-mode="counts"
      role="dialog"
      aria-modal="true"
      aria-labelledby="counts-heading"
    >
      <div className="scoring-panel__sheet">
        <header className="scoring-panel__header">
          <span className="scoring-panel__eyebrow">{context}</span>
          <h2 className="scoring-panel__title" id="counts-heading">
            Count the anime
          </h2>
          <p className="scoring-panel__lead">
            Count each valid anime once, then take one away for every answer on the jester&rsquo;s
            sealed list.
          </p>
        </header>

        <div className="scoring-panel__rows">
          {teams.map((team, i) => {
            const hasFolded = folded.includes(team.id);
            const isInvalid = showErrors && bad.has(team.id);
            return (
              <div
                className="scoring-panel__row"
                key={team.id}
                data-seat={i + 1}
                data-folded={hasFolded ? 'true' : undefined}
              >
                <label className="scoring-panel__team" htmlFor={`count-${team.id}`}>
                  <span className="scoring-panel__name">{team.name}</span>
                  <span className="scoring-panel__state">
                    {hasFolded ? 'Folded' : 'Bet sealed'}
                  </span>
                </label>

                {hasFolded ? (
                  <span className="scoring-panel__limit">
                    {formatScore(bets[team.id] ?? 0)} returned · not counted
                  </span>
                ) : (
                  <>
                    <span className="scoring-panel__secret">
                      <input
                        className="scoring-panel__custom-input"
                        id={`count-${team.id}`}
                        type="text"
                        inputMode="numeric"
                        placeholder="Type the count"
                        autoComplete="off"
                        data-invalid={isInvalid ? 'true' : undefined}
                        aria-invalid={isInvalid || undefined}
                        aria-label={`${team.name} count, hidden`}
                        value={entered[team.id] ?? ''}
                        onChange={(e) => setEntered((prev) => ({ ...prev, [team.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') settle();
                        }}
                      />
                    </span>
                    <span className="scoring-panel__limit">
                      Type it in · stays hidden until the reveal
                    </span>
                  </>
                )}
              </div>
            );
          })}
          {standing.length === 0 ? (
            <p className="scoring-panel__summary">Every team folded. There is nothing to count.</p>
          ) : null}
        </div>

        <footer className="scoring-panel__footer">
          <div className="scoring-panel__note">
            <span className="scoring-panel__eyebrow">Counts entered</span>
            <span
              className="scoring-panel__summary"
              data-invalid={showErrors && bad.size > 0 ? 'true' : undefined}
            >
              {summary}
            </span>
          </div>
          <button
            type="button"
            className="scoring-panel__settle"
            disabled={!ready}
            onClick={settle}
          >
            Settle the pot →
          </button>
        </footer>
      </div>
    </section>
  );
}
