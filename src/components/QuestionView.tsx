/**
 * The fullscreen question overlay. Media visibility is driven entirely by
 * data-type on the root element, exactly as in the mockup — this component
 * renders what exists and lets the theme decide what shows.
 */
import { LONG_PROMPT_CHARS, numericLabel, resolvePairs } from '../engine';
import type { Category, QuestionData, Team } from '../engine';
import { MatchOptions } from './MatchOptions';
import { SigningPanel } from './SigningPanel';
import { MatchPairs } from './MatchPairs';
import { mediaUrl } from './paths';

interface QuestionViewProps {
  category: Category;
  question: QuestionData;
  /** "signing" hides the clue while contracts are taken; "clue" shows it. */
  stage: 'signing' | 'clue';
  /** Is Saturn bound to this question? */
  saturnBound: boolean;
  revealed: boolean;
  awarded: boolean;
  /** Teams and contract counts, for the signing stage. */
  teams: Team[];
  signed: readonly string[];
  contractsLeft: Readonly<Record<string, number>>;
  onBack: () => void;
  onDone: () => void;
  onReveal: () => void;
  onAward: () => void;
  onToggleSignature: (teamId: string) => void;
  onShowClue: () => void;
  onEditSigning: () => void;
}

export function QuestionView({
  category,
  question,
  stage,
  saturnBound,
  revealed,
  awarded,
  teams,
  signed,
  contractsLeft,
  onBack,
  onDone,
  onReveal,
  onAward,
  onToggleSignature,
  onShowClue,
  onEditSigning,
}: QuestionViewProps) {
  const images = question.media?.images ?? [];
  const pairs = resolvePairs(question);
  const audio = question.media?.audio;
  const isGallery = images.length > 1;

  return (
    <section
      className="question-view"
      data-look={stage === 'signing' ? 'hell' : undefined}
      data-type={question.type}
      data-stage={stage}
      data-saturn={saturnBound ? 'true' : undefined}
      data-prompt-length={(question.prompt?.length ?? 0) > LONG_PROMPT_CHARS ? 'long' : 'short'}
      data-revealed={revealed ? 'true' : 'false'}
      data-answer={pairs.length > 0 ? 'pairs' : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-heading"
    >
      <header className="question-view__header">
        <button
          type="button"
          className="question-view__close"
          aria-label="Back to board without marking this question used"
          onClick={onBack}
        >
          ← Back
        </button>
        <h2 className="question-view__heading" id="question-heading">
          <span className="question-view__category">{category.name}</span>
          <span className="question-view__value">{question.value}</span>
        </h2>
        <div className="question-view__actions">
          <button
            type="button"
            className="question-view__edit-signing"
            hidden={stage === 'signing'}
            onClick={onEditSigning}
          >
            Edit signing
          </button>
          <button
            type="button"
            className="question-view__award-button"
            hidden={stage === 'signing'}
            data-awarded={awarded ? 'true' : 'false'}
            aria-haspopup="dialog"
            onClick={onAward}
          >
            {awarded ? 'Points submitted' : 'Award points'}
          </button>
          <button type="button" className="question-view__done" onClick={onDone}>
            Home
          </button>
        </div>
      </header>

      <div className="question-view__body">
        {stage === 'signing' ? (
          <SigningPanel
            teams={teams}
            signed={signed}
            left={contractsLeft}
            value={question.value}
            onToggle={onToggleSignature}
            onShowClue={onShowClue}
          />
        ) : (
        <>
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
              {/* key: remount on a new clip so the player never keeps the old one */}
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
        </>
        )}
      </div>
    </section>
  );
}
