/**
 * Dev-only: watch a one-shot transition without playing the game up to it.
 *
 * `?replay=midnight` and `?replay=curtain` raise that transition over
 * whatever is on screen. Both are a nuisance to reach honestly — midnight
 * wants twenty-five plates cleared, the curtain wants an auction to close —
 * and a transition nobody can re-watch is a transition nobody checks.
 *
 * `import.meta.env.DEV` is substituted with a literal when Vite builds, so
 * in the production bundle this reads `if (!false) return null` and the
 * minifier drops the rest: the query string is never looked at on game
 * night, and `?replay=` does nothing there.
 */

/** The transitions a developer can call up by hand. */
export type ReplayTransition = 'midnight' | 'curtain';

const REPLAYABLE: readonly string[] = ['midnight', 'curtain'];

/**
 * Which transition the URL is asking for, or null — which is always the
 * answer outside `npm run dev`.
 */
export function replayFromUrl(): ReplayTransition | null {
  if (!import.meta.env.DEV) return null;
  if (typeof window === 'undefined') return null;
  const want = new URLSearchParams(window.location.search).get('replay');
  return want !== null && REPLAYABLE.includes(want) ? (want as ReplayTransition) : null;
}
