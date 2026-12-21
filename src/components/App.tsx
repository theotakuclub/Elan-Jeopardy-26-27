/**
 * The app shell. Owns no game logic: it reads engine state and dispatches
 * named actions. Every visual decision lives in src/theme/.
 */
import { useEffect, useState } from 'react';
import {
  contractsLeft,
  curioHeldBy,
  gamePhase,
  isFinalUsed,
  openCellKey,
  openVerdicts,
  scoringPlan,
  signaturesFor,
} from '../engine';
import type { Category, QuestionData } from '../engine';
import { AuctionView } from './AuctionView';
import { Board } from './Board';
import { AdjustDialog } from './AdjustDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { SaveStatus } from './SaveStatus';
import { ErrorScreen } from './ErrorScreen';
import { FinalResultPanel } from './FinalResultPanel';
import { FinalView } from './FinalView';
import { LoadingScreen } from './LoadingScreen';
import { QuestionView } from './QuestionView';
import { ScoringPanel } from './ScoringPanel';
import { VerdictPanel } from './VerdictPanel';
import { TeamBar } from './TeamBar';
import { useFileAutoSave } from './useFileAutoSave';
import { useGame } from './useGame';

export function App() {
  const { state, dispatch, content } = useGame();
  const open = state.open;
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [loadProblem, setLoadProblem] = useState<string | null>(null);

  const sync = useFileAutoSave(state, (loaded) => dispatch({ type: 'LOAD_SAVE', state: loaded }));

  // Escape closes the topmost layer only, and never marks a cell used —
  // a stray key must not lose a score.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (loadProblem) {
        setLoadProblem(null);
      } else if (adjusting) {
        setAdjusting(null);
      } else if (state.resetConfirmOpen) {
        dispatch({ type: 'CLOSE_RESET_CONFIRM' });
      } else if (open?.scoringOpen) {
        dispatch({ type: 'CLOSE_SCORING' });
      } else if (open) {
        dispatch({ type: 'CLOSE_VIEW' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, open, state.resetConfirmOpen, adjusting, loadProblem]);

  if (content.kind === 'loading') return <LoadingScreen />;
  if (content.kind === 'error') return <ErrorScreen issues={content.issues} />;

  const { categories, final, curios } = content.content;

  let openCategory: Category | undefined;
  let openQuestion: QuestionData | undefined;
  if (open?.kind === 'question') {
    openCategory = categories.find((c) => c.id === open.categoryId);
    openQuestion = openCategory?.questionById(open.questionId);
  }

  const phase = gamePhase(state);
  const openKey = openCellKey(state.open);
  const signed = signaturesFor(state, openKey);
  // Contracts left for every team, for the signing stage and the team bar.
  const left = Object.fromEntries(state.teams.map((t) => [t.id, contractsLeft(state, t.id)]));

  // What each team bought at the auction, ready for the team bar.
  const heldCurios = Object.fromEntries(
    state.teams.map((team) => {
      const curioId = curioHeldBy(state, team.id);
      const curio = curioId ? curios.find((c) => c.id === curioId) : undefined;
      return [
        team.id,
        curio ? { id: curio.id, name: curio.name, used: state.holdings[curio.id].used } : undefined,
      ];
    }),
  );

  const adjustingTeam = adjusting ? (state.teams.find((t) => t.id === adjusting) ?? null) : null;

  const scoringContext =
    open?.kind === 'final'
      ? `Final Jeopardy · ${final.category}`
      : openCategory && openQuestion
        ? `${openCategory.name} · ${openQuestion.value}`
        : '';

  return (
    <>
      <main className="app" data-phase={phase}>
        <Board
          categories={categories}
          state={state}
          onOpen={(categoryId, questionId) => dispatch({ type: 'OPEN_QUESTION', categoryId, questionId })}
          onRestore={(categoryId, questionId) => dispatch({ type: 'UNMARK_USED', categoryId, questionId })}
        />

        <div className="app__actions">
          <button
            type="button"
            className="final-button"
            data-used={isFinalUsed(state) ? 'true' : undefined}
            onClick={() => dispatch({ type: 'OPEN_FINAL' })}
          >
            Final Jeopardy
          </button>
          <SaveStatus sync={sync} onProblem={setLoadProblem} />
          <button type="button" className="reset-button" onClick={() => dispatch({ type: 'OPEN_RESET_CONFIRM' })}>
            Reset game
          </button>
        </div>

        <TeamBar
          teams={state.teams}
          contractsLeft={left}
          curios={heldCurios}
          onUseCurio={(curioId) => dispatch({ type: 'USE_CURIO', curioId })}
          onRename={(teamId, name) => dispatch({ type: 'SET_TEAM_NAME', teamId, name })}
          onAdjust={setAdjusting}
        />
      </main>

      {phase === 'midnight' && !open ? (
        <AuctionView
          curios={curios}
          state={state}
          teams={state.teams}
          onSell={(curio, teamId, price) => dispatch({ type: 'SELL_CURIO', curio, teamId, price })}
          onUnsell={(curioId) => dispatch({ type: 'UNSELL_CURIO', curioId })}
          onNoSale={() => dispatch({ type: 'NO_SALE' })}
          onNext={() => dispatch({ type: 'NEXT_CURIO' })}
          onPrev={() => dispatch({ type: 'PREV_CURIO' })}
          onClose={() => dispatch({ type: 'CLOSE_AUCTION' })}
        />
      ) : null}

      {open?.kind === 'question' && openCategory && openQuestion ? (
        <QuestionView
          category={openCategory}
          question={openQuestion}
          stage={open.stage}
          revealed={open.revealed}
          awarded={open.awarded}
          teams={state.teams}
          signed={signed}
          contractsLeft={left}
          onBack={() => dispatch({ type: 'CLOSE_VIEW' })}
          onDone={() => dispatch({ type: 'CLOSE_VIEW_AND_MARK_USED' })}
          onReveal={() => dispatch({ type: 'REVEAL_ANSWER' })}
          onAward={() => dispatch({ type: 'OPEN_SCORING' })}
          onToggleSignature={(teamId) => dispatch({ type: 'TOGGLE_SIGNATURE', teamId })}
          onShowClue={() => dispatch({ type: 'SHOW_CLUE' })}
          onEditSigning={() => dispatch({ type: 'EDIT_SIGNING' })}
        />
      ) : null}

      {open?.kind === 'final' ? (
        <FinalView
          final={final}
          stage={open.stage}
          revealed={open.revealed}
          awarded={open.awarded}
          onBack={() => dispatch({ type: 'CLOSE_VIEW' })}
          onDone={() => dispatch({ type: 'CLOSE_VIEW_AND_MARK_USED' })}
          onReveal={() => dispatch({ type: 'REVEAL_ANSWER' })}
          onPickWinner={() => dispatch({ type: 'OPEN_SCORING' })}
          onEnterWagers={() => dispatch({ type: 'EDIT_WAGERS' })}
        />
      ) : null}

      {open?.kind === 'question' && open.scoringOpen && openQuestion ? (
        <VerdictPanel
          plan={scoringPlan(openQuestion)}
          value={openQuestion.value}
          teams={state.teams}
          context={scoringContext}
          signed={signed}
          initial={openVerdicts(state)}
          onCancel={() => dispatch({ type: 'CLOSE_SCORING' })}
          onSubmit={(awards, verdicts) => dispatch({ type: 'AWARD_POINTS', awards, verdicts })}
        />
      ) : null}

      {open?.kind === 'final' && open.stage === 'clue' && open.scoringOpen ? (
        <FinalResultPanel
          teams={state.teams}
          wagers={state.wagers}
          currentWinner={state.finalResult}
          context={scoringContext}
          onCancel={() => dispatch({ type: 'CLOSE_SCORING' })}
          onApply={(winnerTeamId) => dispatch({ type: 'AWARD_FINAL', winnerTeamId })}
        />
      ) : null}

      {open?.kind === 'final' && open.stage === 'wager' && !open.scoringOpen ? (
        <ScoringPanel
          teams={state.teams}
          context={scoringContext}
          wagers={state.wagers}
          onCancel={() => dispatch({ type: 'CLOSE_VIEW' })}
          onSubmitWagers={(wagers) => dispatch({ type: 'SET_WAGERS', wagers })}
        />
      ) : null}

      {adjustingTeam ? (
        <AdjustDialog
          team={adjustingTeam}
          onCancel={() => setAdjusting(null)}
          onApply={(amount) => {
            dispatch({ type: 'ADJUST_SCORE', teamId: adjustingTeam.id, amount });
            setAdjusting(null);
          }}
        />
      ) : null}

      {loadProblem ? (
        <ConfirmDialog
          title="That save file could not be used"
          text={`${loadProblem} The game on screen has not been touched.`}
          confirmLabel="OK"
          onCancel={() => setLoadProblem(null)}
          onConfirm={() => setLoadProblem(null)}
        />
      ) : null}

      {state.resetConfirmOpen ? (
        <ConfirmDialog
          title="Reset the game?"
          text="Every score goes back to 0, every used cell is cleared and the Final Jeopardy wagers are forgotten. Team names are reset too. This cannot be undone."
          confirmLabel="Reset everything"
          onCancel={() => dispatch({ type: 'CLOSE_RESET_CONFIRM' })}
          onConfirm={() => dispatch({ type: 'RESET_GAME' })}
        />
      ) : null}
    </>
  );
}
