/** Content queries and formatting shared by pages. */
import { getCollection, type CollectionEntry } from 'astro:content';
import { PREVIEW_ALL } from '../config/site';

const includeUnpublished = import.meta.env.DEV || PREVIEW_ALL;

/** Drafts and future-dated entries are excluded from production builds (SRS FR-6). */
export function isPublished(data: { draft: boolean; date: Date }): boolean {
  if (includeUnpublished) return true;
  return !data.draft && data.date.getTime() <= Date.now();
}

const newestFirst = (a: { data: { date: Date } }, b: { data: { date: Date } }) =>
  b.data.date.getTime() - a.data.date.getTime();

export async function getPosts(): Promise<CollectionEntry<'posts'>[]> {
  return (await getCollection('posts', ({ data }) => isPublished(data))).sort(newestFirst);
}

export async function getVideos(): Promise<CollectionEntry<'videos'>[]> {
  return (await getCollection('videos', ({ data }) => isPublished(data))).sort(newestFirst);
}

export async function getWork(type?: 'product' | 'client'): Promise<CollectionEntry<'work'>[]> {
  const entries = await getCollection(
    'work',
    ({ data }) => (!type || data.type === type) && (includeUnpublished || !data.draft),
  );
  return entries.sort((a, b) => a.data.order - b.data.order);
}

/** Read time = word count ÷ 220, rounded up (SRS FR-7). */
export function readingTime(body = ''): number {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`[\]()!-]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

/** "17 Dec 2026" */
export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export const categoryLabel: Record<CollectionEntry<'posts'>['data']['category'], string> = {
  'build-log': 'Build log',
  'ai-for-founders': 'AI for founders',
  'case-study': 'Case study',
  notes: 'Notes',
};

export const statusLabel: Record<CollectionEntry<'work'>['data']['status'], string> = {
  live: 'Live',
  'in-progress': 'In progress',
  'launching-soon': 'Launching soon',
  completed: 'Completed',
};

export const seriesInfo: Record<
  CollectionEntry<'videos'>['data']['series'],
  { label: string; caption: string }
> = {
  'build-in-public': { label: 'Build in public', caption: 'Weekly episodes' },
  'ai-for-founders': { label: 'AI for founders', caption: 'Short, practical, no jargon' },
  'deep-dives': { label: 'Engineering deep dives', caption: 'For builders' },
};

/** Where a work card links to, if anywhere. */
export function workLink(entry: CollectionEntry<'work'>): { href: string; label: string } | null {
  if (entry.data.hasCaseStudy) return { href: `/work/${entry.id}`, label: 'Read the case study' };
  return entry.data.link ?? null;
}
