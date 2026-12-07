/** Shown while the question files are being fetched. */
export function LoadingScreen() {
  return (
    <section className="loading-screen" aria-live="polite">
      <p>Loading the board…</p>
    </section>
  );
}
