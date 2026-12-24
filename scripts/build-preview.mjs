// Bundles the real page components into a static preview (no server, so forms and OEM search only show their states).
import { build } from 'esbuild'; import { execSync } from 'node:child_process'; import { mkdirSync, rmSync, writeFileSync } from 'node:fs'; import path from 'node:path';
const out = 'preview/dist'; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); const s = (f) => path.resolve('preview/shims', f);
const env = Object.fromEntries(['CONTACT_EMAIL', 'CONTACT_PHONE', 'WHATSAPP', 'CONTACT_ADDRESS', 'SITE_URL'].map((k) => [`process.env.NEXT_PUBLIC_${k}`, '""']));
await build({ entryPoints: { app: 'preview/main.tsx' }, bundle: true, splitting: true, format: 'esm', target: 'es2022', minify: true, outdir: out, jsx: 'automatic', chunkNames: 'chunk-[hash]', assetNames: 'font-[name]', loader: { '.woff2': 'file', '.woff': 'empty' }, alias: { '@': path.resolve('src'), 'next/link': s('link.tsx'), 'next/navigation': s('nav.tsx'), 'next/dynamic': s('dynamic.tsx') }, define: { ...env, 'process.env.NEXT_PUBLIC_PREVIEW': '"1"', 'process.env.NODE_ENV': '"production"' } });
execSync(`npx tailwindcss -i src/app/globals.css -o ${out}/site.css --minify`, { stdio: 'pipe' });
writeFileSync(`${out}/index.html`, `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OMNEX platform preview</title>
<meta name="claude:search" content="Preview of the OMNEX Gulf Solutions corporate website: a cinematic 3D metal logo that assembles and separates on scroll, six business divisions, ten service pages, exploded truck and hydraulic assemblies, machine drawings with part hotspots, a Gulf market map, an OEM number search and quotation forms, in English and Arabic with dark and platinum light themes.">
<link rel="stylesheet" href="app.css"><link rel="stylesheet" href="site.css"></head><body><div id="root"></div><script type="module" src="app.js"></script></body></html>`);
