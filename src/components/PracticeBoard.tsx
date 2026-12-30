/**
 * The practice board: two columns of five, beside the five steps that
 * explain the Banquet.
 *
 * It is a different board from the real one and is written as one rather
 * than bent out of `Board`: the tiles carry what kind of question they are
 * instead of hiding it, a played tile invites you to play it again instead
 * of being restored, and the whole thing stands next to a lesson. What they
 * do share is the engine underneath and the team bar at the foot.
 *
 * Structure only. Which tiles look played, what the gold is, and where the
 * dashed line goes are all the theme's business.
 */
import type { Category, GameState } from '../engine';
import { cellKey, formatScore, practiceKind, practiceKindName } from '../engine';

/** One of the five numbered steps in the right-hand panel. */
interface Step {
  title: string;
  text: string;
}

/**
 * The Banquet in five steps, as the design kit writes them. Copy, not data:
 * these describe the game's own rules, which are in the code beside them,
 * and a tutorial.json that disagreed with the reducer would be worse than no
 * tutorial at all.
 */
const STEPS: Step[] = [
  { title: 'Pick a tile.', text: 'Bigger numbers are harder questions.' },
  {
    title: 'The Devil offers a deal.',
    text: 'Before you see the question, sign a contract to double your points on it, win or lose. Two contracts per team for the whole night.',
  },
  { title: 'Buzz in.', text: 'Teams buzz on BuzzIn.live. The host picks who answers.' },
  {
    title: 'Right adds, wrong takes away.',
    text: 'Right: + the value. Wrong: − the value. Some questions pay for each part or pair you get.',
  },
  {
    title: 'Below zero turns blue.',
    text: 'It is never over: Midnight brings an auction of curios, and Dessert can swing everything.',
  },
];

interface PracticeBoardProps {
  categories: Category[];
  state: GameState;
  /** How many of the ten tiles have been tried. */
  tried: number;
  total: number;
  onOpen: (categoryId: string, questionId: string) => void;
  onLeave: () => void;
  onRestart: () => void;
  /** The team bar, built by the caller so this screen need not know curios. */
  children: React.ReactNode;
}

export function PracticeBoard({
  categories,
  state,
  tried,
  total,
  onOpen,
  onLeave,
  onRestart,
  children,
}: PracticeBoardProps) {
  const done = tried >= total;

  return (
    <div className="practice" data-done={done ? 'true' : undefined}>
      <header className="practice__header">
        <button type="button" className="practice__leave" onClick={onLeave}>
          Back to the Banquet
        </button>
        <div className="practice__brand">
          <h1 className="practice__title">How to Play</h1>
          <p className="practice__subtitle">
            <span className="practice__rule" data-side="start" aria-hidden="true" />
            <span className="practice__subtitle-text">Practice round · nothing counts</span>
            <span className="practice__rule" data-side="end" aria-hidden="true" />
          </p>
        </div>
        <button type="button" className="practice__restart" onClick={onRestart}>
          Restart practice
        </button>
      </header>

      <main className="practice__main">
        <section className="practice__columns" aria-label="Practice board">
          {categories.map((category) => (
            <div className="practice__column" key={category.id}>
              <h2 className="practice__category">{category.name}</h2>
              {category.questions.map((question) => {
                const played = state.used[cellKey(category.id, question.id)] === true;
                const kindName = practiceKindName(question);
                // One spelling of the figure, so what is read out and what
                // is on screen are the same thing.
                const value = formatScore(question.value);
                return (
                  <button
                    type="button"
                    key={question.id}
                    className="practice__tile"
                    data-played={played ? 'true' : undefined}
                    data-kind={practiceKind(question)}
                    aria-label={
                      played
                        ? `${category.name}, ${value}, ${kindName}, played. Press to try it again`
                        : `${category.name}, ${value}, ${kindName}`
                    }
                    onClick={() => onOpen(category.id, question.id)}
                  >
                    <span className="practice__tile-value">{value}</span>
                    <span className="practice__tile-tag">{kindName}</span>
                    {played ? <span className="practice__tile-played">✓ Played</span> : null}
                  </button>
                );
              })}
            </div>
          ))}
        </section>

        <section className="practice__aside">
          <div className="practice__steps-card">
            <div className="practice__steps-head">
              <h2 className="practice__steps-title">The Banquet in five steps</h2>
              <span className="practice__progress">
                {tried} of {total} tried
              </span>
            </div>
            <ol className="practice__steps">
              {STEPS.map((step, i) => (
                <li className="practice__step" key={step.title}>
                  <span className="practice__step-number" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="practice__step-words">
                    <span className="practice__step-title">{step.title}</span>
                    <span className="practice__step-text">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {done ? (
            <div className="practice__ready" role="status">
              <span className="practice__ready-words">
                <span className="practice__ready-title">You are ready for the feast.</span>
                <span className="practice__ready-text">
                  Practice scores and contracts are thrown away when you leave.
                </span>
              </span>
              <button type="button" className="practice__ready-button" onClick={onLeave}>
                Back to the Banquet
              </button>
            </div>
          ) : (
            <p className="practice__hint">
              Try any tile. Every type of question in the real game is on this board.
            </p>
          )}
        </section>
      </main>

      <footer className="practice__teams">{children}</footer>
    </div>
  );
}
