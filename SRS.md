# mehaxan.com — Portfolio Website SRS

Dec 3, 2026 · @Mehedi

Software requirements for building Mehedi Hasan's portfolio site at mehaxan.com, based on the approved design mockup in `docs/` (`docs/mockup.html`; per-page screenshots at 1440px and 390px plus rendered markup in `docs/mockups/`). Written to be handed to Claude Code as the build spec.

> **Revision, 3 Dec 2026:** domain changed from mehaxan.dev to **mehaxan.com**, and hosting moved from Cloudflare Pages to **Railway**. Sections 1, 2, 4, 6, 7, 8 and 9 are updated to match. Tracking issue: mehaxan/mehaxan.com#12.

## 1. Overview

Build a fast, static, content-driven portfolio whose single job is to turn a visiting founder into a booked 20-minute call.

### Goals

| Goal | Measure |
| --- | --- |
| Convert visitors to calls | Every page has a "Book a 20-minute call" path within one click |
| Prove ability with real work | Case studies and videos load fast and read well on phone and desktop |
| Make publishing effortless | A new post, video or case study = one Markdown file + git push |
| Rank and share well | Lighthouse 95+ on all four categories; correct Open Graph previews |

### Audience

- **Primary:** non-technical founders in the UK, EU, US and Gulf, with an idea or early product.
- **Secondary:** product owners at small businesses who want AI features.
- **Tertiary:** other engineers following the build-in-public content.

### In scope (v1)

- 8 page templates: Home, Work, Case study, Writing, Post, Videos, About, Contact, plus a 404 page.
- Markdown/MDX content for case studies, posts and videos.
- Contact form, Cal.com booking embed, newsletter signup, YouTube embeds.
- SEO basics: sitemap, RSS, Open Graph images, structured data.
- Deployment to Railway on the domain mehaxan.com.

### Out of scope (v1)

- CMS admin panel, user accounts, comments, search, dark mode, Bangla translation, payments.

## 2. Tech stack and architecture

An Astro site with Markdown content collections, deployed as one Node service on Railway. Every page is prerendered at build time; the only server code is one on-demand endpoint for the contact form.

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | Astro (latest stable), TypeScript strict | `output: 'static'`; zero JS by default |
| Adapter | `@astrojs/node` (standalone) | Serves prerendered pages and the one on-demand route; wrapped by `server/entry.mjs` for security headers |
| Content | Astro Content Collections, Markdown + MDX | Zod schemas in `src/content.config.ts` |
| Styling | Plain CSS with custom properties (tokens in Section 3) | One `global.css` + scoped component styles; no CSS framework |
| Fonts | Self-hosted via `@fontsource/schibsted-grotesk` and `@fontsource/hanken-grotesk` | Preload the two most-used weights |
| Images | `astro:assets` `<Image>` | AVIF/WebP, explicit width/height |
| Video | `lite-youtube-embed` (or an equivalent Astro component) | Loads the YouTube iframe only on click |
| Booking | Cal.com inline embed | Load script only on Contact page |
| Contact form | Astro endpoint `src/pages/api/contact.ts` (`prerender = false`) + Resend email API | Honeypot + Cloudflare Turnstile for spam |
| Newsletter | Buttondown (embed form POST) | Swap-able; provider URL in config |
| Analytics | Cloudflare Web Analytics | No cookies, no banner needed |
| SEO | `@astrojs/sitemap`, `@astrojs/rss`, OG images generated at build (satori or `astro-og-canvas`) |  |
| Hosting | Railway (project `portfolio`), domain mehaxan.com | GitHub-connected; deploys `main` after CI passes. DNS stays on Cloudflare |
| Quality | ESLint, Prettier, `astro check`, Lighthouse CI, Playwright smoke tests | Run in GitHub Actions against a local production build |
| Package manager | pnpm | Lockfile committed. TypeScript pinned to `~6.0` until `@astrojs/check` and typescript-eslint support TS 7 |

