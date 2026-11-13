import type { NextConfig } from 'next';
import { isIndexingEnabled } from './src/config/seo';

const mediaOrigin = process.env.NEXT_PUBLIC_MEDIA_ORIGIN
  ? new URL(process.env.NEXT_PUBLIC_MEDIA_ORIGIN)
  : undefined;
if (
  mediaOrigin &&
  (mediaOrigin.protocol !== 'https:' ||
    mediaOrigin.pathname !== '/' ||
    mediaOrigin.search ||
    mediaOrigin.hash ||
    mediaOrigin.username ||
    mediaOrigin.password)
)
  throw new Error('NEXT_PUBLIC_MEDIA_ORIGIN must be an HTTPS origin');

const nextConfig: NextConfig = {
  transpilePackages: ['@dwell/types'],
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ['127.0.0.1'],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      ...(mediaOrigin
        ? [
            {
              protocol: 'https' as const,
              hostname: mediaOrigin.hostname,
              port: mediaOrigin.port,
              pathname: '/**',
            },
          ]
        : []),
      {
        protocol: 'https',
        hostname: '**.r2.dev',
      },
    ],
  },
  async headers() {
    return [
      ...(!isIndexingEnabled()
        ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
        : []),
      {
        source: '/media-preview/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

export default nextConfig;
