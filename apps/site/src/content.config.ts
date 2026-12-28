import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { GUIDE_GROUPS } from '@site/lib/guide-groups';

const guides = defineCollection({
  loader: glob({ base: './src/content', pattern: '*/docs/*.md' }),
  schema: z.strictObject({
    title: z.string(),
    description: z.string(),
    group: z.enum(GUIDE_GROUPS),
    order: z.number(),
    status: z.enum(['available', 'inDevelopment']),
    /** How the docs home presents it. Without a picture it goes in the short list. */
    card: z
      .strictObject({
        text: z.string(),
        picture: z.string().optional(),
        order: z.number(),
      })
      .optional(),
  }),
});

const docsHome = defineCollection({
  loader: glob({ base: './src/content', pattern: '*/docs-home.yaml' }),
  schema: z.strictObject({
    title: z.string(),
    description: z.string(),
    start: z.strictObject({
      heading: z.string(),
      text: z.string(),
      cta: z.string(),
      clip: z.strictObject({ src: z.string(), alt: z.string() }),
    }),
    guidesHeading: z.string(),
  }),
});

export const collections = { guides, docsHome };
