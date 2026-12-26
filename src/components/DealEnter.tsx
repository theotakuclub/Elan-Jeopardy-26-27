/**
 * The board burns open into the Deal: one run of 1.9s that darkens the hall,
 * sets the pressed tile alight and opens a circle out of it onto the Deal
 * behind. Shown only when an unplayed tile opens into the signing stage.
 *
 * It changes NOTHING. No reducer action, no game state, nothing persisted —
 * a transition is not something a save file should remember, and the Deal it
 * uncovers is the same Deal that would have cut straight in.
 *
 * Like Midnight, the curtain and the castle gate: it runs once, a click or
 * Space or Enter skips it, there is a visible way out, and every piece rests
 * on its FINISHED look so a browser with motion switched off simply cuts.
 *
 * Structure only: every visual decision lives in src/theme/.
 */
import { useCallback, useEffect, useRef } from 'react';
import { useFinishWithoutMotion } from './oneShot';

/** The animation on the click-catcher. The end of THIS ends the transition. */
const DEAL_ENTER_ANIMATION = 'deal-enter-stage';

/**
 * How many sparks fly out of the tile. They carry no index: the theme gives
 * each one its vector, its size and its colour by :nth-child.
 */
const EMBERS = 34;

interface DealEnterProps {
  /** Called when the circle has covered the board, or the host skips it. */
  onDone: () => void;
}

export function DealEnter({ onDone }: DealEnterProps) {
  const catcher = useRef<HTMLDivElement | null>(null);
  const fired = useRef(false);

  /** Hand back, once, however it ended. */
  const finish = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    onDone();
  }, [onDone]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Escape keeps its own meaning — back to the board — and is App's.
      if (event.key !== ' ' && event.key !== 'Enter') return;
      /*
       * The tile the host pressed still has focus, so without this the key
       * that skips the transition would also re-fire the tile on its way
       * through. Cancelling the keydown cancels the button's activation,
       * for Enter (which acts on keydown) and Space (which acts on keyup
       * only if its keydown was not cancelled).
       */
      event.preventDefault();
      finish();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish]);

  // Motion switched off means the animation never runs, so animationend
  // never comes and the catcher would swallow clicks for the rest of the
  // night. There is nothing to watch: the theme already rests on the end.
  useFinishWithoutMotion(catcher, DEAL_ENTER_ANIMATION, finish);

  return (
    <div className="deal-enter">
      <div className="deal-enter__dim" aria-hidden="true" />
      <div className="deal-enter__tile" aria-hidden="true" />
      <div className="deal-enter__ring" aria-hidden="true" />

      <div className="deal-enter__embers" aria-hidden="true">
        {Array.from({ length: EMBERS }, (_, i) => (
          <span className="deal-enter__ember" key={i} />
        ))}
      </div>

      {/*
        Over the Deal, so the click that skips cannot also press a button on
        the screen it is uncovering. It is hidden the moment the circle has
        covered the board.
      */}
      <div
        ref={catcher}
        className="deal-enter__catch"
        role="presentation"
        onClick={finish}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && event.animationName === DEAL_ENTER_ANIMATION) {
            finish();
          }
        }}
      />

      <button type="button" className="deal-enter__skip" onClick={finish}>
        Skip ›
      </button>
    </div>
  );
}
