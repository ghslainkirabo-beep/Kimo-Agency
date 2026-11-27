import type { NextConfig } from "next";

// Cache Components are off: the Cloudflare Workers runtime does not support
// them yet (OpenNext warns and requests hang). All pages are prerendered anyway.
const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  poweredByHeader: false,
  // One root layout per language → a global 404 page for URLs that match nothing.
  experimental: { globalNotFound: true },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
