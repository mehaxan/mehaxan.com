/**
 * Every personal value on the site lives here (SRS NFR-7).
 * Values marked TODO are decisions Mehedi still owns (SRS §9).
 */
export const site = {
  name: 'Mehedi Hasan',
  initials: 'MH',
  handle: 'mehaxan',
  role: 'AI Product Engineer',
  location: 'Dhaka',
  url: 'https://mehaxan.com',
  description:
    'Mehedi Hasan is an AI product engineer in Dhaka who helps founders turn ideas into AI products that actually ship.',
  email: 'hello@mehaxan.com',
  /** Cal.com event path, without the domain. */
  calLink: 'mehaxan/intro',
  calEventName: '20-minute intro call',
  timezoneNote: "Dhaka, GMT+6. My afternoon is Europe's morning.",
  /** Buttondown embed-subscribe endpoint. Swap this to change provider. */
  newsletterUrl: 'https://buttondown.com/api/emails/embed-subscribe/mehaxan',
  youtubeChannel: 'https://youtube.com/@mehaxan',
  socials: [
    { label: 'LinkedIn', href: 'https://linkedin.com/in/mehaxan' },
    { label: 'YouTube', href: 'https://youtube.com/@mehaxan' },
    { label: 'GitHub', href: 'https://github.com/mehaxan' },
    { label: 'X', href: 'https://x.com/mehaxan' },
  ],
} as const;

/**
 * Build with PREVIEW_ALL=1 to include drafts, future-dated posts and the Videos page.
 * Used by CI so every template is tested; never set it on Railway.
 */
export const PREVIEW_ALL = process.env.PREVIEW_ALL === '1';

/** Flip to true once 6+ videos exist: shows the Videos nav item and builds /videos. */
const VIDEOS_READY = false as boolean;
export const SHOW_VIDEOS = VIDEOS_READY || PREVIEW_ALL;

export const nav = [
  { label: 'Work', href: '/work' },
  { label: 'Writing', href: '/writing' },
  ...(SHOW_VIDEOS ? [{ label: 'Videos', href: '/videos' }] : []),
  { label: 'About', href: '/about' },
];
