/**
 * The Last Dance: four questions, two teams, off the board.
 *
 * It looks like a question overlay and behaves like one, with three
 * differences that matter: there is no signing stage (contracts have no place
 * here), the pair is scored as a pair — right or wrong, nothing in between —
 * and it runs four questions deep. Each right answer pays both +500 and they
 * dance on; a wrong one costs both 500 and the music stops where it is.
 *
 * It borrows `.question-view`'s markup, so it inherits that skin and only
 * adds `.dance-view__*` of its own: the pair of names, the step track, the
 * music box on the left, the verdict sheet and the two endings.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useEffect, useState } from 'react';
import { LAST_DANCE_VALUE, LONG_PROMPT_CHARS, formatScore, numericLabel, resolvePairs } from '../engine';
import type { CurioData, DanceVerdict, QuestionData, Team } from '../engine';
import { MatchOptions } from './MatchOptions';
import { MatchPairs } from './MatchPairs';
import { mediaUrl } from './paths';
import { numberWord, numberWordCapitalised } from './words';

interface DanceViewProps {
  question: QuestionData;
  /**
   * The Last Dance itself, for the music box on the floor. Optional only so
   * App.tsx can be wired after this milestone — pass it.
   */
  curio?: CurioData;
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

/**
 * How far they got before the music stopped. One step is not "1 steps", and
 * a first-question misstep is not "0 steps right" — it is no steps at all.
 */
function endedLine(results: readonly DanceVerdict[]): string {
  const right = results.filter((r) => r === 'right').length;
  if (right === 0) return 'A wrong answer on the first step. The dance is over.';
  const steps = `${numberWordCapitalised(right)} ${right === 1 ? 'step' : 'steps'}`;
  return `${steps} right, then a wrong answer. The dance is over.`;
}

const VERDICTS: ReadonlyArray<{ kind: DanceVerdict; label: string; amount: number }> = [
  { kind: 'right', label: 'Right', amount: LAST_DANCE_VALUE },
  { kind: 'wrong', label: 'Wrong', amount: -LAST_DANCE_VALUE },
];

function withSign(amount: number): string {
  // formatScore groups the thousands and writes a true minus sign; the plus
  // is ours, because a running total reads better with its direction on it.
  return amount > 0 ? `+${formatScore(amount)}` : formatScore(amount);
}

/** Roman numerals, for the step a dance has not reached yet. */
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** Petals fall across the ballroom; CSS gives each its own drift. */
const PETALS = 22;

