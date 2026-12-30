/**
 * Zod schemas for every JSON file the game loads.
 *
 * This file is one of FOUR places the question shape is defined. Changing it
 * means changing all of them in the same commit:
 *   - src/engine/schema.ts   (this file, runtime validation)
 *   - schema/category.schema.json (editor validation)
 *   - docs/SCHEMA.md         (human documentation)
 *   - public/data/**         (the dummy data)
 */
import { z } from 'zod';
import {
  DANCE_QUESTIONS,
  DESSERT_OBVIOUS_MAX,
  DESSERT_PROMPTS,
  LAST_DANCE_VALUE,
  MAX_ANSWER_PARTS,
  MAX_IMAGES_PER_QUESTION,
  MAX_MATCH_ROWS,
  QUESTIONS_PER_CATEGORY,
  TUTORIAL_CATEGORIES,
} from './constants';
import { alphaLabel, numericLabel } from './match';

/** A slug: lowercase letters, digits and single dashes. */
const slug = z
  .string()
  .min(1)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be a lowercase slug, e.g. "world-capitals"');

/** A relative path under /public. Absolute URLs are rejected: the app is offline-first. */
const relativePath = z
  .string()
  .min(1)
  .refine((v) => !/^[a-z]+:\/\//i.test(v), 'must be a relative path, not an absolute URL')
  .refine((v) => !v.startsWith('/'), 'must not start with "/" (paths are relative to the site root)');

export const MediaImageSchema = z
  .object({
    src: relativePath,
    alt: z.string().min(1, 'alt text is required so the host knows what the image shows'),
    /**
     * What the badge on this picture reads. Defaults to its position (1, 2, 3…).
     * Set it to letter a second group — "A", "B", "C" — so a question can show
     * two sets of pictures to match against each other.
     */
    label: z.string().min(1).max(3).optional(),
    /**
     * Which set of pictures this one belongs to. Pictures that share a key
     * are drawn on their own line, the sets in the order they first appear —
     * a rebus whose first three pictures spell one word and whose next four
     * spell another says so here. The key is never shown; it only groups.
     *
     * Badges do not move: a picture still wears its own `label`, or its
     * position in the whole array, so `answer.pairs` points where it did.
     * Leave it off and the gallery splits the old way, numbers then letters.
     */
    group: z.string().min(1).max(24).optional(),
  })
  .strict();

export const MediaAudioSchema = z
  .object({
    src: relativePath,
    autoplay: z.boolean().optional(),
  })
  .strict();

export const MediaSchema = z
  .object({
    /** One or more images. Two or more switch the question view into gallery mode. */
    images: z.array(MediaImageSchema).min(1).max(MAX_IMAGES_PER_QUESTION).optional(),
    audio: MediaAudioSchema.optional(),
  })
  .strict();

/**
 * One scored part of a multi-part answer, for a question whose points are
 * split unevenly across its parts — "(300 + 200 + 300)" on an 800 question.
 */
export const AnswerPartSchema = z
  .object({
    label: z.string().min(1),
    points: z.number().int().positive(),
  })
  .strict();

/**
 * A question scored by COUNTING how many distinct right things a team named:
 * a fixed figure for each, up to a ceiling. Unlike `parts`, the ceiling does
 * not have to be the question's value — a question may deliberately pay a
 * bonus above it — and unlike a matching question's pairs, there is no pool
 * shared between the teams: each team's tally is its own.
 */
export const AnswerCountSchema = z
  .object({
    /** What each distinct right one is worth. */
    points: z.number().int().positive(),
    /** The highest number the host can enter. */
    max: z.number().int().min(1),
  })
  .strict();

export const AnswerSchema = z
  .object({
    /** The answer in words. Optional only when `pairs` shows it instead. */
    text: z.string().min(1).optional(),
    image: MediaImageSchema.optional(),
    /**
     * The answer to a matching question, as pairs of labels: [["1", "D"], …].
     * Each label names a picture badge or an option, so revealing the answer
     * can line the two up instead of reciting "1 D · 2 F".
     */
    pairs: z.array(z.tuple([z.string().min(1), z.string().min(1)])).min(1).max(MAX_IMAGES_PER_QUESTION).optional(),
    /**
     * The question's points split across named parts. The host then scores a
     * team by ticking the parts it got, rather than all-or-nothing. The parts
     * must add up to the question's `value`.
     */
    parts: z.array(AnswerPartSchema).min(2).max(MAX_ANSWER_PARTS).optional(),
    /**
     * The question pays a fixed figure for each distinct right thing named,
     * up to `max`. The host enters a number per team rather than ticking
     * anything. See `AnswerCountSchema`.
     */
    count: AnswerCountSchema.optional(),
  })
  .strict();

/**
 * One curio sold at the Midnight Auction. Curios are data, exactly like
 * questions: the rules text lives in curios.json, not in code.
 */
export const CurioSchema = z
  .object({
    id: slug,
    name: z.string().min(1),
    /** The rule, in one line. This is what the host reads out. */
    effect: z.string().min(1),
    /** Optional longer text, for atmosphere. */
    flavour: z.string().min(1).optional(),
    /** Bidding opens here; a sale below it is refused. */
    startingBid: z.number().int().nonnegative(),
    /** A picture of the lot, relative to /public. The name is its alt text. */
    image: relativePath.optional(),
  })
  .strict();

export type CurioData = z.infer<typeof CurioSchema>;

/** curios.json: the lots, in the order they go under the hammer. */
export const CuriosFileSchema = z
  .object({
    curios: z.array(CurioSchema).min(1),
  })
  .strict()
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    file.curios.forEach((curio, i) => {
      if (seen.has(curio.id)) {
        ctx.addIssue({ code: 'custom', path: ['curios', i, 'id'], message: `two curios share the id "${curio.id}"` });
      }
      seen.add(curio.id);
    });
  });

