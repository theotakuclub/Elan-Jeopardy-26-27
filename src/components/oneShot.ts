/**
 * The one rule every one-shot transition in this show has to obey.
 *
 * Midnight, the velvet curtain and the castle gate all end the same way: a
 * named animation on the root finishes and the screen hands control back.
 * But `base.css` switches animations OFF entirely under
 * `prefers-reduced-motion` — `animation: none !important`, not a 1ms
 * duration — so on such a machine the animation never starts and
 * `animationend` never comes. The theme has already rested every piece on
 * its finished look, so there is nothing to watch and nothing to wait for:
 * the transition is over before it began.
 *
 * Without this, the screen stays mounted for the rest of the night: an
 * invisible overlay over the board, with an invisible Skip button still
 * swallowing clicks in the corner.
 *
 * `getAnimations()` flushes pending style changes first, so this sees the
 * animation the render has just asked for. It is looked up BY NAME: the same
 * query returns CSS transitions too, and reduced motion leaves those running
 * at 1ms, so counting what comes back would never reach zero.
 */
import { useEffect } from 'react';
import type { RefObject } from 'react';

/** The keyframes name of a running animation, if it has one. */
function animationNameOf(animation: Animation): string | undefined {
  return (animation as { animationName?: string }).animationName;
}

/**
 * Finish at once when the named animation is not running — which is what a
 * browser with motion switched off gives us.
 *
 * @param root    the element the animation is declared on
 * @param name    its `@keyframes` name
 * @param finish  called at most once; guard it on the caller's side too
 * @param active  false while the transition has not started yet
 */
export function useFinishWithoutMotion(
  root: RefObject<HTMLElement | null>,
  name: string,
  finish: () => void,
  active = true,
): void {
  useEffect(() => {
    if (!active) return;
    const el = root.current;
    if (!el || typeof el.getAnimations !== 'function') return;
    const running = el.getAnimations().some((a) => animationNameOf(a) === name);
    if (!running) finish();
  }, [root, name, finish, active]);
}
