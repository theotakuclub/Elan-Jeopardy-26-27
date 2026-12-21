/**
 * The shipped data must match the schema that actually runs. docs/SCHEMA.md
 * promises this check exists, so that a question file and src/engine/schema.ts
 * cannot drift apart without the suite going red.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  BoardManifestSchema,
  CategorySchema,
  CuriosFileSchema,
  FinalQuestionSchema,
  LastDanceFileSchema,
} from '../src/engine';

function read(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

describe('the data in public/data', () => {
  it('has a board manifest whose every category file parses', () => {
    const board = BoardManifestSchema.parse(read('public/data/board.json'));
    expect(board.categories.length).toBeGreaterThan(0);

    for (const file of board.categories) {
      const result = CategorySchema.safeParse(read(`public/data/categories/${file}`));
      if (!result.success) {
        throw new Error(`${file}: ${JSON.stringify(result.error.issues, null, 2)}`);
      }
    }
  });

  it('has no two categories sharing an id', () => {
    const board = BoardManifestSchema.parse(read('public/data/board.json'));
    const ids = board.categories.map((f) => CategorySchema.parse(read(`public/data/categories/${f}`)).id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has a Final Jeopardy question that parses', () => {
    expect(() => FinalQuestionSchema.parse(read('public/data/final.json'))).not.toThrow();
  });

  it('has six curios that parse, in auction order', () => {
    const file = CuriosFileSchema.parse(read('public/data/curios.json'));
    expect(file.curios.map((c) => c.id)).toEqual([
      'jesters-mask',
      'the-last-dance',
      'poisoned-chalice',
      'saturn-devouring-his-son',
      'life-orb',
      'soul-chain',
    ]);
  });

  it('has dance questions that parse, every one worth 500', () => {
    const file = LastDanceFileSchema.parse(read('public/data/last-dance.json'));
    expect(file.questions.length).toBeGreaterThanOrEqual(2);
    for (const question of file.questions) expect(question.value).toBe(500);
  });
});
