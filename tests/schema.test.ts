import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CategorySchema,
  QUESTIONS_PER_CATEGORY,
  alphaLabel,
  galleryGroups,
  labelFor,
  labelledCells,
  labelGroups,
  matchGroupCount,
  numericLabel,
  pairsKind,
  resolvePairs,
  validateCategory,
  validateFinal,
} from '../src/engine';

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

  it('may head its column with a picture, and still needs its name for the alt text', () => {
    const withPicture = { ...validCategory(), titleImage: 'media/images/world-capitals/title.jpeg' };
    const result = validateCategory('categories/world-capitals.json', withPicture);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.category.titleImage).toBe('media/images/world-capitals/title.jpeg');
      expect(result.category.name).toBe('World Capitals');
    }
  });

  it('has no picture unless one is written', () => {
    const result = validateCategory('categories/world-capitals.json', validCategory());
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.category.titleImage).toBeNull();
  });

  it('refuses an absolute URL for the title picture, like every other source', () => {
    const away = { ...validCategory(), titleImage: 'https://example.com/title.jpeg' };
    expect(validateCategory('categories/world-capitals.json', away).ok).toBe(false);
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

  it('accepts pictures that name the set they belong to', () => {
    const ok = validCategory();
    ok.questions[0] = validQuestion({
      type: 'image',
      media: {
        images: [
          { src: 'media/images/a.svg', alt: 'A', group: 'one' },
          { src: 'media/images/b.svg', alt: 'B', group: 'two' },
        ],
      },
    });
    expect(validateCategory('categories/ok.json', ok).ok).toBe(true);
  });

  it('rejects an empty set name', () => {
    const broken = validCategory();
    broken.questions[0] = validQuestion({
      type: 'image',
      media: { images: [{ src: 'media/images/a.svg', alt: 'A', group: '' }] },
    });
    expect(validateCategory('categories/broken.json', broken).ok).toBe(false);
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
  /** The question shape plus everything Dessert adds to it. */
  function validFinal(overrides: Record<string, unknown> = {}) {
    return {
      ...validQuestion({ id: 'final-authors' }),
      category: 'Famous Authors',
      prompts: ['A masked character', 'A cursed meal', 'A soul signed away'],
      obviousList: ['Naruto', 'One Piece'],
      ...overrides,
    };
  }

  it('needs a category title', () => {
    const result = validateFinal('final.json', validQuestion({ id: 'final-authors' }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.field === 'category')).toBe(true);
  });

  it('accepts the question shape plus a category, three prompts and the sealed list', () => {
    expect(validateFinal('final.json', validFinal()).ok).toBe(true);
  });

  it('wants exactly three prompts: the jester deals three cards', () => {
    for (const prompts of [[], ['A'], ['A', 'B'], ['A', 'B', 'C', 'D']]) {
      const result = validateFinal('final.json', validFinal({ prompts }));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.issues.some((i) => i.field.startsWith('prompts'))).toBe(true);
    }
  });

  it('refuses an empty prompt or an empty name on the list', () => {
    expect(validateFinal('final.json', validFinal({ prompts: ['A', '', 'C'] })).ok).toBe(false);
    expect(validateFinal('final.json', validFinal({ obviousList: ['Naruto', '  '] })).ok).toBe(false);
  });

  it('wants a sealed list with something on it, and not a hundred things', () => {
    expect(validateFinal('final.json', validFinal({ obviousList: [] })).ok).toBe(false);
    expect(
      validateFinal('final.json', validFinal({ obviousList: Array.from({ length: 21 }, (_, i) => `Anime ${i}`) })).ok,
    ).toBe(false);
    expect(
      validateFinal('final.json', validFinal({ obviousList: Array.from({ length: 20 }, (_, i) => `Anime ${i}`) })).ok,
    ).toBe(true);
  });

  it('refuses the same title twice on the sealed list', () => {
    const result = validateFinal('final.json', validFinal({ obviousList: ['Naruto', 'naruto'] }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.problem.includes('twice'))).toBe(true);
  });

  it('needs both: a final.json missing either is rejected', () => {
    const noPrompts = validFinal();
    delete (noPrompts as Record<string, unknown>).prompts;
    expect(validateFinal('final.json', noPrompts).ok).toBe(false);

    const noList = validFinal();
    delete (noList as Record<string, unknown>).obviousList;
    expect(validateFinal('final.json', noList).ok).toBe(false);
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
    // Every category file that ships, not just the ten on the board: a
    // placeholder taken off the board is still an example to write against.
    const types = new Set<string>();
    for (const file of readdirSync(join(DATA, 'categories')).filter((f) => f.endsWith('.json'))) {
      const raw = JSON.parse(readFileSync(join(DATA, 'categories', file), 'utf8')) as {
        questions: Array<{ type: string }>;
      };
      for (const q of raw.questions) types.add(q.type);
    }
    expect([...types].sort()).toEqual(['audio', 'image', 'image_audio', 'text']);
  });
});

describe('matching questions', () => {
  const nen = {
    groups: [
      { labels: 'numeric' as const, items: ['Enhancer', 'Emitter'] },
      { labels: 'alpha' as const, items: ['Whimsical liars', 'Argumentative'] },
    ],
  };

  it('labels each group in its own style', () => {
    expect(labelGroups(nen)).toEqual([
      [
        { label: '1', text: 'Enhancer' },
        { label: '2', text: 'Emitter' },
      ],
      [
        { label: 'A', text: 'Whimsical liars' },
        { label: 'B', text: 'Argumentative' },
      ],
    ]);
    expect(matchGroupCount(nen)).toBe(2);
  });

  it('a lone lettered group pairs with the numbered pictures', () => {
    const options = { groups: [{ labels: 'alpha' as const, items: ['Phantom Blood', 'Golden Wind'] }] };
    expect(matchGroupCount(options)).toBe(1);
    expect(labelGroups(options)[0][1]).toEqual({ label: 'B', text: 'Golden Wind' });
  });

  it('uses the same rules for picture badges and option labels', () => {
    expect(labelFor('numeric', 0)).toBe('1');
    expect(labelFor('alpha', 0)).toBe('A');
    expect(alphaLabel(25)).toBe('Z');
    expect(alphaLabel(26)).toBe('AA');
    expect(numericLabel(0)).toBe('1');
  });

  it('accepts a question whose clue is a match block with no prompt', () => {
    const ok = validCategory();
    delete (ok.questions[0] as Record<string, unknown>).prompt;
    (ok.questions[0] as Record<string, unknown>).match = nen;
    expect(validateCategory('categories/ok.json', ok).ok).toBe(true);
  });

  it('rejects an empty option', () => {
    const bad = validCategory();
    (bad.questions[0] as Record<string, unknown>).match = {
      groups: [{ labels: 'numeric', items: ['a', ''] }],
    };
    expect(validateCategory('categories/bad.json', bad).ok).toBe(false);
  });

  it('rejects two groups sharing a label style, whose labels would collide', () => {
    const bad = validCategory();
    (bad.questions[0] as Record<string, unknown>).match = {
      groups: [
        { labels: 'alpha', items: ['a', 'b'] },
        { labels: 'alpha', items: ['c', 'd'] },
      ],
    };
    const result = validateCategory('categories/bad.json', bad);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].problem).toContain('different label styles');
  });

  it('rejects more than two groups', () => {
    const bad = validCategory();
    (bad.questions[0] as Record<string, unknown>).match = {
      groups: [
        { labels: 'numeric', items: ['a', 'b'] },
        { labels: 'alpha', items: ['c', 'd'] },
        { labels: 'numeric', items: ['e', 'f'] },
      ],
    };
    expect(validateCategory('categories/bad.json', bad).ok).toBe(false);
  });

  it('accepts labelled images, and more than seven of them', () => {
    const ok = validCategory();
    ok.questions[0] = validQuestion({
      type: 'image',
      media: {
        images: Array.from({ length: 12 }, (_, i) => ({
          src: `media/images/x-${i}.jpeg`,
          alt: `X${i}`,
          ...(i >= 6 ? { label: alphaLabel(i - 6) } : {}),
        })),
      },
    });
    expect(validateCategory('categories/ok.json', ok).ok).toBe(true);
  });

  it('still rejects more images than a gallery can lay out', () => {
    const bad = validCategory();
    bad.questions[0] = validQuestion({
      type: 'image',
      media: { images: Array.from({ length: 17 }, (_, i) => ({ src: `media/images/x-${i}.jpeg`, alt: `X${i}` })) },
    });
    expect(validateCategory('categories/bad.json', bad).ok).toBe(false);
  });
});

