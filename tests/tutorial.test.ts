/**
 * The practice round's data.
 *
 * How to play is a lesson, and the thing it teaches is the real game, so the
 * practice questions are ordinary questions: the same shape, read by the same
 * components. What these tests watch is the one thing that is different — the
 * coach lines — and the promise that a broken practice file is the practice's
 * problem and nobody else's.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ContentLoadError, QUESTIONS_PER_CATEGORY, TUTORIAL_CATEGORIES, TutorialSchema, loadContent, loadTutorial } from '../src/engine';
import type { TutorialQuestionData } from '../src/engine';

/**
 * The length at which the question view stands a one-picture clue's words
 * beside the picture instead of over it. Mirrored from QuestionView, which
 * keeps it to itself: this test only needs to know the two practice picture
 * questions fall on opposite sides of it.
 */
const BESIDE_PROMPT_CHARS = 64;

const DATA = join(process.cwd(), 'public', 'data');
const shipped = () => JSON.parse(readFileSync(join(DATA, 'tutorial.json'), 'utf8')) as unknown;

describe('the shipped practice round', () => {
  it('passes its own schema', () => {
    const result = TutorialSchema.safeParse(shipped());
    expect(result.error?.issues ?? []).toEqual([]);
    expect(result.success).toBe(true);
  });

  it('is two columns of five, covering every kind of question the night can show', () => {
    const file = TutorialSchema.parse(shipped());
    expect(file.categories).toHaveLength(TUTORIAL_CATEGORIES);
    for (const category of file.categories) {
      expect(category.questions).toHaveLength(QUESTIONS_PER_CATEGORY);
    }
    const kindOf = (q: TutorialQuestionData): string => {
      if (q.match) return q.media?.images ? 'match-pictures' : 'match';
      if (q.answer.parts) return 'parts';
      if (q.media?.audio && q.media.images) return 'image-audio';
      if (q.media?.audio) return 'audio';
      if (q.media?.images) return q.media.images.length > 1 ? 'gallery' : 'image';
      return 'text';
    };
    const kinds = file.categories.flatMap((c) => c.questions.map(kindOf));
    // Eight kinds over ten tiles: words and pictures each come twice on
    // purpose, once plain and once as the harder version the kit draws —
    // "Words · hard" at 1,000, and a picture with a written clue beside it.
    expect(kinds).toEqual([
      'text', 'audio', 'parts', 'match', 'text',
      'image', 'image', 'gallery', 'match-pictures', 'image-audio',
    ]);
  });

  it('stands the second picture question beside its clue, not over it', () => {
    const file = TutorialSchema.parse(shipped());
    const [plain, withClue] = file.categories[1].questions;
    // The question view picks its layout from the prompt's length: a short
    // caption sits over the picture, a long instruction beside it. That is
    // what makes "Picture" and "Picture + clue" two different lessons.
    expect(plain.prompt?.length).toBeLessThan(BESIDE_PROMPT_CHARS);
    expect(withClue.prompt?.length).toBeGreaterThan(BESIDE_PROMPT_CHARS);
  });

  it('coaches every tile, twice: what it asks, and how it is scored', () => {
    const file = TutorialSchema.parse(shipped());
    for (const category of file.categories) {
      for (const question of category.questions) {
        expect(question.coach, `${question.id} has no coach lines`).toBeDefined();
        expect(question.coach?.question.length, `${question.id} question line`).toBeGreaterThan(20);
        expect(question.coach?.answer.length, `${question.id} answer line`).toBeGreaterThan(20);
      }
    }
  });

  it('pays what the tile says: three parts of 200 make the 600', () => {
    const file = TutorialSchema.parse(shipped());
    const parts = file.categories[0].questions.find((q) => q.answer.parts);
    expect(parts?.value).toBe(600);
    expect(parts?.answer.parts?.map((p) => p.points)).toEqual([200, 200, 200]);
  });

  it('refuses a column that is not five questions long', () => {
    const file = TutorialSchema.parse(shipped());
    const short = { categories: [{ ...file.categories[0], questions: file.categories[0].questions.slice(0, 4) }, file.categories[1]] };
    expect(TutorialSchema.safeParse(short).success).toBe(false);
  });

  it('refuses a coach line that is there but empty', () => {
    const file = TutorialSchema.parse(shipped());
    const blank = structuredClone(file) as { categories: { questions: { coach?: { question: string; answer: string } }[] }[] };
    blank.categories[0].questions[0].coach = { question: '', answer: 'Scored like words.' };
    expect(TutorialSchema.safeParse(blank).success).toBe(false);
  });

  it('refuses two columns with the same id', () => {
    const file = TutorialSchema.parse(shipped());
    const twins = { categories: [file.categories[0], { ...file.categories[1], id: file.categories[0].id }] };
    expect(TutorialSchema.safeParse(twins).success).toBe(false);
  });
});

describe('a broken practice round', () => {
  const ok = (body: unknown): Response =>
    new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

  const realFiles = (url: string): Promise<Response> => {
    const path = url.replace(/^\//, '');
    return Promise.resolve(ok(JSON.parse(readFileSync(join(process.cwd(), 'public', path), 'utf8'))));
  };

  it('keeps itself to itself: the Gala still loads', async () => {
    // Every real file served as it ships; only the lesson is rubble.
    const fetchFn = (url: string): Promise<Response> =>
      url.endsWith('tutorial.json') ? Promise.resolve(ok({ categories: [] })) : realFiles(url);

    const content = await loadContent({ fetch: fetchFn });
    expect(content.categories).toHaveLength(10);

    await expect(loadTutorial({ fetch: fetchFn })).rejects.toBeInstanceOf(ContentLoadError);
  });

  it('says which field is wrong, in the words the host can find', async () => {
    const file = TutorialSchema.parse(shipped()) as { categories: { questions: { value: number }[] }[] };
    file.categories[0].questions[2].value = 7;
    const fetchFn = (): Promise<Response> => Promise.resolve(ok(file));
    const error = await loadTutorial({ fetch: fetchFn }).catch((e: unknown) => e as ContentLoadError);
    expect(error).toBeInstanceOf(ContentLoadError);
    expect((error as ContentLoadError).issues[0].file).toBe('data/tutorial.json');
    expect((error as ContentLoadError).issues[0].field).toContain('categories[0].questions[2]');
  });

  it('reports a file that is not there at all', async () => {
    const fetchFn = (): Promise<Response> => Promise.resolve(new Response('', { status: 404 }));
    const error = await loadTutorial({ fetch: fetchFn }).catch((e: unknown) => e as ContentLoadError);
    expect((error as ContentLoadError).issues[0].problem).toContain('404');
  });
});
