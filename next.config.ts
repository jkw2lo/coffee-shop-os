import type { NextConfig } from "next";

/**
 * GitHub Codespaces serves the app from <name>-3000.app.github.dev. Its port
 * forwarder passes requests on with the Origin rewritten to localhost:<port>,
 * so Server Actions must accept that too. Only applies inside a codespace.
 */
const inCodespace = !!process.env.CODESPACE_NAME;
const codespaceHosts = inCodespace ? ["*.app.github.dev"] : [];
const codespaceOrigins = inCodespace ? ["*.app.github.dev", "localhost:3000", "127.0.0.1:3000"] : [];

const nextConfig: NextConfig = {
  // `npm run dev:fresh` runs a second, empty copy beside the demo; Next needs
  // each running copy to have its own build folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  allowedDevOrigins: [...codespaceHosts, "fresh.localhost", "127.0.0.1"],
  experimental: { serverActions: { allowedOrigins: codespaceOrigins } },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