describe('matching answers shown as pairs', () => {
  const question = {
    media: {
      images: [
        { src: 'media/images/i1.jpeg', alt: 'One' },
        { src: 'media/images/i2.jpeg', alt: 'Two' },
      ],
    },
    match: { groups: [{ labels: 'alpha' as const, items: ['Golden Wind', 'Phantom Blood'] }] },
    answer: { pairs: [['1', 'B'], ['2', 'A']] as ReadonlyArray<readonly [string, string]> },
  };

  it('resolves each label to the picture or option it names', () => {
    const pairs = resolvePairs(question);
    expect(pairs).toHaveLength(2);
    expect(pairs[0].left).toMatchObject({ kind: 'image', label: '1' });
    expect(pairs[0].right).toEqual({ kind: 'text', label: 'B', text: 'Phantom Blood' });
    expect(pairs[1].right).toEqual({ kind: 'text', label: 'A', text: 'Golden Wind' });
  });

  it('reports what the pairs are made of, so the theme can size them', () => {
    const bothImages = {
      media: {
        images: [
          { src: 'media/images/i1.jpeg', alt: 'One' },
          { src: 'media/images/c1.jpeg', alt: 'A', label: 'A' },
        ],
      },
      answer: { pairs: [['1', 'A']] as ReadonlyArray<readonly [string, string]> },
    };
    expect(pairsKind(resolvePairs(bothImages))).toBe('images');
    expect(pairsKind(resolvePairs(question))).toBe('mixed');
    expect(
      pairsKind([
        { left: { kind: 'text', label: '1', text: 'a' }, right: { kind: 'text', label: 'A', text: 'b' } },
      ]),
    ).toBe('text');
  });

  it('returns nothing when the question has no pairs, so the text is used', () => {
    expect(resolvePairs({ answer: {} })).toEqual([]);
  });

  it('accepts an answer with pairs and no text', () => {
    const ok = validCategory();
    ok.questions[0] = {
      id: 'q-1',
      value: 100,
      type: 'text',
      prompt: 'Match them up.',
      match: {
        groups: [
          { labels: 'numeric', items: ['Enhancer', 'Emitter'] },
          { labels: 'alpha', items: ['Whimsical liars', 'Argumentative'] },
        ],
      },
      answer: { pairs: [['1', 'B'], ['2', 'A']] },
    } as never;
    expect(validateCategory('categories/ok.json', ok).ok).toBe(true);
  });

  it('rejects an answer with neither text nor pairs', () => {
    const bad = validCategory();
    (bad.questions[0] as Record<string, unknown>).answer = {};
    const result = validateCategory('categories/bad.json', bad);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.problem.includes('text, pairs, or both'))).toBe(true);
  });

  it('rejects a pair naming a label that does not exist', () => {
    const bad = validCategory();
    (bad.questions[0] as Record<string, unknown>).match = {
      groups: [{ labels: 'alpha', items: ['Golden Wind', 'Phantom Blood'] }],
    };
    (bad.questions[0] as Record<string, unknown>).answer = { pairs: [['1', 'Z']] };
    const result = validateCategory('categories/bad.json', bad);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].problem).toContain('does not name any picture or option');
  });

  it('rejects the same label being paired twice', () => {
    const bad = validCategory();
    (bad.questions[0] as Record<string, unknown>).match = {
      groups: [
        { labels: 'numeric', items: ['one', 'two'] },
        { labels: 'alpha', items: ['x', 'y'] },
      ],
    };
    (bad.questions[0] as Record<string, unknown>).answer = { pairs: [['1', 'A'], ['1', 'B']] };
    const result = validateCategory('categories/bad.json', bad);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.problem.includes('paired more than once'))).toBe(true);
  });

  it('every shipped matching question resolves all of its pairs', () => {
    const raw = JSON.parse(
      readFileSync(join(DATA, 'categories', 'match-the-following.json'), 'utf8'),
    ) as { questions: Array<{ id: string; answer: { pairs?: Array<[string, string]> } }> };
    for (const q of raw.questions) {
      expect(q.answer.pairs, `${q.id} has no pairs`).toBeDefined();
      expect(resolvePairs(q as never), `${q.id} failed to resolve`).toHaveLength(q.answer.pairs!.length);
    }
  });
});

