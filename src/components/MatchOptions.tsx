/**
 * The options a matching question asks teams to pair up.
 *
 * One standard block, used by every matching question. The data decides what
 * it holds (one group or two, numbered or lettered) and the theme decides how
 * it sits — two groups as columns, one group as a wrapping row under the
 * picture gallery.
 */
import { labelGroups, matchGroupCount } from '../engine';
import type { MatchData } from '../engine';

type Block = 'question-view' | 'final-view';

export function MatchOptions({ match, block }: { match: MatchData; block: Block }) {
  return (
    <div className={`${block}__match`} data-groups={matchGroupCount(match)}>
      {labelGroups(match).map((items, groupIndex) => (
        <div
          className={`${block}__match-group`}
          data-labels={match.groups[groupIndex].labels}
          key={groupIndex}
        >
          {items.map((item) => (
            <span className={`${block}__match-item`} key={item.label}>
              <span className={`${block}__match-label`}>{item.label}</span>
              <span className={`${block}__match-text`}>{item.text}</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
