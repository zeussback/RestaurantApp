import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@cesme/ui', '@cesme/shared'],
  reactStrictMode: true,
};

export default nextConfig;
