import type { Metadata } from 'next';
import { absoluteUrl, isIndexingEnabled, SITE_NAME } from '../config/seo';

export function publicPageMetadata({
  title,
  description,
  path,
  image = '/share-image',
  index = true,
  type = 'website',
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  index?: boolean;
  type?: 'website' | 'article';
}): Metadata {
  const url = absoluteUrl(path);
  const shareTitle = `${title} | ${SITE_NAME}`;
  return {
    title: shareTitle,
    description,
    alternates: { canonical: url },
    robots: {
      index: isIndexingEnabled() && index,
      follow: true,
      googleBot: {
        index: isIndexingEnabled() && index,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      title: shareTitle,
      description,
      url,
      locale: 'vi_VN',
      type,
      siteName: SITE_NAME,
      images: [
        {
          url: absoluteUrl(image),
          alt: title,
          ...(image === '/share-image' ? { width: 1200, height: 630, type: 'image/png' } : {}),
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description,
      images: [absoluteUrl(image)],
    },
  };
}

/** Escape the script delimiter even when a listing contains user-supplied text. */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
