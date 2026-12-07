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
  cacheComponents: true,
  allowedDevOrigins: codespaceHosts,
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
