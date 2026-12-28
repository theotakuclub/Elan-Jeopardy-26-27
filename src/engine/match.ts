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

/* ------------------------------------------------------------------------ *
 * Splitting a gallery into the sets it is really made of.
 *
 * A gallery may hold one set of pictures to be matched against words, or two
 * sets to be matched against each other — the second set carrying its own
 * "A", "B", "C" labels. Drawn as one grid the two sets run together and A
 * lands beside 6; drawn as two, 1 sits above A and the question reads itself.
 * ------------------------------------------------------------------------ */

/** One picture of a gallery, with the badge it wears. */
export interface GalleryImage {
  label: string;
  image: MediaImageData;
}

/** A run of pictures that share a kind of label. */
export interface GalleryGroup {
  /** "numeric" for 1, 2, 3…; "alpha" for A, B, C…. Drives the theme. */
  labels: LabelStyle;
  images: GalleryImage[];
}

/** Does this badge read as a letter rather than a number? */
function isAlphaLabel(label: string): boolean {
  return /^[A-Z]+$/.test(label);
}

/**
 * The gallery split into its sets.
 *
 * Two ways in. If the data NAMES the sets — `group` on the pictures — those
 * are the sets, in the order they first appear: a rebus spells one word with
 * pictures 1 to 3 and the next with 4 to 7, and no amount of looking at the
 * badges could have told them apart, because both runs are numbered.
 * Otherwise the old reading stands: numbers in one set and letters in the
 * other, numbers first.
 *
 * Labelling is unchanged either way: a picture wears its own `label` if it
 * has one, and otherwise its position in the WHOLE array, so the badges a
 * host sees and the labels `answer.pairs` names stay exactly what they were.
 * All one kind — the usual case — comes back as a single group, and the theme
 * lays it out as one grid.
 */
export function galleryGroups(images: readonly MediaImageData[]): GalleryGroup[] {
  const badged = images.map((image, i) => ({ label: image.label ?? numericLabel(i), image }));
  if (images.some((image) => image.group != null)) {
    const byKey = new Map<string, GalleryImage[]>();
    badged.forEach((item, i) => {
      // A picture left out of every named set is its own set, so it is drawn
      // on its own line rather than quietly joining the one before it.
      const key = item.image.group ?? `ungrouped-${i}`;
      const run = byKey.get(key);
      if (run) run.push(item);
      else byKey.set(key, [item]);
    });
    return [...byKey.values()].map((run) => ({
      // A set is lettered only if every badge in it is a letter; anything
      // else reads as the numbered kind, which is what the theme assumes.
      labels: run.every((item) => isAlphaLabel(item.label)) ? 'alpha' : 'numeric',
      images: run,
    }));
  }
  const numeric = badged.filter((item) => !isAlphaLabel(item.label));
  const alpha = badged.filter((item) => isAlphaLabel(item.label));
  const groups: GalleryGroup[] = [];
  if (numeric.length) groups.push({ labels: 'numeric', images: numeric });
  if (alpha.length) groups.push({ labels: 'alpha', images: alpha });
  return groups;
}
