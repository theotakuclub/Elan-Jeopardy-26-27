/**
 * The opening: a castle gate in the dark, the naming of the eight tables,
 * and the gates swinging open on the board.
 *
 * Three stages — `gate`, `names`, `opening` — held in COMPONENT state. Where
 * the host is standing in the ceremony is not something to save: the only
 * thing the game remembers is `opened`, and the only actions this screen
 * causes are `SET_TEAM_NAME` (once per table that changed) and `OPEN_GATES`.
 *
 * Names are not applied as they are typed. Eight drafts live here until the
 * host presses *Open the gates*; Back keeps them, Esc puts one field back,
 * and a blank seat falls to the engine's own default (`Team 6`) rather than
 * blanking a card.
 *
 * The gates are a one-shot transition, like Midnight and the Curtain: it
 * runs once, a click or any key skips it, there is a visible way out, and
 * `OPEN_GATES` fires exactly once whichever way it ends. The resting style of
 * every piece is its FINISHED state — the gates OPEN, the flash gone — so a
 * reduced-motion browser, which has animations switched off entirely, sees
 * the gates open at once rather than a frozen shut door. With no animation to
 * wait for there is nothing to listen to either, so the finish is driven off
 * the root's own animation rather than an `animationend` that would never
 * come.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Team } from '../engine';
import { createTeams } from '../engine';
import { mediaUrl } from './paths';

/** Where the host is standing. Not game state, and never saved. */
type Stage = 'gate' | 'names' | 'opening';

/** One numeral per seat at the table. Eight of them, as the design draws. */
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** The longest a table's name may be, as on the board's own inline edit. */
const NAME_MAX = 24;

/**
 * The one animation that spans the whole ceremony, declared on the root in
 * screens/opening.css. The component needs its NAME and nothing else: it is
 * how the end of the gates is told from the end of any of the pieces inside
 * them, and how a browser running no animation at all is recognised.
 */
const GATES_ANIMATION = 'opening-stage';

/** The keyframes name of a running animation, if it has one. */
function animationNameOf(animation: Animation): string | undefined {
  return (animation as { animationName?: string }).animationName;
}

export interface OpeningGateProps {
  /** The eight tables as the engine has them now. */
  teams: Team[];
  /** One call per table whose name the host actually changed. */
  onRename: (teamId: string, name: string) => void;
  /** The gates are open: dispatch OPEN_GATES. Called exactly once. */
  onOpen: () => void;
}

