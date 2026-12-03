/** RSS feed of published posts (SRS FR-8). */
import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { getPosts } from '../lib/content';

export const GET: APIRoute = async (context) => {
  const posts = await getPosts();
  return rss({
    title: `${site.name} — Writing`,
    description: 'Notes from building AI products in public.',
    site: context.site ?? site.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `/writing/${post.id}`,
      categories: [post.data.category],
    })),
    customData: '<language>en-gb</language>',
  });
};
