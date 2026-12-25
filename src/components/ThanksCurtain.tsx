/**
 * The curtain falls on the Gala of the Grotesque.
 *
 * The velvet closes over the table for the last time and the house says
 * thank you. Like Midnight and the interval curtain it is a transition and
 * nothing else: no countdown, no sound, nothing anybody has to beat.
 *
 * It differs from `CurtainTransition` in one way, deliberately. That one
 * opens, so finishing means getting out of the way. This one CLOSES, and the
 * closed curtain with its thank-you is the picture the room is meant to be
 * left looking at — so a click or a key SKIPS the nine seconds and lands on
 * that finished picture, and only the visible way out, "Back to the board",
 * takes it down.
 *
 * Every piece rests on its FINISHED state — curtain shut, card lit — which is
 * declared outside the keyframes. A reload, or a browser told to leave motion
 * alone, lands on the closed curtain rather than on a half-drawn one.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useEffect, useState } from 'react';

/** Specks of gold drifting up through the spotlight. */
const MOTES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

interface ThanksCurtainProps {
  /** The small line above the title. */
  eyebrow: string;
  /** The two words the night ends on. */
  title: string;
  /** One line under it. */
  lead: string;
  /** Called by the visible way out, once the host has had their moment. */
  onDone: () => void;
}

export function ThanksCurtain({ eyebrow, title, lead, onDone }: ThanksCurtainProps) {
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    const skip = () => setSkipped(true);
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, []);

  return (
    <div
      className="thanks"
      data-look="velvet"
      data-skipped={skipped ? 'true' : undefined}
      role="presentation"
      onClick={() => setSkipped(true)}
    >
      <div className="thanks__panel" data-side="start" aria-hidden="true" />
      <div className="thanks__panel" data-side="end" aria-hidden="true" />
      <div className="thanks__spot" aria-hidden="true" />
      {MOTES.map((i) => (
        <span className="thanks__mote" key={i} data-mote={i} aria-hidden="true" />
      ))}

      <div className="thanks__card" role="status">
        <span className="thanks__eyebrow">{eyebrow}</span>
        <span className="thanks__title">{title}</span>
        <span className="thanks__rule" aria-hidden="true" />
        <span className="thanks__lead">{lead}</span>
        <span className="thanks__suits" aria-hidden="true">
          ♠ ♥ ♦ ♣
        </span>
      </div>

      <button
        type="button"
        className="thanks__exit"
        onClick={(event) => {
          event.stopPropagation();
          onDone();
        }}
      >
        Back to the board →
      </button>
    </div>
  );
}