export function DanceView({
  question,
  curio,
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
   * Nothing moves until Confirm, exactly as on every other sheet in the game.
   * A step is 1000 points swinging across two teams at once, so it is the
   * last place to let a stray click land unannounced.
   */
  const current = results[step] ?? null;
  /**
   * The sheet opens on 'Right', as the drawing has it: it is the answer a
   * step usually gets, and it keeps the Confirm button's promise ("on to
   * question 3") honest. Nothing is awarded until Confirm is pressed.
   */
  const [picked, setPicked] = useState<DanceVerdict | null>(current ?? 'right');
  /** The verdict sheet, raised from the header button. */
  const [scoring, setScoring] = useState(false);

  // Moving to the next step, or re-scoring this one, reopens on what stands.
  useEffect(() => {
    setPicked(current ?? 'right');
  }, [current, step]);

  const chosen = VERDICTS.find((v) => v.kind === picked) ?? null;
  const applied = VERDICTS.find((v) => v.kind === current) ?? null;
  const over = ended || complete;
  const images = question.media?.images ?? [];
  const pairs = resolvePairs(question);
  const audio = question.media?.audio;
  const isGallery = images.length > 1;
  const last = step + 1 >= steps;

  // The sheet has no place once the music has stopped: what is left to do is
  // leave the floor, or Undo the step that ended it.
  useEffect(() => {
    if (over) setScoring(false);
  }, [over]);

  /** One pip a step: danced, on the floor now, still to come, or never reached. */
  const pips = Array.from({ length: steps }, (_, i) => {
    const verdict = results[i] ?? null;
    if (verdict) return { i, state: verdict, amount: verdict === 'right' ? LAST_DANCE_VALUE : -LAST_DANCE_VALUE };
    if (i === step && !over) return { i, state: 'now' as const, amount: 0 };
    if (ended) return { i, state: 'skipped' as const, amount: 0 };
    return { i, state: 'ahead' as const, amount: 0 };
  });

  const track = (size: 'large' | 'small') => (
    <ol className="dance-view__steps" data-step={step} data-steps={steps} data-size={size}>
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
  );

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
      <div className="dance-view__petals" aria-hidden="true">
        {Array.from({ length: PETALS }, (_, i) => (
          // The petals are placed and timed by :nth-child, so they carry no
          // index of their own: an attribute nothing reads is a hook that
          // looks live and is not.
          <span className="dance-view__petal" key={i} />
        ))}
      </div>

      {/* Once the music has stopped the header empties out, as the drawing
          has it: there is nothing left to award and the way off the floor is
          the big button at the foot, so only the name of the dance and Undo
          stay behind. */}
      <header className="question-view__header" data-over={over ? 'true' : 'false'}>
        {over ? (
          <p className="dance-view__over-where" id="dance-heading">
            The Last Dance · {holder.name} &amp; {partner.name}
          </p>
        ) : (
          <>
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
              {/* The value and the step sit on one line under the name, the
                  way the drawing has them; the heading itself is agent B's. */}
              <span className="dance-view__meta">
                <span className="question-view__value">{LAST_DANCE_VALUE}</span>
                <span className="dance-view__step-count">
                  · question {Math.min(step + 1, steps)} of {steps}
                </span>
              </span>
            </h2>
          </>
        )}
        <div className="question-view__actions">
          {over ? null : (
            <button
              type="button"
              className="dance-view__award"
              data-awarded={awarded ? 'true' : 'false'}
              aria-expanded={scoring}
              onClick={() => setScoring(true)}
            >
              ★ {awarded ? 'Change the step' : 'Award the step'}
            </button>
          )}
          <button
            type="button"
            className="dance-view__undo"
            data-undo="true"
            disabled={undoLabel === null}
            title={undoLabel ?? undefined}
            onClick={onUndo}
          >
            <span className="dance-view__undo-mark" aria-hidden="true">
              ↺
            </span>
            Undo
          </button>
        </div>
      </header>

      <div className="question-view__body">
        {over ? (
          <div className="dance-view__end" aria-live="polite">
            <div className="dance-view__end-art">
              {curio?.image ? (
                <img className="dance-view__end-image" src={mediaUrl(curio.image)} alt="" />
              ) : null}
            </div>
            {track('large')}
            <p className="dance-view__end-where">
              {ended
                ? `A misstep on question ${numberWord(step + 1)}`
                : `All ${numberWord(steps)} questions right`}
            </p>
            <h3 className="dance-view__end-title">{ended ? 'The music stops' : 'The final bow'}</h3>
            <p className="dance-view__end-text">
              {ended
                ? endedLine(results)
                : `${numberWordCapitalised(steps)} answers, ${numberWord(steps)} steps, not one misstep.`}
            </p>
            <div className="dance-view__end-teams">
              {[holder, partner].map((team) => (
                <div className="dance-view__end-team" key={team.id}>
                  <span className="dance-view__end-name">{team.name}</span>
                  <span className="dance-view__end-score">
                    <span className="dance-view__end-was">{formatScore(team.score - total)}</span>
                    <span className="dance-view__end-arrow" aria-hidden="true">
                      →
                    </span>
                    <span className="dance-view__end-now">{formatScore(team.score)}</span>
                  </span>
                  <span className="dance-view__end-total" data-negative={total < 0 ? 'true' : undefined}>
                    Dance total {withSign(total)}
                  </span>
                </div>
              ))}
            </div>
            <footer className="dance-view__end-foot">
              <span className="dance-view__end-note">
                Both teams keep {withSign(total)}. The music box is spent.
              </span>
              <button type="button" className="dance-view__end-back" onClick={onBack}>
                Back to the board →
              </button>
            </footer>
          </div>
        ) : (
          <>
            <div className="dance-view__floor">
              <div className="dance-view__box">
                {curio?.image ? (
                  <img className="dance-view__box-image" src={mediaUrl(curio.image)} alt={curio.name} />
                ) : null}
                <span className="dance-view__box-line">Four steps. One misstep ends the waltz.</span>
              </div>

              <div className="dance-view__clue">
                {track('large')}

                <div
                  className={
                    isGallery ? 'question-view__media question-view__media--gallery' : 'question-view__media'
                  }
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
                      <audio
                        key={audio.src}
                        controls
                        preload="none"
                        autoPlay={audio.autoplay ?? false}
                        src={mediaUrl(audio.src)}
                      />
                    </div>
                  ) : null}
                </div>

                {question.prompt ? <p className="question-view__prompt">{question.prompt}</p> : null}

                {question.match ? <MatchOptions match={question.match} block="question-view" /> : null}

                <div
                  className="question-view__answer"
                  data-revealed={revealed ? 'true' : 'false'}
                  aria-live="polite"
                >
                  <p className="question-view__answer-label">Answer</p>
                  {pairs.length > 0 ? <MatchPairs pairs={pairs} block="question-view" /> : null}
                  {question.answer.text ? (
                    <p className="question-view__answer-text">{question.answer.text}</p>
                  ) : null}
                  {question.answer.image ? (
                    <img
                      className="question-view__answer-image"
                      src={mediaUrl(question.answer.image.src)}
                      alt={question.answer.image.alt}
                    />
                  ) : null}
                </div>
              </div>
            </div>

            <footer className="dance-view__floor-foot">
              <span className="dance-view__floor-label">On the floor</span>
              {[holder, partner].map((team) => (
                <span className="dance-view__chip" key={team.id}>
                  {team.name}
                  <span className="dance-view__chip-score">{formatScore(team.score)}</span>
                </span>
              ))}
              <span className="dance-view__rule">
                Right: both +{LAST_DANCE_VALUE} and on · Wrong: both −{LAST_DANCE_VALUE} and the dance
                ends
              </span>
              {revealed ? null : (
                <button type="button" className="question-view__reveal-button" onClick={onReveal}>
                  Show answer
                </button>
              )}
            </footer>
          </>
        )}
      </div>

      {scoring && !over ? (
        <>
          <div className="dance-view__scrim" aria-hidden="true" onClick={() => setScoring(false)} />
          <div
            className="dance-view__scoring"
            role="dialog"
            aria-modal="true"
            aria-label="Award the step"
            data-awarded={awarded ? 'true' : 'false'}
            data-picked={picked ?? undefined}
          >
            <div className="dance-view__scoring-head">
              <h3 className="dance-view__scoring-title">How did they dance?</h3>
              <p className="dance-view__lead">
                Question {numberWord(step + 1)} of {numberWord(steps)} · {holder.name} &amp;{' '}
                {partner.name} share one result
              </p>
              {track('small')}
            </div>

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
                  <span className="dance-view__verdict-label">
                    {verdict.kind === 'right' ? '✓' : '✕'} {verdict.label}
                  </span>
                  <span className="dance-view__verdict-note">
                    Both teams {withSign(verdict.amount)} ·{' '}
                    {verdict.kind === 'right'
                      ? last
                        ? 'the final step'
                        : `on to question ${numberWord(step + 2)}`
                      : 'the dance ends'}
                  </span>
                </button>
              ))}
            </div>

            <div className="dance-view__preview" aria-live="polite">
              {[holder, partner].map((team) => (
                <span className="dance-view__delta" key={team.id} data-negative={chosen && chosen.amount < 0 ? 'true' : undefined}>
                  <span className="dance-view__delta-name">{team.name}</span>
                  <span className="dance-view__delta-scores">
                    <span className="dance-view__delta-was">{formatScore(team.score)}</span>
                    {chosen ? (
                      <>
                        <span className="dance-view__delta-arrow" aria-hidden="true">
                          →
                        </span>
                        <span className="dance-view__delta-now">
                          {formatScore(team.score + chosen.amount - (applied?.amount ?? 0))}
                        </span>
                      </>
                    ) : null}
                  </span>
                  <span className="dance-view__delta-move">
                    {chosen ? withSign(chosen.amount) : '—'}
                  </span>
                </span>
              ))}
            </div>

            <div className="dance-view__scoring-foot">
              <p className="dance-view__applied">
                {applied === null
                  ? 'Check once more: a wrong answer ends the dance and spends the music box.'
                  : `Awarded: ${withSign(applied.amount)} each. ${holder.name} ${formatScore(holder.score)} · ${partner.name} ${formatScore(partner.score)}.`}
              </p>
              <button type="button" className="dance-view__cancel" onClick={() => setScoring(false)}>
                Cancel
              </button>
              {awarded && !last ? (
                <button
                  type="button"
                  className="dance-view__next"
                  onClick={() => {
                    setScoring(false);
                    onNextStep();
                  }}
                >
                  On to question {step + 2} →
                </button>
              ) : null}
              <button
                type="button"
                className="dance-view__submit"
                disabled={picked === null || picked === current}
                onClick={() => {
                  if (picked === null) return;
                  const first = current === null;
                  onScore(picked);
                  // One press, one step: a right answer that has not been
                  // scored before moves the pair straight on, which is what
                  // the button says it will do. Changing a verdict stays put.
                  if (first && picked === 'right' && !last) onNextStep();
                  if (first) setScoring(false);
                }}
              >
                {current === null
                  ? picked === 'wrong'
                    ? '✓ Confirm · the dance ends'
                    : last
                      ? '✓ Confirm · the final step'
                      : `✓ Confirm · on to question ${numberWord(step + 2)}`
                  : 'Change the step'}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
