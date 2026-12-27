import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Ready for AWS deployment (EC2/Amplify/ECS) + Firebase services.
  // Uncomment `output: 'standalone'` when packaging into a minimal Docker/ECS image for AWS.
  // output: 'standalone',
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
