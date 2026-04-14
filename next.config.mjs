/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Externalize oracledb to prevent bundling of native modules (Thick mode support)
  experimental: {
    serverComponentsExternalPackages: ['oracledb'],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = [...(config.externals || []), 'oracledb'];
    }
    // Prevent dev-server recompilation when data/*.json files are written by API routes
    config.watchOptions = {
      ...(config.watchOptions || {}),
      ignored: ['**/data/**', '**/node_modules/**'],
    };
    return config;
  },
}

export default nextConfig

