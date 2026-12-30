/**
 * How to play: the practice round, start to finish.
 *
 * This component owns a whole second game. It mounts its own reducer over
 * `createPracticeState`, so every rule the Banquet plays by — contracts,
 * doubling, the signing stage, re-scoring a tile instead of paying twice —
 * is the same code doing the same thing. What it does not own is any way of
 * writing that state down: there is no localStorage here and no autosave, so
 * the practice cannot leak into the night however it is played.
 *
 * Leaving unmounts it and the practice is gone. That is the whole of the
 * "throw it away" logic, and it cannot be forgotten.
 *
 * The lesson's data is fetched here too, the first time it is opened, and
 * not with the rest of the content: a tutorial.json that will not parse must
 * never keep the Gala off the board.
 */
import { useEffect, useReducer, useState } from 'react';
import {
  ContentLoadError,
  CONTRACTS_PER_TEAM,
  cellKey,
  contractsLeft as contractsLeftFor,
  createPracticeState,
  loadTutorial,
  openVerdicts,
  practiceCategories,
  reducer,
  scoringPlan,
  settleAwards,
} from '../engine';
import type { LoadIssue, Team, TutorialData } from '../engine';
import { BASE_URL } from './paths';
import { ErrorScreen } from './ErrorScreen';
import { LoadingScreen } from './LoadingScreen';
import { PracticeBoard } from './PracticeBoard';
import { PracticeCoachBand } from './PracticeCoachBand';
import { PracticeDealRules } from './PracticeDealRules';
import { QuestionView } from './QuestionView';
import { VerdictPanel } from './VerdictPanel';
import { TeamBar } from './TeamBar';

type TutorialStatus =
  | { kind: 'loading' }
  | { kind: 'ready'; tutorial: TutorialData }
  | { kind: 'error'; issues: LoadIssue[] };

interface PracticeViewProps {
  /** Tonight's teams. Their names come along; their scores do not. */
  teams: Team[];
  onLeave: () => void;
}

