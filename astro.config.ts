import { defineConfig, envField } from 'astro/config';
import mdx from '@astrojs/mdx';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';
import { SHOW_VIDEOS, site } from './src/config/site';

/** Pages that exist for the contact flow or errors, not for search engines. */
const NOT_IN_SITEMAP = ['/404', '/contact/sent', '/contact/error'];

export default defineConfig({
  // SITE_URL lets CI build for localhost so Lighthouse's canonical checks pass.
  site: process.env.SITE_URL ?? site.url,
  // Every page is prerendered; only routes with `prerender = false` (the contact API) run on the server.
  output: 'static',
  adapter: node({ mode: 'standalone', bodySizeLimit: 64 * 1024 }),
  trailingSlash: 'never',
  // Inline all CSS: it's small, and it removes the render-blocking request (CSP allows inline styles).
  build: { format: 'directory', inlineStylesheets: 'always' },
  security: {
    // Railway terminates TLS and forwards the original host; trust it only for our domains.
    allowedDomains: [
      { protocol: 'https', hostname: 'mehaxan.com' },
      { protocol: 'https', hostname: 'www.mehaxan.com' },
      { protocol: 'https', hostname: '**.up.railway.app' },
    ],
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !NOT_IN_SITEMAP.some((path) => new URL(page).pathname === path),
    }),
    {
      // /videos is only built once SHOW_VIDEOS is on, so placeholder videos never publish.
      name: 'videos-route',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          if (SHOW_VIDEOS) {
            injectRoute({ pattern: '/videos', entrypoint: './src/routes/videos.astro' });
          }
        },
      },
    },
  ],
  env: {
    schema: {
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_TO_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_FROM_EMAIL: envField.string({
        context: 'server',
        access: 'secret',
        default: 'mehaxan.com <contact@mehaxan.com>',
      }),
      TURNSTILE_SECRET_KEY: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      /** Skip sending email (log instead). For local runs and tests only. */
      CONTACT_DRY_RUN: envField.boolean({ context: 'server', access: 'secret', default: false }),
      PUBLIC_TURNSTILE_SITE_KEY: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
      }),
      PUBLIC_CF_ANALYTICS_TOKEN: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
      }),
    },
  },
  vite: {
    // Never inline scripts or assets: the CSP allows scripts from 'self' only.
    build: { assetsInlineLimit: 0 },
  },
});