export const QuestionTypeSchema = z.enum(['text', 'image', 'audio', 'image_audio']);

/** How a group of options is labelled: 1, 2, 3… or A, B, C… */
export const LabelStyleSchema = z.enum(['numeric', 'alpha']);

/**
 * One labelled group of options. This is the standard building block every
 * matching question is made of, whether its other half is a second group of
 * text or a gallery of numbered pictures.
 */
export const MatchGroupSchema = z
  .object({
    labels: LabelStyleSchema,
    items: z.array(z.string().min(1)).min(2).max(MAX_MATCH_ROWS),
  })
  .strict();

/**
 * The options a matching question asks teams to pair up: one or two labelled
 * groups, shown under the prompt.
 *
 * Two groups render as two columns — use it when both halves are text.
 * One group renders as a single wrapping row — use it when the other half is
 * the numbered picture gallery, so the letters pair with the picture numbers.
 */
export const MatchSchema = z
  .object({
    groups: z.array(MatchGroupSchema).min(1).max(2),
  })
  .strict()
  .superRefine((match, ctx) => {
    const styles = match.groups.map((g) => g.labels);
    if (new Set(styles).size !== styles.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['groups'],
        message: 'two groups must use different label styles, or their labels collide',
      });
    }
  });

/**
 * How a question's pictures are laid out. Two shapes, because the pictures
 * themselves come in two shapes, and neither one flatters the other.
 */
export const ImageLayoutSchema = z.enum(['box', 'tall']);
export type ImageLayout = z.infer<typeof ImageLayoutSchema>;

/**
 * What a question's pictures are FOR.
 *
 *   clue          they pose the puzzle: the rebus pieces, the faces to match,
 *                 the map with the blanks. They are badged, and they stay on
 *                 screen while the answer is read, because the answer talks
 *                 about them.
 *   illustration  they only set the scene — Joel at his workbench, Zafkiel's
 *                 clock face. Nothing refers to them by number, so they are
 *                 not badged, and they stand down when the answer is up
 *                 rather than being squeezed into stamps by a long one.
 */
export const ImageRoleSchema = z.enum(['clue', 'illustration']);
export type ImageRole = z.infer<typeof ImageRoleSchema>;

