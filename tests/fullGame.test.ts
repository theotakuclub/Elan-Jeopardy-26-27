/**
 * One whole Gala, driven through the real reducer with the real shipped data.
 *
 * Every other test file checks one rule in isolation. This one plays the
 * game: 25 appetizer tiles, the Midnight Auction, a main course where every
 * curio is cashed in, and Dessert — asserting every team's score at each
 * checkpoint. It is here to catch what unit tests cannot: two rules that are
 * each right on their own and wrong together.
 *
 * The expected scores are kept in a ledger this file owns, added up by hand
 * as the game goes. It deliberately does NOT reuse the engine's pipeline: a
 * tally that called settleAwards would agree with a broken settleAwards.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  BoardManifestSchema,
  CONTRACTS_PER_TEAM,
  CURIO_LAST_DANCE,
  CURIO_LIFE_ORB,
  CURIO_POISONED_CHALICE,
  CURIO_SATURN,
  CURIO_SOUL_CHAIN,
  CategorySchema,
  CuriosFileSchema,
  DANCE_KEY_PREFIX,
  FINAL_CELL_KEY,
  FinalQuestionSchema,
  LastDanceFileSchema,
  awardsFor,
  canSign,
  cellKey,
  completedCount,
  contractsLeft,
  createInitialState,
  curiosLocked,
  danceComplete,
  danceCurrentQuestionId,
  danceEnded,
  danceTotal,
  deserializeSave,
  dessertWinners,
  gamePhase,
  offerEligible,
  reducer,
  saleProblem,
  scoringPlan,
  serializeSave,
  toPersisted,
} from '../src/engine';
import type { CurioData, GameState, QuestionData, Verdict } from '../src/engine';

/* -------------------------------------------------------------- the data */

const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

const board = BoardManifestSchema.parse(read('public/data/board.json'));
const categories = board.categories.map((file) =>
  CategorySchema.parse(read(`public/data/categories/${file}`)),
);
const curios: CurioData[] = CuriosFileSchema.parse(read('public/data/curios.json')).curios;
const dances: QuestionData[] = LastDanceFileSchema.parse(read('public/data/last-dance.json')).questions;
const finalQuestion = FinalQuestionSchema.parse(read('public/data/final.json'));

function curio(id: string): CurioData {
  const found = curios.find((c) => c.id === id);
  if (!found) throw new Error(`no curio ${id} in the shipped data`);
  return found;
}

function question(categoryId: string, questionId: string): QuestionData {
  const category = categories.find((c) => c.id === categoryId);
  const found = category?.questions.find((q) => q.id === questionId);
  if (!found) throw new Error(`no question ${categoryId}:${questionId} in the shipped data`);
  return found;
}

/* ----------------------------------------------------------- the helpers */

const TEAMS = ['team-1', 'team-2', 'team-3', 'team-4', 'team-5', 'team-6', 'team-7', 'team-8'];

/** What this file expects every team to be on. Kept by hand, on purpose. */
class Ledger {
  private readonly scores = new Map<string, number>(TEAMS.map((id) => [id, 0]));

  pay(teamId: string, amount: number): void {
    this.scores.set(teamId, (this.scores.get(teamId) ?? 0) + amount);
  }

  set(teamId: string, score: number): void {
    this.scores.set(teamId, score);
  }

  get(teamId: string): number {
    return this.scores.get(teamId) ?? 0;
  }

  /** Every team's expected score, as a plain object for a readable diff. */
  all(): Record<string, number> {
    return Object.fromEntries(TEAMS.map((id) => [id, this.get(id)]));
  }
}

function scoresOf(state: GameState): Record<string, number> {
  return Object.fromEntries(state.teams.map((t) => [t.id, t.score]));
}

/** Play one board tile exactly as the app does: sign, show, reveal, score, done. */
function playTile(
  state: GameState,
  categoryId: string,
  questionId: string,
  verdicts: Record<string, Verdict>,
  signers: string[] = [],
): GameState {
  const q = question(categoryId, questionId);
  let next = reducer(state, { type: 'OPEN_QUESTION', categoryId, questionId });
  for (const teamId of signers) next = reducer(next, { type: 'TOGGLE_SIGNATURE', teamId });
  next = reducer(next, { type: 'SHOW_CLUE' });
  next = reducer(next, { type: 'REVEAL_ANSWER' });
  next = reducer(next, { type: 'OPEN_SCORING' });
  next = reducer(next, {
    type: 'AWARD_POINTS',
    awards: awardsFor(scoringPlan(q), q.value, verdicts),
    verdicts,
  });
  return reducer(next, { type: 'CLOSE_VIEW_AND_MARK_USED' });
}

