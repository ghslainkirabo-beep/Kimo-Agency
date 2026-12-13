import type { NextConfig } from "next";

// Cache Components are off: the Cloudflare Workers runtime does not support
// them yet (OpenNext warns and requests hang). All pages are prerendered anyway.
const nextConfig: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  poweredByHeader: false,
  // One root layout per language → a global 404 page for URLs that match nothing.
  // Remember a visited page for a short time, so moving back to it is instant
  // and does not wait for the network again.
  experimental: { globalNotFound: true, staleTimes: { dynamic: 30, static: 300 } },
  turbopack: {
    // The project sits inside the app's folder: keep the build from walking up to the user's home folder.
    root: process.cwd(),
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
