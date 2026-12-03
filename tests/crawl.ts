import type { APIRequestContext } from '@playwright/test';

/** Pages reachable from Home by following internal links (so new content is tested automatically). */
export async function crawl(request: APIRequestContext, start = '/'): Promise<string[]> {
  const seen = new Set<string>([start]);
  const queue = [start];
  while (queue.length) {
    const path = queue.shift()!;
    const res = await request.get(path);
    if (!res.ok() || !(res.headers()['content-type'] ?? '').includes('text/html')) continue;
    const html = await res.text();
    for (const [, href] of html.matchAll(/<a[^>]+href="([^"#?]+)/g)) {
      if (!href?.startsWith('/') || href.startsWith('//')) continue;
      if (/\.(xml|png|jpg|webp|svg)$/.test(href) || href.startsWith('/api/')) continue;
      if (!seen.has(href)) {
        seen.add(href);
        queue.push(href);
      }
    }
  }
  return [...seen].sort();
}
