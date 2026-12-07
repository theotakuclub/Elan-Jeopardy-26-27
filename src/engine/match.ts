/**
 * Labelling for matching questions.
 *
 * Every matching question is built from the same piece: a labelled group of
 * options. One question pairs two groups of text; another pairs one group of
 * text against the numbered picture gallery. The same label rules drive the
 * badge on a picture and the label on a row of options, so "picture 1 goes
 * with option C" always means the same thing.
 */
import type { LabelStyle, MatchData, MatchGroupData, MediaImageData } from './schema';

/** 0 -> "1", 1 -> "2", … */
export function numericLabel(index: number): string {
  return String(index + 1);
}

/** 0 -> "A", 1 -> "B", … 26 -> "AA". */
export function alphaLabel(index: number): string {
  let n = index;
  let out = '';
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

/** The label for one position in a group, in that group's style. */
export function labelFor(style: LabelStyle, index: number): string {
  return style === 'alpha' ? alphaLabel(index) : numericLabel(index);
}

/** One option, ready to render. */
export interface LabelledItem {
  label: string;
  text: string;
}

/** Attach each option in a group to its generated label. */
export function labelGroup(group: MatchGroupData): LabelledItem[] {
  return group.items.map((text, i) => ({ label: labelFor(group.labels, i), text }));
}

/** Every group of a match, labelled. */
export function labelGroups(match: MatchData): LabelledItem[][] {
  return match.groups.map(labelGroup);
}

/** How many groups this match has. Drives the layout in the theme. */
export function matchGroupCount(match: MatchData): number {
  return match.groups.length;
}

/* ------------------------------------------------------------------------ *
 * Resolving a matching answer into the things it pairs up.
 *
 * A label ("1", "D") names either a picture badge or an option. Resolving it
 * back to the thing itself lets the answer be shown as aligned pairs rather
 * than recited as "1 D · 2 F".
 * ------------------------------------------------------------------------ */

/** One side of a pair: a picture, or an option in words. Both carry their label. */
export type MatchCell =
  | { kind: 'image'; label: string; image: MediaImageData }
  | { kind: 'text'; label: string; text: string };

export interface MatchPair {
  left: MatchCell;
  right: MatchCell;
}

/** Just enough of a question to resolve its pairs. */
export interface MatchableQuestion {
  media?: { images?: MediaImageData[] } | undefined;
  match?: MatchData | undefined;
  answer: { pairs?: ReadonlyArray<readonly [string, string]> | undefined };
}

/**
 * Everything in this question that carries a label, by label: the pictures
 * (badged by position, or by their own `label`) and every option.
 */
export function labelledCells(question: MatchableQuestion): Map<string, MatchCell> {
  const cells = new Map<string, MatchCell>();
  (question.media?.images ?? []).forEach((image, i) => {
    const label = image.label ?? numericLabel(i);
    if (!cells.has(label)) cells.set(label, { kind: 'image', label, image });
  });
  (question.match?.groups ?? []).forEach((group) => {
    group.items.forEach((text, i) => {
      const label = labelFor(group.labels, i);
      if (!cells.has(label)) cells.set(label, { kind: 'text', label, text });
    });
  });
  return cells;
}

/**
 * The answer as pairs of things to line up. Returns an empty list when the
 * question has no `pairs`, so a caller can fall back to the answer text.
 * Pairs whose labels do not resolve are dropped — the schema rejects those at
 * load time, so this only guards against a caller skipping validation.
 */
export function resolvePairs(question: MatchableQuestion): MatchPair[] {
  const pairs = question.answer.pairs;
  if (!pairs?.length) return [];
  const cells = labelledCells(question);
  const out: MatchPair[] = [];
  for (const [leftLabel, rightLabel] of pairs) {
    const left = cells.get(leftLabel);
    const right = cells.get(rightLabel);
    if (left && right) out.push({ left, right });
  }
  return out;
}

/**
 * What the pairs are made of. The theme needs this because a pair of pictures,
 * a picture against a phrase, and a phrase against a phrase each want a
 * different column width.
 */
export type PairsKind = 'images' | 'mixed' | 'text';

export function pairsKind(pairs: readonly MatchPair[]): PairsKind {
  const sides = pairs.flatMap((p) => [p.left.kind, p.right.kind]);
  if (sides.length === 0 || sides.every((k) => k === 'text')) return 'text';
  if (sides.every((k) => k === 'image')) return 'images';
  return 'mixed';
}
