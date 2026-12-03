/**
 * Production server for Railway.
 *
 * Wraps the @astrojs/node standalone handler (static files + on-demand routes)
 * so every response, including prerendered pages, gets the security headers
 * from SRS NFR-6.
 */
import http from 'node:http';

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

const port = Number(process.env.PORT ?? 4321);
const host = process.env.HOST ?? '0.0.0.0';

const server = http.createServer((req, res) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  handler(req, res);
});

server.listen(port, host, () => {
  console.log(`mehaxan.com listening on http://${host}:${port}`);
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
