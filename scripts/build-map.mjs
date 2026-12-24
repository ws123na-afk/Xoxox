// Projects real Natural Earth borders (public domain) to SVG paths for the GCC map.
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoMercator, geoPath } from 'd3-geo';
const topo = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'));
const all = feature(topo, topo.objects.countries).features;
const gcc = { '784': 'ae', '682': 'sa', '634': 'qa', '512': 'om', '048': 'bh', '414': 'kw' };
const ctx = ['887', '368', '400', '364', '818', '760', '376', '275', '422', '729', '232', '231', '262', '706', '586', '004'];
const W = 900, H = 720;
const focus = { type: 'FeatureCollection', features: all.filter((f) => gcc[f.id]) };
const proj = geoMercator().fitExtent([[40, 40], [W - 40, H - 40]], focus);
const path = geoPath(proj.clipExtent([[0, 0], [W, H]])).digits(1);
const out = { w: W, h: H, countries: {}, context: [] };
for (const f of all) {
  if (gcc[f.id]) out.countries[gcc[f.id]] = { d: path(f), c: path.centroid(f).map((n) => +n.toFixed(1)) };
  else if (ctx.includes(f.id)) { const d = path(f); if (d) out.context.push(d); }
}
writeFileSync('src/content/gcc-map.json', JSON.stringify(out));
console.log(Object.keys(out.countries), JSON.stringify(out).length);
