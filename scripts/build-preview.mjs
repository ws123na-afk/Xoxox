// Bundles the real page components into a static preview (no server, so forms and OEM search only show their states).
import { build } from 'esbuild'; import { execSync } from 'node:child_process'; import { copyFileSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import path from 'node:path';
const out = 'preview/dist'; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true }); const s = (f) => path.resolve('preview/shims', f);
const env = Object.fromEntries(['CONTACT_EMAIL', 'CONTACT_PHONE', 'WHATSAPP', 'CONTACT_ADDRESS', 'SITE_URL'].map((k) => [`process.env.NEXT_PUBLIC_${k}`, '""']));
await build({ entryPoints: { app: 'preview/main.tsx' }, bundle: true, splitting: true, format: 'esm', target: 'es2022', minify: true, outdir: out, jsx: 'automatic', chunkNames: 'chunk-[hash]', assetNames: 'font-[name]', loader: { '.woff2': 'file', '.woff': 'empty' }, alias: { '@': path.resolve('src'), 'next/link': s('link.tsx'), 'next/navigation': s('nav.tsx'), 'next/dynamic': s('dynamic.tsx') }, define: { ...env, 'process.env.NEXT_PUBLIC_PREVIEW': '"1"', 'process.env.NODE_ENV': '"production"' } });
for (const f of readdirSync('public').filter((f) => f.endsWith('.webp'))) copyFileSync(`public/${f}`, `${out}/${f}`);
execSync(`npx tailwindcss -i src/app/globals.css -o ${out}/site.css --minify`, { stdio: 'pipe' });
writeFileSync(`${out}/site.css`, readFileSync(`${out}/site.css`, 'utf8') + readFileSync('src/app/(site)/[locale]/industrial.css', 'utf8'));
for (const f of readdirSync(out).filter((f) => f.endsWith('.js'))) writeFileSync(`${out}/${f}`, readFileSync(`${out}/${f}`, 'utf8').replaceAll('url(/', 'url(')); // works from any folder
// Names carry a content hash, so a browser can never show an old copy after an update.
const named = (f) => { const h = createHash('sha256').update(readFileSync(`${out}/${f}`)).digest('hex').slice(0, 8); const n = f.replace('.', `-${h}.`); renameSync(`${out}/${f}`, `${out}/${n}`); return n; };
const [js, css, site] = ['app.js', 'app.css', 'site.css'].map(named);
writeFileSync(`${out}/index.html`, `<!DOCTYPE html>
<html lang="en" class="js public-site"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OMNEX platform preview</title>
<meta name="claude:search" content="Preview of the OMNEX Gulf Solutions corporate website: an opening film through the logo, what the company covers, six divisions, a Gulf market map, an OEM number search and quotation forms, in English and Arabic with dark and platinum light themes.">
<link rel="stylesheet" href="${css}"><link rel="stylesheet" href="${site}"></head><body><div id="root"></div><script type="module" src="${js}"></script></body></html>`);