### Repository structure

```
mehaxan.com/
├─ src/
│  ├─ components/      # Header, Footer, Button, CaseCard, PostRow, VideoCard, Stat, CTABand, Placeholder
│  ├─ layouts/         # BaseLayout.astro, ArticleLayout.astro
│  ├─ content/
│  │  ├─ work/          # one .md/.mdx per project
│  │  ├─ posts/         # one .md/.mdx per article
│  │  └─ videos/        # one .md per video
│  ├─ pages/           # index, work/, writing/, videos, about, contact, 404, rss.xml.ts, api/contact.ts
│  ├─ styles/global.css
│  ├─ config/site.ts   # name, handle, socials, Cal link, newsletter URL, email
│  └─ content.config.ts
├─ server/entry.mjs     # Node entry: security headers + Astro handler
├─ docs/                # mockup.html, mockups/ (screenshots + rendered markup)
├─ .railway/railway.ts  # Railway infrastructure as code (service, build, start, healthcheck)
├─ public/              # favicon, robots.txt, og-default.png
└─ .github/workflows/ci.yml
```

All personal values (email, Cal.com link, social URLs, newsletter endpoint) live in `src/config/site.ts` so nothing is hard-coded in pages.

## 3. Design system

Match the approved mockup (`docs/mockups/`) exactly: light sage background, forest-green actions, Schibsted Grotesk headings and Hanken Grotesk body. The mockup is the visual source of truth; where this section and the mockup differ, the mockup wins.

### Colour tokens

| Token | Hex | Use |
| --- | --- | --- |
| `--bg` | #EEF4EF | Page background |
| `--surface` | #E0EBE2 | CTA bands, featured post, panels |
| `--placeholder` | #D8E5DB | Image and video placeholders, avatar |
| `--border` | #C8D8CC | Dividers, card borders |
| `--input-border` | #A6BBAC | Form field borders |
| `--text` | #1F2421 | Headings and body text |
| `--text-2` | #3C4A41 | Paragraph text |
| `--muted` | #56645A | Labels, dates, captions |
| `--accent` | #1E4A37 | Buttons, links on hover, highlights, numbers, "Live" tags |
| `--on-accent` | #FFFFFF | Text on accent buttons |

All text pairs must meet WCAG AA (4.5:1 body, 3:1 for 24px+).

### Typography

| Role | Font | Size | Weight / spacing |
| --- | --- | --- | --- |
| H1 (home) | Schibsted Grotesk | clamp(42px, 6vw, 72px) | 600, -0.03em, line-height 1.05 |
| H1 (inner pages) | Schibsted Grotesk | clamp(40px, 5.5vw, 64px) | 600, -0.03em, line-height 1.05 |
| H2 | Schibsted Grotesk | clamp(32px, 4vw, 44px) | 600, -0.02em |
| H3 | Schibsted Grotesk | 22–30px | 600, -0.02em |
| Body large | Hanken Grotesk | 19px | 400, line-height 1.7 |
| Body | Hanken Grotesk | 16–17px | 400, line-height 1.65 |
| Eyebrow label | Hanken Grotesk | 13–14px | 600, uppercase, +0.08em |
| Article body | Hanken Grotesk | 19px | 400, line-height 1.8, max width 720px |

### Layout and spacing

- Content container: max-width 1080px, horizontal padding 32px (20px under 640px).
- Section vertical padding: 56–112px desktop, roughly 60% of that on mobile.
- Radius: buttons and inputs 8px, media 12px, panels 16px.
- Layouts use flex-wrap with flex-basis so every grid collapses to one column on phones without extra breakpoints.

### Components

