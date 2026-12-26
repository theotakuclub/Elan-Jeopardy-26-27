/**
 * The signing stage: who is taking a Deal with the Devil on this question.
 *
 * The clue is NOT rendered while this is up — the teams must bet blind, on
 * nothing but the category and the value. A signature doubles whatever that
 * team then wins or loses, and is spent the moment it is made.
 *
 * A team is a card, not a button: the card carries the name, the score and
 * the two contract scrolls, and the one button inside it is the signature.
 * The scrolls are drawn by the theme from data-contracts-left and
 * data-signed, so the component never names a picture.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { CONTRACTS_PER_TEAM, formatScore } from '../engine';
import type { Team } from '../engine';
import { mediaUrl } from './paths';

interface SigningPanelProps {
  teams: Team[];
  /** Team ids that have signed on this question. */
  signed: readonly string[];
  /** Contracts each team has left, by team id. */
  left: Readonly<Record<string, number>>;
  value: number;
  /** The team Saturn is feeding on this question, if it is bound here. */
  saturnTeam?: Team | null;
  /** Take Saturn back off this question. Absent when it cannot be taken back. */
  onUnbindSaturn?: (() => void) | undefined;
  /**
   * Bind Saturn to this question. Absent unless its holder still has it
   * unspent and the board can still take it: the signing stage is the only
   * moment it can be bound, because the teams must decide before the clue.
   */
  onBindSaturn?: (() => void) | undefined;
  /** Who holds Saturn, for the button to name. Only read when it can be bound. */
  saturnHolder?: Team | null;
  onToggle: (teamId: string) => void;
  onShowClue: () => void;
}

export function SigningPanel({
  teams,
  signed,
  left,
  value,
  saturnTeam = null,
  onUnbindSaturn,
  onBindSaturn,
  saturnHolder = null,
  onToggle,
  onShowClue,
}: SigningPanelProps) {
  const names = teams.filter((team) => signed.includes(team.id)).map((team) => team.name);
  const summary =
    names.length === 0
      ? 'No souls bound yet'
      : names.length === 1
        ? `${names[0]} has signed`
        : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} have signed`;

  return (
    <div className="signing" data-saturn={saturnTeam ? 'true' : undefined}>
      {/* The fire along the bottom edge. Muted, looping, decoration only —
          it counts nothing and makes no sound. A still stands in for it
          when the host has asked for less motion. */}
      <div className="signing__fire" aria-hidden="true">
        <video
          className="signing__fire-video"
          autoPlay
          loop
          muted
          playsInline
          poster={mediaUrl('media/theme/fire-still.png')}
        >
          <source src={mediaUrl('media/theme/fire.webm')} type="video/webm" />
          <source src={mediaUrl('media/theme/fire.mp4')} type="video/mp4" />
        </video>
        <img className="signing__fire-still" src={mediaUrl('media/theme/fire-still.png')} alt="" />
      </div>

      <div className="signing__sigil" aria-hidden="true">
        {/*
         * The contract gets a layer of its own. The two rings are the
         * sigil's ::before and ::after, and a pseudo-element always paints
         * over its own element's background — so with the scroll drawn as
         * that background the pentagram's lines ran straight across it.
         */}
        <span className="signing__sigil-scroll" />
      </div>
      <h3 className="signing__title">A Deal with the Devil</h3>

      {saturnTeam ? (
        <p className="signing__saturn">
          <span className="signing__saturn-label">Saturn devours this question · {saturnTeam.name}</span>
          <span className="signing__saturn-text">
            Every point lost on a wrong answer is fed to {saturnTeam.name}.
          </span>
        </p>
      ) : null}

      <div className="signing__teams">
        {teams.map((team) => {
          const isSigned = signed.includes(team.id);
          const remaining = left[team.id] ?? 0;
          // Out of contracts, and not already signed here: nothing left to sign with.
          const blocked = !isSigned && remaining === 0;
          return (
            <div
              className="signing__team"
              key={team.id}
              data-signed={isSigned ? 'true' : undefined}
              data-locked={blocked ? 'true' : undefined}
              data-contracts-left={remaining}
              data-saturn-feeds={saturnTeam?.id === team.id ? 'true' : undefined}
            >
              <span className="signing__top">
                <span className="signing__name">{team.name}</span>
                {saturnTeam?.id === team.id ? <span className="signing__feeds">Feeds</span> : null}
                <span className="signing__score" data-negative={team.score < 0 ? 'true' : undefined}>
                  {formatScore(team.score)}
                </span>
              </span>

              <span className="signing__seals">
                {/* A signature is spent the moment it is made, so `remaining`
                    already counts this one. The scrolls show what the team
                    walked in with: the one being staked is still whole, and
                    burning. */}
                {Array.from({ length: CONTRACTS_PER_TEAM }, (_, k) => (
                  <span
                    className="signing__seal"
                    key={k}
                    aria-hidden="true"
                    data-state={
                      k >= (isSigned ? remaining + 1 : remaining)
                        ? 'spent'
                        : isSigned && k === remaining
                          ? 'staked'
                          : 'left'
                    }
                  />
                ))}
                <span className="signing__state">
                  {isSigned
                    ? 'Contract staked'
                    : blocked
                      ? 'Both burned'
                      : remaining === 1
                        ? '1 contract left'
                        : `${remaining} contracts left`}
                </span>
              </span>

              <button
                type="button"
                className="signing__sign"
                data-signed={isSigned ? 'true' : undefined}
                disabled={blocked}
                aria-pressed={isSigned}
                aria-label={`${team.name}: ${isSigned ? 'signed in blood' : 'sign the contract'} · ${remaining} of ${CONTRACTS_PER_TEAM} contracts left · doubles to ±${value * 2}`}
                onClick={() => onToggle(team.id)}
              >
                {isSigned ? 'Signed in blood' : blocked ? 'Nothing left to sell' : 'Sign the contract'}
              </button>
            </div>
          );
        })}
      </div>

      <footer className="signing__footer">
        <span className="signing__summary">
          <span className="signing__summary-label">Souls bound to this question</span>
          <span className="signing__summary-text">{summary}</span>
        </span>
        {saturnTeam && onUnbindSaturn ? (
          <button type="button" className="signing__saturn-undo" onClick={onUnbindSaturn}>
            <span className="signing__saturn-undo-title">Saturn unleashed</span>
            <span className="signing__saturn-undo-hint">Tap to take it back</span>
          </button>
        ) : null}
        {/* The only way in. Saturn can be bound on no other screen, so the
            button lives here, in the slot the unbind button takes once it
            is bound — the two are never both true. */}
        {!saturnTeam && onBindSaturn ? (
          <button type="button" className="signing__saturn-bind" onClick={onBindSaturn}>
            <span className="signing__saturn-bind-title">Unleash Saturn</span>
            <span className="signing__saturn-bind-hint">
              {saturnHolder ? `${saturnHolder.name} devours this question` : 'Devours this question'}
            </span>
          </button>
        ) : null}
        <button type="button" className="signing__show" onClick={onShowClue}>
          Show question
        </button>
      </footer>
    </div>
  );
}
