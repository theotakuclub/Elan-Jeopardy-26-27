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
 * This file draws the table itself — the felt, the header, the step bar and
 * Undo — and the one step that has no panel of its own: the clue. The other
 * five steps are panels handed in as children, and each carries its own head
 * and its own footer, so the line of copy that counts the bets lives in the
 * component that holds the bets. The theme gives every one of those heads and
 * footers the same geometry, so the host sees one unchanging chrome.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { DESSERT_STAGES, dessertStageIndex, formatScore } from '../engine';
import type { DessertStage, FinalQuestionData } from '../engine';
import { RiffleDeck } from './RiffleDeck';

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
  /** Every standing team's bet added up: what is on the table. */
  pot: number;
  /** The jester's Offer, shown at the "offer" step. */
  offer: ReactNode;
  /** The sealed list, shown at the "jester" step. */
  jester: ReactNode;
  /** The counts sheet, shown at the "counts" step. */
  counts: ReactNode;
  /** The reveal, the settlement and the winner, shown at the "results" step. */
  results: ReactNode;
  /** What Undo would take back, or null when there is nothing to take back. */
  undoLabel: string | null;
  /**
   * Shuffle and deal the three prompts. False when the host arrived at the
   * clue backwards — by Undo, or by the step bar — in which case the cards
   * are simply already on the table.
   */
  animate: boolean;
  onBack: () => void;
  onReveal: () => void;
  onShowJester: () => void;
  onStepBack: (step: DessertStage) => void;
  onUndo: () => void;
}

export function FinalView({
  final,
  stage,
  revealed,
  pot,
  offer,
  jester,
  counts,
  results,
  undoLabel,
  animate,
  onBack,
  onReveal,
  onShowJester,
  onStepBack,
  onUndo,
}: FinalViewProps) {
  const here = dessertStageIndex(stage);

  // The deal plays once, on arriving at the clue. Skip puts the three cards
  // down at once; so does coming back to a clue that has already been read.
  const [skipped, setSkipped] = useState(false);
  const dealing = stage === 'clue' && animate && !skipped;

  // Only two steps are drawn by this file; the other four hand in a panel
  // that carries its own head, so a heading here would be said twice.
  const ownHeading = stage === 'wager' || stage === 'clue';

  return (
    <section
      className="final-view"
      data-look="felt"
      data-stage={stage}
      // Only the clue deals, so only the clue says whether it is dealing.
      // The jester's hand is inside this view and says it for itself.
      data-deal={stage === 'clue' ? (dealing ? 'running' : 'done') : undefined}
      data-revealed={revealed ? 'true' : 'false'}
      role="dialog"
      aria-modal="true"
      aria-label={`Dessert · ${final.category}`}
    >
      <span className="final-view__edge" aria-hidden="true" />

      <header className="final-view__header">
        <div className="final-view__exits">
          <button
            type="button"
            className="final-view__close"
            aria-label="Back to the board without marking Dessert played"
            onClick={onBack}
          >
            ← Board
          </button>
        </div>

        <ol className="final-view__steps" data-step={stage}>
          {DESSERT_STAGES.map((step, i) => {
            const state = i < here ? 'done' : i === here ? 'now' : 'ahead';
            return (
              <li className="final-view__step" key={step} data-state={state} data-seat={i + 1}>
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
            // undoableLabel() returns a whole sentence; the chip reads one word.
            title={undoLabel ?? undefined}
            onClick={onUndo}
          >
            Undo
          </button>
        </div>
      </header>

      {ownHeading ? (
        <div className="final-view__heading">
          <span className="final-view__label">Dessert · the jester&rsquo;s table</span>
          <h2 className="final-view__title">
            {stage === 'wager' ? 'Place your bets' : final.category}
          </h2>
          {stage === 'clue' ? <p className="final-view__lead">{final.prompt}</p> : null}
        </div>
      ) : null}

      <div className="final-view__body">
        <p className="final-view__wager-notice">
          Every bet goes in first, in secret — the prompts stay hidden until they are all in.
        </p>

        {stage === 'offer' ? offer : null}
        {stage === 'jester' ? jester : null}
        {stage === 'counts' ? counts : null}
        {stage === 'results' ? results : null}

        {stage === 'clue' ? (
          <div className="final-view__table">
            <ol className="final-view__prompts" data-count={final.prompts.length}>
              {/* The deck the three prompts come off, where card B lands. */}
              <RiffleDeck size="half" />
              {final.prompts.map((text, i) => (
                <li
                  className="final-view__prompt-card"
                  key={`${text}-${i}`}
                  data-seat={i + 1}
                >
                  {/* The card travels, the span inside it turns over, and
                      everything printed on the card is inside the face, so
                      it turns with it. */}
                  <span className="final-view__prompt-turn">
                    <span
                      className="final-view__prompt-face"
                      data-face="back"
                      aria-hidden="true"
                    />
                    <span
                      className="final-view__prompt-face"
                      data-face="front"
                      data-card={PROMPT_LABELS[i] ?? i + 1}
                    >
                      <span className="final-view__prompt-letter" aria-hidden="true">
                        {PROMPT_LABELS[i] ?? i + 1}
                      </span>
                      <span className="final-view__prompt-pip" aria-hidden="true" />
                      <span className="final-view__prompt-label">
                        Prompt {PROMPT_LABELS[i] ?? i + 1}
                      </span>
                      <span className="final-view__prompt-text">{text}</span>
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="final-view__pot">
              <span className="final-view__pot-chips" aria-hidden="true" />
              <span className="final-view__pot-label">The pot</span>
              <span className="final-view__pot-amount">{formatScore(pot)}</span>
            </p>
          </div>
        ) : null}

        {stage === 'clue' ? (
          <button type="button" className="riffle-skip" onClick={() => setSkipped(true)}>
            Skip &rsaquo;
          </button>
        ) : null}
      </div>

      {stage === 'clue' ? (
        <footer className="final-view__footer">
          <div className="final-view__note">
            <ul className="final-view__rules">
              <li className="final-view__rule">Romaji or English both count</li>
              <li className="final-view__rule">Sequels count once</li>
              <li className="final-view__rule">
                Each anime on the jester&rsquo;s sealed list: &minus;1
              </li>
            </ul>
            <div
              className="final-view__answer"
              data-revealed={revealed ? 'true' : 'false'}
              aria-live="polite"
            >
              <button type="button" className="final-view__reveal-button" onClick={onReveal}>
                Scoring rule
              </button>
              <p className="final-view__answer-label">How the lists are checked</p>
              {final.answer.text ? (
                <p className="final-view__answer-text">{final.answer.text}</p>
              ) : null}
            </div>
          </div>

          <button type="button" className="final-view__advance" onClick={onShowJester}>
            Time is up · the jester&rsquo;s hand →
          </button>
        </footer>
      ) : null}
    </section>
  );
}
