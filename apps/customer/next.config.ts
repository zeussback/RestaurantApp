import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@cesme/ui', '@cesme/shared'],
  reactStrictMode: true,
  ...(process.env.NEXT_STANDALONE === 'true' ? { output: 'standalone' as const } : {}),
};

export default nextConfig;
