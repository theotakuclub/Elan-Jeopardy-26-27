/**
 * The Midnight Auction. One lot at a time: the host reads it out, the room
 * bids by hand, and the host records what happened.
 *
 * The app does not run the bidding — it records the outcome and keeps the
 * arithmetic honest. Whether a sale is allowed is decided by the engine's
 * saleProblem(), so what this sheet says and what the reducer does cannot
 * drift apart.
 *
 * Structure only: every visual decision belongs in src/theme/.
 */
import { useEffect, useState } from 'react';
import { BID_STEP, curioHeldBy, formatScore, holdingOf, parseAmount, saleProblem } from '../engine';
import type { CurioData, GameState, Team } from '../engine';
import { mediaUrl } from './paths';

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

  const [winner, setWinner] = useState<string | null>(null);
  const [priceText, setPriceText] = useState('');

  // A new lot starts with a clean sheet.
  useEffect(() => {
    setWinner(null);
    setPriceText('');
  }, [curio.id]);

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
  const isLast = index === curios.length - 1;

  return (
    <section
      className="auction"
      data-look="velvet"
      data-sold={holding ? 'true' : 'false'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auction-heading"
    >
      <div className="auction__sheet">
        <header className="auction__header">
          <h2 className="auction__title" id="auction-heading">
            The Midnight Auction
          </h2>
          <span className="auction__position">
            Lot {index + 1} of {curios.length}
          </span>
        </header>

        <div className="auction__lot">
          {curio.image ? (
            <img className="auction__image" src={mediaUrl(curio.image)} alt={curio.name} />
          ) : null}
          <h3 className="auction__name">{curio.name}</h3>
          <p className="auction__effect">{curio.effect}</p>
          {curio.flavour ? <p className="auction__flavour">{curio.flavour}</p> : null}
          <p className="auction__bid">
            Opening bid <span className="auction__bid-value">{curio.startingBid}</span> · raises of {BID_STEP}
          </p>
        </div>

        {holding ? (
          <div className="auction__sold">
            <p className="auction__sold-line">
              Sold to <strong>{holder?.name ?? holding.teamId}</strong> for {holding.price}.
            </p>
            <button type="button" className="auction__undo" onClick={() => onUnsell(curio.id)}>
              Undo sale
            </button>
          </div>
        ) : (
          <div className="auction__record">
            <p className="auction__lead">Bidding is by hand. Record what the room settled on.</p>

            <div className="auction__teams">
              {teams.map((team) => {
                const already = curioHeldBy(state, team.id);
                const broke = team.score <= 0;
                return (
                  <button
                    type="button"
                    className="auction__team"
                    key={team.id}
                    data-selected={winner === team.id ? 'true' : undefined}
                    data-curio={already ?? undefined}
                    disabled={Boolean(already) || broke}
                    aria-pressed={winner === team.id}
                    onClick={() => setWinner(winner === team.id ? null : team.id)}
                  >
                    <span className="auction__team-name">{team.name}</span>
                    <span
                      className="auction__team-score"
                      data-negative={team.score < 0 ? 'true' : undefined}
                    >
                      {formatScore(team.score)}
                    </span>
                    {already ? <span className="auction__team-note">already holds one</span> : null}
                    {!already && broke ? <span className="auction__team-note">nothing to spend</span> : null}
                  </button>
                );
              })}
            </div>

            <div className="auction__price">
              <label className="auction__price-label" htmlFor="auction-price">
                Final price
              </label>
              <input
                className="auction__price-input"
                id="auction-price"
                inputMode="numeric"
                value={priceText}
                placeholder={String(curio.startingBid)}
                data-invalid={problem !== null ? 'true' : undefined}
                onChange={(e) => setPriceText(e.target.value)}
              />
            </div>

            <p className="auction__problem" data-invalid={problem !== null ? 'true' : undefined}>
              {problem ?? (winner === null ? 'Pick the winning team.' : 'Ready.')}
            </p>

            <div className="auction__actions">
              <button type="button" className="auction__no-sale" onClick={onNoSale}>
                No sale
              </button>
              <button
                type="button"
                className="auction__sell"
                disabled={!canSell}
                onClick={() => {
                  if (winner !== null && price !== null) onSell(curio, winner, price);
                }}
              >
                Sold
              </button>
            </div>
          </div>
        )}

        <footer className="auction__footer">
          <button type="button" className="auction__prev" disabled={index === 0} onClick={onPrev}>
            ← Previous
          </button>
          <button type="button" className="auction__next" disabled={isLast} onClick={onNext}>
            Next →
          </button>
          <button type="button" className="auction__close" onClick={onClose}>
            Close auction
          </button>
        </footer>
      </div>
    </section>
  );
}
