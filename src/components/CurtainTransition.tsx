/**
 * The velvet closes, says what is coming, and opens again on it. Used when
 * the auction shuts and the main course is served.
 *
 * Like Midnight, it is a transition and nothing else: no countdown, no
 * sound. It runs once, any click or key skips it, and there is a visible way
 * out. The resting style of every piece is its FINISHED state — the curtain
 * open, the card gone — so a reload never catches it half-drawn.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useEffect } from 'react';

interface CurtainTransitionProps {
  /** The small line above the title. */
  eyebrow: string;
  /** The course the curtain opens on. */
  title: string;
  /** One line under it. */
  lead: string;
  /** Called when the curtain has opened, or the host skips it. */
  onDone: () => void;
}

export function CurtainTransition({ eyebrow, title, lead, onDone }: CurtainTransitionProps) {
  useEffect(() => {
    const skip = () => onDone();
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [onDone]);

  return (
    <div
      className="curtain"
      data-look="velvet"
      role="presentation"
      onClick={onDone}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === 'curtain-stage') {
          onDone();
        }
      }}
    >
      <div className="curtain__shade" aria-hidden="true" />
      <div className="curtain__beam" aria-hidden="true" />
      <div className="curtain__panel" data-side="start" aria-hidden="true" />
      <div className="curtain__panel" data-side="end" aria-hidden="true" />
      <div className="curtain__spot" aria-hidden="true" />

      <div className="curtain__card" role="status">
        <span className="curtain__eyebrow">{eyebrow}</span>
        <span className="curtain__title">{title}</span>
        <span className="curtain__lead">{lead}</span>
      </div>

      <button type="button" className="curtain__skip" onClick={onDone}>
        Skip →
      </button>
    </div>
  );
}
