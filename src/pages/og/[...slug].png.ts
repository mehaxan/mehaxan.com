/** Build-time OG images: /og/default.png, /og/posts/<id>.png, /og/work/<id>.png. */
import type { APIRoute, GetStaticPaths } from 'astro';
import { site } from '../../config/site';
import { categoryLabel, getPosts, getWork } from '../../lib/content';
import { renderOgImage } from '../../lib/og';

export const getStaticPaths = (async () => {
  const posts = await getPosts();
  const studies = (await getWork()).filter((w) => w.data.hasCaseStudy);
  return [
    {
      params: { slug: 'default' },
      props: {
        eyebrow: `${site.role} · ${site.location}`,
        title: 'I help founders turn ideas into AI products that actually ship.',
      },
    },
    ...posts.map((post) => ({
      params: { slug: `posts/${post.id}` },
      props: { eyebrow: categoryLabel[post.data.category], title: post.data.title },
    })),
    ...studies.map((entry) => ({
      params: { slug: `work/${entry.id}` },
      props: { eyebrow: 'Case study', title: entry.data.headline ?? entry.data.title },
    })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOgImage(props as { eyebrow: string; title: string });
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
