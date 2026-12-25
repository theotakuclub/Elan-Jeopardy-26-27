import { describe, expect, it } from 'vitest';
import { ContentLoadError, loadContent } from '../src/engine';

/** A fake fetch over an in-memory file map. */
function fakeFetch(files: Record<string, string>) {
  return async (url: string): Promise<Response> => {
    const path = url.replace(/^\//, '');
    if (!(path in files)) return new Response('', { status: 404 });
    return new Response(files[path], { status: 200 });
  };
}

const question = (i: number) => ({
  id: `q-${i}`,
  value: i * 100,
  type: 'text',
  prompt: `Question ${i}?`,
  answer: { text: `Answer ${i}` },
});

const category = {
  id: 'only',
  name: 'Only Category',
  questions: [1, 2, 3, 4, 5].map(question),
};

const final = {
  id: 'final-authors',
  category: 'Famous Authors',
  value: 0,
  type: 'text',
  prompt: 'Who wrote it?',
  prompts: ['A masked character', 'A cursed meal', 'A soul signed away'],
  obviousList: ['Naruto', 'One Piece'],
  answer: { text: 'Who is Cervantes?' },
};

const curios = {
  curios: [{ id: 'jesters-mask', name: "Jester's Mask", effect: 'Swap places.', startingBid: 400 }],
};

const good = {
  'data/board.json': JSON.stringify({ categories: ['only.json'] }),
  'data/categories/only.json': JSON.stringify(category),
  'data/final.json': JSON.stringify(final),
  'data/curios.json': JSON.stringify(curios),
  'data/last-dance.json': JSON.stringify({
    questions: [
      { id: 'dance-1', value: 500, type: 'text', prompt: 'One?', answer: { text: 'A' } },
      { id: 'dance-2', value: 500, type: 'text', prompt: 'Two?', answer: { text: 'B' } },
      { id: 'dance-3', value: 500, type: 'text', prompt: 'Three?', answer: { text: 'C' } },
      { id: 'dance-4', value: 500, type: 'text', prompt: 'Four?', answer: { text: 'D' } },
    ],
  }),
};

describe('loadContent', () => {
  it('loads the manifest, categories and final question', async () => {
    const content = await loadContent({ fetch: fakeFetch(good) });
    expect(content.categories).toHaveLength(1);
    expect(content.categories[0].name).toBe('Only Category');
    expect(content.final.category).toBe('Famous Authors');
    expect(content.curios.map((c) => c.id)).toEqual(['jesters-mask']);
    expect(content.danceQuestions.map((q) => q.id)).toEqual(['dance-1', 'dance-2', 'dance-3', 'dance-4']);
  });

  it('reports a missing file by name instead of showing a blank screen', async () => {
    const { 'data/categories/only.json': _removed, ...files } = good;
    void _removed;

    await expect(loadContent({ fetch: fakeFetch(files) })).rejects.toThrow(ContentLoadError);
    const error = await loadContent({ fetch: fakeFetch(files) }).catch((e: ContentLoadError) => e);
    expect(error).toBeInstanceOf(ContentLoadError);
    expect((error as ContentLoadError).issues[0]).toMatchObject({
      file: 'data/categories/only.json',
      field: '(file)',
    });
    expect((error as ContentLoadError).issues[0].problem).toContain('HTTP 404');
  });

  it('reports unparseable JSON with the file name', async () => {
    const files = { ...good, 'data/categories/only.json': '{ "id": "only", ' };
    const error = await loadContent({ fetch: fakeFetch(files) }).catch((e: ContentLoadError) => e);
    expect((error as ContentLoadError).issues[0].problem).toContain('not valid JSON');
  });

  it('collects problems from several files in one pass', async () => {
    const files = {
      ...good,
      'data/categories/only.json': JSON.stringify({ ...category, questions: [question(1)] }),
      'data/final.json': JSON.stringify({ ...final, answer: undefined }),
    };
    const error = (await loadContent({ fetch: fakeFetch(files) }).catch((e: ContentLoadError) => e)) as ContentLoadError;
    const names = new Set(error.issues.map((i) => i.file));
    expect(names).toEqual(new Set(['data/categories/only.json', 'data/final.json']));
  });

  it('fails clearly when the manifest itself is wrong', async () => {
    const files = { ...good, 'data/board.json': JSON.stringify({ categories: [] }) };
    const error = (await loadContent({ fetch: fakeFetch(files) }).catch((e: ContentLoadError) => e)) as ContentLoadError;
    expect(error.issues[0].file).toBe('data/board.json');
    expect(error.issues[0].field).toBe('categories');
  });
});
