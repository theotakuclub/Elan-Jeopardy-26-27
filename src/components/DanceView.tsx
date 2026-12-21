/**
 * The Last Dance: one question, two teams, off the board.
 *
 * It looks like a question overlay and behaves like one, with two differences
 * that matter: there is no signing stage (contracts have no place here), and
 * the pair is scored as a pair — right, wrong, or nothing at all.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useEffect, useState } from 'react';
import { LAST_DANCE_VALUE, LONG_PROMPT_CHARS, formatScore, numericLabel, resolvePairs } from '../engine';
import type { QuestionData, Team } from '../engine';
import { MatchOptions } from './MatchOptions';
import { MatchPairs } from './MatchPairs';
import { mediaUrl } from './paths';

interface DanceViewProps {
  question: QuestionData;
  holder: Team;
  partner: Team;
  revealed: boolean;
  awarded: boolean;
  /** What this dance has already been scored as, if it has. */
  current: DanceVerdict | null;
  onBack: () => void;
  onReveal: () => void;
  onScore: (verdict: DanceVerdict) => void;
}

export type DanceVerdict = 'right' | 'wrong' | 'none';

const VERDICTS: ReadonlyArray<{ kind: DanceVerdict; label: string; amount: number }> = [
  { kind: 'right', label: 'Both right', amount: LAST_DANCE_VALUE },
  { kind: 'wrong', label: 'Both wrong', amount: -LAST_DANCE_VALUE },
  { kind: 'none', label: 'No answer', amount: 0 },
];

function withSign(amount: number): string {
  return amount > 0 ? `+${amount}` : String(amount);
}

export function DanceView({
  question,
  holder,
  partner,
  revealed,
  awarded,
  current,
  onBack,
  onReveal,
  onScore,
}: DanceViewProps) {
  /**
   * Nothing moves until Submit, exactly as on every other sheet in the game.
   * A dance is 1000 points swinging across two teams at once, so it is the
   * last place to let a stray click land unannounced.
   */
  const [picked, setPicked] = useState<DanceVerdict | null>(current);

  // If the host scores it again, the sheet reopens on what was decided.
  useEffect(() => {
    setPicked(current);
  }, [current]);

  const chosen = VERDICTS.find((v) => v.kind === picked) ?? null;
  const applied = VERDICTS.find((v) => v.kind === current) ?? null;
  const images = question.media?.images ?? [];
  const pairs = resolvePairs(question);
  const audio = question.media?.audio;
  const isGallery = images.length > 1;

  return (
    <section
      className="question-view dance-view"
      data-dance="true"
      data-type={question.type}
      data-stage="clue"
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
        </h2>
        <div className="question-view__actions">
          <span className="dance-view__pair">
            {holder.name} &amp; {partner.name}
          </span>
        </div>
      </header>

      <div className="question-view__body">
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
            They rise together or fall together: {LAST_DANCE_VALUE} each way.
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
                {verdict.label}
                {verdict.amount !== 0 ? ` · ${withSign(verdict.amount)} each` : ''}
              </button>
            ))}
          </div>

          <p className="dance-view__preview" aria-live="polite">
            {chosen === null ? (
              'Nothing is scored yet.'
            ) : chosen.amount === 0 ? (
              <>No points change for {holder.name} or {partner.name}.</>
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
            {awarded ? 'Change the result' : 'Submit the dance'}
          </button>

          <p className="dance-view__applied" aria-live="polite">
            {applied === null
              ? 'Nothing changes until you submit.'
              : applied.amount === 0
                ? `Submitted: no answer, so no points changed. ${holder.name} ${formatScore(holder.score)} · ${partner.name} ${formatScore(partner.score)}.`
                : `Submitted: ${withSign(applied.amount)} each. ${holder.name} ${formatScore(holder.score)} · ${partner.name} ${formatScore(partner.score)}.`}
          </p>
        </div>
      </div>
    </section>
  );
}
