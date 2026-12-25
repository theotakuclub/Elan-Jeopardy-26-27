/**
 * The Midnight Auction. One lot at a time: the host reads it out, the room
 * bids by hand, and the host records what happened.
 *
 * The app does not run the bidding — it records the outcome and keeps the
 * arithmetic honest. Whether a sale is allowed is decided by the engine's
 * saleProblem(), so what this sheet says and what the reducer does cannot
 * drift apart.
 *
 * Three views, which are the host's place in the evening rather than game
 * state: the GALLERY of six curios before the hammer is lifted, the LOT on
 * the block, and the CLOSING summary — the last chance to undo a sale before
 * the auction is shut and the main course served. A reload mid-auction lands
 * on the lot, because by then something has happened.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useEffect, useState } from 'react';
import { BID_STEP, curioHeldBy, formatScore, holdingOf, parseAmount, saleProblem } from '../engine';
import type { CurioData, GameState, Team } from '../engine';
import { mediaUrl } from './paths';
import { numberWord, numberWordCapitalised } from './words';

type AuctionStage = 'gallery' | 'lot' | 'closing';

interface AuctionViewProps {
  curios: CurioData[];
  state: GameState;
  teams: Team[];
  onSell: (curio: CurioData, teamId: string, price: number) => void;
  onUnsell: (curioId: string) => void;
  onNoSale: () => void;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
}

export function AuctionView({
  curios,
  state,
  teams,
  onSell,
  onUnsell,
  onNoSale,
  onNext,
  onPrev,
  onClose,
}: AuctionViewProps) {
  const index = Math.min(Math.max(0, state.auctionIndex), curios.length - 1);
  const curio = curios[index];
  const holding = holdingOf(state, curio.id);
  const sold = Object.keys(state.holdings).length;

  /**
   * Where the host is. The gallery is only the opening act: once a lot has
   * gone or the hammer has moved on, a reload belongs on the block, not back
   * at the introduction.
   */
  const [stage, setStage] = useState<AuctionStage>(() =>
    state.auctionIndex === 0 && sold === 0 ? 'gallery' : 'lot',
  );

  const [winner, setWinner] = useState<string | null>(null);
  const [priceText, setPriceText] = useState('');

  // A new lot starts with a clean sheet.
  useEffect(() => {
    setWinner(null);
    setPriceText('');
  }, [curio.id]);

  // Every lot done is the end of the auction, whatever the host was looking at.
  useEffect(() => {
    if (state.auctionIndex >= curios.length) setStage('closing');
  }, [state.auctionIndex, curios.length]);

  const price = parseAmount(priceText);
  const unreadable = priceText.trim() !== '' && price === null;
  const problem =
    winner === null
      ? null
      : unreadable
        ? 'that price cannot be read — digits only'
        : saleProblem(state, curio, winner, price ?? 0);
  const canSell = winner !== null && !unreadable && problem === null && priceText.trim() !== '';

  const holder = holding ? teams.find((t) => t.id === holding.teamId) : undefined;
  const winnerTeam = winner ? teams.find((t) => t.id === winner) : undefined;
  const nextCurio = curios[index + 1];
  const soldCount = curios.reduce((n, c) => (c.id in state.holdings ? n + 1 : n), 0);
  const spent = Object.fromEntries(
    Object.values(state.holdings).map((h) => [h.teamId, h.price] as const),
  );

  /** Where one lot stands, for the strip along the foot of the block. */
  const standingOf = (c: CurioData, i: number): { state: string; line: string } => {
    const h = holdingOf(state, c.id);
    if (h) {
      const team = teams.find((t) => t.id === h.teamId);
      return { state: 'sold', line: `${team?.name ?? h.teamId} · ${h.price}` };
    }
    if (i === index) return { state: 'now', line: 'On the block now' };
    if (i < index) return { state: 'passed', line: 'No sale' };
    return { state: 'ahead', line: `Next · from ${c.startingBid}` };
  };

  /** Why this team cannot bid, or what it is, in the words the design uses. */
  const buyerNote = (team: Team): string => {
    if (curioHeldBy(state, team.id)) return 'Holds a curio';
    if (team.score <= 0) return 'Score 0 or below';
    if (winner === team.id) return 'Buyer';
    if (price !== null && price > team.score) return `Can't afford ${price}`;
    return 'Can bid';
  };

  return (
    <section
      className="auction"
      data-look="velvet"
      data-stage={stage}
      data-sold={holding ? 'true' : 'false'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auction-heading"
    >
      <header className="auction__header">
        <div className="auction__where">
          <span className="auction__eyebrow">Between the courses</span>
          <span className="auction__position">
            {stage === 'gallery'
              ? `${numberWordCapitalised(curios.length)} curios`
              : stage === 'closing'
                ? `All ${numberWord(curios.length)} lots`
                : `Lot ${numberWord(index + 1)} of ${numberWord(curios.length)}`}
          </span>
        </div>

        <h2 className="auction__title" id="auction-heading">
          The Midnight Auction
        </h2>

        {stage === 'gallery' ? (
          <button type="button" className="auction__start" onClick={() => setStage('lot')}>
            <span className="auction__icon" data-icon="arrow" aria-hidden="true" />
            Start the auction
          </button>
        ) : stage === 'closing' ? (
          <button type="button" className="auction__reopen" onClick={() => setStage('lot')}>
            <span className="auction__icon" data-icon="undo" aria-hidden="true" />
            Reopen auction
          </button>
        ) : (
          <button type="button" className="auction__review" onClick={() => setStage('closing')}>
            <span className="auction__icon" data-icon="cross" aria-hidden="true" />
            Close auction
          </button>
        )}
      </header>

      {stage === 'gallery' ? (
        <ul className="auction__gallery">
          {curios.map((c, i) => (
            <li className="auction__gallery-card" key={c.id} data-curio={c.id}>
              <span className="auction__gallery-art">
                {c.image ? (
                  <img className="auction__gallery-image" src={mediaUrl(c.image)} alt={c.name} />
                ) : null}
              </span>
              <span className="auction__gallery-text">
                <span className="auction__gallery-lot">Lot {i + 1}</span>
                <span className="auction__gallery-name">{c.name}</span>
                <span className="auction__bid-pill">Starting bid {c.startingBid}</span>
                <span className="auction__gallery-effect">{c.effect}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {stage === 'closing' ? (
        <div className="auction__closing">
          <div className="auction__closing-head">
            <h3 className="auction__closing-title">The hammer has fallen</h3>
            <p className="auction__closing-lead">
              {soldCount === 0
                ? 'Not one curio found an owner. They all leave the game.'
                : `${numberWordCapitalised(soldCount)} of ${numberWord(curios.length)} curios found new owners. The points they paid have vanished into the dark.`}
            </p>
          </div>

          <ul className="auction__results">
            {curios.map((c) => {
              const h = holdingOf(state, c.id);
              const team = h ? teams.find((t) => t.id === h.teamId) : undefined;
              return (
                <li className="auction__result" key={c.id} data-curio={c.id} data-sold={h ? 'true' : 'false'}>
                  <span className="auction__result-art">
                    {c.image ? (
                      <img className="auction__result-image" src={mediaUrl(c.image)} alt="" />
                    ) : null}
                  </span>
                  <span className="auction__result-name">{c.name}</span>
                  <span className="auction__result-rule" aria-hidden="true" />
                  <span className="auction__result-buyer">{h ? (team?.name ?? h.teamId) : 'Unsold'}</span>
                  <span className="auction__result-price">
                    {h ? `paid ${h.price}` : 'Leaves the game'}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="auction__scores">
            <span className="auction__scores-label">Scores going into the main course</span>
            <ul className="auction__score-strip">
              {teams.map((team) => (
                <li className="auction__score" key={team.id}>
                  <span className="auction__score-name">{team.name}</span>
                  <span
                    className="auction__score-value"
                    data-negative={team.score < 0 ? 'true' : undefined}
                  >
                    {formatScore(team.score)}
                  </span>
                  <span className="auction__score-spent" data-spent={spent[team.id] ? 'true' : undefined}>
                    {spent[team.id] ? `−${spent[team.id]} spent` : 'No purchase'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <button type="button" className="auction__close" onClick={onClose}>
            <span className="auction__icon" data-icon="arrow" aria-hidden="true" />
            Close the auction · serve the main course
          </button>
        </div>
      ) : null}

      {stage === 'lot' ? (
        <>
          <div className="auction__block">
            <div className="auction__lot" data-curio={curio.id}>
              <span className="auction__art">
                {curio.image ? (
                  <img className="auction__image" src={mediaUrl(curio.image)} alt={curio.name} />
                ) : null}
              </span>
              <div className="auction__told">
                <span className="auction__lot-line">
                  Lot {index + 1} · Starting bid {curio.startingBid}
                </span>
                <h3 className="auction__name">{curio.name}</h3>
                <p className="auction__effect">{curio.effect}</p>
                {curio.flavour ? <p className="auction__flavour">{curio.flavour}</p> : null}
                <p className="auction__bid">Raises of {BID_STEP}</p>
              </div>
            </div>

            <aside className="auction__record">
              <h4 className="auction__record-title">{holding ? 'Sale recorded' : 'Record the sale'}</h4>

              <div className="auction__buyers">
                <span className="auction__field-label" id="auction-buyer">
                  Buyer
                </span>
                <div className="auction__teams" role="group" aria-labelledby="auction-buyer">
                  {teams.map((team) => {
                    const already = curioHeldBy(state, team.id);
                    const bought = holding?.teamId === team.id;
                    const broke = team.score <= 0;
                    const off = Boolean(already) || broke;
                    return (
                      <button
                        type="button"
                        className="auction__team"
                        key={team.id}
                        data-selected={winner === team.id || bought ? 'true' : undefined}
                        data-curio={already ?? undefined}
                        disabled={off || Boolean(holding)}
                        aria-pressed={winner === team.id || bought}
                        onClick={() => setWinner(winner === team.id ? null : team.id)}
                      >
                        <span className="auction__team-head">
                          <span className="auction__team-name">{team.name}</span>
                          <span
                            className="auction__team-score"
                            data-negative={team.score < 0 ? 'true' : undefined}
                          >
                            {formatScore(team.score)}
                          </span>
                        </span>
                        <span
                          className="auction__team-note"
                          data-buyer={winner === team.id || bought ? 'true' : undefined}
                        >
                          {bought ? 'Buyer' : buyerNote(team)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="auction__price">
                <label className="auction__field-label" htmlFor="auction-price">
                  Final price
                </label>
                <input
                  className="auction__price-input"
                  id="auction-price"
                  inputMode="numeric"
                  readOnly={Boolean(holding)}
                  value={holding ? String(holding.price) : priceText}
                  placeholder={String(curio.startingBid)}
                  aria-describedby="auction-problem"
                  data-invalid={problem !== null ? 'true' : undefined}
                  onChange={(e) => setPriceText(e.target.value)}
                />
                <p className="auction__problem" id="auction-problem" data-invalid={problem !== null ? 'true' : undefined}>
                  {problem ??
                    (holding
                      ? `Sold to ${holder?.name ?? holding.teamId}. The points are gone to the house.`
                      : `At least the starting bid of ${curio.startingBid}, and no more than the buyer’s score.`)}
                </p>
              </div>

              <div className="auction__actions">
                {holding ? (
                  <>
                    <button
                      type="button"
                      className="auction__next"
                      disabled={index + 1 >= curios.length}
                      onClick={onNext}
                    >
                      <span className="auction__icon" data-icon="arrow" aria-hidden="true" />
                      {nextCurio ? `Next lot: ${nextCurio.name}` : 'That was the last lot'}
                    </button>
                    <button type="button" className="auction__undo" onClick={() => onUnsell(curio.id)}>
                      <span className="auction__icon" data-icon="undo" aria-hidden="true" />
                      Undo sale
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="auction__sell"
                      disabled={!canSell}
                      onClick={() => {
                        if (winner !== null && price !== null) onSell(curio, winner, price);
                      }}
                    >
                      {canSell && winnerTeam
                        ? `Sell to ${winnerTeam.name} for ${price}`
                        : 'Sell this lot'}
                    </button>
                    <button type="button" className="auction__no-sale" onClick={onNoSale}>
                      No sale
                    </button>
                  </>
                )}
              </div>
            </aside>
          </div>

          <footer className="auction__strip">
            <button
              type="button"
              className="auction__prev"
              disabled={index === 0}
              aria-label="Back to the previous lot"
              onClick={onPrev}
            >
              <span className="auction__icon" data-icon="back" aria-hidden="true" />
            </button>
            <ul className="auction__strip-lots">
              {curios.map((c, i) => {
                const standing = standingOf(c, i);
                return (
                  <li
                    className="auction__strip-lot"
                    key={c.id}
                    data-curio={c.id}
                    data-state={standing.state}
                    aria-current={i === index}
                  >
                    <span className="auction__strip-art">
                      {c.image ? (
                        <img className="auction__strip-image" src={mediaUrl(c.image)} alt="" />
                      ) : null}
                    </span>
                    <span className="auction__strip-text">
                      <span className="auction__strip-name">{c.name}</span>
                      <span className="auction__strip-line">{standing.line}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </footer>

          {holding ? (
            <>
              <div className="auction__flash" aria-hidden="true" />
              <span className="auction__ring" aria-hidden="true" />
              <div className="auction__flecks" aria-hidden="true">
                {Array.from({ length: 10 }, (_, i) => (
                  <span className="auction__fleck" key={i} data-fleck={i} />
                ))}
              </div>
              <div className="auction__gavel" aria-hidden="true">
                <svg className="auction__gavel-svg" viewBox="0 0 120 120" aria-hidden="true">
                  <g className="auction__gavel-group" transform="rotate(-45 40 40)">
                    <rect className="auction__gavel-shaft" x="35" y="48" width="10" height="64" rx="4" />
                    <rect className="auction__gavel-cap" x="33" y="104" width="14" height="10" rx="4" />
                    <rect className="auction__gavel-head" x="12" y="26" width="56" height="28" rx="8" />
                    <rect className="auction__gavel-band" x="10" y="24" width="8" height="32" rx="3" />
                    <rect className="auction__gavel-band" x="62" y="24" width="8" height="32" rx="3" />
                  </g>
                </svg>
              </div>
              <div className="auction__stamp" role="status">
                <span className="auction__stamp-word">Sold</span>
                <span className="auction__stamp-line">
                  to {holder?.name ?? holding.teamId} for {holding.price}
                </span>
              </div>
            </>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