describe('answer parts', () => {
  const withParts = (parts: unknown, value = 600) => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({ value, answer: { text: 'Three things', parts } });
    return validateCategory('categories/parts.json', cat);
  };

  it('accepts parts that add up to the question value', () => {
    expect(
      withParts([
        { label: 'A', points: 200 },
        { label: 'B', points: 200 },
        { label: 'C', points: 200 },
      ]).ok,
    ).toBe(true);
  });

  it('accepts an uneven split that still adds up', () => {
    expect(
      withParts(
        [
          { label: 'X', points: 300 },
          { label: 'Y', points: 200 },
          { label: 'Z', points: 300 },
        ],
        800,
      ).ok,
    ).toBe(true);
  });

  it('rejects parts that do not add up to the value', () => {
    const result = withParts([
      { label: 'A', points: 200 },
      { label: 'B', points: 100 },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].problem).toContain('worth 600');
  });

  it('rejects a duplicated part label', () => {
    const result = withParts([
      { label: 'A', points: 300 },
      { label: 'A', points: 300 },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.problem.includes('duplicate part label'))).toBe(true);
  });

  it('rejects a question scored by both pairs and parts', () => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({
      value: 400,
      answer: {
        text: 'Both',
        pairs: [['1', 'A']],
        parts: [
          { label: 'A', points: 200 },
          { label: 'B', points: 200 },
        ],
      },
    });
    const result = validateCategory('categories/both.json', cat);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.problem.includes('not both'))).toBe(true);
  });

  it('every I Can\u2019t Read question splits into parts that add up', () => {
    const raw = JSON.parse(readFileSync(join(DATA, 'categories', 'i-cant-read.json'), 'utf8')) as {
      questions: Array<{ id: string; value: number; answer: { parts?: Array<{ points: number }> } }>;
    };
    for (const q of raw.questions) {
      expect(q.answer.parts, `${q.id} has no parts`).toBeDefined();
      const total = q.answer.parts!.reduce((s, p) => s + p.points, 0);
      expect(total, `${q.id} parts total`).toBe(q.value);
    }
  });
});

