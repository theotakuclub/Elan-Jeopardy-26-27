/**
 * The fullscreen question overlay. Media visibility is driven entirely by
 * data-type on the root element, exactly as in the mockup — this component
 * renders what exists and lets the theme decide what shows.
 *
 * Three layouts, named by data-layout, because the design draws three:
 *   stack   a caption over a big picture, or a card of text on its own
 *   beside  one picture on the left, the instruction (and the answer) right
 *   audio   the gramophone on the left, the clue and its transport right
 * The component only reports which one the clue calls for; the theme does
 * the placing.
 */
import type { ReactNode } from 'react';
import { LONG_PROMPT_CHARS, resolvePairs } from '../engine';
import type { Category, QuestionData, Team } from '../engine';
import { Gallery } from './Gallery';
import { Gramophone } from './Gramophone';
import { MatchOptions } from './MatchOptions';
import { SigningPanel } from './SigningPanel';
import { MatchPairs } from './MatchPairs';
import { mediaUrl } from './paths';

/**
 * Over this many characters, a one-picture clue reads as an instruction
 * rather than a caption, and the design stands it beside the picture instead
 * of over it. A layout fact about the clue, not a rule about the game.
 */
const BESIDE_PROMPT_CHARS = 64;

/**
 * A trailing parenthetical: "(Season 4)", "(Hōrai lotus pond)". The design
 * sets one in smaller, lighter type beside the name it qualifies.
 */
const ANSWER_ASIDE = /^(.*\S)\s*(\([^()]*\))$/;

/**
 * An answer the data writes as a list — six characters, twelve bullets, seven
 * host cities — rather than one name with a note hanging off it. Both are
 * written with middle dots, so the count is what tells them apart: two parts
 * are a name and its explanation, three or more are a list.
 */
const ANSWER_LIST_MIN = 3;

/**
 * Unless the question pays per item. A question scored by a tally — 100 for
 * each anime a team names, 100 for each bullet — has no headline answer: the
 * host reads its parts as a checklist to score it, and two of them are two
 * equals, not a name with a note hanging off it.
 */
const ANSWER_LIST_MIN_COUNTED = 2;

/**
 * Past this many characters a list item is a sentence rather than a name,
 * and the theme gives the list wider columns. A layout fact about the words,
 * like BESIDE_PROMPT_CHARS above it.
 */
const ANSWER_ITEM_CHARS = 28;

/**
 * How the design composes an answer: the name in display type, then whatever
 * the data hangs off it in quieter words — a parenthetical, and anything
 * after a middle dot ("Galarian Stunfisk · Mimicry: it changes its type…").
 * Past two parts that reading breaks down, and the answer is set as a list
 * of equals instead; the first of twelve bullets is not the answer.
 *
 * This only SPLITS the string the data already carries; it never rewrites a
 * word of it, and a plain answer comes back as a title and nothing else.
 */
type AnswerShape =
  | { kind: 'name'; title: string; aside: string | null; detail: string | null }
  | { kind: 'list'; items: string[] };

function answerParts(text: string, listMin: number = ANSWER_LIST_MIN): AnswerShape {
  const parts = text
    .split(' · ')
    .map((part) => part.trim())
    .filter((part) => part !== '');
  if (parts.length >= listMin) return { kind: 'list', items: parts };
  const cut = text.indexOf(' · ');
  const head = cut === -1 ? text : text.slice(0, cut);
  const detail = cut === -1 ? null : text.slice(cut + 3).trim() || null;
  const match = ANSWER_ASIDE.exec(head.trim());
  if (match) return { kind: 'name', title: match[1], aside: match[2], detail };
  return { kind: 'name', title: head.trim(), aside: null, detail };
}

