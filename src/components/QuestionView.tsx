/**
 * The fullscreen question overlay. Media visibility is driven entirely by
 * data-type on the root element, exactly as in the mockup — this component
 * renders what exists and lets the theme decide what shows.
 */
import { LONG_PROMPT_CHARS } from '../engine';
import type { Category, QuestionData } from '../engine';
import { mediaUrl } from './paths';

interface QuestionViewProps {
  category: Category;
  question: QuestionData;
  revealed: boolean;
  awarded: boolean;
  onBack: () => void;
  onDone: () => void;
  onReveal: () => void;
  onAward: () => void;
}

export function QuestionView({
  category,
  question,
  revealed,
  awarded,
  onBack,
  onDone,
  onReveal,
  onAward,
}: QuestionViewProps) {
  const images = question.media?.images ?? [];
  const audio = question.media?.audio;
  const isGallery = images.length > 1;

  return (
    <section
      className="question-view"
      data-type={question.type}
      data-prompt-length={(question.prompt?.length ?? 0) > LONG_PROMPT_CHARS ? 'long' : 'short'}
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
            className="question-view__award-button"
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
        <div className={isGallery ? 'question-view__media question-view__media--gallery' : 'question-view__media'}>
          {images.map((image, i) => (
            <figure className="question-view__image" key={`${image.src}-${i}`}>
              <img className="question-view__image-frame" src={mediaUrl(image.src)} alt={image.alt} />
              <span className="question-view__image-number" aria-hidden="true">
                {i + 1}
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

        <div className="question-view__answer" data-revealed={revealed ? 'true' : 'false'} aria-live="polite">
          <button type="button" className="question-view__reveal-button" onClick={onReveal}>
            Show answer
          </button>
          <p className="question-view__answer-label">Answer</p>
          <p className="question-view__answer-text">{question.answer.text}</p>
          {question.answer.image ? (
            <img
              className="question-view__answer-image"
              src={mediaUrl(question.answer.image.src)}
              alt={question.answer.image.alt}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
