/**
 * The Dessert overlay: six steps at the jester's table.
 *
 *   bets → the Offer → the clue → the jester's hand → the counts → the reveal
 *
 * The step bar across the top says where the host is and can take them back
 * to a step already walked; forward is each step's own button, so a step is
 * never skipped. `data-stage` carries the step, so the theme can dress each
 * one without the component knowing anything about how it looks.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import type { ReactNode } from 'react';
import { DESSERT_STAGES, dessertStageIndex } from '../engine';
import type { DessertStage, FinalQuestionData } from '../engine';

/** What the step bar calls each step. */
const STEP_LABELS: Record<DessertStage, string> = {
  wager: 'Bets',
  offer: 'The Offer',
  clue: 'The clue',
  jester: "Jester's hand",
  counts: 'Counts',
  results: 'Reveal',
};

/** The card each prompt is dealt on. */
const PROMPT_LABELS = ['A', 'B', 'C', 'D', 'E'];

interface FinalViewProps {
  final: FinalQuestionData;
  stage: DessertStage;
  revealed: boolean;
  awarded: boolean;
  /** Every team's bet added up: what is on the table. */
  pot: number;
  /** The jester's Offer, shown at the "offer" step. */
  offer: ReactNode;
  /** The sealed list, shown at the "jester" step. */
  jester: ReactNode;
  /** The counts sheet, shown at the "counts" step. */
  counts: ReactNode;
  /** The reveal and settlement, shown at the "results" step. */
  results: ReactNode;
  /** Is there enough entered for Apply to mean anything? */
  canApply: boolean;
  /** What Undo would take back, or null when there is nothing to take back. */
  undoLabel: string | null;
  onBack: () => void;
  onDone: () => void;
  onReveal: () => void;
  onApply: () => void;
  onEnterWagers: () => void;
  onShowJester: () => void;
  onShowCounts: () => void;
  onStepBack: (step: DessertStage) => void;
  onUndo: () => void;
}

export function FinalView({
  final,
  stage,
  revealed,
  awarded,
  pot,
  offer,
  jester,
  counts,
  results,
  canApply,
  undoLabel,
  onBack,
  onDone,
  onReveal,
  onApply,
  onEnterWagers,
  onShowJester,
  onShowCounts,
  onStepBack,
  onUndo,
}: FinalViewProps) {
  const here = dessertStageIndex(stage);

  return (
    <section
      className="final-view"
      data-look="felt"
      data-stage={stage}
      data-revealed={revealed ? 'true' : 'false'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="final-heading"
    >
      <header className="final-view__header">
        <button
          type="button"
          className="final-view__close"
          aria-label="Back to board without marking Dessert done"
          onClick={onBack}
        >
          ← Board
        </button>

        <ol className="final-view__steps" data-step={stage}>
          {DESSERT_STAGES.map((step, i) => {
            const state = i < here ? 'done' : i === here ? 'now' : 'ahead';
            return (
              <li className="final-view__step" key={step} data-state={state}>
                <button
                  type="button"
                  className="final-view__step-button"
                  // Backwards only: a step ahead is reached by walking to it.
                  disabled={state !== 'done'}
                  aria-current={state === 'now' ? 'step' : undefined}
                  onClick={() => onStepBack(step)}
                >
                  {STEP_LABELS[step]}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="final-view__actions">
          <button
            type="button"
            className="final-view__undo"
            data-undo="true"
            disabled={undoLabel === null}
            title={undoLabel ?? undefined}
            onClick={onUndo}
          >
            {undoLabel === null ? 'Undo' : `Undo: ${undoLabel}`}
          </button>
        </div>
      </header>

      <div className="final-view__body">
        <h2 className="final-view__heading" id="final-heading">
          <span className="final-view__label">Dessert · {final.category}</span>
          <span className="final-view__category">{final.prompt}</span>
        </h2>

        <p className="final-view__wager-notice">
          Every bet goes in first, in secret. Press “Enter bets” to type them — the prompts stay
          hidden until they are all in.
        </p>

        {stage === 'offer' ? offer : null}
        {stage === 'jester' ? jester : null}
        {stage === 'counts' ? counts : null}
        {stage === 'results' ? results : null}

        {stage === 'clue' ? (
          <>
            <ol className="final-view__prompts" data-count={final.prompts.length}>
              {final.prompts.map((text, i) => (
                <li className="final-view__prompt-card" key={`${text}-${i}`} data-card={PROMPT_LABELS[i] ?? i + 1}>
                  <span className="final-view__prompt-letter" aria-hidden="true">
                    {PROMPT_LABELS[i] ?? i + 1}
                  </span>
                  <span className="final-view__prompt-label">Prompt {PROMPT_LABELS[i] ?? i + 1}</span>
                  <span className="final-view__prompt-text">{text}</span>
                </li>
              ))}
            </ol>
            <p className="final-view__pot">
              <span className="final-view__pot-label">The pot</span>
              <span className="final-view__pot-amount">{pot.toLocaleString('en-US')}</span>
            </p>
            <ul className="final-view__rules">
              <li className="final-view__rule">Romaji or English both count</li>
              <li className="final-view__rule">Sequels count once</li>
              <li className="final-view__rule">Each anime on the jester&rsquo;s sealed list: &minus;1</li>
            </ul>
          </>
        ) : null}

        <div className="final-view__answer" data-revealed={revealed ? 'true' : 'false'} aria-live="polite">
          <button type="button" className="final-view__reveal-button" onClick={onReveal}>
            Show the scoring rule
          </button>
          <p className="final-view__answer-label">How the lists are checked</p>
          {final.answer.text ? <p className="final-view__answer-text">{final.answer.text}</p> : null}
        </div>
      </div>

      <footer className="final-view__footer">
        <button type="button" className="final-view__wager-button" aria-haspopup="dialog" onClick={onEnterWagers}>
          {stage === 'wager' ? 'Enter bets' : 'Edit bets'}
        </button>

        {stage === 'clue' ? (
          <button type="button" className="final-view__advance" onClick={onShowJester}>
            Time is up · the jester&rsquo;s hand →
          </button>
        ) : null}
        {stage === 'jester' ? (
          <button type="button" className="final-view__advance" onClick={onShowCounts}>
            Count the anime →
          </button>
        ) : null}
        {stage === 'counts' || stage === 'results' ? (
          <button
            type="button"
            className="final-view__award-button"
            data-awarded={awarded ? 'true' : 'false'}
            disabled={!canApply}
            onClick={onApply}
          >
            {awarded ? 'Settled' : 'Settle the table'}
          </button>
        ) : null}

        <button type="button" className="final-view__done" onClick={onDone}>
          Home
        </button>
      </footer>
    </section>
  );
}
