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
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CONTRACTS_PER_TEAM, formatScore } from '../engine';
import type { Team } from '../engine';
import { mediaUrl } from './paths';

interface SigningPanelProps {
  /**
   * The rules of the Deal, written out down the left. The practice round
   * explains them; the Banquet, where everyone has already heard the
   * speech, does not.
   */
  rules?: ReactNode;
  /**
   * Draw it calmly: no fire along the bottom edge. The practice Deal is a
   * lesson about contracts, not a moment, and the video would be playing
   * over somebody reading.
   */
  calm?: boolean;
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
  /**
   * Goya's painting, as `curios.json` names it. It is content, not theme:
   * the same file the curio window and the team bar draw. The component only
   * puts it on the page; the blending, the mask and the breathing are the
   * theme's.
   */
  saturnImage?: string | null;
  onToggle: (teamId: string) => void;
  onShowClue: () => void;
}

export function SigningPanel({
  rules,
  calm = false,
  teams,
  signed,
  left,
  value,
  saturnTeam = null,
  onUnbindSaturn,
  onBindSaturn,
  saturnHolder = null,
  saturnImage = null,
  onToggle,
  onShowClue,
}: SigningPanelProps) {
  /*
   * Saturn's slot. It is reserved whenever Saturn is live on THIS screen —
   * held and unspent, so it can still be bound, or already bound here — and
   * the banner inside it is simply hidden until it is unleashed. Reserving
   * it is the whole point: the banner used to be inserted, which pushed the
   * cards down and the footer off the bottom of the screen.
   */
  const unleashed = saturnTeam !== null;
  const slot = unleashed || Boolean(onBindSaturn);
  // Hidden or not, the banner names the same team: the holder either way.
  const saturnName = (saturnTeam ?? saturnHolder)?.name ?? null;

  /*
   * Whether the host just unleashed it, as opposed to walking back into a
   * screen where it was already unleashed. The moment is a reaction to what
   * they did; a reload is not a second unleashing, and the design's own
   * `.sat-on` cannot tell the two apart. `was` is what Saturn was when this
   * screen opened, so the step from nothing to a holder can only be seen
   * within the screen's own life.
   */
  const was = useRef(unleashed);
  const [burst, setBurst] = useState(false);
  useEffect(() => {
    if (unleashed && !was.current) setBurst(true);
    if (!unleashed) setBurst(false);
    was.current = unleashed;
  }, [unleashed]);

  const names = teams.filter((team) => signed.includes(team.id)).map((team) => team.name);
  const summary =
    names.length === 0
      ? // The practice is being read by someone who has never signed one.
        calm
        ? 'No one yet. Signing is optional.'
        : 'No souls bound yet'
      : names.length === 1
        ? `${names[0]} has signed`
        : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} have signed`;

  return (
    <div
      className="signing"
      data-saturn={unleashed ? 'true' : undefined}
      data-saturn-slot={slot ? 'true' : undefined}
      data-calm={calm ? 'true' : undefined}
      data-rules={rules ? 'true' : undefined}
    >
      {/* The fire along the bottom edge. Muted, looping, decoration only —
          it counts nothing and makes no sound. A still stands in for it
          when the host has asked for less motion, and it is left out of
          the practice altogether. */}
      {calm ? null : (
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
      )}

      {/* The sigil and the title are one block so the painting and the
          shockwave have something to stand behind: the stage is placed
          against this, not against the whole screen. */}
      <div className="signing__crest">
        {slot ? (
          <div className="signing__saturn-stage" data-burst={burst ? 'true' : undefined} aria-hidden="true">
            {saturnImage ? (
              <img className="signing__saturn-ghost" src={mediaUrl(saturnImage)} alt="" />
            ) : null}
            <span className="signing__saturn-wave" />
          </div>
        ) : null}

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
      </div>

      {/* Reserved, not inserted. The banner is here whether or not Saturn is
          unleashed; the theme hides it until it is, so nothing on the screen
          moves when the host presses the button. */}
      {slot ? (
        <div
          className="signing__saturn-slot"
          data-unleashed={unleashed ? 'true' : undefined}
          data-burst={burst ? 'true' : undefined}
        >
          <p className="signing__saturn" role="status" aria-hidden={unleashed ? undefined : true}>
            {saturnImage ? (
              <img className="signing__saturn-art" src={mediaUrl(saturnImage)} alt="" />
            ) : null}
            <span className="signing__saturn-words">
              <span className="signing__saturn-label">Saturn devours this question · {saturnName}</span>
              <span className="signing__saturn-text">
                Every point lost on a wrong answer is fed to {saturnName}.
              </span>
            </span>
          </p>
        </div>
      ) : null}

      {rules ? <div className="signing__rules">{rules}</div> : null}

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
                {saturnTeam?.id === team.id ? (
                  <span className="signing__feeds">
                    {saturnImage ? (
                      <img className="signing__feeds-art" src={mediaUrl(saturnImage)} alt="" />
                    ) : null}
                    Feeds
                  </span>
                ) : null}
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
          <span className="signing__summary-label">
            {calm ? 'Signed for this question' : 'Souls bound to this question'}
          </span>
          <span className="signing__summary-text">{summary}</span>
        </span>
        {/* One group at the right-hand end, Saturn then the way on. The two
            Saturn buttons are the same control in its two states and are
            never both here. */}
        <div className="signing__actions">
          {unleashed && onUnbindSaturn ? (
            <button
              type="button"
              className="signing__saturn-undo"
              aria-pressed={true}
              onClick={onUnbindSaturn}
            >
              {saturnImage ? (
                <img className="signing__saturn-mark" src={mediaUrl(saturnImage)} alt="" />
              ) : null}
              <span className="signing__saturn-undo-words">
                <span className="signing__saturn-undo-title">Saturn unleashed</span>
                <span className="signing__saturn-undo-hint">Tap to take it back</span>
              </span>
            </button>
          ) : null}
          {/* The only way in. Saturn can be bound on no other screen. */}
          {!unleashed && onBindSaturn ? (
            <button
              type="button"
              className="signing__saturn-bind"
              aria-pressed={false}
              onClick={onBindSaturn}
            >
              {saturnImage ? (
                <img className="signing__saturn-mark" src={mediaUrl(saturnImage)} alt="" />
              ) : null}
              <span className="signing__saturn-bind-words">
                <span className="signing__saturn-bind-title">Unleash Saturn</span>
                <span className="signing__saturn-bind-hint">
                  {saturnHolder ? `${saturnHolder.name} devours this question` : 'Devours this question'}
                </span>
              </span>
            </button>
          ) : null}
          <button type="button" className="signing__show" onClick={onShowClue}>
            Show question
          </button>
        </div>
      </footer>
    </div>
  );
}