export function OpeningGate({ teams, onRename, onOpen }: OpeningGateProps) {
  const [stage, setStage] = useState<Stage>('gate');

  // What the engine calls a table nobody has named. Asked of the engine
  // rather than spelled out here, so "Team 6" lives in one place.
  const defaults = useMemo(() => createTeams(teams.length).map((t) => t.name), [teams.length]);

  // A field is EMPTY when the table still has its default name, so the
  // placeholder shows the number rather than the host having to clear it.
  const applied = useCallback(
    (index: number) => (teams[index].name === defaults[index] ? '' : teams[index].name),
    [teams, defaults],
  );
  const [drafts, setDrafts] = useState<string[]>(() =>
    teams.map((team, i) => (team.name === defaults[i] ? '' : team.name)),
  );

  const root = useRef<HTMLDivElement | null>(null);
  const fields = useRef<Array<HTMLInputElement | null>>([]);
  const openButton = useRef<HTMLButtonElement | null>(null);
  const fired = useRef(false);

  /** OPEN_GATES, once, however the transition ended. */
  const finish = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    onOpen();
  }, [onOpen]);

  /** Apply the drafts. A blank seat keeps its number. */
  const applyNames = () => {
    teams.forEach((team, i) => {
      const typed = (drafts[i] ?? '').trim();
      const name = typed || defaults[i];
      if (name !== team.name) onRename(team.id, name);
    });
  };

  // Any key skips the gates. A ceremony nobody can get out of is a trap, and
  // the host is standing in front of a room.
  useEffect(() => {
    if (stage !== 'opening') return;
    const skip = () => finish();
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [stage, finish]);

  // The gates ending is an `animationend` on the root, handled below. But a
  // browser with motion switched off never starts the animation and so never
  // ends it: the theme has already rested every piece on its finished look,
  // the gates are open, and waiting for an event that cannot come would hang
  // the evening at a blank screen. So: no animation on the root means there
  // is nothing to watch, and the gates are open on the spot.
  //
  // getAnimations() flushes pending style changes first, so this sees the
  // animation the stage has just asked for. It is asked for BY NAME: the
  // same query also returns CSS transitions, and reduced motion leaves those
  // running at 1ms, so counting what comes back would never reach zero.
  useEffect(() => {
    if (stage !== 'opening') return;
    const el = root.current;
    if (!el || typeof el.getAnimations !== 'function') return;
    const gates = el.getAnimations().some((a) => animationNameOf(a) === GATES_ANIMATION);
    if (!gates) finish();
  }, [stage, finish]);

  const onFieldKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === 'Enter') {
      // Enter walks down the table rather than submitting: eight fields and
      // a gate that cannot be shut again is no place for an accidental send.
      event.preventDefault();
      const next = fields.current[index + 1];
      if (next) next.focus();
      else openButton.current?.focus();
    } else if (event.key === 'Escape') {
      // Put this one field back. Nothing else is touched, and the app shell
      // must not read it as "close the screen".
      event.preventDefault();
      event.stopPropagation();
      setDrafts((d) => d.map((value, i) => (i === index ? applied(index) : value)));
    }
  };

  return (
    <div
      ref={root}
      className="opening"
      data-look="castle"
      data-stage={stage}
      onClick={stage === 'opening' ? finish : undefined}
      onAnimationEnd={
        // The ceremony is over when the root's own animation is. Named, so
        // one of the pieces inside finishing early cannot end it; guarded by
        // finish(), so the click, the key and this can only agree.
        stage === 'opening'
          ? (event) => {
              if (event.target === event.currentTarget && event.animationName === GATES_ANIMATION) {
                finish();
              }
            }
          : undefined
      }
    >
      <div className="opening__scene" aria-hidden="true">
        <div className="opening__behind" />
        <div className="opening__door" data-side="start" />
        <div className="opening__door" data-side="end" />
        <div className="opening__seam" />
        <div className="opening__wall" />
        <div className="opening__sill" />

        <div className="opening__warm" data-side="start" />
        <div className="opening__warm" data-side="end" />

        {(['start', 'end'] as const).map((side) => (
          <div className="opening__torch" data-side={side} key={side}>
            <div className="opening__flame">
              <video
                className="opening__flame-video"
                autoPlay
                loop
                muted
                playsInline
                poster={mediaUrl('media/theme/fire-still.png')}
              >
                <source src={mediaUrl('media/theme/fire.webm')} type="video/webm" />
                <source src={mediaUrl('media/theme/fire.mp4')} type="video/mp4" />
              </video>
              <img className="opening__flame-still" src={mediaUrl('media/theme/fire-still.png')} alt="" />
            </div>
            <div className="opening__flame-core" />
            <div className="opening__sconce">
              <span className="opening__sconce-wood" />
              <span className="opening__sconce-cup" />
              <span className="opening__sconce-arm" />
              <span className="opening__sconce-plate" />
            </div>
          </div>
        ))}

        <div className="opening__night" />
      </div>

      <div className="opening__rays" aria-hidden="true" />
      <div className="opening__flash" aria-hidden="true" />
      <div className="opening__dim" aria-hidden="true" />

      {stage !== 'opening' && (
        <div className="opening__brand">
          <span className="opening__eyebrow">Gala of the Grotesque</span>
          <h1 className="opening__title">The Banquet</h1>
        </div>
      )}

      {stage === 'gate' && (
        <div className="opening__gate-actions">
          <button type="button" className="opening__start" onClick={() => setStage('names')}>
            Start the Banquet
          </button>
        </div>
      )}

      {stage === 'names' && (
        <section className="opening__names" role="dialog" aria-label="Name the feasters">
          <div className="opening__names-head">
            <h2 className="opening__names-title">Who comes to feast?</h2>
            <p className="opening__names-lead">Give each table its name. A blank seat keeps its number.</p>
          </div>

          <div className="opening__fields">
            {teams.map((team, i) => (
              <label className="opening__field" key={team.id} htmlFor={`${team.id}-opening-name`}>
                <span className="opening__field-numeral" aria-hidden="true">
                  {NUMERALS[i] ?? String(i + 1)}
                </span>
                <input
                  ref={(el) => {
                    fields.current[i] = el;
                  }}
                  id={`${team.id}-opening-name`}
                  className="opening__field-input"
                  type="text"
                  autoComplete="off"
                  maxLength={NAME_MAX}
                  aria-label={`Table ${i + 1} name`}
                  placeholder={defaults[i]}
                  value={drafts[i] ?? ''}
                  onChange={(e) =>
                    setDrafts((d) => d.map((value, index) => (index === i ? e.target.value : value)))
                  }
                  onKeyDown={(e) => onFieldKeyDown(e, i)}
                />
              </label>
            ))}
          </div>

          <div className="opening__names-footer">
            <button type="button" className="opening__back" onClick={() => setStage('gate')}>
              ← Back
            </button>
            <button
              ref={openButton}
              type="button"
              className="opening__open"
              onClick={() => {
                applyNames();
                setStage('opening');
              }}
            >
              Open the gates
            </button>
          </div>
        </section>
      )}

      {stage === 'opening' && (
        <button type="button" className="opening__skip" onClick={finish}>
          Skip →
        </button>
      )}
    </div>
  );
}
