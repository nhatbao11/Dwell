import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@dwell/types'],
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: ['localhost:3001', '127.0.0.1:3001', 'localhost:3000', '127.0.0.1:3000'],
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
