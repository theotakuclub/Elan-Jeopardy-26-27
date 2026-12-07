/**
 * Final Jeopardy's result sheet. Exactly one team wins the round, so instead
 * of typing an amount per team the host just picks the winner: the wagers form
 * a pot, the winner takes the whole pot, and every other team loses the wager
 * it made.
 *
 * It reuses the scoring sheet's markup and classes so it looks identical to
 * the rest of the game; `data-mode="winner"` is the hook that tells the two
 * apart.
 */
import { useState } from 'react';
import type { Team } from '../engine';
import { finalPot, formatScore } from '../engine';

interface FinalResultPanelProps {
  teams: Team[];
  wagers: Record<string, number>;
  /** The winner already applied, if the host is correcting a pick. */
  currentWinner: string | null;
  context: string;
  onCancel: () => void;
  onApply: (winnerTeamId: string) => void;
}

export function FinalResultPanel({
  teams,
  wagers,
  currentWinner,
  context,
  onCancel,
  onApply,
}: FinalResultPanelProps) {
  const [winner, setWinner] = useState<string | null>(currentWinner);
  const pot = finalPot(teams, wagers);

  const summary = winner
    ? (() => {
        const team = teams.find((t) => t.id === winner);
        const losers = teams.filter((t) => t.id !== winner && (wagers[t.id] ?? 0) !== 0).length;
        return `${team?.name ?? 'That team'} takes the pot of ${pot}. The other ${losers} ${
          losers === 1 ? 'team loses its wager' : 'teams lose their wagers'
        }.`;
      })()
    : `Pick the team that won Final Jeopardy. The pot is ${pot}. Nothing changes until you press Apply.`;

  return (
    <section
      className="scoring-panel"
      data-mode="winner"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scoring-heading"
    >
      <div className="scoring-panel__sheet">
        <header className="scoring-panel__header">
          <h2 className="scoring-panel__title" id="scoring-heading">
            Who won Final Jeopardy?
          </h2>
          <span className="scoring-panel__context">{context}</span>
        </header>

        <div className="scoring-panel__rows" role="radiogroup" aria-labelledby="scoring-heading">
          {teams.map((team) => {
            const wager = wagers[team.id] ?? 0;
            const selected = winner === team.id;
            return (
              <label className="scoring-panel__row" data-selected={selected ? 'true' : undefined} key={team.id}>
                <span className="scoring-panel__team">
                  <span className="scoring-panel__name">{team.name}</span>
                  <span className="scoring-panel__score" data-negative={team.score < 0 ? 'true' : undefined}>
                    {formatScore(team.score)}
                  </span>
                </span>
                <span className="scoring-panel__outcome">
                  <input
                    className="scoring-panel__winner-radio"
                    type="radio"
                    name="final-winner"
                    value={team.id}
                    checked={selected}
                    onChange={() => setWinner(team.id)}
                  />
                  <span className="scoring-panel__wager">
                    {selected
                      ? `Takes the pot +${pot}`
                      : wager === 0
                        ? 'No wager'
                        : `Loses −${wager}`}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        <footer className="scoring-panel__footer">
          <span className="scoring-panel__summary">{summary}</span>
          <button type="button" className="scoring-panel__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="scoring-panel__submit"
            disabled={winner === null}
            onClick={() => winner && onApply(winner)}
          >
            {currentWinner ? 'Change winner' : 'Apply result'}
          </button>
        </footer>
      </div>
    </section>
  );
}
