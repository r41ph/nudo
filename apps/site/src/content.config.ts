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

const picture = z.strictObject({ src: z.string(), alt: z.string() });
const plotColor = z.enum(['blue', 'pink', 'orange', 'red']);
const person = z.strictObject({
  name: z.string(),
  role: z.string(),
  initial: z.string().length(1),
});

const home = defineCollection({
  loader: glob({ base: './src/content', pattern: '*/home.yaml' }),
  schema: z.strictObject({
    meta: z.strictObject({ title: z.string(), description: z.string() }),
    hero: z.strictObject({
      heading: z.tuple([z.string(), z.string()]),
      tagline: z.tuple([z.string(), z.string()]),
      text: z.string(),
      cta: z.string(),
      drawing: z.string(),
      stages: z.tuple([z.string(), z.string(), z.string()]),
    }),
    name: z.string(),
    board: z.strictObject({
      heading: z.string(),
      text: z.string(),
      image: picture,
      points: z.array(
        z.strictObject({
          title: z.string(),
          text: z.string(),
          color: plotColor,
        })
      ),
    }),
    focus: z.strictObject({
      heading: z.string(),
      text: z.string(),
      image: picture,
      facts: z.array(z.string()),
    }),
    toolbar: z.strictObject({
      heading: z.string(),
      text: z.string(),
      image: picture,
    }),
    details: z.strictObject({
      heading: z.string(),
      text: z.string(),
      images: z.array(picture),
    }),
    comments: z.strictObject({
      heading: z.string(),
      text: z.string(),
      image: picture,
    }),
    next: z.strictObject({
      heading: z.string(),
      characters: z.strictObject({
        title: z.string(),
        text: z.string(),
        examples: z.array(
          z.strictObject({
            name: z.string(),
            text: z.string(),
            plotlines: z.array(plotColor),
          })
        ),
      }),
      editor: z.strictObject({
        title: z.string(),
        text: z.string(),
        writer: person,
        editor: person,
        comment: z.strictObject({ where: z.string(), text: z.string() }),
      }),
    }),
    close: z.strictObject({
      heading: z.string(),
      cta: z.string(),
      login: z.string(),
    }),
  }),
});

export const collections = { guides, docsHome, home };
