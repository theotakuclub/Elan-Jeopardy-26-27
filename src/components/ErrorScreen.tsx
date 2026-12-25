/**
 * Shown instead of the board when a data file is missing or malformed.
 * Names the file, the field and the problem, so the host can go and fix it.
 */
import type { LoadIssue } from '../engine';
import { numberWordCapitalised } from './words';

export function ErrorScreen({ issues }: { issues: LoadIssue[] }) {
  return (
    <section className="error-screen" role="alert">
      <div className="error-screen__inner">
        <h1 className="error-screen__title">The question data could not be loaded</h1>
        <p className="error-screen__intro">
          {issues.length === 1
            ? 'One problem was found. Fix it and reload this page.'
            : `${numberWordCapitalised(issues.length)} problems were found. Fix them and reload this page.`}
        </p>
        <ul className="error-screen__list">
          {issues.map((issue, i) => (
            <li className="error-screen__item" key={`${issue.file}-${issue.field}-${i}`}>
              <span className="error-screen__file">public/{issue.file}</span>
              <span className="error-screen__field">{issue.field}</span>
              <p className="error-screen__problem">{issue.problem}</p>
            </li>
          ))}
        </ul>
        <p className="error-screen__hint">
          See docs/SCHEMA.md for the question format, or validate your file against schema/category.schema.json.
        </p>
      </div>
    </section>
  );
}
