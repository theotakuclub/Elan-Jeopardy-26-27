/**
 * The 10 x 5 board. Markup is grouped per category (header followed by its
 * five cells) because the grid flows by column — see base.css.
 *
 * A cell is a card with two faces. The front carries its value; the back is
 * the struck-through plate left behind once the question has been played.
 * Which face is showing is read from data-used, so the turn is the theme's
 * business and this file never mentions it.
 */
import type { Category, GameState } from '../engine';
import { formatScore, isUsed } from '../engine';

interface BoardProps {
  categories: Category[];
  state: GameState;
  onOpen: (categoryId: string, questionId: string) => void;
  onRestore: (categoryId: string, questionId: string) => void;
}

export function Board({ categories, state, onOpen, onRestore }: BoardProps) {
  return (
    <section className="board" aria-label="Game board">
      {categories.map((category) => (
        <BoardColumn
          key={category.id}
          category={category}
          state={state}
          onOpen={onOpen}
          onRestore={onRestore}
        />
      ))}
    </section>
  );
}

function BoardColumn({ category, state, onOpen, onRestore }: { category: Category } & Omit<BoardProps, 'categories'>) {
  return (
    <>
      <h2 className="board__category">{category.name}</h2>
      {category.questions.map((question) => {
        const used = isUsed(state, category.id, question.id);
        const value = formatScore(question.value);
        return (
          <button
            key={question.id}
            type="button"
            className={used ? 'board__cell board__cell--used' : 'board__cell'}
            data-used={used ? 'true' : undefined}
            aria-label={
              used
                ? `${category.name} ${value}, played — press to put it back on the board`
                : `${category.name} ${value}`
            }
            title={used ? 'Played. Press to put this question back on the board.' : undefined}
            onClick={() => (used ? onRestore(category.id, question.id) : onOpen(category.id, question.id))}
          >
            <span className="board__cell-turn">
              <span className="board__cell-face">{value}</span>
              <span className="board__cell-face board__cell-back" aria-hidden="true">
                {value}
                <span className="board__cell-hint">Restore</span>
              </span>
            </span>
          </button>
        );
      })}
    </>
  );
}
