import type { NextConfig } from "next";

/** GitHub Codespaces serves the app from <name>-3000.app.github.dev. */
const codespaceHosts = process.env.CODESPACE_NAME ? ["*.app.github.dev"] : [];

const nextConfig: NextConfig = {
  cacheComponents: true,
  allowedDevOrigins: codespaceHosts,
  experimental: { serverActions: { allowedOrigins: codespaceHosts } },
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
