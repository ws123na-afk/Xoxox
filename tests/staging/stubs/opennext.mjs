// Staging: the Worker bindings are wrangler's local D1 and R2 (see run.mts).
export const getCloudflareContext = () => ({ env: globalThis.__stagingEnv });
