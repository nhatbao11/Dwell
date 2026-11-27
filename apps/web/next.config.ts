import type { NextConfig } from 'next';
import { isIndexingEnabled, siteUrl } from './src/config/seo';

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
  experimental: {
    agentUpgrade: 'security',
  },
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
  async redirects() {
    const canonical = new URL(siteUrl());
    return canonical.hostname.startsWith('www.')
      ? []
      : [
          {
            source: '/:path*',
            has: [{ type: 'host' as const, value: `www.${canonical.hostname}` }],
            destination: `${canonical.origin}/:path*`,
            permanent: true,
          },
        ];
  },
  async headers() {
    return [
      ...(!isIndexingEnabled()
        ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
        : []),
      ...['account', 'admin', 'landlord', 'collaborator', 'api'].map((section) => ({
        source: `/${section}/:path*`,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
      ...[
        'login',
        'register',
        'forgot-password',
        'reset-password',
        'settings',
        'saved',
        'dashboard',
      ].map((page) => ({
        source: `/${page}`,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      })),
      {
        source: '/media-preview/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

export default nextConfig;