| Component | Variants / notes |
| --- | --- |
| `Header` | Name + handle on the left; Work, Writing, Videos, About, "Book a call" (accent, underlined). Active page in 600 weight. Wraps on mobile. |
| `Footer` | Copyright + LinkedIn, YouTube, GitHub, X links |
| `Button` | Primary (accent background, white text); text link variant |
| `Stat` | Big number + caption (home proof strip, case study results) |
| `CaseCard` | Image, status tag (Live / In progress / Launching soon / Completed), title, summary, link (only when the entry has a case study). Horizontal and vertical layouts |
| `ClientWorkRow` | Years, title, description, tech line, divider |
| `PostRow` | Category, title, date, divider |
| `VideoCard` | 16:9 thumbnail with play icon, episode label, title |
| `CTABand` | Surface-coloured band with heading + primary button |
| `TimelineRow` | Period, role, description (About) |
| `FAQ` | Native `<details>/<summary>` |

## 4. Sitemap and routes

Ten routes, all statically generated at build time; detail pages come from content collections.

| Route | File | Data source | Mockup (`docs/mockups/`) |
| --- | --- | --- | --- |
| `/` | `src/pages/index.astro` | `work` (featured, max 3), `posts` (latest 3) | `home-*.webp` |
| `/work` | `src/pages/work/index.astro` | `work` split by `type`: product / client | `work-*.webp` |
| `/work/[slug]` | `src/pages/work/[slug].astro` | `work` where `hasCaseStudy: true` | `case-study-*.webp` |
| `/writing` | `src/pages/writing/index.astro` | `posts` (newest first, featured on top) | `writing-*.webp` |
| `/writing/[slug]` | `src/pages/writing/[slug].astro` | `posts` | `post-*.webp` |
| `/videos` | `src/pages/videos.astro` | `videos` grouped by `series` | `videos-*.webp` |
| `/about` | `src/pages/about.astro` | Static + `site.ts` | `about-*.webp` |
| `/contact` | `src/pages/contact.astro` | Static + `site.ts` | `contact-*.webp` |
| `/rss.xml` | `src/pages/rss.xml.ts` | `posts` | — |
| `/404` | `src/pages/404.astro` | Static | — (same header/footer, a short message and links to Home and Contact) |

Navigation order: Work · Writing · Videos · About · Book a call. "Book a call" and every primary CTA link to `/contact`. A `SHOW_VIDEOS` flag in `site.ts` hides the Videos nav item until at least 6 videos exist. While it is false, the `/videos` route is not built at all (so placeholder entries are never published). The flag is `VIDEOS_READY`; building with `PREVIEW_ALL=1` turns it on and includes drafts, for CI and local review only.

## 5. Page requirements

Each page lists its sections top to bottom; copy comes from the mockup unless marked as content-driven.

### 5.1 Home `/`