/**
 * How one picture meets the frame the design draws for it.
 *
 *   frame  it fills the clue's gold window and is cropped to fit, which is
 *          what a photograph wants: a Geoguessr street view, a still from an
 *          episode. The window is a wide one, and the picture was shot wide.
 *   whole  it is shown entire, in its own proportions, as large as the screen
 *          allows. A page of manga is 1080 by 1858 and a crop to the window
 *          leaves a mouth; the panel IS the question, so none of it may go.
 *
 * Only a clue with a single picture asks this — a gallery already shows its
 * pictures whole, and `imageLayout` says what shape its boxes take.
 */
export const ImageFitSchema = z.enum(['frame', 'whole']);
export type ImageFit = z.infer<typeof ImageFitSchema>;

const QuestionObject = z
  .object({
    id: slug,
    value: z.number().int(),
    type: QuestionTypeSchema,
    prompt: z.string().min(1).optional(),
    media: MediaSchema.optional(),
    /** Optional two-column list of options to match. */
    match: MatchSchema.optional(),
    /**
     * How a gallery of pictures is arranged. "box" gives every picture the
     * same landscape box and shows it whole; "tall" stands portrait cards in
     * one row and lets the picture fill them. Pictures differ — a wide
     * screenshot squeezed into a tall card loses its subtitles — so this is
     * written per question rather than guessed from the files.
     */
    imageLayout: ImageLayoutSchema.default('box'),
    /** Whether the pictures pose the question or only illustrate it. */
    imageRole: ImageRoleSchema.default('clue'),
    /** Whether one picture is cropped to the design's frame or shown whole. */
    imageFit: ImageFitSchema.default('frame'),
    answer: AnswerSchema,
    notes: z.string().optional(),
    /** Supported by the schema but not acted on yet. */
    dailyDouble: z.boolean().optional(),
  })
  .strict();

/** Cross-field rules: the declared `type` must match the media actually supplied. */
function checkQuestionShape(q: z.infer<typeof QuestionObject>, ctx: z.RefinementCtx): void {
  const needsImage = q.type === 'image' || q.type === 'image_audio';
  const needsAudio = q.type === 'audio' || q.type === 'image_audio';
  const hasImage = (q.media?.images?.length ?? 0) > 0;
  const hasAudio = Boolean(q.media?.audio);

  if (needsImage && !hasImage) {
    ctx.addIssue({ code: 'custom', path: ['media', 'images'], message: `type "${q.type}" requires at least one image` });
  }
  if (!needsImage && hasImage) {
    ctx.addIssue({ code: 'custom', path: ['media', 'images'], message: `type "${q.type}" must not carry images; use type "image" or "image_audio"` });
  }
  if (needsAudio && !hasAudio) {
    ctx.addIssue({ code: 'custom', path: ['media', 'audio'], message: `type "${q.type}" requires media.audio` });
  }
  if (!needsAudio && hasAudio) {
    ctx.addIssue({ code: 'custom', path: ['media', 'audio'], message: `type "${q.type}" must not carry audio; use type "audio" or "image_audio"` });
  }
  const parts = q.answer?.parts;
  if (parts) {
    const total = parts.reduce((sum, part) => sum + part.points, 0);
    if (total !== q.value) {
      ctx.addIssue({
        code: 'custom',
        path: ['answer', 'parts'],
        message: `the parts add up to ${total}, but this question is worth ${q.value}`,
      });
    }
    if (q.answer?.pairs) {
      ctx.addIssue({
        code: 'custom',
        path: ['answer', 'parts'],
        message: 'a question is scored either by its pairs or by its parts, not both',
      });
    }
    const seen = new Set<string>();
    parts.forEach((part, i) => {
      if (seen.has(part.label)) {
        ctx.addIssue({ code: 'custom', path: ['answer', 'parts', i], message: `duplicate part label "${part.label}"` });
      }
      seen.add(part.label);
    });
  }

  // One way of scoring to a question. `count` pays a fixed figure for each
  // right thing named; `parts` splits the value across named pieces; `pairs`
  // divides it between the matches. Two of them would be two different sums
  // for one answer. (pairs with parts is caught above, with its own wording.)
  if (q.answer?.count) {
    const other = q.answer.parts ? 'parts' : q.answer.pairs ? 'pairs' : null;
    if (other) {
      ctx.addIssue({
        code: 'custom',
        path: ['answer', 'count'],
        message: `a question is scored one way: count and ${other} cannot both apply`,
      });
    }
  }

  const pairs = q.answer?.pairs;
  if (!q.answer?.text && !pairs) {
    ctx.addIssue({ code: 'custom', path: ['answer', 'text'], message: 'an answer needs text, pairs, or both' });
  }
  if (pairs) {
    // Every label in a pair must name a picture badge or an option, exactly once.
    const labels = new Set<string>();
    (q.media?.images ?? []).forEach((img, i) => labels.add(img.label ?? numericLabel(i)));
    (q.match?.groups ?? []).forEach((group) => {
      group.items.forEach((_item, i) =>
        labels.add(group.labels === 'alpha' ? alphaLabel(i) : numericLabel(i)),
      );
    });
    const used = new Set<string>();
    pairs.forEach(([left, right], i) => {
      for (const [side, label] of [['left', left], ['right', right]] as const) {
        if (!labels.has(label)) {
          ctx.addIssue({
            code: 'custom',
            path: ['answer', 'pairs', i],
            message: `${side} label "${label}" does not name any picture or option in this question`,
          });
        } else if (used.has(label)) {
          ctx.addIssue({
            code: 'custom',
            path: ['answer', 'pairs', i],
            message: `label "${label}" is paired more than once`,
          });
        }
        used.add(label);
      }
    });
  }
  if (q.type === 'text' && !q.prompt && !q.match) {
    ctx.addIssue({ code: 'custom', path: ['prompt'], message: 'a text question must have a prompt or a match table' });
  }
  if (!q.prompt && !hasImage && !hasAudio && !q.match) {
    ctx.addIssue({ code: 'custom', path: ['prompt'], message: 'a question needs a prompt, media, or both' });
  }
}

