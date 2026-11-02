import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@dwell/types'],
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
