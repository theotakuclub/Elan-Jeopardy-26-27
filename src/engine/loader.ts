/**
 * Loading and validating the game content from /public/data.
 *
 * Pure except for the injected `fetch`, so the validation half is unit-testable
 * with no network and no DOM.
 */
import { z } from 'zod';
import { Category } from './Category';
import { BOARD_MANIFEST_PATH, CATEGORY_DIR, CURIOS_PATH, FINAL_PATH, LAST_DANCE_PATH, TUTORIAL_PATH } from './constants';
import { BoardManifestSchema, CategorySchema, CuriosFileSchema, FinalQuestionSchema, LastDanceFileSchema, TutorialSchema } from './schema';
import type { CurioData, FinalQuestionData, QuestionData, TutorialData } from './schema';
import type { GameContent } from './types';

/** One readable problem: which file, which field, what is wrong. */
export interface LoadIssue {
  file: string;
  field: string;
  problem: string;
}

/** Thrown when any data file is missing or malformed. Carries every issue found. */
export class ContentLoadError extends Error {
  readonly issues: LoadIssue[];

  constructor(issues: LoadIssue[]) {
    super(
      issues.length === 1
        ? `${issues[0].file}: ${issues[0].field} — ${issues[0].problem}`
        : `${issues.length} problems found in the question data`,
    );
    this.name = 'ContentLoadError';
    this.issues = issues;
  }
}

/** Render a Zod path as something a human editing JSON can find: questions[2].answer.text */
export function formatPath(path: ReadonlyArray<PropertyKey>): string {
  if (path.length === 0) return '(whole file)';
  return path.reduce<string>((acc, part) => {
    if (typeof part === 'number') return `${acc}[${part}]`;
    return acc === '' ? String(part) : `${acc}.${String(part)}`;
  }, '');
}

export function issuesFromZodError(file: string, error: z.ZodError): LoadIssue[] {
  return error.issues.map((issue) => ({
    file,
    field: formatPath(issue.path),
    problem: issue.message,
  }));
}

/**
 * Validate one already-parsed category file.
 * Returns a Category, or the list of problems with it. Never throws.
 */
export function validateCategory(file: string, raw: unknown): { ok: true; category: Category } | { ok: false; issues: LoadIssue[] } {
  const result = CategorySchema.safeParse(raw);
  if (!result.success) return { ok: false, issues: issuesFromZodError(file, result.error) };
  return { ok: true, category: new Category(result.data) };
}

/** Validate one already-parsed final.json. Never throws. */
export function validateFinal(file: string, raw: unknown): { ok: true; final: FinalQuestionData } | { ok: false; issues: LoadIssue[] } {
  const result = FinalQuestionSchema.safeParse(raw);
  if (!result.success) return { ok: false, issues: issuesFromZodError(file, result.error) };
  return { ok: true, final: result.data };
}

/** Validate one already-parsed curios.json. Never throws. */
export function validateCurios(file: string, raw: unknown): { ok: true; curios: CurioData[] } | { ok: false; issues: LoadIssue[] } {
  const result = CuriosFileSchema.safeParse(raw);
  if (!result.success) return { ok: false, issues: issuesFromZodError(file, result.error) };
  return { ok: true, curios: result.data.curios };
}

/** Validate one already-parsed last-dance.json. Never throws. */
export function validateLastDance(file: string, raw: unknown): { ok: true; questions: QuestionData[] } | { ok: false; issues: LoadIssue[] } {
  const result = LastDanceFileSchema.safeParse(raw);
  if (!result.success) return { ok: false, issues: issuesFromZodError(file, result.error) };
  return { ok: true, questions: result.data.questions };
}

/** Validate one already-parsed tutorial.json. Never throws. */
export function validateTutorial(file: string, raw: unknown): { ok: true; tutorial: TutorialData } | { ok: false; issues: LoadIssue[] } {
  const result = TutorialSchema.safeParse(raw);
  if (!result.success) return { ok: false, issues: issuesFromZodError(file, result.error) };
  return { ok: true, tutorial: result.data };
}

export type FetchLike = (url: string) => Promise<Response>;

export interface LoadOptions {
  fetch?: FetchLike;
  /** Site base path, e.g. Vite's import.meta.env.BASE_URL. Defaults to "/". */
  base?: string;
}

function join(base: string, path: string): string {
  return `${base.endsWith('/') ? base : `${base}/`}${path}`;
}

