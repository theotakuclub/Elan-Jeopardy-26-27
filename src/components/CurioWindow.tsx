/**
 * Using a curio. One window for all six: the picture, what it does, who it
 * is aimed at when it needs a target, and the one button that spends it.
 *
 * It replaces the old TargetDialog for curios — a confirmation with a list of
 * team names could not say which curio it was about, and three of the six
 * need no target at all.
 *
 * The per-curio wording lives here rather than in App.tsx because it is copy,
 * not game state: the engine does not care what the button says. Anything the
 * engine DOES decide — may this be used now, what it is waiting for — comes
 * in as a prop so the window and the reducer cannot disagree.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import {
  CURIO_JESTERS_MASK,
  CURIO_LAST_DANCE,
  CURIO_LIFE_ORB,
  CURIO_POISONED_CHALICE,
  CURIO_SATURN,
  CURIO_SOUL_CHAIN,
  formatScore,
  soulChainAwards,
} from '../engine';
import type { CurioData, GameState, Team } from '../engine';
import { mediaUrl } from './paths';

interface CurioWindowProps {
  curio: CurioData;
  /** The team that bought it. */
  holder: Team;
  /** Every team, in board order. The holder is left out of the picker. */
  teams: Team[];
  state: GameState;
  /** May it be used right now? Straight from App's reading of the engine. */
  canUse: boolean;
  /** What it is waiting for, when it cannot be used. */
  note: string;
  /** The team picked as a target, for the curios that need one. */
  selected: string | null;
  /** What Undo would take back, or null when there is nothing to take back. */
  undoLabel: string | null;
  onSelect: (teamId: string) => void;
  /** Spend it. The target is null for the curios that have none. */
  onUse: (targetTeamId: string | null) => void;
  onUndo: () => void;
  onClose: () => void;
}

/** What the window says about one curio. Copy, not state. */
interface CurioCopy {
  /** ready: spend it now. passive: nothing to press. blocked: not from here. */
  kind: 'ready' | 'passive' | 'blocked';
  status: string;
  /** Absent when the curio needs no second team. */
  pickLabel?: string;
  /** The ✦ line under the picker. */
  note?: string;
  flavour?: string;
  /** What the gold button says. A {team} is filled in with the target. */
  action: string;
}

const COPY: Record<string, CurioCopy> = {
  [CURIO_JESTERS_MASK]: {
    kind: 'ready',
    status: 'Ready \u00b7 single use',
    flavour: 'Somebody else\u2019s turn, worn like a face.',
    note: 'Take any team\u2019s place in the buzz order. Call the new order out loud from BuzzIn \u2014 the app only records that the mask is spent.',
    action: 'Wear the mask',
  },
  [CURIO_LIFE_ORB]: {
    kind: 'passive',
    status: 'Always on',
    flavour: 'It beats like a second heart. It asks only a little blood each time.',
    note: 'Always on. The award sheet applies it for you; there is nothing to use.',
    action: '',
  },
  [CURIO_SATURN]: {
    // Ready, not blocked: Saturn CAN be bound, but only from the Deal with
    // the Devil screen, before the clue. The engine already decides that
    // (canUse), and says what it is waiting for, so the window defers to it
    // rather than carrying a second, staler answer of its own.
    kind: 'ready',
    status: 'Before a clue only',
    flavour: 'He eats what the others drop.',
    action: 'Feed Saturn',
  },
  [CURIO_POISONED_CHALICE]: {
    kind: 'ready',
    status: 'Ready · single use',
    pickLabel: 'Who drinks?',
    flavour: 'A toast, with something extra in the cup.',
    action: 'Poison {team}',
  },
  [CURIO_SOUL_CHAIN]: {
    kind: 'ready',
    status: 'Ready · single use',
    pickLabel: 'Chain which team?',
    flavour: 'What binds one soul binds the other.',
    action: 'Bind the souls',
  },
  [CURIO_LAST_DANCE]: {
    kind: 'ready',
    status: 'Ready · single use',
    pickLabel: 'Choose a partner',
    flavour: 'Two partners, one waltz, one fate.',
    note: 'Only between questions. No contracts on the Dance.',
    action: 'Dance with {team}',
  },
};

const FALLBACK: CurioCopy = { kind: 'ready', status: 'Ready · single use', action: 'Use it' };

