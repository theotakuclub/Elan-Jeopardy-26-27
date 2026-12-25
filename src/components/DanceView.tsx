/**
 * The Last Dance: four questions, two teams, off the board.
 *
 * It looks like a question overlay and behaves like one, with three
 * differences that matter: there is no signing stage (contracts have no place
 * here), the pair is scored as a pair — right or wrong, nothing in between —
 * and it runs four questions deep. Each right answer pays both +500 and they
 * dance on; a wrong one costs both 500 and the music stops where it is.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useEffect, useState } from 'react';
import { LAST_DANCE_VALUE, LONG_PROMPT_CHARS, formatScore, numericLabel, resolvePairs } from '../engine';
import type { DanceVerdict, QuestionData, Team } from '../engine';
import { MatchOptions } from './MatchOptions';
import { MatchPairs } from './MatchPairs';
import { mediaUrl } from './paths';

interface DanceViewProps {
  question: QuestionData;
  holder: Team;
  partner: Team;
  revealed: boolean;
  /** Has the step on the floor been scored? */
  awarded: boolean;
  /** Which step is on the floor, counted from 0. */
  step: number;
  /** How many steps the dance runs. */
  steps: number;
  /** What the host said at each step so far, oldest first. */
  results: readonly DanceVerdict[];
  /** A wrong answer stopped the music. */
  ended: boolean;
  /** Every step danced, and none of them missed. */
  complete: boolean;
  /** What the dance has paid each partner — the same figure for both. */
  total: number;
  /** What Undo would take back, or null when there is nothing to take back. */
  undoLabel: string | null;
  onBack: () => void;
  onReveal: () => void;
  onScore: (verdict: DanceVerdict) => void;
  onNextStep: () => void;
  onUndo: () => void;
}

const VERDICTS: ReadonlyArray<{ kind: DanceVerdict; label: string; amount: number }> = [
  { kind: 'right', label: 'Right', amount: LAST_DANCE_VALUE },
  { kind: 'wrong', label: 'Wrong', amount: -LAST_DANCE_VALUE },
];

function withSign(amount: number): string {
  return amount > 0 ? `+${amount}` : String(amount);
}

