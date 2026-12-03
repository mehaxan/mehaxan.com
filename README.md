# mehaxan.com

Portfolio site for Mehedi Hasan. Astro, deployed to Railway as one Node service.
The full spec is [`SRS.md`](SRS.md); the design reference is in [`docs/mockups/`](docs/mockups).

## Run it

```sh
pnpm install
pnpm dev            # http://localhost:4321, drafts and placeholders visible
pnpm build && pnpm start   # production server, same as Railway
```

`PREVIEW_ALL=1 pnpm build` includes draft posts, future-dated posts and the Videos page.

## Publish content

Add one Markdown file and push. Nothing else changes.

| Content              | Folder                | Notes                                                                              |
| -------------------- | --------------------- | ---------------------------------------------------------------------------------- |
| Post                 | `src/content/posts/`  | `draft: true` keeps it off the live site                                           |
| Project / case study | `src/content/work/`   | `hasCaseStudy: true` builds `/work/<file>`; use `.mdx` for image pairs and results |
| Video                | `src/content/videos/` | Videos page is hidden until `VIDEOS_READY` is true in `src/config/site.ts`         |

Personal values (email, Cal.com link, socials, newsletter URL) live in `src/config/site.ts`.
Images go in `src/assets/` and are referenced from frontmatter (`cover: ../../assets/name.png`).

## Checks

```sh
pnpm check && pnpm lint && pnpm format:check
pnpm test:e2e                          # against the last build
pnpm dlx @lhci/cli@0.16.1 autorun      # Lighthouse budgets (build with SITE_URL=http://localhost:4321)
node scripts/compare-mockups.mjs URL   # side-by-side screenshots vs the mockup
```

## Deploy

Railway builds `main` with `pnpm build` and runs `node server/entry.mjs` (see `.railway/railway.ts`). Deploys wait for CI to pass (`checkSuites: true`), and Railway variables are managed in the dashboard, not in code.
`server/entry.mjs` adds the security headers, including the CSP, to every response.
Environment variables are listed in `.env.example`.
