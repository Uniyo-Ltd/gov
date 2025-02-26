/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: process.env.NODE_ENV === 'production' ? '/gov' : '',
  images: { unoptimized: true },
  // Disable automatic static optimization for pages that don't have getStaticProps
  experimental: {
    // This is experimental but may be required for some API calls during static generation
    workerThreads: false,
    cpus: 1
  },
  // Disable ESLint during production builds (optional)
  eslint: {
    ignoreDuringBuilds: process.env.NODE_ENV === 'production',
  },
  // Customize webpack config to handle sql.js wasm files
  webpack: (config) => {
    config.resolve.fallback = { fs: false, path: false };
    
    // Add rule for wasm files
    config.module.rules.push({
      test: /\.wasm$/,
      type: 'asset/resource',
    });
    
    return config;
  }
};

module.exports = nextConfig; 