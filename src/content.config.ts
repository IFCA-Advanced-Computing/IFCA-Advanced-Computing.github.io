import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** Position on the projects page, lowest first. */
      order: z.number(),
      logo: image(),
      url: z.url().optional(),
      lead: z.string(),
    }),
});

export const collections = { projects };