export const QuestionSchema = QuestionObject.superRefine(checkQuestionShape);

export const CategorySchema = z
  .object({
    id: slug,
    name: z.string().min(1),
    /**
     * A picture to use as the board header in place of the words. The
     * category's `name` is its alt text, so the name stays required and
     * everything that is spoken or announced — the question view's eyebrow,
     * the board's aria-labels, the scoring sheet — still reads it.
     */
    titleImage: relativePath.optional(),
    questions: z
      .array(QuestionSchema)
      .length(QUESTIONS_PER_CATEGORY, `a category must have exactly ${QUESTIONS_PER_CATEGORY} questions`),
  })
  .strict()
  .superRefine((cat, ctx) => {
    const seen = new Set<string>();
    cat.questions.forEach((q, i) => {
      if (seen.has(q.id)) {
        ctx.addIssue({ code: 'custom', path: ['questions', i, 'id'], message: `duplicate question id "${q.id}" in this category` });
      }
      seen.add(q.id);
    });
  });

/**
 * Dessert: the question shape, a category title, the three prompts the jester
 * deals, and the sealed list of obvious answers he opens afterwards.
 *
 * Exactly three prompts, because the design deals three cards and the teams
 * pick one. The sealed list has at least one name on it and at most twenty —
 * it is read out loud, and a list longer than that is a different game.
 */
export const FinalQuestionSchema = QuestionObject.extend({
  category: z.string().min(1),
  /** The three cards: A, B and C. Each team answers whichever it picks. */
  prompts: z.array(z.string().trim().min(1)).length(DESSERT_PROMPTS),
  /**
   * The jester's sealed list. Every title on it costs the team that wrote it
   * one from its count, so a count can go below zero.
   */
  obviousList: z.array(z.string().trim().min(1)).min(1).max(DESSERT_OBVIOUS_MAX),
})
  .superRefine(checkQuestionShape)
  .superRefine((final, ctx) => {
    const seen = new Set<string>();
    final.obviousList.forEach((title, i) => {
      const key = title.trim().toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['obviousList', i],
          message: `"${title}" is on the jester's list twice`,
        });
      }
      seen.add(key);
    });
  });

/**
 * last-dance.json: the questions played off the board by two teams at once,
 * when the Last Dance is cashed in. The same shape as a board question, but
 * every one must be worth LAST_DANCE_VALUE — the curio promises that figure,
 * and a question worth anything else would quietly break the promise.
 *
 * Exactly DANCE_QUESTIONS of them, in the order they are danced: the curio
 * promises four steps, and a file with three would run a dance that cannot
 * finish.
 */