describe('imageLayout', () => {
  it('defaults to "box" when the question does not say', () => {
    const parsed = CategorySchema.parse(validCategory());
    expect(parsed.questions[0].imageLayout).toBe('box');
  });

  it('accepts "box" and "tall"', () => {
    for (const layout of ['box', 'tall'] as const) {
      const parsed = CategorySchema.parse(
        validCategory(
          Array.from({ length: QUESTIONS_PER_CATEGORY }, (_, i) =>
            validQuestion({ id: `q-${i + 1}`, value: (i + 1) * 100, imageLayout: layout }),
          ),
        ),
      );
      expect(parsed.questions[0].imageLayout).toBe(layout);
    }
  });

  it('rejects any other value', () => {
    for (const layout of ['wide', 'BOX', 'grid', '', 2, null]) {
      const result = CategorySchema.safeParse(
        validCategory(
          Array.from({ length: QUESTIONS_PER_CATEGORY }, (_, i) =>
            validQuestion({ id: `q-${i + 1}`, value: (i + 1) * 100, imageLayout: layout }),
          ),
        ),
      );
      expect(result.success, `imageLayout ${JSON.stringify(layout)} should be rejected`).toBe(false);
    }
  });

  it('is carried through by the real board data: the JoJo 600 is tall, the rest are boxes', () => {
    const file = JSON.parse(
      readFileSync(join(DATA, 'categories', 'match-the-following.json'), 'utf8'),
    );
    const parsed = CategorySchema.parse(file);
    const byId = Object.fromEntries(parsed.questions.map((q) => [q.id, q.imageLayout]));
    expect(byId['mtf-3']).toBe('tall');
    for (const id of ['mtf-1', 'mtf-2', 'mtf-4', 'mtf-5']) {
      expect(byId[id], `${id} should be a box`).toBe('box');
    }
  });
});

