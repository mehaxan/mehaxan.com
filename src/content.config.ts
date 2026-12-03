import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/work' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      type: z.enum(['product', 'client']),
      status: z.enum(['live', 'in-progress', 'launching-soon', 'completed']),
      /** Extra words after the status on the Home card, e.g. "built in public". */
      statusNote: z.string().optional(),
      headline: z.string().optional(), // case-study H1
      summary: z.string(), // 1-2 sentences for cards
      /** Longer card text for the Home page; falls back to `summary`. */
      homeSummary: z.string().optional(),
      /** Case-study subline under the H1; falls back to `summary`. */
      lede: z.string().optional(),
      period: z.string(), // e.g. "2023 – now"
      role: z.string().optional(),
      timeline: z.string().optional(),
      stack: z.array(z.string()),
      /** One line for the "Result" fact in the case study's At a glance strip. */
      outcome: z.string().optional(),
      results: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      cover: image().optional(), // omitted for client work
      coverAlt: z.string().optional(),
      /** Card link when there is no case study, e.g. to the build-in-public posts. */
      link: z.object({ href: z.string(), label: z.string() }).optional(),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false),
      hasCaseStudy: z.boolean().default(false),
      order: z.number().default(0),
    }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(), // excerpt + meta description
      category: z.enum(['build-log', 'ai-for-founders', 'case-study', 'notes']),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false), // drafts never build in production
    }),
});

const videos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/videos' }),
  schema: z.object({
    title: z.string(),
    youtubeId: z.string(),
    series: z.enum(['build-in-public', 'ai-for-founders', 'deep-dives']),
    episode: z.number().optional(),
    description: z.string(),
    date: z.coerce.date(),
    relatedPost: z.string().optional(), // slug in posts
    draft: z.boolean().default(false),
  }),
});

export const collections = { work, posts, videos };
