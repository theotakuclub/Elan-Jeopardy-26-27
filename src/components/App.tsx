/**
 * The app shell. Owns no game logic: it reads engine state and dispatches
 * named actions. Every visual decision lives in src/theme/.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  CURIO_JESTERS_MASK,
  CURIO_LAST_DANCE,
  DANCE_QUESTIONS,
  CURIO_LIFE_ORB,
  CURIO_POISONED_CHALICE,
  CURIO_SATURN,
  CURIO_SOUL_CHAIN,
  completedCount,
  contractsLeft,
  curioHeldBy,
  curiosLocked,
  dessertWinners,
  selectGalaWinners,
  offerEligible,
  revealOrder,
  saturnBoundTo,
  settleAwards,
  formatScore,
  gamePhase,
  holderOf,
  isFinalUsed,
  openCellKey,
  danceComplete,
  danceEnded,
  danceOver,
  danceTotal,
  openVerdicts,
  scoringPlan,
  saveFileName,
  serializeSave,
  signaturesFor,
  undoableLabel,
} from '../engine';
import type { Category, QuestionData } from '../engine';
import { AuctionView } from './AuctionView';
import { CurioMoment } from './CurioMoment';
import type { CurioMomentVariant } from './CurioMoment';
import { CurioWindow } from './CurioWindow';
import { CurtainTransition } from './CurtainTransition';
import { replayFromUrl } from './devReplay';
import { MidnightStrikes } from './MidnightStrikes';
import { OpeningGate } from './OpeningGate';
import { Board } from './Board';
import type { TileOrigin } from './Board';
import { DealEnter } from './DealEnter';
import { BoardHeader } from './BoardHeader';
import { DessertReady } from './DessertReady';
import { SaveFileDialog } from './SaveFileDialog';
import type { SavePreview } from './SaveFileDialog';
import { AdjustDialog } from './AdjustDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { DanceView } from './DanceView';
import { SaveStatus } from './SaveStatus';
import { ErrorScreen } from './ErrorScreen';
import { downloadSave } from './fileSync';
import { CountsPanel } from './CountsPanel';
import { JesterHand } from './JesterHand';
import { DessertResults } from './DessertResults';
import { ThanksCurtain } from './ThanksCurtain';
import { OfferPanel } from './OfferPanel';
import { FinalView } from './FinalView';
import { LoadingScreen } from './LoadingScreen';
import { PracticeView } from './PracticeView';
import { QuestionView } from './QuestionView';
import { ScoringPanel } from './ScoringPanel';
import { VerdictPanel } from './VerdictPanel';
import { TeamBar } from './TeamBar';
import { useFileAutoSave } from './useFileAutoSave';
import type { PickedSave } from './useFileAutoSave';
import { useGame } from './useGame';

export function App() {
  const { state, dispatch, content } = useGame();
  const open = state.open;
  const [adjusting, setAdjusting] = useState<string | null>(null);
  /** The curio whose window is open, by id, or null for none. */
  const [using, setUsing] = useState<string | null>(null);
  /** The team picked in that window, for the curios that need one. */
  const [aimTarget, setAimTarget] = useState<string | null>(null);
  /**
   * A curio moment to play out. Captured at the instant the curio was spent,
   * because the reducer has already moved the scores by the time it shows:
   * `before` is the only part that cannot be read back off the state.
   */
  const [moment, setMoment] = useState<{
    variant: CurioMomentVariant;
    curioId: string;
    targetTeamId: string | null;
    before: { holder: number; target: number } | null;
  } | null>(null);
  const [loadProblem, setLoadProblem] = useState<string | null>(null);
  // Where a reset lands: ticked returns to the castle gate, unticked clears
  // onto a fresh board. Forgotten again whichever way the dialog closes.
  const [resetToGate, setResetToGate] = useState(false);
  // A save the host has picked and is about to load, held until they say yes.
  const [picked, setPicked] = useState<PickedSave | null>(null);
  /*
   * The two transitions play once, and are deliberately NOT game state: a
   * reload is not a second midnight. Seeded from where the game already is,
   * so a reload in the middle of the auction lands on the auction rather
   * than replaying the clock the host has already watched.
   *
   * They are also RE-ARMED, further down, when the game goes back behind the
   * trigger. Seeding alone made these "have I shown it in this tab", not
   * "has this event happened": any load past the threshold — a refresh, and
   * then for the rest of that tab a Reset, an Undo under twenty-five, or a
   * save opened from earlier in the evening — left the flag stuck true, and
   * the transition never played again however often the event came round.
   */
  const [seenMidnight, setSeenMidnight] = useState(() => gamePhase(state) !== 'appetizers');
  const [seenCurtain, setSeenCurtain] = useState(() => state.auctionClosed);
  /*
   * Dev-only, from ?replay=midnight / ?replay=curtain. Null in any build.
   */
  const [replay, setReplay] = useState(replayFromUrl);
  // The offer to reconnect a remembered file is made once per page.
  const [resumeDone, setResumeDone] = useState(false);
  /*
   * The last curtain, raised by *End the Gala* on the payout. Not seeded from
   * anything: unlike midnight and the main course there is no state that says
   * "the evening is over", and a reload after the thanks should land on the
   * board rather than draw the curtain again.
   */
  const [thanks, setThanks] = useState(false);
  /*
   * Does Dessert's next screen deal itself, or is it simply already dealt?
   *
   * The shuffle and the deal are theatre for a step the host has just taken.
   * Going BACK — Undo, or a jump along the step bar — must land on the table
   * as it was, not replay it, so every backwards move disarms this and every
   * forward move arms it. UI state, not game state: a reload lands on the
   * finished table, which is the same thing the host is looking at.
   */
  const [dealAnimate, setDealAnimate] = useState(false);
  /*
   * Where the pressed tile was, while the board burns open onto the Deal.
   * Set by the tile itself and cleared the moment the signing stage is not
   * up — which is what keeps the transition off a played tile (`state.ts`
   * reopens one at the clue), and tidies up behind an Escape mid-flight.
   * Deliberately not game state: a reload is not a second entrance.
   */
  const [enterFrom, setEnterFrom] = useState<TileOrigin | null>(null);

  /**
   * Is How to play open? A flag and not a phase: the practice is a second
   * game played beside this one, and this is the only thing the Banquet
   * knows about it. Closing it unmounts the practice, which is how the
   * practice is thrown away.
   */
  const [practice, setPractice] = useState(false);
  // The element the four numbers above are published on, for the theme.
  const appRoot = useRef<HTMLDivElement | null>(null);

  const sync = useFileAutoSave(state, (loaded) => dispatch({ type: 'LOAD_SAVE', state: loaded }));

  // Escape closes the topmost layer only, and never marks a cell used —
  // a stray key must not lose a score.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (loadProblem) {
        setLoadProblem(null);
      } else if (picked) {
        setPicked(null);
      } else if (moment) {
        setMoment(null);
      } else if (using) {
        setUsing(null);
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
  }, [dispatch, open, state.resetConfirmOpen, adjusting, loadProblem, using, moment, picked]);

  /*
   * Where the evening stands. Computed before the early returns below,
   * because the two effects under it are hooks: React counts hooks per
   * render, and a hook that sits after a `return` is skipped on the renders
   * that take it — "Rendered more hooks than during the previous render",
   * and a white screen the moment the board finishes loading.
   */
  const phase = gamePhase(state);

  /*
   * Re-arm. The trigger is an EDGE, not a level: once the game is back
   * behind it, the next crossing is a new event and plays again. Setting
   * state to the value it already holds is a no-op in React, so these cost
   * nothing on the renders where the game has not moved.
   */
  useEffect(() => {
    if (phase === 'appetizers') setSeenMidnight(false);
  }, [phase]);
  useEffect(() => {
    if (!state.auctionClosed) setSeenCurtain(false);
  }, [state.auctionClosed]);

  /*
   * The entrance belongs to the signing stage and nothing else. Clearing it
   * here rather than at the click is what makes the rule hold without the
   * component having to repeat the reducer's reasoning about what counts as
   * played: whatever the board opens, if it did not land on the Deal there
   * is nothing to burn open.
   */
  useEffect(() => {
    if (!(open?.kind === 'question' && open.stage === 'signing')) setEnterFrom(null);
  }, [open]);

  /*
   * The one measurement the theme cannot take for itself: where the tile was
   * and how big it is. Every radius, colour, delay and easing of the
   * entrance still lives in src/theme/ — these four numbers only say WHERE.
   * Published on .app-root so both the overlay's clip and the fire outside
   * it read the same spot, and removed again when the transition is over.
   */
  useLayoutEffect(() => {
    const el = appRoot.current;
    if (!el) return;
    const names = ['--deal-enter-x', '--deal-enter-y', '--deal-enter-w', '--deal-enter-h'];
    if (!enterFrom) {
      for (const name of names) el.style.removeProperty(name);
      return;
    }
    const values = [enterFrom.x, enterFrom.y, enterFrom.width, enterFrom.height];
    names.forEach((name, i) => el.style.setProperty(name, `${values[i]}px`));
  }, [enterFrom]);

  if (content.kind === 'loading') return <LoadingScreen />;
  if (content.kind === 'error') return <ErrorScreen issues={content.issues} />;

  const { categories, final, curios, danceQuestions } = content.content;

  let openCategory: Category | undefined;
  let openQuestion: QuestionData | undefined;
  if (open?.kind === 'question') {
    openCategory = categories.find((c) => c.id === open.categoryId);
    openQuestion = openCategory?.questionById(open.questionId);
  }

  const openKey = openCellKey(state.open);
  const signed = signaturesFor(state, openKey);
  // Contracts left for every team, for the signing stage and the team bar.
  const left = Object.fromEntries(state.teams.map((t) => [t.id, contractsLeft(state, t.id)]));

  const signingOpen = open?.kind === 'question' && open.stage === 'signing';
  /*
   * The board is burning open onto the Deal right now. Both halves have to
   * agree: the overlay is cut to the circle, and the fire is drawn around
   * it.
   */
  const entering = enterFrom !== null && signingOpen;
  const locked = curiosLocked(state);
  // Who bought Saturn, if anyone. Read by the signing footer, which is the
  // only screen that can bind it.
  const saturnHolder =
    state.teams.find((t) => t.id === holderOf(state, CURIO_SATURN)) ?? null;
  // Goya's painting, as the data names it. The Deal draws it three times —
  // the ghost behind the sigil, the banner and the holder's badge — and the
  // component never names a file.
  const saturnImage = curios.find((c) => c.id === CURIO_SATURN)?.image ?? null;
  const eligible = offerEligible(state);
  const order = revealOrder(state);
  // Two prizes, two selectors: the pot goes on the count, the Gala on the
  // final score once the pot has been paid.
  const winners = dessertWinners(state);
  const galaWinners = selectGalaWinners(state);
  const standing = state.teams.filter((t) => !state.folded.includes(t.id));
  // What is on the table: every standing team's bet added up.
  const pot = standing.reduce((sum, t) => sum + (state.wagers[t.id] ?? 0), 0);
  // Every plate on the board, and how many have been cleared: once the last
  // one goes the board steps aside for Dessert.
  const plates = categories.reduce((n, c) => n + c.questions.length, 0);
  const cleared = plates > 0 && completedCount(state) >= plates;
  // The four steps of a dance, in the order last-dance.json lists them.
  const danceIds = danceQuestions.map((q) => q.id);
  const danceReady = danceIds.length === DANCE_QUESTIONS;

  // What each team bought at the auction, and what it may do with it now.
  const heldCurios = Object.fromEntries(
    state.teams.map((team) => {
      const curioId = curioHeldBy(state, team.id);
      const curio = curioId ? curios.find((c) => c.id === curioId) : undefined;
      if (!curio) return [team.id, undefined];
      const used = state.holdings[curio.id].used;

      // The Life Orb is never "used": it works from the moment it is bought.
      // Dessert is the end: anything still unspent is simply gone.
      const lost = locked && !used && curio.id !== CURIO_LIFE_ORB;

      if (curio.id === CURIO_LIFE_ORB) {
        return [
          team.id,
          {
            id: curio.id,
            name: curio.name,
            image: curio.image,
            used,
            usable: false,
            canUse: false,
            reversible: false,
            canUnuse: false,
            lost: false,
            note: locked ? 'spent — no board questions left' : 'always on',
          },
        ];
      }

      if (curio.id === CURIO_SATURN) {
        const bound = state.saturnCell;
        const fired = Boolean(bound && state.results[bound]);
        return [
          team.id,
          {
            id: curio.id,
            name: curio.name,
            image: curio.image,
            used,
            usable: true,
            canUse: signingOpen && !locked,
            reversible: true,
            canUnuse: !fired && !locked,
            lost,
            note: used
              ? fired
                ? 'already fed'
                : 'bound to the open question'
              : signingOpen
                ? 'bind it to this question'
                : 'open a question first, before the clue',
          },
        ];
      }

      if (curio.id === CURIO_POISONED_CHALICE) {
        const fired = Boolean(state.chalice?.firedOn);
        const victim = state.chalice ? state.teams.find((t) => t.id === state.chalice?.targetTeamId) : undefined;
        return [
          team.id,
          {
            id: curio.id,
            name: curio.name,
            image: curio.image,
            used,
            usable: true,
            canUse: !locked,
            reversible: true,
            canUnuse: !fired && !locked,
            lost,
            note: used ? (fired ? `drunk by ${victim?.name ?? 'someone'}` : `aimed at ${victim?.name ?? '—'}`) : 'pick a victim',
          },
        ];
      }

      if (curio.id === CURIO_SOUL_CHAIN) {
        return [
          team.id,
          {
            id: curio.id,
            name: curio.name,
            image: curio.image,
            used,
            usable: true,
            canUse: !locked,
            // One use, and it is gone: the scores are already levelled, so
            // there is nothing pending to call back.
            reversible: false,
            canUnuse: false,
            lost,
            note: used ? 'scores levelled — spent' : 'pick a team to level with',
          },
        ];
      }

      if (curio.id === CURIO_LAST_DANCE) {
        const steps = state.dance?.results.length ?? 0;
        const danced = steps > 0;
        return [
          team.id,
          {
            id: curio.id,
            name: curio.name,
            image: curio.image,
            used,
            usable: true,
            // Not over a tile, and only with the four questions to dance.
            canUse: !locked && !open && danceReady,
            reversible: true,
            canUnuse: !danced && !locked,
            lost,
            note: used
              ? danceOver(state.dance)
                ? danceEnded(state.dance)
                  ? 'the music stopped'
                  : 'danced all four'
                : danced
                  ? `${steps} of ${DANCE_QUESTIONS} danced`
                  : 'on the floor'
              : !danceReady
                ? 'no dance questions to dance'
                : open
                  ? 'close the question first'
                  : 'pick a partner',
          },
        ];
      }

      return [
        team.id,
        {
          id: curio.id,
          name: curio.name,
          image: curio.image,
          used,
          usable: true,
          canUse: !locked,
          reversible: true,
          canUnuse: !used && !locked,
          lost,
          note: '',
        },
      ];
    }),
  );

  /*
   * The curio window: one sheet for all six. What it says about each curio
   * is the window's own copy; whether it may be used now is the engine's
   * answer, read straight off the same HeldCurio the team card uses, so the
   * card and the window can never disagree.
   */
  const usingCurio = using ? (curios.find((c) => c.id === using) ?? null) : null;
  const usingHolder = using
    ? (state.teams.find((t) => t.id === state.holdings[using]?.teamId) ?? null)
    : null;
  const usingHeld = usingHolder ? heldCurios[usingHolder.id] : undefined;

  /** The three curios with a moment of their own, and which one each plays. */
  const MOMENT_OF: Record<string, CurioMomentVariant> = {
    [CURIO_JESTERS_MASK]: 'mask',
    [CURIO_POISONED_CHALICE]: 'chalice',
    [CURIO_SOUL_CHAIN]: 'chain',
  };

  const momentCurio = moment ? (curios.find((c) => c.id === moment.curioId) ?? null) : null;
  const momentHolder = moment
    ? (state.teams.find((t) => t.id === state.holdings[moment.curioId]?.teamId) ?? null)
    : null;
  const momentTarget = moment?.targetTeamId
    ? (state.teams.find((t) => t.id === moment.targetTeamId) ?? null)
    : null;

  const danceQuestion =
    open?.kind === 'dance' ? (danceQuestions.find((q) => q.id === open.questionId) ?? null) : null;
  const danceHolder =
    open?.kind === 'dance'
      ? (state.teams.find((t) => t.id === state.holdings[CURIO_LAST_DANCE]?.teamId) ?? null)
      : null;
  const dancePartner =
    open?.kind === 'dance' ? (state.teams.find((t) => t.id === open.partnerTeamId) ?? null) : null;

  const adjustingTeam = adjusting ? (state.teams.find((t) => t.id === adjusting) ?? null) : null;

  const courseName = phase === 'appetizers' ? 'Appetizers' : 'Main course';

  /** What a save holds, in the words the dialog shows. */
  const previewOf = (from: typeof state, fileName: string, savedAt: string | null): SavePreview => ({
    fileName,
    savedAt,
    course: gamePhase(from) === 'appetizers' ? 'Appetizers' : 'Main course',
    plates: `${completedCount(from)} of ${plates} plates`,
    teams: from.teams.map((t) => ({
      id: t.id,
      name: t.name,
      score: formatScore(t.score),
      negative: t.score < 0,
    })),
  });

  /** Pick a save file and hold it until the host has seen what is in it. */
  const pickSave = () => {
    void sync
      .pickSave()
      .then((next) => {
        if (next) setPicked(next);
      })
      .catch((err: unknown) => setLoadProblem((err as Error).message));
  };

  /**
   * How to play takes the screen. It is rendered instead of the board, not
   * over it, so nothing underneath can be clicked or tabbed into by mistake
   * — and because this component stays mounted, the Banquet is still
   * exactly where it was when the practice is left.
   */
  if (practice) {
    return <PracticeView teams={state.teams} onLeave={() => setPractice(false)} />;
  }

  const scoringContext =
    open?.kind === 'final'
      ? `Dessert · ${final.category}`
      : openCategory && openQuestion
        ? `${openCategory.name} · ${openQuestion.value}`
        : '';

  return (
    <div
      ref={appRoot}
      className="app-root"
      data-look={phase === 'appetizers' ? 'day' : 'night'}
      data-phase={phase}
    >
      <BoardHeader
        course={courseName}
        /* Only while the Appetizers are on: by Midnight the room has played. */
        lead={
          phase === 'appetizers' ? (
            <button type="button" className="how-to-play-button" onClick={() => setPractice(true)}>
              How to play
            </button>
          ) : undefined
        }
      >
        <SaveStatus sync={sync} onProblem={setLoadProblem} onOpenSave={pickSave} />
        <button type="button" className="reset-button" onClick={() => dispatch({ type: 'OPEN_RESET_CONFIRM' })}>
          Reset game
        </button>
      </BoardHeader>

      <main className="app" data-phase={phase} data-chalice-target={state.chalice?.targetTeamId}>
        {cleared ? (
          <DessertReady
            plates={plates}
            played={isFinalUsed(state)}
            onServe={() => dispatch({ type: 'OPEN_FINAL' })}
          />
        ) : (
          <Board
            categories={categories}
            state={state}
            onOpen={(categoryId, questionId, from) => {
              setEnterFrom(from);
              dispatch({ type: 'OPEN_QUESTION', categoryId, questionId });
            }}
            onRestore={(categoryId, questionId) => dispatch({ type: 'UNMARK_USED', categoryId, questionId })}
          />
        )}

        <TeamBar
          teams={state.teams}
          contractsLeft={left}
          curios={heldCurios}
          chaliceTarget={state.chalice?.targetTeamId ?? null}
          dancePartner={state.dance?.partnerTeamId ?? null}
          onUseCurio={(curioId) => {
            setAimTarget(null);
            setUsing(curioId);
          }}
          onUnuseCurio={(curioId) => dispatch({ type: 'UNUSE_CURIO', curioId })}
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
          entering={entering}
          saturnBound={saturnBoundTo(state, openKey)}
          saturnTeam={
            saturnBoundTo(state, openKey)
              ? (state.teams.find((t) => t.id === holderOf(state, CURIO_SATURN)) ?? null)
              : null
          }
          onUnbindSaturn={
            // Only while nothing has been scored here: once the points are
            // on the board, taking Saturn back would rewrite what happened.
            saturnBoundTo(state, openKey) && openKey && !state.results[openKey]
              ? () => dispatch({ type: 'UNUSE_CURIO', curioId: CURIO_SATURN })
              : undefined
          }
          onBindSaturn={
            // Shown whenever Saturn is held and unspent, on the host's
            // ruling: the signing stage is the only place the reducer will
            // take it, and the curio chip in the team bar is unreachable
            // while a question covers the screen.
            saturnHolder && !state.holdings[CURIO_SATURN]?.used && !locked
              ? () => dispatch({ type: 'USE_CURIO', curioId: CURIO_SATURN })
              : undefined
          }
          saturnHolder={saturnHolder}
          saturnImage={saturnImage}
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

      {/* Over the board and over the Deal: while it plays it covers the
          screen it is uncovering, so the click that skips it cannot also
          sign a contract. */}
      {entering ? <DealEnter onDone={() => setEnterFrom(null)} /> : null}

      {open?.kind === 'dance' && danceHolder && dancePartner && danceQuestion ? (
        <DanceView
          question={danceQuestion}
          holder={danceHolder}
          partner={dancePartner}
          revealed={open.revealed}
          awarded={open.awarded}
          step={state.dance?.step ?? 0}
          steps={state.dance?.questionIds.length ?? DANCE_QUESTIONS}
          results={state.dance?.results ?? []}
          ended={danceEnded(state.dance)}
          complete={danceComplete(state.dance)}
          total={danceTotal(state.dance)}
          undoLabel={undoableLabel(state)}
          // The music box itself: the floor and the final bow are both drawn
          // around it, and without this the dance has an empty left column.
          curio={curios.find((c) => c.id === CURIO_LAST_DANCE)}
          onBack={() => dispatch({ type: 'CLOSE_VIEW' })}
          onReveal={() => dispatch({ type: 'REVEAL_ANSWER' })}
          onScore={(verdict) => dispatch({ type: 'AWARD_DANCE_STEP', verdict })}
          onNextStep={() => dispatch({ type: 'NEXT_DANCE_STEP' })}
          onUndo={() => dispatch({ type: 'UNDO' })}
        />
      ) : null}

      {open?.kind === 'final' ? (
        <FinalView
          final={final}
          stage={open.stage}
          revealed={open.revealed}
          pot={pot}
          animate={dealAnimate}
          undoLabel={undoableLabel(state)}
          offer={
            <OfferPanel
              teams={state.teams}
              bets={state.wagers}
              eligible={eligible}
              folded={state.folded}
              onToggle={(teamId) => dispatch({ type: 'TOGGLE_FOLD', teamId })}
              onClose={() => {
                setDealAnimate(true);
                dispatch({ type: 'CLOSE_OFFER' });
              }}
            />
          }
          jester={
            <JesterHand
              animate={dealAnimate}
              titles={final.obviousList}
              onCount={() => dispatch({ type: 'SHOW_COUNTS' })}
            />
          }
          counts={
            <CountsPanel
              teams={state.teams}
              folded={state.folded}
              counts={state.counts}
              bets={state.wagers}
              context={scoringContext}
              // One press, two steps: the counts are written and the table
              // turns to the reveal. The POT IS NOT PAID HERE — the cards
              // turn first and the house pays out at the end of them, so
              // Undo can walk back through the reveal one card at a time.
              onSettle={(counts) => {
                dispatch({ type: 'SET_COUNTS', counts });
                dispatch({ type: 'SHOW_REVEAL' });
              }}
            />
          }
          results={
            <DessertResults
              teams={state.teams}
              bets={state.wagers}
              counts={state.counts}
              folded={state.folded}
              order={order}
              winners={winners}
              galaWinners={galaWinners}
              revealed={state.dessertRevealed}
              awards={state.dessertResult}
              pot={pot}
              onRevealNext={() => dispatch({ type: 'REVEAL_NEXT' })}
              // The house pays out, once every card is face up. Undoing it
              // gives every team its score back and leaves the table turned.
              onPayout={() => dispatch({ type: 'APPLY_DESSERT' })}
              // "Back to the reveal" is one Undo and nothing else, so the
              // button and the Undo in the header cannot disagree.
              onBackToReveal={() => dispatch({ type: 'UNDO' })}
              // The evening ends: Dessert is put away like any other plate,
              // and the last curtain comes down over the board behind it.
              onEndGala={() => {
                dispatch({ type: 'CLOSE_VIEW_AND_MARK_USED' });
                setThanks(true);
              }}
            />
          }
          onBack={() => dispatch({ type: 'CLOSE_VIEW' })}
          onReveal={() => dispatch({ type: 'REVEAL_ANSWER' })}
          onShowJester={() => {
            setDealAnimate(true);
            dispatch({ type: 'SHOW_JESTER_HAND' });
          }}
          onStepBack={(step) => {
            setDealAnimate(false);
            dispatch({ type: 'GO_TO_DESSERT_STEP', step });
          }}
          onUndo={() => {
            setDealAnimate(false);
            dispatch({ type: 'UNDO' });
          }}
        />
      ) : null}

      {open?.kind === 'question' && open.scoringOpen && openQuestion ? (
        <VerdictPanel
          plan={scoringPlan(openQuestion)}
          value={openQuestion.value}
          teams={state.teams}
          context={scoringContext}
          signed={signed}
          settle={(awards, verdicts) => settleAwards(state, openKey, awards, verdicts)}
          initial={openVerdicts(state)}
          onCancel={() => dispatch({ type: 'CLOSE_SCORING' })}
          onSubmit={(awards, verdicts) => dispatch({ type: 'AWARD_POINTS', awards, verdicts })}
        />
      ) : null}

      {open?.kind === 'final' && open.stage === 'wager' && !open.scoringOpen ? (
        <ScoringPanel
          teams={state.teams}
          context={scoringContext}
          wagers={state.wagers}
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

      {using && usingCurio && usingHolder ? (
        <CurioWindow
          curio={usingCurio}
          holder={usingHolder}
          teams={state.teams}
          state={state}
          canUse={usingHeld?.canUse ?? false}
          note={usingHeld?.note ?? ''}
          selected={aimTarget}
          undoLabel={undoableLabel(state)}
          onSelect={setAimTarget}
          onUse={(targetTeamId) => {
            const target = targetTeamId
              ? (state.teams.find((t) => t.id === targetTeamId) ?? null)
              : null;
            // Read before dispatching: the reducer moves these on the spot.
            const before = { holder: usingHolder.score, target: target?.score ?? 0 };
            dispatch({
              type: 'USE_CURIO',
              curioId: usingCurio.id,
              targetTeamId: targetTeamId ?? undefined,
              danceQuestionIds: usingCurio.id === CURIO_LAST_DANCE ? danceIds : undefined,
            });
            setUsing(null);
            const variant = MOMENT_OF[usingCurio.id];
            if (variant) {
              setMoment({
                variant,
                curioId: usingCurio.id,
                targetTeamId,
                before: variant === 'chain' ? before : null,
              });
            }
          }}
          onUndo={() => dispatch({ type: 'UNDO' })}
          onClose={() => setUsing(null)}
        />
      ) : null}

      {moment && momentCurio && momentHolder ? (
        <CurioMoment
          variant={moment.variant}
          curio={momentCurio}
          holder={momentHolder}
          target={momentTarget}
          before={moment.before}
          course={courseName}
          doneLabel={open ? 'Back to the question' : 'Back to the board'}
          undoLabel={undoableLabel(state)}
          onUndo={() => {
            dispatch({ type: 'UNDO' });
            setMoment(null);
          }}
          onDone={() => setMoment(null)}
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

      {picked ? (
        <SaveFileDialog
          mode="open"
          preview={previewOf(picked.state, picked.name, picked.savedAt)}
          onCancel={() => setPicked(null)}
          onPickAnother={() => {
            setPicked(null);
            pickSave();
          }}
          onConfirm={() => {
            const chosen = picked;
            setPicked(null);
            void sync.adoptSave(chosen).catch((err: unknown) => setLoadProblem((err as Error).message));
          }}
        />
      ) : null}

      {!picked && !resumeDone && sync.status.kind === 'paused' ? (
        <SaveFileDialog
          mode="resume"
          preview={previewOf(state, sync.status.name, null)}
          onCancel={() => setResumeDone(true)}
          onConfirm={() => {
            setResumeDone(true);
            void sync.resume().catch((err: unknown) => setLoadProblem((err as Error).message));
          }}
        />
      ) : null}

      {state.resetConfirmOpen ? (
        <ConfirmDialog
          eyebrow="Reset game"
          title="Start the banquet over?"
          text="Everything goes back to the first plate: every score, every played tile, the contracts, the curios and the auction, and Dessert. Team names are reset too."
          warning="Undo can’t bring it back. If you might need this game again, download a backup first."
          tone="danger"
          confirmLabel="Reset everything"
          choice={{
            label: 'Start again from the castle gate',
            checked: resetToGate,
            onChange: setResetToGate,
          }}
          aside={{
            label: 'Download a backup',
            onClick: () => downloadSave(serializeSave(state), saveFileName()),
          }}
          onCancel={() => {
            setResetToGate(false);
            dispatch({ type: 'CLOSE_RESET_CONFIRM' });
          }}
          onConfirm={() => {
            /*
             * A remembered file the browser never let us back into belongs
             * to the game that just ended. The new banquet should open with
             * a clean "Autosave to file…", not with last night's offer to
             * reconnect, so the paused chip is forgotten along with the
             * scores. A file we ARE writing to is kept: the host chose it
             * for tonight, and the reset is written to it like any other
             * change.
             */
            if (sync.status.kind === 'paused') {
              void sync.stop().catch((err: unknown) => setLoadProblem((err as Error).message));
            }
            dispatch({ type: 'RESET_GAME', toGate: resetToGate });
            setResetToGate(false);
          }}
        />
      ) : null}

      {/*
        The two transitions, last so they sit over everything. Each plays
        once and can be skipped with a click or any key; neither counts
        anything down and neither makes a sound.
      */}
      {replay === 'midnight' || (phase === 'midnight' && !seenMidnight) ? (
        <MidnightStrikes
          onDone={() => {
            setSeenMidnight(true);
            setReplay(null);
          }}
        />
      ) : null}

      {replay === 'curtain' || (state.auctionClosed && !seenCurtain) ? (
        <CurtainTransition
          eyebrow="Midnight has struck"
          title="The Main Course"
          lead="The table is set. Take your seats."
          onDone={() => {
            setSeenCurtain(true);
            setReplay(null);
          }}
        />
      ) : null}

      {thanks ? (
        <ThanksCurtain
          eyebrow="The curtain falls on the Gala of the Grotesque"
          title="Thank you"
          lead="for dining with us tonight"
          onDone={() => setThanks(false)}
        />
      ) : null}

      {/*
        The castle gate, over everything and inside .app-root so it keeps the
        look and the buttons. The board stays mounted behind it: the last
        stage pushes the gate through the camera, and what the doors open
        onto has to be the real board, not an empty page.
      */}
      {!state.opened ? (
        <OpeningGate
          teams={state.teams}
          onRename={(teamId, name) => dispatch({ type: 'SET_TEAM_NAME', teamId, name })}
          onOpen={() => dispatch({ type: 'OPEN_GATES' })}
        />
      ) : null}
    </div>
  );
}
