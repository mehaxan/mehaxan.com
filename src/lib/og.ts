/** Open Graph image rendering (SRS FR-9): title on the sage background, 1200×630 PNG. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { site } from '../config/site';

const fontDir = (pkg: string) => join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files');

let fonts: Promise<Parameters<typeof satori>[1]['fonts']> | undefined;

function loadFonts() {
  fonts ??= Promise.all([
    readFile(join(fontDir('schibsted-grotesk'), 'schibsted-grotesk-latin-600-normal.woff')),
    readFile(join(fontDir('hanken-grotesk'), 'hanken-grotesk-latin-500-normal.woff')),
  ]).then(([heading, body]) => [
    { name: 'Schibsted Grotesk', data: heading, weight: 600 as const, style: 'normal' as const },
    { name: 'Hanken Grotesk', data: body, weight: 500 as const, style: 'normal' as const },
  ]);
  return fonts;
}

const h = (type: string, style: Record<string, unknown>, children?: unknown) => ({
  type,
  props: { style, children },
});

export async function renderOgImage({ eyebrow, title }: { eyebrow: string; title: string }) {
  const titleSize = title.length > 70 ? 60 : title.length > 40 ? 68 : 76;
  const tree = h(
    'div',
    {
      width: '100%',
      height: '100%',
      // satori defaults to content-box; without this the padding pushes the footer off-canvas.
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '72px 80px',
      background: '#EEF4EF',
      color: '#1F2421',
      fontFamily: 'Hanken Grotesk',
    },
    [
      h(
        'div',
        { display: 'flex', fontSize: 26, letterSpacing: '0.1em', color: '#56645A' },
        eyebrow.toUpperCase(),
      ),
      h(
        'div',
        {
          display: 'flex',
          fontFamily: 'Schibsted Grotesk',
          fontWeight: 600,
          fontSize: titleSize,
          lineHeight: 1.08,
          letterSpacing: '-0.03em',
          maxWidth: 1000,
        },
        title,
      ),
      h('div', { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, [
        h(
          'div',
          { display: 'flex', fontFamily: 'Schibsted Grotesk', fontWeight: 600, fontSize: 32 },
          site.name,
        ),
        h(
          'div',
          {
            display: 'flex',
            padding: '14px 26px',
            borderRadius: 10,
            background: '#1E4A37',
            color: '#FFFFFF',
            fontSize: 24,
          },
          'mehaxan.com',
        ),
      ]),
    ],
  );

  // satori accepts plain element objects; its types expect ReactNode.
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: 1200,
    height: 630,
    fonts: await loadFonts(),
  });
  return sharp(Buffer.from(svg)).png().toBuffer();
}
