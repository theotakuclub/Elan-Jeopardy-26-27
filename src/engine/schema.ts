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
import { QUESTIONS_PER_CATEGORY } from './constants';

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
    images: z.array(MediaImageSchema).min(1).max(7).optional(),
    audio: MediaAudioSchema.optional(),
  })
  .strict();

export const AnswerSchema = z
  .object({
    text: z.string().min(1),
    image: MediaImageSchema.optional(),
  })
  .strict();

export const QuestionTypeSchema = z.enum(['text', 'image', 'audio', 'image_audio']);

const QuestionObject = z
  .object({
    id: slug,
    value: z.number().int(),
    type: QuestionTypeSchema,
    prompt: z.string().min(1).optional(),
    media: MediaSchema.optional(),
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
  if (q.type === 'text' && !q.prompt) {
    ctx.addIssue({ code: 'custom', path: ['prompt'], message: 'a text question must have a prompt' });
  }
  if (!q.prompt && !hasImage && !hasAudio) {
    ctx.addIssue({ code: 'custom', path: ['prompt'], message: 'a question needs a prompt, media, or both' });
  }
}

export const QuestionSchema = QuestionObject.superRefine(checkQuestionShape);

export const CategorySchema = z
  .object({
    id: slug,
    name: z.string().min(1),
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

/** Final Jeopardy: the question shape plus a category title. */
export const FinalQuestionSchema = QuestionObject.extend({
  category: z.string().min(1),
}).superRefine(checkQuestionShape);

export const BoardManifestSchema = z
  .object({
    categories: z.array(z.string().min(1)).min(1),
  })
  .strict();

export type MediaImageData = z.infer<typeof MediaImageSchema>;
export type MediaAudioData = z.infer<typeof MediaAudioSchema>;
export type QuestionData = z.infer<typeof QuestionSchema>;
export type CategoryData = z.infer<typeof CategorySchema>;
export type FinalQuestionData = z.infer<typeof FinalQuestionSchema>;
export type BoardManifestData = z.infer<typeof BoardManifestSchema>;
export type QuestionType = z.infer<typeof QuestionTypeSchema>;