interface QuestionViewProps {
  category: Category;
  question: QuestionData;
  /** "signing" hides the clue while contracts are taken; "clue" shows it. */
  stage: 'signing' | 'clue';
  /**
   * The board is burning open onto this screen right now. The theme cuts the
   * whole overlay to a circle while it is true; nothing else reads it.
   */
  entering?: boolean;
  /** Is Saturn bound to this question? */
  saturnBound: boolean;
  /** The team Saturn feeds, when it is bound here. Named on the Deal and in the footer. */
  saturnTeam?: Team | null;
  /** Take Saturn back off this question, while nothing has been scored. */
  onUnbindSaturn?: (() => void) | undefined;
  /** Bind Saturn to this question. Absent unless it is held and unspent. */
  onBindSaturn?: (() => void) | undefined;
  /** Who holds Saturn, for the bind button to name. */
  saturnHolder?: Team | null;
  /** Goya's painting, as `curios.json` names it. Content, not theme. */
  saturnImage?: string | null;
  revealed: boolean;
  awarded: boolean;
  /** Teams and contract counts, for the signing stage. */
  teams: Team[];
  signed: readonly string[];
  contractsLeft: Readonly<Record<string, number>>;
  onBack: () => void;
  onDone: () => void;
  onReveal: () => void;
  /** Put the answer away again. Without it the footer button cannot hide. */
  onHide?: (() => void) | undefined;
  onAward: () => void;
  onToggleSignature: (teamId: string) => void;
  onShowClue: () => void;
  onEditSigning: () => void;
  /**
   * A band between the header and the content. The practice round puts its
   * coach there; the Banquet puts nothing there at all. A slot, so this
   * component never has to know what practice is.
   */
  banner?: ReactNode;
  /**
   * One more control at the right-hand end of the footer, beside Show
   * answer. The practice's "Done · next tile" lives here.
   */
  footerAction?: ReactNode;
  /** The four rules the practice Deal explains, down the left of the signing stage. */
  dealRules?: ReactNode;
  /** Draw the Deal calmly: no fire, no embers. The practice does. */
  calm?: boolean;
}

