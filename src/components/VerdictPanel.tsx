/**
 * Scoring a board question. The host says who got what; the question's own
 * value decides the arithmetic, so there is nothing to type.
 *
 * Four shapes, chosen by the engine's scoringPlan:
 *   binary — Right (one team only) and Wrong (any number)
 *   count  — how many of N equal parts each team got, plus Wrong
 *   parts  — which named parts each team got, plus Wrong
 *   tally  — how many distinct right things each team named, plus Wrong
 *
 * `count` and `tally` look alike and behave oppositely: a count is scaled
 * from the question's value out of one pool shared by every team, a tally
 * pays a fixed figure per team with no pool and a ceiling that may be ABOVE
 * the question's value. So the stepper is written twice rather than shared.
 *
 * NOTHING is applied until the host presses Submit. It reuses the scoring
 * sheet's markup, so it looks like the rest of the game. Everything specific
 * to a board question is under data-mode binary / count / parts / tally,
 * which leaves Dessert's own wager and counts sheets alone.
 */
import { useState } from 'react';
import { awardsFor, formatScore, remainingCount } from '../engine';
import type { Award, EffectName, ScoringPlan, Settlement, Team, Verdict } from '../engine';
import { numberWordCapitalised } from './words';

interface VerdictPanelProps {
  plan: ScoringPlan;
  value: number;
  teams: Team[];
  context: string;
  /** Teams that signed a contract on this question: their award doubles. */
  signed: readonly string[];
  /**
   * What these verdicts would really pay, contracts and curios included.
   * The engine's own settle function, handed in — so the preview and the
   * reducer cannot possibly disagree about the numbers.
   */
  settle: (awards: Award[], verdicts: Record<string, Verdict>) => Settlement;
  /** What was decided last time this question was scored, if it was. */
  initial: Record<string, Verdict>;
  onCancel: () => void;
  onSubmit: (awards: Award[], verdicts: Record<string, Verdict>) => void;
}

/** What each effect is called on the sheet. */
const EFFECT_LABELS: Record<string, string> = {
  contract: 'Contract ×2',
  'life-orb': 'Life Orb',
  chalice: 'Chalice ½',
  saturn: 'Saturn',
};

function withSign(amount: number): string {
  return amount > 0 ? `+${formatScore(amount)}` : formatScore(amount);
}