/** Roman numerals, for the step a dance has not reached yet. */
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export function DanceView({
  question,
  holder,
  partner,
  revealed,
  awarded,
  step,
  steps,
  results,
  ended,
  complete,
  total,
  undoLabel,
  onBack,
  onReveal,
  onScore,
  onNextStep,
  onUndo,
}: DanceViewProps) {
  /**
   * Nothing moves until Submit, exactly as on every other sheet in the game.
   * A step is 1000 points swinging across two teams at once, so it is the
   * last place to let a stray click land unannounced.
   */
  const current = results[step] ?? null;
  const [picked, setPicked] = useState<DanceVerdict | null>(current);

  // Moving to the next step, or re-scoring this one, reopens on what stands.
  useEffect(() => {
    setPicked(current);
  }, [current, step]);

  const chosen = VERDICTS.find((v) => v.kind === picked) ?? null;
  const applied = VERDICTS.find((v) => v.kind === current) ?? null;
  const over = ended || complete;
  const images = question.media?.images ?? [];
  const pairs = resolvePairs(question);
  const audio = question.media?.audio;
  const isGallery = images.length > 1;

  /** One pip a step: danced, on the floor now, still to come, or never reached. */
  const pips = Array.from({ length: steps }, (_, i) => {
    const verdict = results[i] ?? null;
    if (verdict) return { i, state: verdict, amount: verdict === 'right' ? LAST_DANCE_VALUE : -LAST_DANCE_VALUE };
    if (i === step && !over) return { i, state: 'now' as const, amount: 0 };
    if (ended) return { i, state: 'skipped' as const, amount: 0 };
    return { i, state: 'ahead' as const, amount: 0 };
  });

  return (
    <section
      className="question-view dance-view"
      data-look="ballroom"
      data-dance="true"
      data-type={question.type}
      data-stage={over ? 'over' : 'clue'}
      data-dance-end={ended ? 'stopped' : complete ? 'complete' : undefined}
      data-prompt-length={(question.prompt?.length ?? 0) > LONG_PROMPT_CHARS ? 'long' : 'short'}
      data-revealed={revealed ? 'true' : 'false'}
      data-answer={pairs.length > 0 ? 'pairs' : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dance-heading"
    >
      <header className="question-view__header">
        <button
          type="button"
          className="question-view__close"
          aria-label="Back to the board"
          onClick={onBack}
        >
          ← Back
        </button>
        <h2 className="question-view__heading" id="dance-heading">
          <span className="question-view__category">The Last Dance</span>
          <span className="question-view__value">{LAST_DANCE_VALUE}</span>
          <span className="dance-view__step-count">
            Question {Math.min(step + 1, steps)} of {steps}
          </span>
        </h2>
        <div className="question-view__actions">
          <span className="dance-view__pair">
            {holder.name} &amp; {partner.name}
          </span>
          <button
            type="button"
            className="dance-view__undo"
            data-undo="true"
            disabled={undoLabel === null}
            title={undoLabel ?? undefined}
            onClick={onUndo}
          >
            {undoLabel === null ? 'Undo' : `Undo: ${undoLabel}`}
          </button>
        </div>
      </header>

      <div className="question-view__body">
        <ol className="dance-view__steps" data-step={step} data-steps={steps}>
          {pips.map((pip) => (
            <li className="dance-view__pip" key={pip.i} data-state={pip.state} aria-current={pip.state === 'now'}>
              <span className="dance-view__pip-mark" aria-hidden="true">
                {pip.state === 'right' ? '✓' : pip.state === 'wrong' ? '✕' : NUMERALS[pip.i] ?? pip.i + 1}
              </span>
              <span className="dance-view__pip-label">
                {pip.state === 'now'
                  ? 'Now'
                  : pip.amount !== 0
                    ? withSign(pip.amount)
                    : pip.state === 'skipped'
                      ? '—'
                      : String(LAST_DANCE_VALUE)}
              </span>
            </li>
          ))}
        </ol>

        {over ? (
          <div className="dance-view__end" aria-live="polite">
            <p className="dance-view__end-where">
              {ended ? `A misstep on question ${step + 1}` : `All ${steps} danced`}
            </p>
            <h3 className="dance-view__end-title">{ended ? 'The music stops' : 'The final bow'}</h3>
            <p className="dance-view__end-text">
              {ended
                ? 'A wrong answer. The dance is over.'
                : 'Four steps, not one missed. The floor is theirs.'}
            </p>
            <div className="dance-view__end-teams">
              {[holder, partner].map((team) => (
                <div className="dance-view__end-team" key={team.id}>
                  <span className="dance-view__end-name">{team.name}</span>
                  <span className="dance-view__end-score">
                    {formatScore(team.score - total)} → {formatScore(team.score)}
                  </span>
                  <span className="dance-view__end-total" data-negative={total < 0 ? 'true' : undefined}>
                    Dance total {withSign(total)}
                  </span>
                </div>
              ))}
            </div>
            <p className="dance-view__end-note">The music box is spent.</p>
            <button type="button" className="dance-view__end-back" onClick={onBack}>
              Back to the board →
            </button>
          </div>
        ) : null}

        <div
          className={isGallery ? 'question-view__media question-view__media--gallery' : 'question-view__media'}
          data-image-count={images.length || undefined}
        >
          {images.map((image, i) => (
            <figure className="question-view__image" key={`${image.src}-${i}`}>
              <img className="question-view__image-frame" src={mediaUrl(image.src)} alt={image.alt} />
              <span className="question-view__image-number" aria-hidden="true">
                {image.label ?? numericLabel(i)}
              </span>
            </figure>
          ))}
          {audio ? (
            <div className="question-view__audio">
              <span className="question-view__audio-label">Audio clip</span>
              <audio key={audio.src} controls preload="none" autoPlay={audio.autoplay ?? false} src={mediaUrl(audio.src)} />
            </div>
          ) : null}
        </div>

        {question.prompt ? <p className="question-view__prompt">{question.prompt}</p> : null}

        {question.match ? <MatchOptions match={question.match} block="question-view" /> : null}

        <div className="question-view__answer" data-revealed={revealed ? 'true' : 'false'} aria-live="polite">
          <button type="button" className="question-view__reveal-button" onClick={onReveal}>
            Show answer
          </button>
          <p className="question-view__answer-label">Answer</p>
          {pairs.length > 0 ? <MatchPairs pairs={pairs} block="question-view" /> : null}
          {question.answer.text ? <p className="question-view__answer-text">{question.answer.text}</p> : null}
          {question.answer.image ? (
            <img
              className="question-view__answer-image"
              src={mediaUrl(question.answer.image.src)}
              alt={question.answer.image.alt}
            />
          ) : null}
        </div>

        <div
          className="dance-view__scoring"
          data-awarded={awarded ? 'true' : 'false'}
          data-picked={picked ?? undefined}
        >
          <p className="dance-view__lead">
            They rise together or fall together: {LAST_DANCE_VALUE} each way. Four steps, one
            misstep ends the waltz.
          </p>

          <div className="dance-view__verdicts">
            {VERDICTS.map((verdict) => (
              <button
                type="button"
                className="dance-view__verdict"
                key={verdict.kind}
                data-verdict={verdict.kind}
                data-selected={picked === verdict.kind ? 'true' : undefined}
                aria-pressed={picked === verdict.kind}
                onClick={() => setPicked(picked === verdict.kind ? null : verdict.kind)}
              >
                {verdict.label} · {withSign(verdict.amount)} each
                <span className="dance-view__verdict-note">
                  {verdict.kind === 'right'
                    ? step + 1 < steps
                      ? `on to question ${step + 2}`
                      : 'the final step'
                    : 'the dance ends'}
                </span>
              </button>
            ))}
          </div>

          <p className="dance-view__preview" aria-live="polite">
            {chosen === null ? (
              'Nothing is scored yet.'
            ) : (
              <>
                <span className="dance-view__delta" data-negative={chosen.amount < 0 ? 'true' : undefined}>
                  {holder.name} {withSign(chosen.amount)}
                </span>
                {' · '}
                <span className="dance-view__delta" data-negative={chosen.amount < 0 ? 'true' : undefined}>
                  {partner.name} {withSign(chosen.amount)}
                </span>
              </>
            )}
          </p>

          <button
            type="button"
            className="dance-view__submit"
            disabled={picked === null || picked === current}
            onClick={() => {
              if (picked !== null) onScore(picked);
            }}
          >
            {awarded ? 'Change the step' : 'Award the step'}
          </button>

          {awarded && !over ? (
            <button type="button" className="dance-view__next" onClick={onNextStep}>
              On to question {step + 2} →
            </button>
          ) : null}

          <p className="dance-view__applied" aria-live="polite">
            {applied === null
              ? 'Nothing changes until you award the step.'
              : `Awarded: ${withSign(applied.amount)} each. ${holder.name} ${formatScore(holder.score)} · ${partner.name} ${formatScore(partner.score)}.`}
          </p>
        </div>
      </div>
    </section>
  );
}
