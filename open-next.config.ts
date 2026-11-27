import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Pages are prerendered at build time and served from Cloudflare's edge.
const config = defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});

// `npm run build` runs the full Cloudflare build (see package.json), so the plain
// Next.js build is called directly here to avoid a loop.
export default { ...config, buildCommand: "npx next build" };
