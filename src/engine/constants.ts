/**
 * Engine constants. Pure data — no React, no DOM, no CSS.
 */

/** Questions in every category. The board is CATEGORY_COUNT x QUESTIONS_PER_CATEGORY. */
export const QUESTIONS_PER_CATEGORY = 5;

/** Categories on the board. */
export const CATEGORY_COUNT = 10;

/**
 * A prompt longer than this is reported to the theme as
 * data-prompt-length="long". Match-the-following clues carry a list of options
 * and need to be set smaller than a one-line clue; the theme decides by how
 * much. Measured in characters of the raw prompt.
 */
export const LONG_PROMPT_CHARS = 120;

/**
 * How many pictures one question may carry. The gallery lays them out in rows;
 * past this they are too small to read across a room.
 */
export const MAX_IMAGES_PER_QUESTION = 16;

/** How many parts a multi-part answer may be split into. */
export const MAX_ANSWER_PARTS = 8;

/** How many rows a two-column matching table may have. */
export const MAX_MATCH_ROWS = 12;

/** Teams in the bottom bar. */
export const TEAM_COUNT = 8;

/** Where the board manifest, category files and final question live (under /public). */
export const DATA_ROOT = 'data';
export const BOARD_MANIFEST_PATH = `${DATA_ROOT}/board.json`;
export const CATEGORY_DIR = `${DATA_ROOT}/categories`;
export const FINAL_PATH = `${DATA_ROOT}/final.json`;
export const CURIOS_PATH = `${DATA_ROOT}/curios.json`;

/** localStorage key and payload version. Bump the version to invalidate old saves. */
export const STORAGE_KEY = 'elan-jeopardy:game-state';
export const STORAGE_VERSION = 1;

/**
 * How many board tiles are played before the Midnight Auction interrupts the
 * game. The board is split into Appetizers (the tiles up to here) and the Main
 * Course (the rest), with the auction between them.
 */
export const MIDNIGHT_AFTER_TILES = 25;

/**
 * How many Deal with the Devil contracts each team may sign across the whole
 * game. A signature doubles what that team wins or loses on one question, and
 * is spent the moment it is made — whether or not the team then answers.
 */
export const CONTRACTS_PER_TEAM = 2;

/**
 * How much one raise adds at the Midnight Auction. Bidding happens out loud —
 * guides raise hands — so this is DISPLAY ONLY: it tells the host and the room
 * what a raise is worth. The price that is recorded is whatever the host types.
 */
export const BID_STEP = 50;

/* ------------------------------------------------------------------------ *
 * Curio ids the engine has rules for.
 *
 * Curios are data, but three of them change how a question pays, and the
 * engine has to recognise those three by name. Naming them here keeps the
 * strings out of the pipeline, so a renamed curio is one edit.
 * ------------------------------------------------------------------------ */
export const CURIO_LIFE_ORB = 'life-orb';
export const CURIO_POISONED_CHALICE = 'poisoned-chalice';
export const CURIO_SATURN = 'saturn-devouring-his-son';
/**
 * The Jester's Mask changes nothing the engine can see — the host calls the
 * new buzz order out loud — but the screens name it to show the right
 * wording and the right moment, so its id belongs here with the rest.
 */
export const CURIO_JESTERS_MASK = 'jesters-mask';

/** Life Orb: a correct answer pays this much more... */
export const LIFE_ORB_BOOST = 1.5;
/** ...and answering at all costs this much, right or wrong. */
export const LIFE_ORB_COST = 200;

/* ------------------------------------------------------------------------ *
 * The Last Dance: a question played off the board, by two teams alone.
 * ------------------------------------------------------------------------ */
export const CURIO_LAST_DANCE = 'the-last-dance';
export const CURIO_SOUL_CHAIN = 'soul-chain';
export const LAST_DANCE_PATH = `${DATA_ROOT}/last-dance.json`;

/**
 * The practice round. Deliberately NOT loaded with the rest: How to play is
 * a lesson, and a lesson that will not parse must never keep the Gala off
 * the board. It is fetched the first time the host opens it.
 */
export const TUTORIAL_PATH = `${DATA_ROOT}/tutorial.json`;
/** What one dance question is worth, to both teams at once. */
export const LAST_DANCE_VALUE = 500;
/**
 * Dance results are keyed apart from the board, so a dance can never be
 * mistaken for a tile — by the midnight count or by anything else.
 */
export const DANCE_KEY_PREFIX = 'dance:';
/**
 * How many questions one Last Dance runs through. The curio promises four
 * 500-point questions, so last-dance.json holds exactly four and a dance is
 * started with exactly four.
 */
export const DANCE_QUESTIONS = 4;

/**
 * Columns on the practice board. Two, not ten: How to play is a lesson, and
 * the board stands beside the five steps that explain it.
 */
export const TUTORIAL_CATEGORIES = 2;

/* ------------------------------------------------------------------------ *
 * Dessert — the Gala's Final Jeopardy.
 * ------------------------------------------------------------------------ */
/**
 * What a team with nothing left may still bet. Being wiped out before Dessert
 * should not mean sitting it out. Set to 0 to stop broke teams betting at all.
 */
export const DESSERT_BROKE_MAX_BET: number = 1000;

/** How many teams, from the bottom of the board, the jester offers the fold to. */
/** How many prompts the jester deals at Dessert: cards A, B and C. */
export const DESSERT_PROMPTS = 3;
/** The most names the jester's sealed list may hold. */
export const DESSERT_OBVIOUS_MAX = 20;
export const DESSERT_OFFER_TEAMS = 3;
