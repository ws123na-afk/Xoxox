import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssets from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';
/** Public pages are built once per deploy, so the free static assets cache is enough. */
export default defineCloudflareConfig({ incrementalCache: staticAssets });
