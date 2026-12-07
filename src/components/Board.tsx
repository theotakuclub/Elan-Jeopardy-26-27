/**
 * The 10 x 5 board. Markup is grouped per category (header followed by its
 * five cells) because the grid flows by column — see base.css.
 */
import type { Category, GameState } from '../engine';
import { isUsed } from '../engine';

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
        return (
          <button
            key={question.id}
            type="button"
            className={used ? 'board__cell board__cell--used' : 'board__cell'}
            data-used={used ? 'true' : undefined}
            aria-label={
              used
                ? `${category.name} ${question.value}, used — press to restore`
                : `${category.name} ${question.value}`
            }
            title={used ? 'Used. Press to put this question back on the board.' : undefined}
            onClick={() => (used ? onRestore(category.id, question.id) : onOpen(category.id, question.id))}
          >
            {question.value}
          </button>
        );
      })}
    </>
  );
}
