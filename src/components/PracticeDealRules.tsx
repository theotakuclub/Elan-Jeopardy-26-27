/**
 * The four rules of the Deal, written out down the left of the practice
 * Deal screen.
 *
 * Copy, not data. These describe how contracts actually work — the rule is
 * in contracts.ts a few files away — and a tutorial.json that disagreed
 * with the reducer would teach the room something untrue.
 */
interface Rule {
  title: string;
  text: string;
}

const RULES: Rule[] = [
  { title: 'Sign and it doubles.', text: 'Right: twice the points. Wrong: twice the loss.' },
  { title: 'Two contracts each.', text: 'For the whole night. A used one burns.' },
  { title: 'Signed but did not answer?', text: 'The contract still burns, for nothing.' },
  { title: 'Not sure?', text: 'Do not sign. The host just shows the question.' },
];

export function PracticeDealRules() {
  return (
    <>
      <p className="signing__rules-label">The deal</p>
      <ol className="signing__rules-list">
        {RULES.map((rule, i) => (
          <li className="signing__rule" key={rule.title}>
            <span className="signing__rule-number" aria-hidden="true">
              {i + 1}
            </span>
            <span className="signing__rule-words">
              <span className="signing__rule-title">{rule.title}</span>
              <span className="signing__rule-text">{rule.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
