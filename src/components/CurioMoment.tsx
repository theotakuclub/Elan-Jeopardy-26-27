/**
 * A curio being used, played out big enough for a room to see: the mask
 * worn, the cup poured, two souls chained.
 *
 * The moment is NOT game state — the reducer has already done the work by
 * the time this is on screen. It is a one-shot celebration of what just
 * happened, with the Undo the design draws in its top right, and it rests on
 * its finished look so a reload shows the result rather than the flourish.
 *
 * Nothing here counts anything down and nothing makes a sound.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { formatScore } from '../engine';
import type { CurioData, Team } from '../engine';
import { mediaUrl } from './paths';

export type CurioMomentVariant = 'mask' | 'chalice' | 'chain';

interface CurioMomentProps {
  variant: CurioMomentVariant;
  curio: CurioData;
  /** The team that spent it. */
  holder: Team;
  /** Who it was aimed at — null for the mask, which aims at nobody. */
  target: Team | null;
  /**
   * What the two scores were BEFORE the Soul Chain levelled them, so the
   * numbers can be counted up to where they landed. Chain only.
   */
  before: { holder: number; target: number } | null;
  /** The course the Gala is in, for the eyebrow. */
  course: string;
  /** What the button at the bottom right says. */
  doneLabel: string;
  /** What Undo would take back, or null when there is nothing to take back. */
  undoLabel: string | null;
  onUndo: () => void;
  onDone: () => void;
}

/** How many numbers the Soul Chain's counter rolls through. */
const REEL_FRAMES = 33;

/**
 * The numbers a score rolls through on its way to the average: fast at
 * first, then slower and slower, rounded to tens so the reel reads rather
 * than blurs. The last frame is always the real figure.
 */
function reel(from: number, to: number): number[] {
  return Array.from({ length: REEL_FRAMES }, (_, i) => {
    if (i === REEL_FRAMES - 1) return to;
    const t = i / (REEL_FRAMES - 1);
    const eased = 1 - Math.pow(1 - t, 3);
    return Math.round((from + (to - from) * eased) / 10) * 10;
  });
}

export function CurioMoment({
  variant,
  curio,
  holder,
  target,
  before,
  course,
  doneLabel,
  undoLabel,
  onUndo,
  onDone,
}: CurioMomentProps) {
  const verb = variant === 'mask' ? 'worn by' : variant === 'chalice' ? 'poured by' : 'bound by';

  const title =
    variant === 'mask'
      ? 'The mask is worn'
      : variant === 'chalice'
        ? 'The cup is poured'
        : 'Two souls, one chain';

  const lead =
    variant === 'mask'
      ? `${holder.name} takes any team’s place in the buzz order.`
      : variant === 'chalice'
        ? `${target?.name ?? 'Their victim'}’s next correct answer pays only half.`
        : `Both scores become the average: ${formatScore(holder.score)} each.`;

  const note =
    variant === 'mask'
      ? 'Call the new order out loud from BuzzIn. The mask is spent.'
      : variant === 'chalice'
        ? `The poison waits for ${target?.name ?? 'them'}’s next correct answer. Undo takes it back until then.`
        : 'The chain is spent. Undo restores both scores exactly.';

  /** One team box. The chain's two count up; everyone else's sits still. */
  const box = (team: Team, role: 'holder' | 'target', was: number | null) => (
    <div className="curio-moment__team" data-role={role} key={team.id}>
      <span className="curio-moment__team-name">{team.name}</span>
      {was === null ? (
        <span
          className="curio-moment__team-score"
          data-negative={team.score < 0 ? 'true' : undefined}
        >
          {formatScore(team.score)}
        </span>
      ) : (
        <span className="curio-moment__counter">
          <span className="curio-moment__reel-window" aria-hidden="true">
            <span className="curio-moment__reel">
              {reel(was, team.score).map((value, i) => (
                <span className="curio-moment__reel-frame" key={i}>
                  {formatScore(value)}
                </span>
              ))}
            </span>
          </span>
          <span className="curio-moment__reel-value">{formatScore(team.score)}</span>
        </span>
      )}
      {variant === 'chalice' && role === 'target' ? (
        <span className="curio-moment__tag" data-tone="poison">
          ☠ Poisoned · next correct pays ½
        </span>
      ) : null}
      {variant === 'chalice' && role === 'holder' ? (
        <span className="curio-moment__team-note">Poured the cup</span>
      ) : null}
      {was === null ? null : (
        <span className="curio-moment__team-note">
          was {formatScore(was)} · {team.score - was >= 0 ? '+' : '−'}
          {Math.abs(team.score - was)}
        </span>
      )}
    </div>
  );

  return (
    <section
      className="curio-moment"
      data-look="velvet"
      data-variant={variant}
      data-curio={curio.id}
      role="dialog"
      aria-modal="true"
      aria-labelledby="curio-moment-title"
    >
      <header className="curio-moment__header">
        <span className="curio-moment__eyebrow">Curio used · {course}</span>
        <button
          type="button"
          className="curio-moment__undo"
          data-undo="true"
          disabled={undoLabel === null}
          title={undoLabel ?? undefined}
          onClick={onUndo}
        >
          {/* One word, as the design draws it; what it takes back is the
              tooltip, and the footer note beneath says it in full. */}
          Undo
        </button>
      </header>

      <div className="curio-moment__stage">
        <div className="curio-moment__art">
          {curio.image ? (
            <img className="curio-moment__image" src={mediaUrl(curio.image)} alt={curio.name} />
          ) : null}
          {variant === 'chalice'
            ? Array.from({ length: 4 }, (_, i) => (
                <span className="curio-moment__drop" key={i} data-drop={i} aria-hidden="true" />
              ))
            : null}
        </div>

        <div className="curio-moment__teams">
          {variant === 'chalice' && target ? box(holder, 'holder', null) : null}
          {variant === 'chain' ? box(holder, 'holder', before?.holder ?? null) : null}
          {variant === 'mask' ? box(holder, 'holder', null) : null}

          {variant === 'chain' ? (
            <svg className="curio-moment__chain" viewBox="0 0 530 80" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <ellipse
                  className="curio-moment__link"
                  key={i}
                  data-link={i}
                  cx={30 + i * 44}
                  cy={40}
                  rx={i % 2 === 0 ? 26 : 22}
                  ry={i % 2 === 0 ? 16 : 8}
                />
              ))}
            </svg>
          ) : null}

          {variant === 'chalice' && target ? box(target, 'target', null) : null}
          {variant === 'chain' && target ? box(target, 'target', before?.target ?? null) : null}
        </div>

        <div className="curio-moment__says">
          <span className="curio-moment__over">
            {curio.name} · {verb} {holder.name}
          </span>
          <h2 className="curio-moment__title" id="curio-moment-title">
            {title}
          </h2>
          <p className="curio-moment__lead">{lead}</p>
        </div>
      </div>

      <footer className="curio-moment__footer">
        <span className="curio-moment__note">{note}</span>
        <button type="button" className="curio-moment__done" onClick={onDone}>
          {doneLabel}
        </button>
      </footer>
    </section>
  );
}
