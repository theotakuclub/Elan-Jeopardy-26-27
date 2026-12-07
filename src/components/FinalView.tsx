/**
 * The Final Jeopardy overlay. Same pattern as a question, with two differences:
 *   - a wager stage: data-stage="wager" keeps the clue hidden until the host
 *     has entered every team's wager (see base.css);
 *   - scoring is settled by picking the single winning team, not by typing an
 *     amount per team. See FinalResultPanel.
 */
import { LONG_PROMPT_CHARS, resolvePairs } from '../engine';
import type { FinalQuestionData } from '../engine';
import { MatchOptions } from './MatchOptions';
import { MatchPairs } from './MatchPairs';

interface FinalViewProps {
  final: FinalQuestionData;
  stage: 'wager' | 'clue';
  revealed: boolean;
  awarded: boolean;
  onBack: () => void;
  onDone: () => void;
  onReveal: () => void;
  onPickWinner: () => void;
  onEnterWagers: () => void;
}

export function FinalView({
  final,
  stage,
  revealed,
  awarded,
  onBack,
  onDone,
  onReveal,
  onPickWinner,
  onEnterWagers,
}: FinalViewProps) {
  const pairs = resolvePairs(final);
  return (
    <section
      className="final-view"
      data-stage={stage}
      data-prompt-length={(final.prompt?.length ?? 0) > LONG_PROMPT_CHARS ? 'long' : 'short'}
      data-revealed={revealed ? 'true' : 'false'}
      data-answer={pairs.length > 0 ? 'pairs' : undefined}
      role="dialog"
      aria-modal="true"
      aria-labelledby="final-heading"
    >
      <header className="final-view__header">
        <button
          type="button"
          className="final-view__close"
          aria-label="Back to board without marking Final Jeopardy done"
          onClick={onBack}
        >
          ← Back
        </button>
        <h2 className="final-view__heading" id="final-heading">
          <span className="final-view__label">Final Jeopardy</span>
          <span className="final-view__category">{final.category}</span>
        </h2>
        <div className="final-view__actions">
          <button type="button" className="final-view__wager-button" aria-haspopup="dialog" onClick={onEnterWagers}>
            {stage === 'wager' ? 'Enter wagers' : 'Edit wagers'}
          </button>
          <button
            type="button"
            className="final-view__award-button"
            data-awarded={awarded ? 'true' : 'false'}
            aria-haspopup="dialog"
            disabled={stage === 'wager'}
            onClick={onPickWinner}
          >
            {awarded ? 'Winner applied' : 'Pick winner'}
          </button>
          <button type="button" className="final-view__done" onClick={onDone}>
            Home
          </button>
        </div>
      </header>

      <div className="final-view__body">
        <p className="final-view__wager-notice">
          Collect every team’s wager first. Press “Enter wagers” to type them in — the clue stays hidden until you do.
        </p>
        <p className="final-view__prompt">{final.prompt}</p>
        {final.match ? <MatchOptions match={final.match} block="final-view" /> : null}
        <div className="final-view__answer" data-revealed={revealed ? 'true' : 'false'} aria-live="polite">
          <button type="button" className="final-view__reveal-button" onClick={onReveal}>
            Show answer
          </button>
          <p className="final-view__answer-label">Answer</p>
          {pairs.length > 0 ? <MatchPairs pairs={pairs} block="final-view" /> : null}
          {final.answer.text ? <p className="final-view__answer-text">{final.answer.text}</p> : null}
        </div>
      </div>
    </section>
  );
}
