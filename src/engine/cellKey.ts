/** Stable identity for one board cell. Used as the key in GameState.used. */
export type CellKey = string;

export function cellKey(categoryId: string, questionId: string): CellKey {
  return `${categoryId}:${questionId}`;
}

/** The Final Jeopardy "cell" has no category, so it gets its own reserved key. */
export const FINAL_CELL_KEY: CellKey = 'final:final';
