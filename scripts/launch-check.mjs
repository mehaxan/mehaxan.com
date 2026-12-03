/**
 * Launch gate (SRS §8 acceptance): lists every published page that still contains
 * TODO values or placeholder boxes. Run after a production build:
 *
 *   pnpm build && pnpm launch:check
 *
 * Exits 1 while anything is left, so it can be added to CI once launch content is in.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = 'dist/client';

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith('.html')) yield path;
  }
}

let problems = 0;
for await (const file of htmlFiles(root)) {
  const html = await readFile(file, 'utf8');
  const page =
    '/' +
    file
      .slice(root.length + 1)
      .replace(/(index)?\.html$/, '')
      .replace(/\/$/, '');
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  const todos = [
    ...[...text.matchAll(/\S*TODO[^.]{0,50}/g)].map((m) => m[0].trim()),
    ...[...html.matchAll(/href="([^"]*TODO[^"]*)"/g)].map((m) => `link ${m[1]}`),
  ];
  const placeholders = [...html.matchAll(/class="placeholder[^"]*"[^>]*aria-label="([^"]+)"/g)].map(
    (m) => m[1],
  );
  if (todos.length || placeholders.length) {
    console.log(`\n${page || '/'}`);
    for (const t of new Set(todos)) console.log(`  TODO        ${t}`);
    for (const p of new Set(placeholders)) console.log(`  placeholder ${p}`);
    problems += todos.length + placeholders.length;
  }
}

if (problems) {
  console.log(`\n${problems} item(s) to replace before launch.`);
  process.exit(1);
}
console.log('No TODO values or placeholders on published pages.');