export function VerdictPanel({
  plan,
  value,
  teams,
  context,
  signed,
  settle,
  initial,
  onCancel,
  onSubmit,
}: VerdictPanelProps) {
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>(() => ({ ...initial }));

  const set = (teamId: string, verdict: Verdict | undefined) =>
    setVerdicts((prev) => {
      const next = { ...prev };
      if (verdict) next[teamId] = verdict;
      else delete next[teamId];
      return next;
    });

  /** Right is exclusive on a binary question: one team can be right. */
  const setRight = (teamId: string) =>
    setVerdicts((prev) => {
      const already = prev[teamId]?.kind === 'right';
      const next: Record<string, Verdict> = {};
      for (const [id, v] of Object.entries(prev)) if (v.kind !== 'right') next[id] = v;
      if (!already) next[teamId] = { kind: 'right' };
      else delete next[teamId];
      return next;
    });

  const toggleWrong = (teamId: string) =>
    set(teamId, verdicts[teamId]?.kind === 'wrong' ? undefined : { kind: 'wrong' });

  const allottedExcept = (teamId: string) => {
    let total = 0;
    for (const [id, v] of Object.entries(verdicts)) {
      if (id !== teamId && (v?.kind === 'count' || v?.kind === 'tally')) total += v.correct;
    }
    return total;
  };

  /**
   * The matches are one shared pool: a 7-match question hands out 7 matches in
   * total however they are split, so a team can only be raised while matches
   * are still free. A tally works the same way just below.
   */
  const setCount = (teamId: string, correct: number) => {
    if (plan.kind !== 'count') return;
    const others = allottedExcept(teamId);
    const clamped = Math.max(0, Math.min(plan.parts - others, correct));
    set(teamId, clamped === 0 ? undefined : { kind: 'count', correct: clamped });
  };

  /**
   * A tally shares its ceiling across the table, exactly as the matches do:
   * Zafkiel has twelve bullets however many teams are playing, so what the
   * rest of the table has already been given is off the board for this one.
   */
  const setTally = (teamId: string, correct: number) => {
    if (plan.kind !== 'tally') return;
    const others = allottedExcept(teamId);
    const clamped = Math.max(0, Math.min(plan.max - others, correct));
    set(teamId, clamped === 0 ? undefined : { kind: 'tally', correct: clamped });
  };

  const togglePart = (teamId: string, label: string) => {
    const current = verdicts[teamId];
    const labels = current?.kind === 'parts' ? [...current.labels] : [];
    const at = labels.indexOf(label);
    if (at >= 0) labels.splice(at, 1);
    else labels.push(label);
    set(teamId, labels.length === 0 ? undefined : { kind: 'parts', labels });
  };

  const countOf = (teamId: string) => {
    const v = verdicts[teamId];
    return v?.kind === 'count' ? v.correct : 0;
  };
  const tallyOf = (teamId: string) => {
    const v = verdicts[teamId];
    return v?.kind === 'tally' ? v.correct : 0;
  };
  const hasPart = (teamId: string, label: string) => {
    const v = verdicts[teamId];
    return v?.kind === 'parts' && v.labels.includes(label);
  };

  // The awards sent on are the host's plain verdicts: the reducer runs the
  // effects, so what is stored is what was paid. Here the same function runs
  // only to PREVIEW it.
  const awards = awardsFor(plan, value, verdicts);
  const settlement = settle(awards, verdicts);
  const preview = new Map(settlement.awards.map((a) => [a.teamId, a.amount]));
  const left = remainingCount(plan, verdicts);
  /** How many there are to hand out at all, on the two plans that pool them. */
  const pool = plan.kind === 'count' ? plan.parts : plan.kind === 'tally' ? plan.max : null;
  const nameOf = (id: string | null) => teams.find((t) => t.id === id)?.name ?? null;

  /*
   * Saturn, read both ways. The settlement marks the holder AND every team
   * whose loss filled the pot, so the sheet can name the direction on each
   * row: the holder is told where the points came from, the teams that lost
   * are told where theirs went.
   */
  const saturnId = settlement.context.saturnTeamId;
  const saturnFedNames =
    saturnId === null
      ? []
      : teams
          .filter((t) => t.id !== saturnId && (settlement.effects[t.id] ?? []).includes('saturn'))
          .map((t) => t.name);
  const devoured = saturnId !== null && saturnFedNames.length > 0;


  // The design reads the sheet out as a sentence: who moves, by how much, and
  // what is still owed. A list of teams beats a count of them.
  const moved = teams
    .filter((team) => (preview.get(team.id) ?? 0) !== 0)
    .map(
      (team) =>
        `${team.name} ${withSign(preview.get(team.id) ?? 0)}` +
        (devoured && team.id === saturnId ? ' (devoured)' : ''),
    );
  const scoredLine = moved.length === 0 ? 'Nobody is scored yet.' : `${moved.join(' · ')}.`;
  const matchesLine =
    plan.kind === 'count'
      ? ` ${numberWordCapitalised(left)} ${left === 1 ? 'match' : 'matches'} left to hand out.`
      : plan.kind === 'tally'
        ? ` ${numberWordCapitalised(left)} ${left === 1 ? 'answer' : 'answers'} left to hand out.`
        : '';
  const summary = `${scoredLine}${matchesLine} Nothing changes until you press Submit.`;

  const signedNames = teams.filter((t) => signed.includes(t.id)).map((t) => t.name);
  const chaliceName = nameOf(settlement.context.chaliceTargetId);
  const saturnName = nameOf(saturnId);

  /*
   * What one chip says. Saturn is the only effect whose wording depends on
   * which side of it the row is: "Devoured from …" on the holder's row,
   * "Fed to …" on the rows it ate. A holder with nothing to eat keeps the
   * plain label — Saturn was bound, it simply found no losses.
   */
  const effectLabel = (teamId: string, name: EffectName, delta: number): string => {
    if (name === 'chalice') {
      return `${EFFECT_LABELS[name]} · ${formatScore(delta * 2)} → ${formatScore(delta)}`;
    }
    if (name === 'saturn') {
      if (teamId === saturnId) {
        return devoured ? `Devoured from ${saturnFedNames.join(', ')}` : EFFECT_LABELS[name];
      }
      return saturnName ? `Fed to ${saturnName}` : EFFECT_LABELS[name];
    }
    return EFFECT_LABELS[name];
  };

  // A question that does not simply pay its value says so beside its name,
  // the way the design writes it: "Pokémon · 1,000 · four parts, 250 each".
  // The "each" is only the truth when the parts are worth the same, so it is
  // only said then.
  const partsNote = (() => {
    // Matching questions say nothing. Award-Match.jpg writes "100 a match",
    // and no real matching question divides evenly — 200/6, 400/6, 600/7,
    // 800/7, 1000/7 — so the line could only ever print a figure no team
    // would be awarded. Dropped on the host's ruling; the per-team counts
    // and deltas already say what each match was worth.
    if (plan.kind === 'tally') {
      return ` · ${formatScore(plan.points)} each, up to ${plan.max}`;
    }
    if (plan.kind !== 'parts') return '';
    const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
    const n = plan.parts.length;
    const count = `${words[n] ?? n} ${n === 1 ? 'part' : 'parts'}`;
    const first = plan.parts[0]?.points;
    const same = first !== undefined && plan.parts.every((p) => p.points === first);
    return same ? ` · ${count}, ${formatScore(first)} each` : ` · ${count}`;
  })();

  return (
    <section
      className="scoring-panel"
      data-mode={plan.kind}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scoring-heading"
    >
      <div className="scoring-panel__sheet">
        <header className="scoring-panel__header">
          <h2 className="scoring-panel__title" id="scoring-heading">
            Who got it right?
          </h2>
          <span className="scoring-panel__context">
            {context}
            {partsNote}
          </span>

          {/* What is still free to hand out, for the two plans that share a
              pool: matches on a matching question, answers on a tally. */}
          {pool !== null ? (
            <span className="scoring-panel__left" data-left={left}>
              <span className="scoring-panel__left-label">
                {plan.kind === 'count' ? 'Matches left' : 'Answers left'}
              </span>
              <span className="scoring-panel__pips" aria-hidden="true">
                {Array.from({ length: pool }, (_, i) => (
                  <span className="scoring-panel__pip" key={i} data-state={i < left ? 'left' : 'given'} />
                ))}
              </span>
              <span className="scoring-panel__left-count">
                {left} of {pool}
              </span>
            </span>
          ) : null}

          <span className="scoring-panel__notes">
            {signedNames.length > 0 ? (
              <span className="scoring-panel__note" data-effect="contract">
                {/* "pays ×2" is out by the host's own instruction; the row's
                    Contract chip and the doubled delta already say it. */}
                {signedNames.join(' and ')} signed in blood
              </span>
            ) : null}
            {chaliceName ? (
              <span className="scoring-panel__note" data-effect="chalice">
                {chaliceName} is poisoned
              </span>
            ) : null}
            {saturnName ? (
              <span className="scoring-panel__note" data-effect="saturn">
                Saturn feeds {saturnName}
              </span>
            ) : null}
          </span>
        </header>

        <div className="scoring-panel__rows">
          {teams.map((team) => {
            const verdict = verdicts[team.id];
            const isSigned = signed.includes(team.id);
            const applied = settlement.effects[team.id] ?? [];
            const delta = preview.get(team.id) ?? 0;
            const isWrong = verdict?.kind === 'wrong';
            return (
              <div
                className="scoring-panel__row"
                key={team.id}
                data-selected={verdict ? 'true' : undefined}
                data-verdict={verdict?.kind}
                data-signed={isSigned ? 'true' : undefined}
                data-effects={applied.length > 0 ? applied.join(' ') : undefined}
              >
                <span className="scoring-panel__team">
                  <span className="scoring-panel__name">{team.name}</span>
                  <span className="scoring-panel__score" data-negative={team.score < 0 ? 'true' : undefined}>
                    {formatScore(team.score)}
                  </span>
                </span>

                <span className="scoring-panel__verdict">
                  {plan.kind === 'binary' ? (
                    <button
                      type="button"
                      className="scoring-panel__verdict-button"
                      data-verdict="right"
                      data-selected={verdict?.kind === 'right' ? 'true' : undefined}
                      aria-pressed={verdict?.kind === 'right'}
                      onClick={() => setRight(team.id)}
                    >
                      Right
                    </button>
                  ) : null}

                  {plan.kind === 'count' ? (
                    <span className="scoring-panel__count">
                      <button
                        type="button"
                        className="scoring-panel__count-step"
                        aria-label={`One fewer correct for ${team.name}`}
                        disabled={isWrong || countOf(team.id) === 0}
                        onClick={() => setCount(team.id, countOf(team.id) - 1)}
                      >
                        −
                      </button>
                      <span
                        className="scoring-panel__count-value"
                        data-some={countOf(team.id) > 0 ? 'true' : undefined}
                      >
                        <span className="scoring-panel__count-got">{countOf(team.id)}</span>
                        <span className="scoring-panel__count-of">/ {plan.parts}</span>
                      </span>
                      <button
                        type="button"
                        className="scoring-panel__count-step"
                        aria-label={`One more correct for ${team.name}`}
                        disabled={isWrong || left === 0}
                        onClick={() => setCount(team.id, countOf(team.id) + 1)}
                      >
                        +
                      </button>
                    </span>
                  ) : null}

                  {plan.kind === 'tally' ? (
                    <span className="scoring-panel__count">
                      <button
                        type="button"
                        className="scoring-panel__count-step"
                        aria-label={`One fewer for ${team.name}`}
                        disabled={isWrong || tallyOf(team.id) === 0}
                        onClick={() => setTally(team.id, tallyOf(team.id) - 1)}
                      >
                        −
                      </button>
                      <span
                        className="scoring-panel__count-value"
                        data-some={tallyOf(team.id) > 0 ? 'true' : undefined}
                      >
                        <span className="scoring-panel__count-got">{tallyOf(team.id)}</span>
                        <span className="scoring-panel__count-of">/ {plan.max}</span>
                      </span>
                      <button
                        type="button"
                        className="scoring-panel__count-step"
                        aria-label={`One more for ${team.name}`}
                        disabled={isWrong || left === 0}
                        onClick={() => setTally(team.id, tallyOf(team.id) + 1)}
                      >
                        +
                      </button>
                    </span>
                  ) : null}

                  {plan.kind === 'parts'
                    ? plan.parts.map((part) => (
                        <button
                          type="button"
                          className="scoring-panel__part"
                          key={part.label}
                          data-selected={hasPart(team.id, part.label) ? 'true' : undefined}
                          aria-pressed={hasPart(team.id, part.label)}
                          disabled={isWrong}
                          onClick={() => togglePart(team.id, part.label)}
                        >
                          {part.label} <span className="scoring-panel__part-points">{part.points}</span>
                        </button>
                      ))
                    : null}

                  <button
                    type="button"
                    className="scoring-panel__verdict-button"
                    data-verdict="wrong"
                    data-selected={isWrong ? 'true' : undefined}
                    aria-pressed={isWrong}
                    onClick={() => toggleWrong(team.id)}
                  >
                    Wrong
                  </button>
                </span>

                <span className="scoring-panel__outcome">
                  {applied.length > 0 ? (
                    <span className="scoring-panel__effects">
                      {applied.map((name) => (
                        <span className="scoring-panel__effect" key={name} data-effect={name}>
                          {effectLabel(team.id, name, delta)}
                        </span>
                      ))}
                    </span>
                  ) : null}
                  <span className="scoring-panel__delta" data-negative={delta < 0 ? 'true' : undefined}>
                    {delta === 0 ? '—' : withSign(delta)}
                  </span>
                </span>
              </div>
            );
          })}
        </div>

        <footer className="scoring-panel__footer">
          <span className="scoring-panel__summary">{summary}</span>
          <button type="button" className="scoring-panel__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="scoring-panel__submit" onClick={() => onSubmit(awards, verdicts)}>
            Submit scores
          </button>
        </footer>
      </div>
    </section>
  );
}
