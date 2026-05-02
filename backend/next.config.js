const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Output standalone for better deployment
  output: 'standalone',
  // Disable ESLint during builds (can be enabled later if needed)
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Disable TypeScript errors during builds (we'll catch them in CI)
  typescript: {
    ignoreBuildErrors: false, // Keep type checking enabled
  },
  // API routes configuration
  webpack: (config, { isServer }) => {
    // Resolve path aliases - match tsconfig.json paths
    const backendRoot = path.resolve(__dirname);
    
    // Create a custom resolver function for @/backend/* paths
    // This ensures @/backend/middleware/clerk resolves to backendRoot/middleware/clerk
    const originalResolve = config.resolve;
    config.resolve = {
      ...originalResolve,
      alias: {
        ...(originalResolve.alias || {}),
        // Map @/backend to backend root - webpack will append the rest of the path
        '@/backend': backendRoot,
        // Map @ to backend root as well
        '@': backendRoot,
        // Map types to parent directory
        '@/types': path.resolve(__dirname, '../types'),
      },
    };
    
    // Ensure modules can be resolved from backend root
    if (!config.resolve.modules) {
      config.resolve.modules = ['node_modules'];
    }
    if (!config.resolve.modules.includes(backendRoot)) {
      config.resolve.modules.push(backendRoot);
    }
    
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;

