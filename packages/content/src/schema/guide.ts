// The front matter of a guide (README.md, A guide): four flat strings, the same in both languages.
import * as z from 'zod/mini';
import { CalendarDateSchema, ReviewerSchema } from './common.ts';

const dated = (name: string) => z.pipe(z.string(`Add ${name} as YYYY-MM-DD`), CalendarDateSchema);

export const GuideFrontMatterSchema = z.strictObject(
  {
    country: z.literal('PT', 'Use PT'),
    lastReviewed: dated('lastReviewed'),
    nextReviewDue: dated('nextReviewDue'),
    reviewedBy: z.enum(ReviewerSchema.options, 'Use owner or agent-draft'),
  },
  {
    error: (issue) =>
      issue.code === 'unrecognized_keys'
        ? `Remove ${issue.keys.join(', ')}: a guide has country, lastReviewed, nextReviewDue and reviewedBy`
        : undefined,
  },
);
export type GuideFrontMatter = z.infer<typeof GuideFrontMatterSchema>;