export function QuestionView({
  category,
  question,
  stage,
  entering = false,
  saturnBound,
  saturnTeam,
  onUnbindSaturn,
  onBindSaturn,
  saturnHolder,
  saturnImage,
  revealed,
  awarded,
  teams,
  signed,
  contractsLeft,
  onBack,
  onDone,
  onReveal,
  onHide,
  onAward,
  onToggleSignature,
  onShowClue,
  onEditSigning,
  banner,
  footerAction,
  dealRules,
  calm = false,
}: QuestionViewProps) {
  const clueImages = question.media?.images ?? [];
  /**
   * A picture that answers a picture — the filled-in map under the blank one
   * — belongs in the frame the clue was in, at the size the room could read
   * the clue at, not shrunk into the answer plaque beneath it. So when a
   * one-picture clue has a picture for an answer, the reveal swaps them in
   * place; hiding the answer puts the clue back.
   */
  const answerInFrame = revealed && question.answer.image != null && clueImages.length === 1;
  const images = answerInFrame && question.answer.image ? [question.answer.image] : clueImages;
  const answer = question.answer.text
    ? answerParts(
        question.answer.text,
        question.answer.count ? ANSWER_LIST_MIN_COUNTED : ANSWER_LIST_MIN,
      )
    : null;
  const pairs = resolvePairs(question);
  const audio = question.media?.audio;
  const promptLength = question.prompt?.length ?? 0;

  const layout =
    audio && images.length === 0
      ? 'audio'
      : images.length === 1 && !question.match && promptLength > BESIDE_PROMPT_CHARS
        ? 'beside'
        : 'stack';

  // The clue is written as paragraphs separated by a blank line; the design
  // sets the last one — the question itself — heavier than the setup.
  const paragraphs = (question.prompt ?? '').split(/\n{2,}/).filter((p) => p.trim() !== '');

  const signedTeams = teams.filter((team) => signed.includes(team.id));

  return (
    <section
      /**
       * A fresh element per stage. The Deal carries the hell look and the
       * clue does not, and a browser that is asked to drop `data-look` from
       * an element it has already painted can keep the old palette on the
       * parts of the header that did not themselves change. Remounting is
       * both the cure and the truth: the Deal and the clue are two screens.
       */
      key={stage}
      className="question-view"
      data-look={stage === 'signing' ? 'hell' : undefined}
      data-type={question.type}
      data-stage={stage}
      data-entering={entering ? 'true' : undefined}
      data-layout={layout}
      data-saturn={saturnBound ? 'true' : undefined}
      data-prompt-length={promptLength > LONG_PROMPT_CHARS ? 'long' : 'short'}
      data-revealed={revealed ? 'true' : 'false'}
      data-answer={pairs.length > 0 ? 'pairs' : undefined}
      data-practice={banner ? 'true' : undefined}
      data-calm={calm ? 'true' : undefined}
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

      {banner}

      <div className="question-view__body">
        {stage === 'signing' ? (
          <SigningPanel
            rules={dealRules}
            calm={calm}
            teams={teams}
            signed={signed}
            left={contractsLeft}
            value={question.value}
            saturnTeam={saturnBound ? (saturnTeam ?? null) : null}
            onUnbindSaturn={onUnbindSaturn}
            onBindSaturn={onBindSaturn}
            saturnHolder={saturnHolder ?? null}
            saturnImage={saturnImage ?? null}
            onToggle={onToggleSignature}
            onShowClue={onShowClue}
          />
        ) : (
        <>
        <Gallery
          images={images}
          layout={question.imageLayout}
          role={question.imageRole}
          fit={question.imageFit}
        >
          {audio ? (
            <div className="question-view__audio">
              <Gramophone src={audio.src} autoplay={audio.autoplay} />
            </div>
          ) : null}
        </Gallery>

        {paragraphs.length > 0 ? (
          <div className="question-view__prompt">
            {paragraphs.map((text, i) => (
              <p
                className="question-view__prompt-line"
                key={i}
                data-role={i === paragraphs.length - 1 && paragraphs.length > 1 ? 'ask' : 'setup'}
              >
                {text}
              </p>
            ))}
          </div>
        ) : null}

        {question.match ? <MatchOptions match={question.match} block="question-view" /> : null}

        <div className="question-view__answer" data-revealed={revealed ? 'true' : 'false'} aria-live="polite">
          <p className="question-view__answer-label">
            {pairs.length > 0 ? 'Answer · one point per correct match' : 'Answer'}
          </p>
          {pairs.length > 0 ? <MatchPairs pairs={pairs} block="question-view" layout={question.imageLayout} /> : null}
          {answer?.kind === 'list' ? (
            <ul
              className="question-view__answer-list"
              data-items={answer.items.length}
              data-item-length={
                Math.max(...answer.items.map((item) => item.length)) > ANSWER_ITEM_CHARS ? 'long' : 'short'
              }
            >
              {answer.items.map((item) => (
                <li className="question-view__answer-item" key={item}>
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
          {answer?.kind === 'name' ? (
            <p className="question-view__answer-text">
              {answer.title}
              {answer.aside ? <span className="question-view__answer-aside">{answer.aside}</span> : null}
            </p>
          ) : null}
          {answer?.kind === 'name' && answer.detail ? (
            <p className="question-view__answer-detail">{answer.detail}</p>
          ) : null}
          {question.answer.image && !answerInFrame ? (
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

      {stage === 'signing' ? null : (
        <footer className="question-view__footer">
          <p className="question-view__contracts" data-count={signedTeams.length}>
            <span className="question-view__contracts-label">Contracts signed</span>
            {signedTeams.length === 0 ? (
              <span className="question-view__contracts-none">None on this question</span>
            ) : (
              signedTeams.map((team) => (
                <span className="question-view__contract-chip" key={team.id}>
                  {team.name}
                </span>
              ))
            )}
          </p>

          {saturnBound ? (
            <p className="question-view__saturn-pill">
              {saturnTeam
                ? `Saturn feeds ${saturnTeam.name} · wrong answers pay them`
                : 'Saturn devours this question · wrong answers are fed away'}
            </p>
          ) : null}

          <button
            type="button"
            className="question-view__reveal-button"
            data-revealed={revealed ? 'true' : 'false'}
            onClick={revealed ? (onHide ?? onReveal) : onReveal}
          >
            {revealed ? 'Hide answer' : 'Show answer'}
          </button>

          {footerAction}
        </footer>
      )}
    </section>
  );
}