const right: Verdict = { kind: 'right' };
const wrong: Verdict = { kind: 'wrong' };

/** A save written and read back is the same game. */
function roundTrips(state: GameState): void {
  const file = deserializeSave(serializeSave(state));
  expect(file.ok).toBe(true);
  if (!file.ok) return;
  // The open overlay and the undo history are deliberately not saved;
  // everything else must come back untouched.
  expect(toPersisted(file.state)).toEqual(toPersisted(state));
  expect(scoresOf(file.state)).toEqual(scoresOf(state));
}

/* ----------------------------------------------------------- the whole game */

describe('a whole Gala of the Grotesque', () => {
  it('plays from the first appetizer to the last crumb of Dessert', () => {
    const books = new Ledger();
    let state = createInitialState();

    /* ============================ APPETIZERS ============================ */

    expect(gamePhase(state)).toBe('appetizers');

    // Twenty plain tiles. The right team walks one seat along each time; on
    // every fourth tile the team five seats away gets it wrong.
    const plain: Array<[string, string]> = [];
    for (const categoryId of ['pee-pee-poo-poo-hard', 'geoguessr-or-where-is-zoro', 'inumakis-spotify-playlist', 'shonen-slop']) {
      const category = categories.find((c) => c.id === categoryId);
      if (!category) throw new Error(`no category ${categoryId}`);
      for (const q of category.questions) plain.push([categoryId, q.id]);
    }
    expect(plain).toHaveLength(20);

    plain.forEach(([categoryId, questionId], i) => {
      const value = question(categoryId, questionId).value;
      const winner = TEAMS[i % TEAMS.length];
      const loser = i % 4 === 3 ? TEAMS[(i + 5) % TEAMS.length] : null;
      const verdicts: Record<string, Verdict> = { [winner]: right };
      if (loser) verdicts[loser] = wrong;
      state = playTile(state, categoryId, questionId, verdicts);
      books.pay(winner, value);
      if (loser) books.pay(loser, -value);
    });

    expect(scoresOf(state)).toEqual(books.all());
    expect(completedCount(state)).toBe(20);

    // A contract that burns: Team 1 signs and then says nothing at all.
    state = playTile(state, 'retro', 'retro-1', { 'team-2': right }, ['team-1']);
    books.pay('team-2', 200);
    expect(contractsLeft(state, 'team-1')).toBe(CONTRACTS_PER_TEAM - 1);

    // A contract that pays: Team 1's last one doubles a 400-point answer.
    state = playTile(state, 'retro', 'retro-2', { 'team-1': right, 'team-3': wrong }, ['team-1']);
    books.pay('team-1', 800);
    books.pay('team-3', -400);
    expect(contractsLeft(state, 'team-1')).toBe(0);

    // And now it is out: the engine refuses a third signature outright.
    const thirdCell = cellKey('retro', 'retro-3');
    expect(canSign(state, thirdCell, 'team-1')).toBe(false);
    const opened = reducer(state, { type: 'OPEN_QUESTION', categoryId: 'retro', questionId: 'retro-3' });
    expect(reducer(opened, { type: 'TOGGLE_SIGNATURE', teamId: 'team-1' })).toBe(opened);

    // Match the Following: 600 over seven pairs, split four and two, and a
    // team that got none of them marked wrong for the full value.
    state = playTile(state, 'match-the-following', 'mtf-3', {
      'team-4': { kind: 'count', correct: 4 },
      'team-5': { kind: 'count', correct: 2 },
      'team-6': wrong,
    });
    books.pay('team-4', 343); // round(600 × 4/7)
    books.pay('team-5', 171); // round(600 × 2/7)
    books.pay('team-6', -600);

    // I Can't Read: an 800 split 300 / 200 / 300, two parts to one team.
    state = playTile(state, 'i-cant-read', 'icr-4', {
      'team-7': { kind: 'parts', labels: ['X', 'Z'] },
      'team-8': { kind: 'parts', labels: ['Y'] },
    });
    books.pay('team-7', 600);
    books.pay('team-8', 200);

    // The split Pokémon tile: four parts of 250, two of them, and a wrong
    // answer that still costs the whole 1000.
    state = playTile(state, 'pokemon', 'pkmn-5', {
      'team-8': { kind: 'parts', labels: ['Cynthia', 'Mewtwo'] },
      'team-2': wrong,
    });
    books.pay('team-8', 500);
    books.pay('team-2', -1000);

    expect(completedCount(state)).toBe(25);
    expect(scoresOf(state)).toEqual(books.all());

    /* ============================= MIDNIGHT ============================= */

    expect(gamePhase(state)).toBe('midnight');
    roundTrips(state);

    // A sale the engine must refuse: nobody may spend what they do not have.
    const tooDear = books.get('team-3') + 100;
    expect(saleProblem(state, curio(CURIO_SOUL_CHAIN), 'team-3', tooDear)).toBe(
      `Team 3 only has ${books.get('team-3')} points`,
    );
    expect(
      reducer(state, { type: 'SELL_CURIO', curio: curio(CURIO_SOUL_CHAIN), teamId: 'team-3', price: tooDear }),
    ).toBe(state);

    // And a team with nothing left cannot bid at all, whatever the price.
    expect(books.get('team-1')).toBe(0);
    expect(saleProblem(state, curio(CURIO_SOUL_CHAIN), 'team-1', 200)).toBe(
      'Team 1 has no points to spend',
    );

    // A sale recorded against the wrong team, and taken back. The refund is
    // exactly what was paid, so the board is where it started.
    const before = scoresOf(state);
    state = reducer(state, { type: 'SELL_CURIO', curio: curio('jesters-mask'), teamId: 'team-2', price: 500 });
    expect(scoresOf(state)['team-2']).toBe(before['team-2'] - 500);
    state = reducer(state, { type: 'UNSELL_CURIO', curioId: 'jesters-mask' });
    expect(scoresOf(state)).toEqual(before);
    expect(state.holdings['jesters-mask']).toBeUndefined();

    // Six lots, six teams, one each.
    const sales: Array<[string, string, number]> = [
      ['jesters-mask', 'team-8', 400],
      [CURIO_LAST_DANCE, 'team-2', 300],
      [CURIO_POISONED_CHALICE, 'team-3', 300],
      [CURIO_SATURN, 'team-4', 300],
      [CURIO_LIFE_ORB, 'team-5', 300],
      [CURIO_SOUL_CHAIN, 'team-7', 200],
    ];
    for (const [curioId, teamId, price] of sales) {
      expect(saleProblem(state, curio(curioId), teamId, price)).toBeNull();
      state = reducer(state, { type: 'SELL_CURIO', curio: curio(curioId), teamId, price });
      // The price is paid to the house: it leaves the game.
      books.pay(teamId, -price);
      state = reducer(state, { type: 'NEXT_CURIO' });
    }
    expect(Object.keys(state.holdings)).toHaveLength(6);
    expect(scoresOf(state)).toEqual(books.all());

    state = reducer(state, { type: 'CLOSE_AUCTION' });
    expect(gamePhase(state)).toBe('main');

    /* =========================== MAIN COURSE =========================== */

    // Saturn: bound before the clue is shown, it takes everything the other
    // teams lose on that tile — a doubled contract loss included. The tile is
    // the tally question, where a WRONG answer still costs the whole 1000:
    // the bonus ceiling is on the way up only.
    state = reducer(state, {
      type: 'OPEN_QUESTION',
      categoryId: 'rias-gremory-pics',
      questionId: 'rg-5',
    });
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN });
    expect(state.saturnCell).toBe(cellKey('rias-gremory-pics', 'rg-5'));
    state = reducer(state, { type: 'TOGGLE_SIGNATURE', teamId: 'team-7' });
    state = reducer(state, { type: 'SHOW_CLUE' });
    state = reducer(state, { type: 'OPEN_SCORING' });
    const saturnTile = question('rias-gremory-pics', 'rg-5');
    const saturnVerdicts: Record<string, Verdict> = { 'team-7': wrong, 'team-8': wrong };
    state = reducer(state, {
      type: 'AWARD_POINTS',
      awards: awardsFor(scoringPlan(saturnTile), saturnTile.value, saturnVerdicts),
      verdicts: saturnVerdicts,
    });
    state = reducer(state, { type: 'CLOSE_VIEW_AND_MARK_USED' });
    books.pay('team-7', -2000); // 1000, doubled by the contract
    books.pay('team-8', -1000);
    books.pay('team-4', 3000); // Saturn eats both losses
    expect(scoresOf(state)).toEqual(books.all());

    // The Poisoned Chalice: aimed at Team 6, it halves that team's next gain
    // and is spent the moment it bites.
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_POISONED_CHALICE, targetTeamId: 'team-6' });
    state = playTile(state, 'manga-and-manhwa-panels', 'mmp-2', { 'team-6': right });
    books.pay('team-6', 200); // 400, halved
    expect(state.chalice?.firedOn).toBe(cellKey('manga-and-manhwa-panels', 'mmp-2'));

    // A second gain for the same team is untouched: the chalice is empty.
    state = playTile(state, 'manga-and-manhwa-panels', 'mmp-1', { 'team-6': right });
    books.pay('team-6', 200);
    expect(scoresOf(state)).toEqual(books.all());

    // The Life Orb, three times over.
    state = playTile(state, 'manga-and-manhwa-panels', 'mmp-3', { 'team-5': right });
    books.pay('team-5', 700); // round(600 × 1.5) − 200

    state = playTile(state, 'manga-and-manhwa-panels', 'mmp-4', { 'team-5': right }, ['team-5']);
    books.pay('team-5', 1400); // 800 doubled, no boost on a contract, − 200

    state = playTile(state, 'manga-and-manhwa-panels', 'mmp-5', { 'team-5': wrong });
    books.pay('team-5', -1200); // −1000, and the orb still charges its 200
    expect(scoresOf(state)).toEqual(books.all());

    // The Soul Chain levels two scores. It cannot be un-used — that was
    // settled on purpose — but the Undo button still takes it back whole.
    const chainBefore = scoresOf(state);
    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-1' });
    const levelled = Math.round((chainBefore['team-7'] + chainBefore['team-1']) / 2);
    expect(scoresOf(state)['team-7']).toBe(levelled);
    expect(scoresOf(state)['team-1']).toBe(levelled);

    expect(reducer(state, { type: 'UNUSE_CURIO', curioId: CURIO_SOUL_CHAIN })).toBe(state);
    state = reducer(state, { type: 'UNDO' });
    expect(scoresOf(state)).toEqual(chainBefore);
    expect(state.holdings[CURIO_SOUL_CHAIN].used).toBe(false);

    state = reducer(state, { type: 'USE_CURIO', curioId: CURIO_SOUL_CHAIN, targetTeamId: 'team-1' });
    books.set('team-7', levelled);
    books.set('team-1', levelled);
    expect(scoresOf(state)).toEqual(books.all());

    // The Last Dance: four questions off the board, flat 500 each way a step,
    // and no curio touches any of them. Team 2 holds it and drags Team 6 on.
    const beforeDance = state;
    const beforeDanceScores = scoresOf(state);
    const danceIds = dances.map((q) => q.id);

    state = reducer(state, {
      type: 'USE_CURIO',
      curioId: CURIO_LAST_DANCE,
      targetTeamId: 'team-6',
      danceQuestionIds: danceIds,
    });
    expect(state.open).toMatchObject({ kind: 'dance', questionId: danceIds[0] });
    expect(state.dance).toMatchObject({ partnerTeamId: 'team-6', step: 0, results: [] });

    // Two steps right, then a misstep: the music stops on question 3 of 4.
    for (const verdict of ['right', 'right', 'wrong'] as const) {
      expect(danceCurrentQuestionId(state.dance)).toBe(danceIds[state.dance!.step]);
      state = reducer(state, { type: 'REVEAL_ANSWER' });
      state = reducer(state, { type: 'AWARD_DANCE_STEP', verdict });
      books.pay('team-2', verdict === 'right' ? 500 : -500);
      books.pay('team-6', verdict === 'right' ? 500 : -500);
      expect(scoresOf(state)).toEqual(books.all());
      state = reducer(state, { type: 'NEXT_DANCE_STEP' });
    }

    expect(danceEnded(state.dance)).toBe(true);
    expect(danceComplete(state.dance)).toBe(false);
    expect(danceTotal(state.dance)).toBe(500);
    expect(state.dance?.results).toEqual(['right', 'right', 'wrong']);
    // The fourth question was never danced, so it paid nothing.
    expect(state.results[DANCE_KEY_PREFIX + danceIds[3]]).toBeUndefined();

    state = reducer(state, { type: 'CLOSE_VIEW' });
    // A dance is not a tile, however many steps it ran: it must not drag the
    // board towards Dessert.
    expect(completedCount(state)).toBe(31);
    expect(scoresOf(state)).toEqual(books.all());

    // The other way it can end, danced from the same point in the same game:
    // all four right is 2,000 each, and the fourth step is the last one.
    {
      let perfect = reducer(beforeDance, {
        type: 'USE_CURIO',
        curioId: CURIO_LAST_DANCE,
        targetTeamId: 'team-6',
        danceQuestionIds: danceIds,
      });
      for (let i = 0; i < 4; i += 1) {
        expect(danceCurrentQuestionId(perfect.dance)).toBe(danceIds[i]);
        perfect = reducer(perfect, { type: 'AWARD_DANCE_STEP', verdict: 'right' });
        perfect = reducer(perfect, { type: 'NEXT_DANCE_STEP' });
      }
      expect(danceComplete(perfect.dance)).toBe(true);
      expect(danceEnded(perfect.dance)).toBe(false);
      expect(danceTotal(perfect.dance)).toBe(2000);
      expect(danceCurrentQuestionId(perfect.dance)).toBeNull();
      expect(scoresOf(perfect)).toEqual({
        ...beforeDanceScores,
        'team-2': beforeDanceScores['team-2'] + 2000,
        'team-6': beforeDanceScores['team-6'] + 2000,
      });
      // Still no tile, and the music box is spent either way.
      expect(completedCount(perfect)).toBe(31);
      expect(perfect.holdings[CURIO_LAST_DANCE].used).toBe(true);
    }

    // The Jester's Mask swaps a place in the buzz order, which happens in the
    // room. All the app records is that Team 8 has spent it.
    state = reducer(state, { type: 'USE_CURIO', curioId: 'jesters-mask' });
    expect(state.holdings['jesters-mask'].used).toBe(true);
    expect(scoresOf(state)).toEqual(books.all());

    // Scoring a tile again corrects it; it never pays twice.
    const scored = scoresOf(state);
    state = playTile(state, 'manga-and-manhwa-panels', 'mmp-1', { 'team-6': right });
    expect(scoresOf(state)).toEqual(scored);
    // ...and changing the verdict pays the difference, not the whole thing.
    state = playTile(state, 'manga-and-manhwa-panels', 'mmp-1', { 'team-6': wrong });
    books.pay('team-6', -400); // the +200 it had is taken back, and 200 lost
    expect(scoresOf(state)).toEqual(books.all());
    state = playTile(state, 'manga-and-manhwa-panels', 'mmp-1', { 'team-6': right });
    books.pay('team-6', 400);
    expect(scoresOf(state)).toEqual(books.all());

    /* ---- the invariant: re-scoring everything changes nothing ---- */

    const settled = scoresOf(state);
    for (const [key, result] of Object.entries(state.results)) {
      if (key === FINAL_CELL_KEY || key.startsWith(DANCE_KEY_PREFIX)) continue;
      const [categoryId, questionId] = key.split(':');
      let again = reducer(state, { type: 'OPEN_QUESTION', categoryId, questionId });
      const q = question(categoryId, questionId);
      again = reducer(again, {
        type: 'AWARD_POINTS',
        awards: awardsFor(scoringPlan(q), q.value, result.verdicts),
        verdicts: result.verdicts,
      });
      expect(scoresOf(again), `re-scoring ${key} moved the board`).toEqual(settled);
    }

    roundTrips(state);

    /* ============================= DESSERT ============================= */

    state = reducer(state, { type: 'OPEN_FINAL' });
    expect(gamePhase(state)).toBe('dessert');
    expect(curiosLocked(state)).toBe(true);
    expect(finalQuestion.category).toBeTruthy();

    // Dessert is the end of the line for a curio nobody cashed in.
    expect(reducer(state, { type: 'USE_CURIO', curioId: CURIO_SATURN })).toBe(state);

    // Team 7 is buried, so it bets on credit; everyone else bets what it has.
    expect(books.get('team-7')).toBeLessThanOrEqual(0);
    const bets: Record<string, number> = {
      'team-1': 300,
      'team-2': 400,
      'team-3': 400,
      'team-4': 500,
      'team-5': 200,
      'team-6': 400,
      'team-7': 1000, // out of points, and still allowed its 1000
      'team-8': 100,
    };
    state = reducer(state, { type: 'SET_WAGERS', wagers: bets });
    expect(state.wagers).toEqual(bets);

    // The jester's Offer reaches the bottom of the room, and Team 7 takes it.
    const eligible = offerEligible(state);
    expect(eligible).toContain('team-7');
    state = reducer(state, { type: 'TOGGLE_FOLD', teamId: 'team-7' });
    state = reducer(state, { type: 'CLOSE_OFFER' });
    expect(state.open).toMatchObject({ stage: 'clue' });

    // The three cards are dealt, the lists are written, and the jester opens
    // his sealed hand before a single count is taken.
    expect(finalQuestion.prompts).toHaveLength(3);
    expect(finalQuestion.obviousList.length).toBeGreaterThan(0);
    state = reducer(state, { type: 'SHOW_JESTER_HAND' });
    expect(state.open).toMatchObject({ stage: 'jester' });
    state = reducer(state, { type: 'SHOW_COUNTS' });
    expect(state.open).toMatchObject({ stage: 'counts' });

    // The counts, with two teams tied at the top.
    const counts: Record<string, number> = {
      'team-1': 11,
      'team-2': 11,
      'team-3': 7,
      'team-4': 4,
      'team-5': 2,
      'team-6': -1,
      'team-8': 9,
    };
    state = reducer(state, { type: 'SET_COUNTS', counts });
    state = reducer(state, { type: 'APPLY_DESSERT' });
    expect(dessertWinners(state).sort()).toEqual(['team-1', 'team-2']);

    // Each winner takes the smaller of the two bets from every other standing
    // team, and the two of them split what each loser pays.
    //   Team 1 bet 300: 150 + 150 + 100 + 150 + 50 = 600
    //   Team 2 bet 400: 200 + 200 + 100 + 200 + 50 = 750
    books.pay('team-1', 600);
    books.pay('team-2', 750);
    books.pay('team-3', -(150 + 200));
    books.pay('team-4', -(150 + 200)); // it bet 500, but no winner risked that much
    books.pay('team-5', -(100 + 100)); // it only bet 200, so 200 is all it can lose
    books.pay('team-6', -(150 + 200));
    books.pay('team-8', -(50 + 50));
    expect(scoresOf(state)).toEqual(books.all());
    // The folded team is untouched, and the round moved points without
    // making any: the house takes nothing at Dessert.
    expect(scoresOf(state)['team-7']).toBe(books.get('team-7'));

    // The guides recount: Team 8 actually had the most. The old settlement
    // comes off first, exactly, and the new one goes on.
    state = reducer(state, { type: 'SET_COUNTS', counts: { ...counts, 'team-8': 14 } });
    // A recount steps the screen back off the reveal to the counts.
    expect(state.open).toMatchObject({ stage: 'counts', awarded: false });
    books.pay('team-1', -600);
    books.pay('team-2', -750);
    books.pay('team-3', 350);
    books.pay('team-4', 350);
    books.pay('team-5', 200);
    books.pay('team-6', 350);
    books.pay('team-8', 100);
    expect(scoresOf(state)).toEqual(books.all());

    state = reducer(state, { type: 'APPLY_DESSERT' });
    expect(dessertWinners(state)).toEqual(['team-8']);
    // Team 8 only risked 100, so 100 is all it can take from anyone.
    books.pay('team-8', 100 * 6);
    for (const teamId of ['team-1', 'team-2', 'team-3', 'team-4', 'team-5', 'team-6']) {
      books.pay(teamId, -100);
    }
    expect(scoresOf(state)).toEqual(books.all());

    const total = state.teams.reduce((sum, t) => sum + t.score, 0);
    expect(total).toBe(TEAMS.reduce((sum, id) => sum + books.get(id), 0));
  });
});
