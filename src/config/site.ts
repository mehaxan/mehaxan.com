/**
 * Every personal value on the site lives here (SRS NFR-7).
 * Values marked TODO are decisions Mehedi still owns (SRS §9).
 */
export const site = {
  name: 'Mehedi Hasan',
  handle: 'mehaxan',
  role: 'AI Product Engineer',
  location: 'Dhaka',
  url: 'https://mehaxan.com',
  description:
    'Mehedi Hasan is an AI product engineer in Dhaka who helps founders turn ideas into AI products that actually ship.',
  email: 'TODO@mehaxan.com',
  /** Cal.com event path, without the domain. */
  calLink: 'mehaxan/intro',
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

/** Show the Videos nav item and build /videos. Turn on once 6+ videos exist. */
export const SHOW_VIDEOS = false;

export const nav = [
  { label: 'Work', href: '/work' },
  { label: 'Writing', href: '/writing' },
  ...(SHOW_VIDEOS ? [{ label: 'Videos', href: '/videos' }] : []),
  { label: 'About', href: '/about' },
] as const;