export function CurioWindow({
  curio,
  holder,
  teams,
  state,
  canUse,
  note,
  selected,
  undoLabel,
  onSelect,
  onUse,
  onUndo,
  onClose,
}: CurioWindowProps) {
  const copy = COPY[curio.id] ?? FALLBACK;
  const targets = copy.pickLabel ? teams.filter((t) => t.id !== holder.id) : [];
  const target = selected ? (teams.find((t) => t.id === selected) ?? null) : null;

  // The Soul Chain is the one curio whose result can be shown before it is
  // used: two scores and the figure they both land on.
  const levelling =
    curio.id === CURIO_SOUL_CHAIN && target
      ? (() => {
          const awards = soulChainAwards(state, holder.id, target.id);
          const move = (id: string) => awards.find((a) => a.teamId === id)?.amount ?? 0;
          return { after: holder.score + move(holder.id) };
        })()
      : null;

  const ready = copy.kind === 'ready' && canUse && (!copy.pickLabel || target !== null);
  const action = copy.action.replace('{team}', target?.name ?? 'them');
  // A curio that is ready but cannot be used right now explains itself with
  // the engine's reason; everything else keeps its own standing note.
  const reason =
    copy.kind === 'ready' && !canUse ? (note || copy.note || '') : (copy.note ?? '');

  return (
    <section
      className="curio-window"
      data-look="velvet"
      data-curio={curio.id}
      data-kind={copy.kind}
      role="dialog"
      aria-modal="true"
      aria-labelledby="curio-window-name"
    >
      <div className="curio-window__sheet">
        <div className="curio-window__head">
          <span className="curio-window__eyebrow">Use a curio · held by {holder.name}</span>
          <div className="curio-window__head-actions">
            {/*
              Nothing has happened yet the first time this window opens, and a
              dead Undo chip is only noise — the design draws just the cross.
              It appears once there is something to take back.
            */}
            {undoLabel !== null ? (
              <button
                type="button"
                className="curio-window__undo"
                data-undo="true"
                title={undoLabel}
                onClick={onUndo}
              >
                {/* The label is a whole sentence — it belongs in the tooltip,
                    not spilling out of a chip the design draws as one word. */}
                Undo
              </button>
            ) : null}
            <button
              type="button"
              className="curio-window__close"
              aria-label="Close"
              onClick={onClose}
            >
              ×
            </button>
          </div>
        </div>

        <div className="curio-window__body">
          <div className="curio-window__figure">
            <span className="curio-window__art">
              {curio.image ? (
                <img className="curio-window__image" src={mediaUrl(curio.image)} alt={curio.name} />
              ) : null}
            </span>
            <h2 className="curio-window__name" id="curio-window-name">
              {curio.name}
            </h2>
            <span className="curio-window__status" data-kind={copy.kind}>
              {copy.status}
            </span>
          </div>

          <div className="curio-window__told">
            <p className="curio-window__effect">{curio.effect}</p>
            {curio.flavour ?? copy.flavour ? (
              <p className="curio-window__flavour">{curio.flavour ?? copy.flavour}</p>
            ) : null}

            {copy.pickLabel ? (
              <div className="curio-window__picker">
                <span className="curio-window__pick-label" id="curio-window-pick">
                  {copy.pickLabel}
                </span>
                <div className="curio-window__targets" role="group" aria-labelledby="curio-window-pick">
                  {targets.map((team) => (
                    <button
                      type="button"
                      className="curio-window__target"
                      key={team.id}
                      data-selected={selected === team.id ? 'true' : undefined}
                      aria-pressed={selected === team.id}
                      onClick={() => onSelect(team.id)}
                    >
                      <span className="curio-window__target-name">{team.name}</span>
                      <span
                        className="curio-window__target-score"
                        data-negative={team.score < 0 ? 'true' : undefined}
                      >
                        {formatScore(team.score)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {levelling && target ? (
              <div className="curio-window__levelling">
                <span className="curio-window__level" data-side="start">
                  <span className="curio-window__level-name">{holder.name}</span>
                  <span className="curio-window__level-score">
                    {formatScore(holder.score)}{' '}
                    <span className="curio-window__level-arrow" aria-hidden="true">
                      →
                    </span>{' '}
                    <span className="curio-window__level-after">{formatScore(levelling.after)}</span>
                  </span>
                </span>
                <span className="curio-window__level-link" aria-hidden="true">
                  ⇄
                </span>
                <span className="curio-window__level" data-side="end">
                  <span className="curio-window__level-name">{target.name}</span>
                  <span className="curio-window__level-score">
                    {formatScore(target.score)}{' '}
                    <span className="curio-window__level-arrow" aria-hidden="true">
                      →
                    </span>{' '}
                    <span className="curio-window__level-after">{formatScore(levelling.after)}</span>
                  </span>
                </span>
              </div>
            ) : null}

            {reason ? (
              <p className="curio-window__note">
                <span className="curio-window__note-mark" aria-hidden="true">
                  ✦
                </span>
                {reason}
              </p>
            ) : null}

            <div className="curio-window__actions">
              <button type="button" className="curio-window__cancel" onClick={onClose}>
                {copy.kind === 'passive' ? 'Close' : 'Cancel'}
              </button>
              {copy.kind === 'passive' ? null : (
                <button
                  type="button"
                  className="curio-window__use"
                  disabled={!ready}
                  onClick={() => onUse(target?.id ?? null)}
                >
                  {action}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
