/**
 * Small counts, spelled out.
 *
 * The designs write the short numbers as words — "ALL FOUR QUESTIONS RIGHT",
 * "Four answers, four steps", "Six curios", "Lot three of six" — and print
 * digits only for scores and prices, which are figures the room is meant to
 * read as figures. Two screens were each solving this on their own; this is
 * the one place that knows the words.
 *
 * Nothing above twelve: past that a word is harder to read than the digits,
 * and nothing in this game counts that high except money.
 */
const WORDS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
] as const;

/** `four`, `six` — or the digits, past twelve or below zero. */
export function numberWord(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n >= WORDS.length) return String(n);
  return WORDS[n];
}

/** `Four`, `Six` — the same word, to start a sentence. */
export function numberWordCapitalised(n: number): string {
  const word = numberWord(n);
  return word.charAt(0).toUpperCase() + word.slice(1);
}
