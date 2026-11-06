import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@dwell/types'],
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: '/media-preview/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

export default nextConfig;
