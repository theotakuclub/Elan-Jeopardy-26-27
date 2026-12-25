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
import { useCallback, useEffect, useRef } from 'react';
import { useFinishWithoutMotion } from './oneShot';

/** The animation on the root. The end of THIS is the end of the curtain. */
const CURTAIN_ANIMATION = 'curtain-stage';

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
  const root = useRef<HTMLDivElement | null>(null);
  const fired = useRef(false);

  /** Hand back, once, however the curtain ended. */
  const finish = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    const skip = () => finish();
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [finish]);

  // Motion switched off means the animation never runs, so animationend
  // never comes and this screen would sit over the board all night.
  useFinishWithoutMotion(root, CURTAIN_ANIMATION, finish);

  return (
    <div
      ref={root}
      className="curtain"
      data-look="velvet"
      role="presentation"
      onClick={finish}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === CURTAIN_ANIMATION) {
          finish();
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

      <button type="button" className="curtain__skip" onClick={finish}>
        Skip →
      </button>
    </div>
  );
}
