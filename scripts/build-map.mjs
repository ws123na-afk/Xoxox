// Draws the world from Natural Earth country shapes (public domain): real coastlines and borders, some country names, and lines that leave the UAE.
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
const topo = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'));
const W = 1200, H = 560, UAE = '784', ANTARCTICA = '010';
const proj = geoNaturalEarth1().rotate([-20, 0]).scale(222).translate([W / 2, 335]);
// half a pixel is finer than a screen shows at this size, and keeps the file small
const snap = (d) => (d ?? '').split('M').filter(Boolean).map((ring) => {
  const pts = ring.replace('Z', '').split('L').map((p) => p.split(',').map((n) => Math.round(n * 2) / 2)); const out = pts.filter((p, i) => !i || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
  const xs = out.map((p) => p[0]), ys = out.map((p) => p[1]); if (out.length < 3 || Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < 2) return '';
  return `M${out[0].join(' ')}${out.slice(1).map((p, i) => `l${+(p[0] - out[i][0]).toFixed(1)} ${+(p[1] - out[i][1]).toFixed(1)}`).join('')}z`;
}).join('');
const all = feature(topo, topo.objects.countries).features.filter((f) => f.id !== ANTARCTICA); const path = geoPath(proj);
const land = all.filter((f) => f.id !== UAE).map((f) => snap(path(f))).join(''), uae = snap(path(all.find((f) => f.id === UAE)));
writeFileSync('public/world.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><g stroke="#0e3566" stroke-width=".8" stroke-linejoin="round"><path fill="#5f8cc6" d="${land}"/><path fill="#0077ff" stroke="#fff" d="${uae}"/></g></svg>`);
// Names are geography, not a list of branches. `line` ends an arrow there; `s` also shows on a phone, where only the middle of the map fits.
const at = (lon, lat) => proj([lon, lat]).map((n) => +n.toFixed(1)); const home = at(54.6, 24.2);
const places = [
  { en: 'United States', ar: 'الولايات المتحدة', p: [-98, 40], line: 1 }, { en: 'Canada', ar: 'كندا', p: [-104, 58] }, { en: 'Mexico', ar: 'المكسيك', p: [-103, 23] }, { en: 'Brazil', ar: 'البرازيل', p: [-52, -9], line: 1 }, { en: 'Argentina', ar: 'الأرجنتين', p: [-65, -35] },
  { en: 'United Kingdom', ar: 'المملكة المتحدة', p: [-1.5, 53], line: 1, s: 1, up: 1 }, { en: 'Spain', ar: 'إسبانيا', p: [-4, 40] }, { en: 'Germany', ar: 'ألمانيا', p: [10.5, 51], line: 1, up: 0 }, { en: 'Türkiye', ar: 'تركيا', p: [35, 39] },
  { en: 'Algeria', ar: 'الجزائر', p: [2.5, 28] }, { en: 'Egypt', ar: 'مصر', p: [29.5, 26.5], s: 1 }, { en: 'Nigeria', ar: 'نيجيريا', p: [8, 9.5], line: 1, s: 1 }, { en: 'Kenya', ar: 'كينيا', p: [38, 0.5], line: 1, s: 1 }, { en: 'South Africa', ar: 'جنوب أفريقيا', p: [24, -29], line: 1, s: 1 },
  { en: 'Russia', ar: 'روسيا', p: [95, 62] }, { en: 'Kazakhstan', ar: 'كازاخستان', p: [67, 48], s: 1 }, { en: 'India', ar: 'الهند', p: [79, 22], line: 1 }, { en: 'China', ar: 'الصين', p: [104, 35], line: 1 }, { en: 'Japan', ar: 'اليابان', p: [138, 36.5], line: 1 }, { en: 'Indonesia', ar: 'إندونيسيا', p: [114, -1] }, { en: 'Australia', ar: 'أستراليا', p: [134, -25], line: 1 },
];
const names = places.map(({ en, ar, p, line, s, up }) => { const [x, y] = at(...p); return { en, ar, x, y: +(y + (line ? (up ? -16 : 27) : 5)).toFixed(1), ...(s && { s }) }; });
const ways = places.filter((x) => x.line).map(({ p }) => {
  const [x, y] = at(...p), [hx, hy] = home, far = Math.hypot(x - hx, y - hy), cx = (x + hx) / 2, cy = Math.min(y, hy) - far * 0.22 + (y > hy ? far * 0.12 : 0);
  return { d: `M${hx} ${hy}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x} ${y}`, x, y, a: Math.round(Math.atan2(y - cy, x - cx) * 180 / Math.PI) };
});
const out = { w: W, h: H, home, ways, names };
writeFileSync('src/content/world-map.json', JSON.stringify(out));
console.log(all.length, 'countries', JSON.stringify(out).length, 'bytes', home);
