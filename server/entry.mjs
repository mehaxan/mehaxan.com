/**
 * Production server for Railway.
 *
 * Wraps the @astrojs/node standalone handler (static files + on-demand routes)
 * so every response, including prerendered pages, gets the security headers
 * from SRS NFR-6.
 */
import { createReadStream, statSync } from 'node:fs';
import http from 'node:http';
import { extname } from 'node:path';

process.env.ASTRO_NODE_AUTOSTART = 'disabled';
const { handler } = await import('../dist/server/entry.mjs');

/**
 * One CSP for the whole site. Third-party origins, and why:
 * - app.cal.com / cal.com: booking embed on /contact (FR-3)
 * - challenges.cloudflare.com: Turnstile spam check on /contact (FR-1)
 * - i.ytimg.com / youtube-nocookie.com: video thumbnails and click-to-play embeds (FR-5)
 * - buttondown.com: newsletter signup on /writing (FR-4)
 * - static.cloudflareinsights.com / cloudflareinsights.com: Cloudflare Web Analytics (NFR-5)
 */
const CSP = {
  'default-src': ["'self'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'", 'https://buttondown.com'],
  'frame-ancestors': ["'none'"],
  'object-src': ["'none'"],
  'script-src': [
    "'self'",
    'https://app.cal.com',
    'https://challenges.cloudflare.com',
    'https://static.cloudflareinsights.com',
  ],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'https://i.ytimg.com', 'https://app.cal.com', 'https://cal.com'],
  'font-src': ["'self'"],
  'connect-src': [
    "'self'",
    'https://app.cal.com',
    'https://buttondown.com',
    'https://cloudflareinsights.com',
  ],
  'frame-src': [
    'https://app.cal.com',
    'https://cal.com',
    'https://challenges.cloudflare.com',
    'https://www.youtube-nocookie.com',
  ],
};

const SECURITY_HEADERS = {
  'Content-Security-Policy': Object.entries(CSP)
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; '),
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-Frame-Options': 'DENY',
};

const CLIENT_DIR = new URL('../dist/client/', import.meta.url);
const TEXT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

/**
 * Serves the .br/.gz files written by scripts/precompress.mjs. Returns false to
 * fall through to Astro's handler (which also handles redirects, 404s and the API).
 */
function servePrecompressed(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const accepts = String(req.headers['accept-encoding'] ?? '');
  const encoding = /\bbr\b/.test(accepts) ? 'br' : /\bgzip\b/.test(accepts) ? 'gzip' : null;
  if (!encoding) return false;

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    return false;
  }
  if (pathname.includes('..') || pathname.includes('\0')) return false;
  if (pathname !== '/' && pathname.endsWith('/')) return false; // trailing-slash redirect

  let file = pathname.slice(1);
  if (!extname(file)) file = file ? `${file}/index.html` : 'index.html';
  const type = TEXT_TYPES[extname(file)];
  if (!type) return false;

  const compressed = new URL(`${file}${encoding === 'br' ? '.br' : '.gz'}`, CLIENT_DIR);
  let stat;
  try {
    stat = statSync(compressed);
  } catch {
    return false;
  }

  const lastModified = stat.mtime.toUTCString();
  res.setHeader('Vary', 'Accept-Encoding');
  res.setHeader('Last-Modified', lastModified);
  res.setHeader(
    'Cache-Control',
    file.startsWith('_astro/')
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=0, must-revalidate',
  );
  if (req.headers['if-modified-since'] === lastModified) {
    res.statusCode = 304;
    res.end();
    return true;
  }
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Encoding', encoding);
  res.setHeader('Content-Length', stat.size);
  res.statusCode = 200;
  if (req.method === 'HEAD') res.end();
  else createReadStream(compressed).pipe(res);
  return true;
}

const port = Number(process.env.PORT ?? 4321);
const host = process.env.HOST ?? '0.0.0.0';

const server = http.createServer((req, res) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  if (!servePrecompressed(req, res)) handler(req, res);
});

server.listen(port, host, () => {
  console.log(`mehaxan.com listening on http://${host}:${port}`);
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
