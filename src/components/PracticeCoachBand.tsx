/**
 * The band that coaches over a practice question.
 *
 * It says three things: that this is practice and nothing counts, what kind
 * of question is on screen, and — in one line — either what this kind asks
 * or how it is scored, depending on whether the answer is up yet.
 *
 * The lines are the question's own `coach` pair, written in tutorial.json.
 * The labels either side of them are not: "How it is scored" and "Every
 * question starts here" describe the practice's own three stages, and a
 * data file that disagreed with which stage was showing would be worse than
 * no band at all.
 */
import { practiceKindName } from '../engine';
import type { QuestionData, TutorialQuestionData } from '../engine';

/** Which of the three stages of a practice tile the band is speaking at. */
export type CoachStage = 'deal' | 'clue' | 'answer';

/** The Deal is the same lesson for every tile, so it is written here. */
const DEAL_LABEL = 'Every question starts here';
const DEAL_TEXT =
  'Only the category and value show. Sign now to double whatever this question gives you.';

/** Once the answer is up, every tile is teaching the same thing: the sums. */
const ANSWER_LABEL = 'How it is scored';

interface PracticeCoachBandProps {
  question: QuestionData;
  stage: CoachStage;
}

export function PracticeCoachBand({ question, stage }: PracticeCoachBandProps) {
  const coach = (question as TutorialQuestionData).coach;

  const label =
    stage === 'deal' ? DEAL_LABEL : stage === 'answer' ? ANSWER_LABEL : practiceKindName(question);
  const text =
    stage === 'deal' ? DEAL_TEXT : stage === 'answer' ? coach?.answer : coach?.question;

  // A question with nothing to explain still gets its stamp and its kind:
  // the band is what tells the room this is practice.
  return (
    <div className="coach" role="note" aria-label="How this works" data-coach-stage={stage}>
      <span className="coach__stamp">Practice</span>
      <span className="coach__label">{label}</span>
      <span className="coach__divider" aria-hidden="true" />
      {text ? <span className="coach__text">{text}</span> : null}
    </div>
  );
}
