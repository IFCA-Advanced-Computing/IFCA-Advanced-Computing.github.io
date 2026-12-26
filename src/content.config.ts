import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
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

const team = defineCollection({
  loader: file('./src/content/team.json'),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      surname: z.string(), // for sorting
      role: z.string(),
      photo: image().optional(),
    }),
});

const legal = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    lang: z.string().default('en'),
  }),
});

export const collections = { projects, team, legal };