describe('what a question\'s pictures are for', () => {
  it('poses the puzzle unless the question says otherwise', () => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({
      type: 'image',
      media: { images: [{ src: 'media/images/a.svg', alt: 'A' }] },
    });
    const result = validateCategory('categories/ok.json', cat);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.category.questions[0].imageRole).toBe('clue');
  });

  it('may say its pictures only illustrate it', () => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({
      type: 'image',
      imageRole: 'illustration',
      media: { images: [{ src: 'media/images/a.svg', alt: 'A' }] },
    });
    const result = validateCategory('categories/ok.json', cat);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.category.questions[0].imageRole).toBe('illustration');
  });

  it('refuses a role nobody has drawn', () => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({
      type: 'image',
      imageRole: 'decoration',
      media: { images: [{ src: 'media/images/a.svg', alt: 'A' }] },
    });
    expect(validateCategory('categories/broken.json', cat).ok).toBe(false);
  });
});

describe('how a single picture meets its frame', () => {
  it('is cropped to the design\'s frame unless the question says otherwise', () => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({
      type: 'image',
      media: { images: [{ src: 'media/images/a.svg', alt: 'A' }] },
    });
    const result = validateCategory('categories/ok.json', cat);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.category.questions[0].imageFit).toBe('frame');
  });

  it('may ask to be shown whole, for a page of art rather than a photograph', () => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({
      type: 'image',
      imageFit: 'whole',
      media: { images: [{ src: 'media/images/a.svg', alt: 'A' }] },
    });
    const result = validateCategory('categories/ok.json', cat);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.category.questions[0].imageFit).toBe('whole');
  });

  it('refuses a fit nobody has drawn', () => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({
      type: 'image',
      imageFit: 'stretch',
      media: { images: [{ src: 'media/images/a.svg', alt: 'A' }] },
    });
    expect(validateCategory('categories/broken.json', cat).ok).toBe(false);
  });

  it('shows every Manga and Manhwa panel whole: not one of them is a 16:9 photograph', () => {
    const file = JSON.parse(
      readFileSync(join(DATA, 'categories', 'manga-and-manhwa-panels.json'), 'utf8'),
    );
    const parsed = CategorySchema.parse(file);
    expect(parsed.questions).toHaveLength(5);
    for (const question of parsed.questions) {
      expect(question.imageFit, `${question.id} should be shown whole`).toBe('whole');
    }
  });
});

