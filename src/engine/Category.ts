/**
 * The Category model. A thin class over validated JSON so components never
 * poke at raw data shapes, and so per-category point values stay local to the
 * category (values are NOT shared across categories).
 */
import type { CategoryData, QuestionData } from './schema';

export class Category {
  readonly id: string;
  readonly name: string;
  /**
   * A picture to head the column with instead of the words, if the category
   * carries one. `name` is its alt text and stays the spoken label.
   */
  readonly titleImage: string | null;
  readonly questions: readonly QuestionData[];

  constructor(data: CategoryData) {
    this.id = data.id;
    this.name = data.name;
    this.titleImage = data.titleImage ?? null;
    this.questions = Object.freeze([...data.questions]);
    Object.freeze(this);
  }

  /** The point values this category uses, in board order. */
  get values(): number[] {
    return this.questions.map((q) => q.value);
  }

  questionById(questionId: string): QuestionData | undefined {
    return this.questions.find((q) => q.id === questionId);
  }

  questionAt(index: number): QuestionData | undefined {
    return this.questions[index];
  }
}
