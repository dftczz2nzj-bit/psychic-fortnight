// Génère js/data/land.js : contours de terres (Natural Earth 10m) découpés sur la zone de jeu.
// Usage : node tools/build_land.mjs <chemin vers land-10m.json> <sortie.js>
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/');
const topo = require('topojson-client');

const [,, input, output] = process.argv;
const BBOX = { lonMin: 58, lonMax: 98, latMin: 4, latMax: 42 };
const topology = JSON.parse(fs.readFileSync(input, 'utf8'));
const land = topo.feature(topology, topology.objects.land);

function clip(ring, inside, intersect) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const ia = inside(a), ib = inside(b);
    if (ia && ib) out.push(b);
    else if (ia && !ib) out.push(intersect(a, b));
    else if (!ia && ib) { out.push(intersect(a, b)); out.push(b); }
  }
  return out;
}
function clipBox(ring) {
  const { lonMin, lonMax, latMin, latMax } = BBOX;
  const edges = [
    [p => p[0] >= lonMin, (a, b) => { const t = (lonMin - a[0]) / (b[0] - a[0]); return [lonMin, a[1] + t * (b[1] - a[1])]; }],
    [p => p[0] <= lonMax, (a, b) => { const t = (lonMax - a[0]) / (b[0] - a[0]); return [lonMax, a[1] + t * (b[1] - a[1])]; }],
    [p => p[1] >= latMin, (a, b) => { const t = (latMin - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), latMin]; }],
    [p => p[1] <= latMax, (a, b) => { const t = (latMax - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), latMax]; }],
  ];
  let r = ring;
  for (const [inside, inter] of edges) { if (!r.length) break; r = clip(r, inside, inter); }
  return r;
}
function dp(points, tol) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let maxD = 0, idx = -1;
    const [x1, y1] = points[s], [x2, y2] = points[e];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1e-9;
    for (let i = s + 1; i < e; i++) {
      const d = Math.abs(dy * points[i][0] - dx * points[i][1] + x2 * y1 - y2 * x1) / len;
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
  }
  return points.filter((_, i) => keep[i]);
}
const rings = [];
const polys = land.features ? land.features.flatMap(f => f.geometry.coordinates) : (land.geometry.type === 'MultiPolygon' ? land.geometry.coordinates : [land.geometry.coordinates]);
for (const poly of polys) {
  for (const ring of poly) {
    const c = clipBox(ring.slice(0, -1));
    if (c.length < 3) continue;
    const s = dp(c, 0.025).map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
    if (s.length >= 4) rings.push(s);
  }
}
const total = rings.reduce((n, r) => n + r.length, 0);
fs.writeFileSync(output, `// Généré par tools/build_land.mjs (Natural Earth, domaine public)\nexport const BBOX = ${JSON.stringify(BBOX)};\nexport const LAND_RINGS = ${JSON.stringify(rings)};\n`);
console.log('anneaux:', rings.length, 'points:', total);
