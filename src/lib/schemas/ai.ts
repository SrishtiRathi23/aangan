import * as v from 'valibot';

/** What Gemini must return for "Explain my home" (validated before it reaches the page). */
export const ExplanationSchema = v.object({
  headline: v.pipe(v.string(), v.trim(), v.minLength(3), v.maxLength(120)),
  rooms: v.pipe(
    v.array(
      v.object({
        roomId: v.pipe(v.string(), v.maxLength(24)),
        text: v.pipe(v.string(), v.trim(), v.minLength(3), v.maxLength(400))
      })
    ),
    v.maxLength(8)
  )
});

/** What Gemini must return for a Mohalla draft. */
export const MohallaDraftSchema = v.object({
  whatsapp: v.pipe(v.string(), v.trim(), v.minLength(20), v.maxLength(600)),
  noticeTitle: v.pipe(v.string(), v.trim(), v.minLength(3), v.maxLength(90)),
  noticeBody: v.pipe(v.string(), v.trim(), v.minLength(20), v.maxLength(900)),
  checklist: v.pipe(v.array(v.pipe(v.string(), v.trim(), v.minLength(3), v.maxLength(160))), v.length(5))
});

export type Explanation = v.InferOutput<typeof ExplanationSchema>;
export type MohallaDraft = v.InferOutput<typeof MohallaDraftSchema>;
export type AiSource = 'gemini' | 'template';