export const LastDanceFileSchema = z
  .object({
    questions: z.array(QuestionSchema).length(DANCE_QUESTIONS),
  })
  .strict()
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    file.questions.forEach((question, i) => {
      if (question.value !== LAST_DANCE_VALUE) {
        ctx.addIssue({
          code: 'custom',
          path: ['questions', i, 'value'],
          message: `a dance question is worth ${LAST_DANCE_VALUE}, not ${question.value}`,
        });
      }
      if (seen.has(question.id)) {
        ctx.addIssue({ code: 'custom', path: ['questions', i, 'id'], message: `two dance questions share the id "${question.id}"` });
      }
      seen.add(question.id);
    });
  });

/**
 * tutorial.json: the practice round the host can open from the Appetizers
 * board, so players learn the Banquet before it starts.
 *
 * A practice question is an ordinary question — the real components render
 * it, which is the point: players see exactly what the night will look like
 * — with one thing added. `coach` is the pair of lines the practice band
 * shows over it: what this kind of question asks while the clue is up, and
 * how it is scored once the answer is. It is optional, because a question
 * without one simply has nothing to explain.
 */
export const TutorialQuestionSchema = QuestionObject.extend({
  coach: z
    .object({
      /** Shown while the clue is up: what this kind of question asks. */
      question: z.string().min(1),
      /** Shown once the answer is up: how this kind of question is scored. */
      answer: z.string().min(1),
    })
    .strict()
    .optional(),
}).superRefine(checkQuestionShape);

/** One of the practice round's two columns. Five questions, like a real one. */
export const TutorialCategorySchema = z
  .object({
    id: slug,
    name: z.string().min(1),
    questions: z
      .array(TutorialQuestionSchema)
      .length(QUESTIONS_PER_CATEGORY, `a practice column must have exactly ${QUESTIONS_PER_CATEGORY} questions`),
  })
  .strict();

/**
 * The practice board: two columns, ten tiles, every question type the real
 * game can show. Two columns rather than ten, because it is a lesson and not
 * a game — the board is drawn beside the five steps that explain it.
 */
export const TutorialSchema = z
  .object({
    categories: z.array(TutorialCategorySchema).length(TUTORIAL_CATEGORIES),
  })
  .strict()
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    file.categories.forEach((category, c) => {
      if (seen.has(category.id)) {
        ctx.addIssue({ code: 'custom', path: ['categories', c, 'id'], message: `two practice columns share the id "${category.id}"` });
      }
      seen.add(category.id);
      const ids = new Set<string>();
      category.questions.forEach((question, q) => {
        if (ids.has(question.id)) {
          ctx.addIssue({
            code: 'custom',
            path: ['categories', c, 'questions', q, 'id'],
            message: `duplicate question id "${question.id}" in this practice column`,
          });
        }
        ids.add(question.id);
      });
    });
  });

export const BoardManifestSchema = z
  .object({
    categories: z.array(z.string().min(1)).min(1),
  })
  .strict();

export type LabelStyle = z.infer<typeof LabelStyleSchema>;
export type MatchGroupData = z.infer<typeof MatchGroupSchema>;
export type AnswerPartData = z.infer<typeof AnswerPartSchema>;
export type AnswerCountData = z.infer<typeof AnswerCountSchema>;
export type MatchData = z.infer<typeof MatchSchema>;
export type MediaImageData = z.infer<typeof MediaImageSchema>;
export type MediaAudioData = z.infer<typeof MediaAudioSchema>;
export type QuestionData = z.infer<typeof QuestionSchema>;
export type CategoryData = z.infer<typeof CategorySchema>;
export type FinalQuestionData = z.infer<typeof FinalQuestionSchema>;
export type TutorialQuestionData = z.infer<typeof TutorialQuestionSchema>;
export type TutorialCategoryData = z.infer<typeof TutorialCategorySchema>;
export type TutorialData = z.infer<typeof TutorialSchema>;
export type BoardManifestData = z.infer<typeof BoardManifestSchema>;
export type QuestionType = z.infer<typeof QuestionTypeSchema>;