export function PracticeView({ teams, onLeave }: PracticeViewProps) {
  const [status, setStatus] = useState<TutorialStatus>({ kind: 'loading' });
  const [state, dispatch] = useReducer(reducer, teams, createPracticeState);

  useEffect(() => {
    let cancelled = false;
    loadTutorial({ base: BASE_URL })
      .then((tutorial) => {
        if (!cancelled) setStatus({ kind: 'ready', tutorial });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const issues =
          err instanceof ContentLoadError
            ? err.issues
            : [{ file: 'data/tutorial.json', field: '(file)', problem: (err as Error).message }];
        setStatus({ kind: 'error', issues });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Esc leaves the practice, exactly as it closes anything else. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !state.open) onLeave();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onLeave, state.open]);

  if (status.kind === 'loading') return <LoadingScreen />;
  if (status.kind === 'error') return <PracticeProblem issues={status.issues} onLeave={onLeave} />;

  const categories = practiceCategories(status.tutorial);
  const total = categories.reduce((sum, category) => sum + category.questions.length, 0);
  const tried = categories.reduce(
    (sum, category) =>
      sum + category.questions.filter((q) => state.used[cellKey(category.id, q.id)]).length,
    0,
  );

  const open = state.open?.kind === 'question' ? state.open : null;
  const openCategory = open ? (categories.find((c) => c.id === open.categoryId) ?? null) : null;
  const openQuestion = open
    ? (openCategory?.questions.find((q) => q.id === open.questionId) ?? null)
    : null;

  const left: Record<string, number> = {};
  for (const team of state.teams) left[team.id] = contractsLeftFor(state, team.id);

  const signed = open ? (state.signatures[cellKey(open.categoryId, open.questionId)] ?? []) : [];

  /**
   * Is this the last tile nobody has tried? Then the button that closes it
   * finishes the practice, and says so. Counted the same way the board
   * counts, so the two can never disagree.
   */
  const lastUntried =
    open != null && tried >= total - 1 && !state.used[cellKey(open.categoryId, open.questionId)];

  return (
    <div className="practice-root" data-look="day">
      <PracticeBoard
        categories={categories}
        state={state}
        tried={tried}
        total={total}
        onOpen={(categoryId, questionId) => dispatch({ type: 'OPEN_QUESTION', categoryId, questionId })}
        onLeave={onLeave}
        onRestart={() => dispatch({ type: 'LOAD_SAVE', state: createPracticeState(teams) })}
      >
        <TeamBar
          teams={state.teams}
          contractsLeft={left}
          curios={{}}
          chaliceTarget={null}
          dancePartner={null}
          onUseCurio={() => undefined}
          onUnuseCurio={() => undefined}
          onRename={(teamId, name) => dispatch({ type: 'SET_TEAM_NAME', teamId, name })}
          onAdjust={() => undefined}
        />
      </PracticeBoard>

      {open && openCategory && openQuestion ? (
        <QuestionView
          category={openCategory}
          question={openQuestion}
          stage={open.stage}
          calm
          dealRules={<PracticeDealRules />}
          banner={
            <PracticeCoachBand
              question={openQuestion}
              stage={open.stage === 'signing' ? 'deal' : open.revealed ? 'answer' : 'clue'}
            />
          }
          footerAction={
            open.revealed ? (
              <button type="button" className="practice__done" onClick={() => dispatch({ type: 'CLOSE_VIEW_AND_MARK_USED' })}>
                {lastUntried ? 'Finish practice ✓' : 'Done · next tile →'}
              </button>
            ) : undefined
          }
          saturnBound={false}
          revealed={open.revealed}
          awarded={open.awarded}
          teams={state.teams}
          signed={signed}
          contractsLeft={left}
          onBack={() => dispatch({ type: 'CLOSE_VIEW' })}
          onDone={() => dispatch({ type: 'CLOSE_VIEW_AND_MARK_USED' })}
          onReveal={() => dispatch({ type: 'REVEAL_ANSWER' })}
          onHide={() => dispatch({ type: 'HIDE_ANSWER' })}
          onAward={() => dispatch({ type: 'OPEN_SCORING' })}
          onToggleSignature={(teamId) => dispatch({ type: 'TOGGLE_SIGNATURE', teamId })}
          onShowClue={() => dispatch({ type: 'SHOW_CLUE' })}
          onEditSigning={() => dispatch({ type: 'EDIT_SIGNING' })}
        />
      ) : null}

      {open?.scoringOpen && openCategory && openQuestion ? (
        <VerdictPanel
          plan={scoringPlan(openQuestion)}
          value={openQuestion.value}
          teams={state.teams}
          context={`${openCategory.name} · ${openQuestion.value}`}
          signed={signed}
          settle={(awards, verdicts) =>
            settleAwards(state, cellKey(openCategory.id, openQuestion.id), awards, verdicts)
          }
          initial={openVerdicts(state)}
          onCancel={() => dispatch({ type: 'CLOSE_SCORING' })}
          onSubmit={(awards, verdicts) => dispatch({ type: 'AWARD_POINTS', awards, verdicts })}
        />
      ) : null}

    </div>
  );
}

/**
 * The lesson will not load. Said here rather than on the error screen the
 * real loader uses, because the Gala behind this is perfectly fine and the
 * host needs the way back to it.
 */
function PracticeProblem({ issues, onLeave }: { issues: LoadIssue[]; onLeave: () => void }) {
  return (
    <div className="practice-root" data-look="day">
      <ErrorScreen issues={issues} />
      <p className="practice__escape">
        <button type="button" className="practice__leave" onClick={onLeave}>
          Back to the Banquet
        </button>
        <span className="practice__escape-note">
          The Gala itself is fine — only the practice round failed to load.
        </span>
      </p>
    </div>
  );
}

/** Both contracts, for the practice's own bar. Exported for the tests. */
export const PRACTICE_CONTRACTS = CONTRACTS_PER_TEAM;
