/**
 * The band across the top of the board: the Banquet's name, the course being
 * served, and the few controls that are always within reach.
 *
 * The controls are passed in rather than built here, so the header does not
 * need to know what autosaving is.
 */
import type { ReactNode } from 'react';

interface BoardHeaderProps {
  /** "Appetizers" before midnight, "Main course" after it. */
  course: string;
  /**
   * An invitation at the left-hand end, opposite the quiet controls — How
   * to play, and nothing else so far. It is a direct child of the band
   * rather than one of the actions, because the design stands it at the
   * other end of the room from them.
   */
  lead?: ReactNode;
  /** The quiet controls that sit at the right-hand end. */
  children: ReactNode;
}

export function BoardHeader({ course, lead, children }: BoardHeaderProps) {
  return (
    <header className="board-header">
      {lead ?? null}
      <div className="board-header__brand">
        <h1 className="board-header__title">The Banquet</h1>
        <p className="board-header__course">
          <span className="board-header__rule" data-side="start" aria-hidden="true" />
          <span className="board-header__course-name">{course}</span>
          <span className="board-header__rule" data-side="end" aria-hidden="true" />
        </p>
      </div>
      <div className="board-header__actions">{children}</div>
    </header>
  );
}