describe('galleryGroups', () => {
  const img = (src: string, label?: string) => ({ src, alt: src, ...(label ? { label } : {}) });

  it('puts one kind of badge in one group', () => {
    const groups = galleryGroups([img('a.png'), img('b.png'), img('c.png')]);
    expect(groups).toHaveLength(1);
    expect(groups[0].labels).toBe('numeric');
    expect(groups[0].images.map((i) => i.label)).toEqual(['1', '2', '3']);
  });

  it('splits numbers from letters, numbers first', () => {
    const groups = galleryGroups([
      img('a.png'),
      img('b.png'),
      img('x.png', 'A'),
      img('y.png', 'B'),
    ]);
    expect(groups.map((g) => g.labels)).toEqual(['numeric', 'alpha']);
    expect(groups[0].images.map((i) => i.label)).toEqual(['1', '2']);
    expect(groups[1].images.map((i) => i.label)).toEqual(['A', 'B']);
  });

  it('numbers by position in the WHOLE array, as the badges and pairs always did', () => {
    // The lettered half comes second, so the unlabelled ones keep 1 and 2 —
    // changing that would silently repoint every `answer.pairs` entry.
    const groups = galleryGroups([img('a.png'), img('b.png'), img('x.png', 'A')]);
    expect(groups[0].images.map((i) => i.label)).toEqual(['1', '2']);
  });

  it('agrees with labelledCells about what each picture is called', () => {
    const images = [img('a.png'), img('b.png'), img('x.png', 'A'), img('y.png', 'B')];
    const cells = labelledCells({ media: { images }, answer: {} });
    const fromGroups = galleryGroups(images).flatMap((g) => g.images.map((i) => i.label));
    expect(fromGroups.sort()).toEqual([...cells.keys()].sort());
  });

  it('has nothing to group when there are no pictures', () => {
    expect(galleryGroups([])).toEqual([]);
  });

  it('draws the sets the data names, in the order they first appear', () => {
    // A rebus: three pictures spell one word and four spell the next, and
    // both sets are numbered, so nothing about the labels could tell them
    // apart.
    const grouped = (src: string, group: string) => ({ ...img(src), group });
    const groups = galleryGroups([
      grouped('redo.png', 'one'),
      grouped('of.png', 'one'),
      grouped('healer.png', 'one'),
      grouped('nuke.png', 'two'),
      grouped('it.png', 'two'),
      grouped('ash.png', 'two'),
      grouped('e.png', 'two'),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups.map((g) => g.images.length)).toEqual([3, 4]);
    expect(groups.map((g) => g.labels)).toEqual(['numeric', 'numeric']);
  });

  it('keeps numbering a named set by its place in the whole array', () => {
    const grouped = (src: string, group: string) => ({ ...img(src), group });
    const groups = galleryGroups([
      grouped('a.png', 'one'),
      grouped('b.png', 'one'),
      grouped('c.png', 'two'),
      grouped('d.png', 'two'),
    ]);
    expect(groups[0].images.map((i) => i.label)).toEqual(['1', '2']);
    expect(groups[1].images.map((i) => i.label)).toEqual(['3', '4']);
  });

  it('letters a named set that wears letters', () => {
    const groups = galleryGroups([
      { ...img('a.png'), group: 'pictures' },
      { ...img('x.png', 'A'), group: 'letters' },
      { ...img('y.png', 'B'), group: 'letters' },
    ]);
    expect(groups.map((g) => g.labels)).toEqual(['numeric', 'alpha']);
  });

  it('leaves a gallery nobody grouped exactly as it was', () => {
    const groups = galleryGroups([img('a.png'), img('x.png', 'A'), img('b.png')]);
    expect(groups.map((g) => g.labels)).toEqual(['numeric', 'alpha']);
    expect(groups[0].images.map((i) => i.label)).toEqual(['1', '3']);
  });
});

describe('answer count (the tally)', () => {
  const withCount = (count: unknown, value = 1000) => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({ value, answer: { text: 'Twelve bullets', count } });
    return validateCategory('categories/count.json', cat);
  };

  it('accepts a tally that pays more than the question is worth', () => {
    // 12 x 100 = 1200 on a 1000 question. Deliberate: the bonus bullets.
    expect(withCount({ points: 100, max: 12 }).ok).toBe(true);
  });

  it('accepts a tally that pays less than the question is worth', () => {
    // Unlike parts, a tally has nothing to add up to.
    expect(withCount({ points: 50, max: 4 }).ok).toBe(true);
  });

  it('rejects points of nothing, or a max below one', () => {
    expect(withCount({ points: 0, max: 12 }).ok).toBe(false);
    expect(withCount({ points: 100, max: 0 }).ok).toBe(false);
    expect(withCount({ points: 100.5, max: 12 }).ok).toBe(false);
  });

  it('rejects a question scored by both a tally and parts', () => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({
      value: 400,
      answer: {
        text: 'Both',
        count: { points: 100, max: 4 },
        parts: [
          { label: 'A', points: 200 },
          { label: 'B', points: 200 },
        ],
      },
    });
    const result = validateCategory('categories/both.json', cat);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.problem.includes('one way'))).toBe(true);
  });

  it('rejects a question scored by both a tally and pairs', () => {
    const cat = validCategory();
    cat.questions[0] = validQuestion({
      value: 400,
      answer: { text: 'Both', count: { points: 100, max: 4 }, pairs: [['1', 'A']] },
    });
    const result = validateCategory('categories/both.json', cat);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.problem.includes('one way'))).toBe(true);
  });
});
