import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CategorySchema, QUESTIONS_PER_CATEGORY, validateCategory, validateFinal } from '../src/engine';

const DATA = join(process.cwd(), 'public', 'data');

function validQuestion(overrides: Record<string, unknown> = {}) {
  return {
    id: 'q-1',
    value: 100,
    type: 'text',
    prompt: 'This city on the Seine is the capital of France.',
    answer: { text: 'What is Paris?' },
    ...overrides,
  };
}

function validCategory(questions = Array.from({ length: QUESTIONS_PER_CATEGORY }, (_, i) => validQuestion({ id: `q-${i + 1}`, value: (i + 1) * 100 }))) {
  return { id: 'world-capitals', name: 'World Capitals', questions };
}

describe('a valid category file', () => {
  it('parses', () => {
    const result = validateCategory('categories/world-capitals.json', validCategory());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.category.name).toBe('World Capitals');
      expect(result.category.values).toEqual([100, 200, 300, 400, 500]);
    }
  });

  it('allows each category its own point values', () => {
    const high = validCategory(
      Array.from({ length: QUESTIONS_PER_CATEGORY }, (_, i) => validQuestion({ id: `q-${i + 1}`, value: (i + 1) * 200 })),
    );
    const result = validateCategory('categories/high.json', high);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.category.values).toEqual([200, 400, 600, 800, 1000]);
  });
});

describe('the wrong number of questions', () => {
  it('is rejected when there are too few', () => {
    const result = validateCategory('categories/short.json', validCategory([validQuestion()]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues).toHaveLength(1);
      expect(result.issues[0].field).toBe('questions');
      expect(result.issues[0].problem).toContain(`exactly ${QUESTIONS_PER_CATEGORY} questions`);
      expect(result.issues[0].file).toBe('categories/short.json');
    }
  });

  it('is rejected when there are too many', () => {
    const six = Array.from({ length: 6 }, (_, i) => validQuestion({ id: `q-${i + 1}` }));
    const result = validateCategory('categories/long.json', validCategory(six));
    expect(result.ok).toBe(false);
  });
});

describe('a missing field', () => {
  it('names the exact path of a missing answer', () => {
    const broken = validCategory();
    delete (broken.questions[2] as Record<string, unknown>).answer;
    const result = validateCategory('categories/broken.json', broken);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].field).toBe('questions[2].answer');
  });

  it('rejects a category with no name', () => {
    const broken = { ...validCategory(), name: '' };
    const result = validateCategory('categories/broken.json', broken);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.field === 'name')).toBe(true);
  });

  it('rejects an id that is not a slug', () => {
    const result = validateCategory('categories/broken.json', { ...validCategory(), id: 'World Capitals' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].field).toBe('id');
  });

  it('rejects an unknown extra field instead of silently ignoring it', () => {
    const broken = validCategory();
    (broken.questions[0] as Record<string, unknown>).anwser = { text: 'typo' };
    const result = validateCategory('categories/broken.json', broken);
    expect(result.ok).toBe(false);
  });
});

describe('media must match the declared type', () => {
  it('rejects an image question with no image', () => {
    const broken = validCategory();
    broken.questions[0] = validQuestion({ type: 'image' });
    const result = validateCategory('categories/broken.json', broken);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].problem).toContain('requires at least one image');
  });

  it('rejects an audio question with no audio', () => {
    const broken = validCategory();
    broken.questions[0] = validQuestion({ type: 'audio' });
    const result = validateCategory('categories/broken.json', broken);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].problem).toContain('requires media.audio');
  });

  it('accepts image_audio carrying both', () => {
    const ok = validCategory();
    ok.questions[0] = validQuestion({
      type: 'image_audio',
      media: { images: [{ src: 'media/images/a.svg', alt: 'A' }], audio: { src: 'media/audio/a.wav' } },
    });
    expect(validateCategory('categories/ok.json', ok).ok).toBe(true);
  });

  it('accepts several images for a gallery question', () => {
    const ok = validCategory();
    ok.questions[0] = validQuestion({
      type: 'image',
      media: { images: Array.from({ length: 7 }, (_, i) => ({ src: `media/images/s-${i}.svg`, alt: `S${i}` })) },
    });
    expect(validateCategory('categories/ok.json', ok).ok).toBe(true);
  });

  it('rejects an absolute URL as a media source', () => {
    const broken = validCategory();
    broken.questions[0] = validQuestion({
      type: 'image',
      media: { images: [{ src: 'https://example.com/a.png', alt: 'A' }] },
    });
    const result = validateCategory('categories/broken.json', broken);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].problem).toContain('relative path');
  });

  it('rejects a duplicated question id inside one category', () => {
    const broken = validCategory(
      Array.from({ length: QUESTIONS_PER_CATEGORY }, () => validQuestion({ id: 'same' })),
    );
    const result = validateCategory('categories/broken.json', broken);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.problem.includes('duplicate question id'))).toBe(true);
  });
});

describe('final.json', () => {
  it('needs a category title', () => {
    const result = validateFinal('final.json', validQuestion({ id: 'final-authors' }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].field).toBe('category');
  });

  it('accepts the question shape plus a category', () => {
    const result = validateFinal('final.json', { ...validQuestion({ id: 'final-authors' }), category: 'Famous Authors' });
    expect(result.ok).toBe(true);
  });
});

describe('the shipped dummy data', () => {
  const manifest = JSON.parse(readFileSync(join(DATA, 'board.json'), 'utf8')) as { categories: string[] };

  it('lists ten category files that all exist', () => {
    expect(manifest.categories).toHaveLength(10);
    const onDisk = readdirSync(join(DATA, 'categories'));
    for (const file of manifest.categories) expect(onDisk).toContain(file);
  });

  it.each(
    JSON.parse(readFileSync(join(DATA, 'board.json'), 'utf8')).categories as string[],
  )('%s validates', (file) => {
    const raw = JSON.parse(readFileSync(join(DATA, 'categories', file), 'utf8'));
    const result = CategorySchema.safeParse(raw);
    if (!result.success) throw new Error(`${file}: ${JSON.stringify(result.error.issues, null, 2)}`);
    expect(result.success).toBe(true);
  });

  it('final.json validates', () => {
    const raw = JSON.parse(readFileSync(join(DATA, 'final.json'), 'utf8'));
    const result = validateFinal('final.json', raw);
    if (!result.ok) throw new Error(JSON.stringify(result.issues, null, 2));
    expect(result.ok).toBe(true);
  });

  it('covers every question type', () => {
    const types = new Set<string>();
    for (const file of manifest.categories) {
      const raw = JSON.parse(readFileSync(join(DATA, 'categories', file), 'utf8')) as {
        questions: Array<{ type: string }>;
      };
      for (const q of raw.questions) types.add(q.type);
    }
    expect([...types].sort()).toEqual(['audio', 'image', 'image_audio', 'text']);
  });
});