async function readJson(
  fetchFn: FetchLike,
  url: string,
  file: string,
): Promise<{ ok: true; data: unknown } | { ok: false; issues: LoadIssue[] }> {
  let response: Response;
  try {
    response = await fetchFn(url);
  } catch (err) {
    return { ok: false, issues: [{ file, field: '(file)', problem: `could not be fetched: ${(err as Error).message}` }] };
  }
  if (!response.ok) {
    return { ok: false, issues: [{ file, field: '(file)', problem: `not found or unreadable (HTTP ${response.status})` }] };
  }
  const text = await response.text();
  try {
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch (err) {
    return { ok: false, issues: [{ file, field: '(file)', problem: `is not valid JSON — ${(err as Error).message}` }] };
  }
}

/**
 * Load the manifest, every category it lists, and the final question.
 * Collects every problem across every file before throwing, so the host can fix
 * them all in one pass instead of one reload at a time.
 */
export async function loadContent(options: LoadOptions = {}): Promise<GameContent> {
  const fetchFn = options.fetch ?? ((url: string) => fetch(url));
  const base = options.base ?? '/';

  const manifestRaw = await readJson(fetchFn, join(base, BOARD_MANIFEST_PATH), BOARD_MANIFEST_PATH);
  if (!manifestRaw.ok) throw new ContentLoadError(manifestRaw.issues);

  const manifest = BoardManifestSchema.safeParse(manifestRaw.data);
  if (!manifest.success) throw new ContentLoadError(issuesFromZodError(BOARD_MANIFEST_PATH, manifest.error));

  const issues: LoadIssue[] = [];
  const categories: Category[] = [];

  const files = manifest.data.categories;
  const loaded = await Promise.all(
    files.map(async (name) => {
      const file = `${CATEGORY_DIR}/${name}`;
      return { file, result: await readJson(fetchFn, join(base, file), file) };
    }),
  );

  for (const { file, result } of loaded) {
    if (!result.ok) {
      issues.push(...result.issues);
      continue;
    }
    const validated = validateCategory(file, result.data);
    if (!validated.ok) {
      issues.push(...validated.issues);
      continue;
    }
    categories.push(validated.category);
  }

  const seenIds = new Set<string>();
  for (const category of categories) {
    if (seenIds.has(category.id)) {
      issues.push({ file: BOARD_MANIFEST_PATH, field: 'categories', problem: `two categories share the id "${category.id}"` });
    }
    seenIds.add(category.id);
  }

  const finalRaw = await readJson(fetchFn, join(base, FINAL_PATH), FINAL_PATH);
  let final: FinalQuestionData | null = null;
  if (!finalRaw.ok) {
    issues.push(...finalRaw.issues);
  } else {
    const validated = validateFinal(FINAL_PATH, finalRaw.data);
    if (validated.ok) final = validated.final;
    else issues.push(...validated.issues);
  }

  const curiosRaw = await readJson(fetchFn, join(base, CURIOS_PATH), CURIOS_PATH);
  let curios: CurioData[] = [];
  if (!curiosRaw.ok) {
    issues.push(...curiosRaw.issues);
  } else {
    const validated = validateCurios(CURIOS_PATH, curiosRaw.data);
    if (validated.ok) curios = validated.curios;
    else issues.push(...validated.issues);
  }

  const danceRaw = await readJson(fetchFn, join(base, LAST_DANCE_PATH), LAST_DANCE_PATH);
  let danceQuestions: QuestionData[] = [];
  if (!danceRaw.ok) {
    issues.push(...danceRaw.issues);
  } else {
    const validated = validateLastDance(LAST_DANCE_PATH, danceRaw.data);
    if (validated.ok) danceQuestions = validated.questions;
    else issues.push(...validated.issues);
  }

  if (issues.length > 0) throw new ContentLoadError(issues);
  return { categories, final: final as FinalQuestionData, curios, danceQuestions };
}

/**
 * Load the practice round, on its own.
 *
 * Separate from loadContent on purpose: the Gala must open even when the
 * lesson is broken. Whatever is wrong with tutorial.json is reported inside
 * How to play and nowhere else.
 */
export async function loadTutorial(options: LoadOptions = {}): Promise<TutorialData> {
  const fetchFn = options.fetch ?? ((url: string) => fetch(url));
  const base = options.base ?? '/';

  const raw = await readJson(fetchFn, join(base, TUTORIAL_PATH), TUTORIAL_PATH);
  if (!raw.ok) throw new ContentLoadError(raw.issues);

  const validated = validateTutorial(TUTORIAL_PATH, raw.data);
  if (!validated.ok) throw new ContentLoadError(validated.issues);
  return validated.tutorial;
}
