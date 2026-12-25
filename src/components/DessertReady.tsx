/**
 * Every plate is cleared. The board has nothing left on it, so it steps
 * aside and the last course is announced.
 */
interface DessertReadyProps {
  /** How many plates the board held, for the line above the title. */
  plates: number;
  /** Dessert has already been played once: this is the way back into it. */
  played: boolean;
  onServe: () => void;
}

export function DessertReady({ plates, played, onServe }: DessertReadyProps) {
  return (
    <section className="dessert-ready" role="dialog" aria-label="Dessert is ready">
      <div className="dessert-ready__card">
        <span className="dessert-ready__cloche" aria-hidden="true" />
        <span className="dessert-ready__eyebrow">
          {played ? 'Dessert has been served' : `All ${plates} plates are cleared`}
        </span>
        <h2 className="dessert-ready__title">Dessert is served</h2>
        <p className="dessert-ready__lead">One last hand at the jester’s table. Bet what you dare.</p>
        <button type="button" className="dessert-ready__serve" onClick={onServe}>
          <span className="dessert-ready__pip" aria-hidden="true">
            ♠
          </span>
          {played ? 'Back to Dessert' : 'Serve Dessert'}
        </button>
      </div>
    </section>
  );
}
