/**
 * Midnight strikes. Twenty-five plates have been cleared, the room goes dark,
 * a moon-faced clock rises and turns to blood, and the velvet opens on the
 * auction behind it.
 *
 * It is a TRANSITION, not a clock the teams race: nothing here counts anyone
 * down and nothing makes a sound. It runs once, it can be skipped with a
 * click or any key, and there is a visible way out.
 *
 * The resting style of every piece is its FINISHED state — the curtain open,
 * the night gone — so a reload or a reduced-motion browser shows the end of
 * the story rather than a flash of its beginning.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useCallback, useEffect, useRef } from 'react';
import { useFinishWithoutMotion } from './oneShot';

/** The animation on the root. The end of THIS is the end of the clock. */
const MIDNIGHT_ANIMATION = 'midnight-stage';

interface MidnightStrikesProps {
  /** Called when the transition finishes, or the host skips it. */
  onDone: () => void;
}

/** Roman numerals round the dial, XII first. */
const NUMERALS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

const CENTRE = 380;
const NUMERAL_RADIUS = 340;
const TICK_OUTER = 300;

/** Where one numeral sits, and how far it is turned to face out. */
function numeralAt(i: number): { x: number; y: number; angle: number } {
  const angle = i * 30;
  const radians = ((angle - 90) * Math.PI) / 180;
  return {
    x: CENTRE + NUMERAL_RADIUS * Math.cos(radians),
    y: CENTRE + NUMERAL_RADIUS * Math.sin(radians),
    angle,
  };
}

/** Sixty minute marks, long on the hour. */
function tickAt(i: number): { x1: number; y1: number; x2: number; y2: number; long: boolean } {
  const long = i % 5 === 0;
  const radians = ((i * 6 - 90) * Math.PI) / 180;
  const inner = TICK_OUTER - (long ? 28 : 14);
  return {
    x1: CENTRE + TICK_OUTER * Math.cos(radians),
    y1: CENTRE + TICK_OUTER * Math.sin(radians),
    x2: CENTRE + inner * Math.cos(radians),
    y2: CENTRE + inner * Math.sin(radians),
    long,
  };
}

export function MidnightStrikes({ onDone }: MidnightStrikesProps) {
  const root = useRef<HTMLDivElement | null>(null);
  const fired = useRef(false);

  /** Hand back, once, however the clock ended. */
  const finish = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    onDone();
  }, [onDone]);

  // Any key skips it. A transition nobody can get out of is a trap, and the
  // host is standing in front of a room.
  useEffect(() => {
    const skip = () => finish();
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [finish]);

  // Motion switched off means the animation never runs, so animationend
  // never comes and this screen would sit over the board all night.
  useFinishWithoutMotion(root, MIDNIGHT_ANIMATION, finish);

  return (
    <div
      ref={root}
      className="midnight"
      data-look="velvet"
      role="presentation"
      onClick={finish}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === MIDNIGHT_ANIMATION) {
          finish();
        }
      }}
    >
      <div className="midnight__shade" aria-hidden="true" />
      <div className="midnight__beam" aria-hidden="true" />
      <div className="midnight__panel" data-side="start" aria-hidden="true" />
      <div className="midnight__panel" data-side="end" aria-hidden="true" />
      <div className="midnight__spot" aria-hidden="true" />

      <div className="midnight__card" role="status">
        <span className="midnight__card-eyebrow">Between the courses</span>
        <span className="midnight__card-title">The Midnight Auction</span>
        <span className="midnight__card-lead">Six curios. One night only.</span>
      </div>

      <div className="midnight__night" aria-hidden="true">
        <span className="midnight__stars" data-layer="1" />
        <span className="midnight__stars" data-layer="2" />
        <span className="midnight__stars" data-layer="3" />

        <div className="midnight__shake">
          <div className="midnight__flash" />
          <div className="midnight__clock">
            <div className="midnight__dial" />
            <div className="midnight__moonwrap">
              <div className="midnight__halo" />
              <div className="midnight__moon">
                <div className="midnight__cloud" data-cloud="1" />
                <div className="midnight__cloud" data-cloud="2" />
                <div className="midnight__blood" />
              </div>
            </div>
            <span className="midnight__ring" data-ring="1" />
            <span className="midnight__ring" data-ring="2" />
            <span className="midnight__ring" data-ring="3" />

            <svg className="midnight__face" viewBox="0 0 760 760" aria-hidden="true">
              <circle className="midnight__rim" cx={CENTRE} cy={CENTRE} r="300" />
              <circle className="midnight__rim" data-rim="inner" cx={CENTRE} cy={CENTRE} r="312" />
              <circle className="midnight__rim" data-rim="outer" cx={CENTRE} cy={CENTRE} r="368" />
              {Array.from({ length: 60 }, (_, i) => {
                const tick = tickAt(i);
                return (
                  <line
                    className="midnight__tick"
                    key={i}
                    data-long={tick.long ? 'true' : undefined}
                    x1={tick.x1}
                    y1={tick.y1}
                    x2={tick.x2}
                    y2={tick.y2}
                  />
                );
              })}
              {NUMERALS.map((numeral, i) => {
                const at = numeralAt(i);
                return (
                  <text
                    className="midnight__numeral"
                    key={numeral}
                    data-hour={i === 0 ? 'twelve' : undefined}
                    x={at.x}
                    y={at.y}
                    fontSize={i === 0 ? 40 : 30}
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${at.angle} ${at.x} ${at.y})`}
                  >
                    {numeral}
                  </text>
                );
              })}
            </svg>

            <div className="midnight__hand" data-hand="hour">
              <svg className="midnight__hand-svg" viewBox="0 0 44 200" aria-hidden="true">
                <path
                  className="midnight__hand-shape"
                  d="M22 0 C34 18 40 30 30 44 C26 50 24 54 25 62 L27 186 L22 200 L17 186 L19 62 C20 54 18 50 14 44 C4 30 10 18 22 0 Z"
                />
                <circle className="midnight__hand-jewel" cx="22" cy="30" r="5" />
              </svg>
            </div>
            <div className="midnight__hand" data-hand="minute">
              <svg className="midnight__hand-svg" viewBox="0 0 30 300" aria-hidden="true">
                <path
                  className="midnight__hand-shape"
                  d="M15 0 L22 34 L15 52 L8 34 Z M15 52 L18 280 L15 300 L12 280 Z"
                />
                <circle className="midnight__hand-ring" cx="15" cy="200" r="6" />
              </svg>
            </div>
            <span className="midnight__pin" />
          </div>

          <div className="midnight__mist" />

          <p className="midnight__wait">Twenty-five courses served. The hour draws near…</p>

          <div className="midnight__strike">
            <span className="midnight__strike-label">The clock strikes twelve</span>
            <span className="midnight__strike-word">Midnight</span>
          </div>
        </div>
      </div>

      <button type="button" className="midnight__skip" onClick={finish}>
        Skip →
      </button>
    </div>
  );
}
