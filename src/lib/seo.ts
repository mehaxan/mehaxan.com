/** Structured data (SRS FR-10). */
import { site } from '../config/site';

export function personJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: site.name,
    alternateName: site.handle,
    url: site.url,
    jobTitle: site.role,
    address: { '@type': 'PostalAddress', addressLocality: site.location, addressCountry: 'BD' },
    sameAs: site.socials.map((s) => s.href),
  };
}

export function blogPostingJsonLd(post: {
  title: string;
  description: string;
  url: string;
  image: string;
  date: Date;
  updated?: Date | undefined;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    url: post.url,
    mainEntityOfPage: post.url,
    image: post.image,
    datePublished: post.date.toISOString(),
    dateModified: (post.updated ?? post.date).toISOString(),
    author: { '@type': 'Person', name: site.name, url: site.url },
  };
}

export function videoJsonLd(video: {
  title: string;
  description: string;
  youtubeId: string;
  date: Date;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.description,
    thumbnailUrl: `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`,
    uploadDate: video.date.toISOString(),
    embedUrl: `https://www.youtube-nocookie.com/embed/${video.youtubeId}`,
    contentUrl: `https://www.youtube.com/watch?v=${video.youtubeId}`,
  };
}