1. **Hero:** eyebrow "AI Product Engineer · Dhaka"; H1 "I help founders turn ideas into AI products *that actually ship.*" (italic part in accent); subline; primary button "Book a 20-minute call" and text link "See selected work" → `/work`.
2. **Proof strip:** `Stat`s between top and bottom borders: 6+ years. Add a figure only when it is real and verifiable (the alumni member and payment figures were removed in Dec 2026 because the live platform doesn't support them).
3. **What I do:** 3 columns with a short accent rule above each heading.
4. **Selected work:** up to 3 `work` entries with `featured: true`, horizontal `CaseCard`s, linking to their case study. Entries without `hasCaseStudy: true` render as a card with no link.
5. **How we'd work together:** 4 numbered steps in accent numerals.
6. **Writing:** latest 3 published posts as `PostRow`s. If there are none, the section is hidden.
7. **About teaser:** headshot + 2 paragraphs; link to `/about`.
8. **CTA band:** "Have an idea? Let's talk it through." + button + email link.

### 5.2 Work `/work`

1. Intro (eyebrow, H1, subline).
2. **My own products:** `type: product` entries as vertical `CaseCard`s in a 3-up wrap grid.
3. **Client work:** `type: client` entries as `ClientWorkRow`s, newest first, with the note "Described, not shown, out of respect for client confidentiality." No client names or screenshots.
4. `CTABand`.

### 5.3 Case study `/work/[slug]`

1. Back link "← All work"; status eyebrow; H1 = `headline`; subline = `summary`.
2. Hero image (16:9 or 2:1).
3. **At a glance:** 4 facts in a bordered strip — role, timeline, stack, result.
4. MDX body rendered in a 720px column, supporting full-width image pairs between sections. Expected headings: The problem, What I built, Results (with `Stat`s), What I'd do differently.
5. Footer band: next project link + primary button.

### 5.4 Writing `/writing`

1. Intro.
2. Featured post (`featured: true`, else newest) in a surface panel with category, title, excerpt, date and read time.
3. Remaining posts as `PostRow`s, newest first. If no posts are published, show a short "First posts are on the way" note above the newsletter form.
4. Newsletter signup form (email + Subscribe).

### 5.5 Post `/writing/[slug]`

1. Back link, category eyebrow, H1, author line (avatar, name, date, read time computed from word count).
2. Article body at 720px; styles for h2, p, blockquote (accent left border), lists, code blocks, images with captions.
3. Inline CTA panel at the end: "Book a 20-minute call".
4. "Keep reading": 2 related posts (same category, else newest).

### 5.6 Videos `/videos`

1. Intro + "Subscribe on YouTube" button.
2. Latest video: large 16:9 player (lite embed) + series label, title, description.
3. One row per `series` (Build in public, AI for founders, Engineering deep dives), 3-up `VideoCard` grid; clicking plays inline or opens the video's page on YouTube.

### 5.7 About `/about`

1. Hero: H1 "I'm Mehedi. I build software people rely on." + headshot.
2. **The path so far:** `TimelineRow`s (Now; 2022–now Brain Station 23; 2020–2022 AITS Genesis).
3. **How I work:** 4 principles on a surface band.
4. **A good fit if you… / Probably not a fit if you…** two lists side by side.
5. `CTABand`.

### 5.8 Contact `/contact`

1. Intro: "Tell me what you're building."
2. Two columns: Cal.com inline booking (left, surface panel) and contact form (right): name, email, "What are you building?", stage select, budget select, Send.
3. **What happens next:** 3 numbered steps.
4. **Common questions:** 3 `FAQ` items.

## 6. Content model

Three collections, validated with Zod at build time; a missing required field must fail the build.

```ts
// src/content.config.ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/work' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      type: z.enum(['product', 'client']),
      status: z.enum(['live', 'in-progress', 'launching-soon', 'completed']),
      /** Extra words after the status on the Home card, e.g. "built in public". */
      statusNote: z.string().optional(),
      headline: z.string().optional(), // case-study H1
      summary: z.string(), // 1-2 sentences for cards
      /** Longer card text for the Home page; falls back to `summary`. */
      homeSummary: z.string().optional(),
      /** Case-study subline under the H1; falls back to `summary`. */
      lede: z.string().optional(),
      period: z.string(), // e.g. "2023 – now"
      role: z.string().optional(),
      timeline: z.string().optional(),
      stack: z.array(z.string()),
      /** One line for the "Result" fact in the case study's At a glance strip. */
      outcome: z.string().optional(),
      results: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      cover: image().optional(), // omitted for client work
      coverAlt: z.string().optional(),
      /** Card link when there is no case study, e.g. to the build-in-public posts. */
      link: z.object({ href: z.string(), label: z.string() }).optional(),
      featured: z.boolean().default(false),
      hasCaseStudy: z.boolean().default(false),
      order: z.number().default(0),
    }),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(), // excerpt + meta description
      category: z.enum(['build-log', 'ai-for-founders', 'case-study', 'notes']),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      featured: z.boolean().default(false),
      draft: z.boolean().default(false), // drafts never build in production
    }),
});

const videos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/videos' }),
  schema: z.object({
    title: z.string(),
    youtubeId: z.string(),
    series: z.enum(['build-in-public', 'ai-for-founders', 'deep-dives']),
    episode: z.number().optional(),
    description: z.string(),
    date: z.coerce.date(),
    relatedPost: z.string().optional(), // slug in posts
    draft: z.boolean().default(false),
  }),
});

export const collections = { work, posts, videos };
```

### Seed content to create

| Collection | Entries |
| --- | --- |
| `work` (product) | alumni-platform (live, case study), parenting-ai-app (in-progress), donation-platform (launching-soon) |
| `work` (client) | well-data-3d (2023 – now), booking-platform (2022 – 2023), erp-retail (2021 – 2022), property-app (2020) — text from the Work mockup, no client names |
| `posts` | three-questions-before-a-chatbot (full text from the Post mockup, `draft: true` until Mehedi rewrites it) plus 3 stub drafts from the Writing mockup titles |
| `videos` | 3 placeholder entries with `youtubeId: "TODO"`, hidden while `SHOW_VIDEOS` is false |

## 7. Requirements

### Functional

| ID | Requirement |
| --- | --- |
| FR-1 | Contact form POSTs JSON to `/api/contact`; the endpoint validates fields (name 1–100 chars, valid email, message 10–5,000 chars), checks a hidden honeypot field and a Cloudflare Turnstile token, then sends an email to `site.email` via Resend. |
| FR-2 | The form shows inline field errors, a loading state on the button, and a success message without a page reload. It still submits as a normal HTML form if JavaScript is off, landing on `/contact/sent` or `/contact/error`. Turnstile needs JavaScript, so no-JS submissions reach the error page, which offers the email address. |
| FR-3 | Cal.com inline embed on `/contact` with the event "20-minute intro call"; its script loads only on that page. If it fails, show a plain "Book on Cal.com" link. |
| FR-4 | Newsletter form on `/writing` posts the email to the newsletter provider URL in `site.ts` and shows a confirmation message. |
| FR-5 | YouTube videos use a lite embed: thumbnail + play button, loading the iframe on click, with `youtube-nocookie.com`. |
| FR-6 | Posts and videos with `draft: true` or future dates are excluded from production builds, the sitemap and RSS. |
| FR-7 | Read time = word count ÷ 220, rounded up. |
| FR-8 | RSS feed at `/rss.xml` with full title, description, date and link for every published post. |
| FR-9 | Each page sets title, meta description, canonical URL and Open Graph/Twitter tags; posts and case studies get a generated OG image with title on the sage background. |
| FR-10 | JSON-LD: `Person` on Home and About, `BlogPosting` on posts, `VideoObject` on videos. |
| FR-11 | Internal links open in the same tab; external links (YouTube, social, Cal.com) open in a new tab with `rel="noopener noreferrer"`. |

### Non-functional

| ID | Area | Target |
| --- | --- | --- |
| NFR-1 | Performance | Lighthouse ≥ 95 on Performance, Accessibility, Best Practices and SEO (mobile); LCP < 2.0s on 4G; total JS < 30 KB on pages without embeds |
| NFR-2 | Accessibility | WCAG 2.2 AA: colour contrast, visible focus ring in accent, skip-to-content link, labelled form fields, alt text on every image, keyboard-operable FAQ and video players, touch targets ≥ 44px |
| NFR-3 | Responsive | Works from 360px to 1920px; no horizontal scroll; nav wraps; all multi-column sections stack on phones |
| NFR-4 | Browsers | Latest two versions of Chrome, Safari (incl. iOS), Firefox, Edge |
| NFR-5 | Privacy | No cookies or trackers; Cloudflare Web Analytics only |
| NFR-6 | Security | Secrets (Resend key, Turnstile secret) only in Railway environment variables; security headers (CSP, HSTS, X-Content-Type-Options, Referrer-Policy) added to every response by `server/entry.mjs` |
| NFR-7 | Maintainability | No personal values hard-coded outside `site.ts`; components documented with a short comment; `astro check` passes with zero errors |

## 8. Delivery

### Deployment

- GitHub repo `mehaxan/mehaxan.com`, default branch `main`.
- Railway project `portfolio`, one service connected to the repo: `main` deploys to mehaxan.com once GitHub checks pass. Start command `node server/entry.mjs`; health check on `/`.
- DNS stays on Cloudflare: `mehaxan.com` is a CNAME to the Railway target. Cloudflare Web Analytics is added as a JS beacon.
- GitHub Actions on each pull request: install, `astro check`, lint, build, Playwright smoke tests (every route returns 200 and has one H1), Lighthouse CI against a local production build with the NFR-1 budgets.
- Environment variables in Railway: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `TURNSTILE_SECRET_KEY`, `PUBLIC_TURNSTILE_SITE_KEY`.

### Milestones

1. **Foundation:** Astro project, tokens, fonts, BaseLayout, Header, Footer, 404, CI pipeline, first deploy to Railway.
2. **Static pages:** Home, About, Contact layout (form and Cal.com stubbed).
3. **Content:** collections, schemas, seed content, Work, Case study, Writing, Post, Videos pages.
4. **Integrations:** contact function + Resend + Turnstile, Cal.com embed, newsletter, YouTube lite embed.
5. **SEO and polish:** meta tags, OG images, JSON-LD, sitemap, RSS, headers, accessibility pass, Lighthouse budgets green.
6. **Launch:** mehaxan.com pointed at Railway (old Cloudflare Worker route removed), real content and screenshots in, placeholders removed.

### Acceptance criteria

- [ ] Every route in Section 4 builds and matches its mockup artboard at 1440px and 390px widths.
- [ ] Adding a new `.md` file to `posts`, `work` or `videos` publishes it with no code changes.
- [ ] A test message sent from `/contact` arrives in the inbox within 1 minute; spam submissions are rejected.
- [ ] Lighthouse mobile scores ≥ 95 in all four categories on Home, a case study and a post.
- [ ] Keyboard-only users can reach and use every link, button, form field, FAQ and video.
- [ ] No `[placeholder]` text or `TODO` values remain on any published page.
- [ ] Open Graph previews render correctly when a post link is pasted into LinkedIn.

## 9. Open decisions and hand-off

### Decisions Mehedi still owns

Claude Code should build with the defaults below and leave each value in `site.ts` or content files so it is a one-line change.

| Item | Default used in the build | Where to change |
| --- | --- | --- |
| Contact email | `hello@mehaxan.com` (Cloudflare Email Routing) | `site.ts` |
| Cal.com event link | `cal.com/mehaxan/intro` | `site.ts` |
| Newsletter provider | Buttondown | `site.ts` |
| Email sending | Resend (free tier) | `src/pages/api/contact.ts` |
| Budget ranges in form | Not sure yet / Under $5k / $5k–$15k / $15k–$30k / $30k+ | `contact.astro` |
| MVP starting price (FAQ) | Placeholder text | `contact.astro` |
| Case study facts | Role, timeline, stack, problem, features left as `TODO` | `content/work/alumni-platform.mdx` |
| Headshot and screenshots | Sage placeholder boxes | `src/assets/` |
| Videos nav visible | `SHOW_VIDEOS = false` | `site.ts` |
| Sample blog post | `draft: true` until rewritten in Mehedi's voice | `content/posts/` |

### Prompt to paste into Claude Code

```
Read SRS.md in the repo root. It is the full spec for my portfolio site, mehaxan.com.

Build it milestone by milestone (Section 8). After each milestone:
- run astro check, lint and the build,
- commit with a clear message,
- stop and summarise what you did and what's next.

Rules:
- Match the design tokens in Section 3 exactly. The design mockup is the visual source of truth.
- Keep every personal value in src/config/site.ts. Leave TODO values from Section 9 as TODO.
- No CSS frameworks, no client-side JS unless a requirement needs it.
- Ask me before adding any dependency not listed in Section 2.

Start with Milestone 1.
```

The mockup screenshots and rendered markup for every artboard are in `docs/mockups/`.
