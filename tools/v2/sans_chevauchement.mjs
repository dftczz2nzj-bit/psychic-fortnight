// Contrôle (et supprime) les chevauchements entre tous les sprites du fond, au pixel visible : scènes placées, décors de route, animaux, relief, forêts, petits décors de mer.
// Usage : python3 tools/v2/masques.py ; node tools/v2/sans_chevauchement.mjs mesure|corrige
import fs from 'fs';
import { calqueOps } from '../../js/calques.js';
import { DEV_SWAP } from '../../js/data/placement2.js';
import { PLACED } from '../../js/data/placed.js';
const M = JSON.parse(fs.readFileSync('/tmp/ov/meta.json')), B = fs.readFileSync('/tmp/ov/masks.bin'), LAND = fs.readFileSync('/tmp/ov/land.bin'), { G, nx, ny, idx } = M;
const base = JSON.parse(fs.readFileSync('assets/v2/base_ops.json')), cal = JSON.parse(fs.readFileSync('assets/v2/calque_items.json')), fix = process.argv[2] === 'corrige';
const occ = new Int32Array(nx * ny); let miss = new Set();
/** cases couvertes par un dessin ; clip : 1 terre, 2 mer, 0 tout */
function cells(f, x, y, w, a, flip, clip, out) {
  const m = idx[f]; if (!m) { miss.add(f); return; } const [o, mw, mh, ar] = m, h = w * ar, x0 = (x - w / 2) * G, y0 = (y - h * a) * G, W = w * G, H = h * G;
  for (let j = Math.max(0, Math.floor(y0)); j < Math.min(ny, y0 + H); j++) { const v = Math.floor((j + 0.5 - y0) / H * mh); if (v < 0 || v >= mh) continue;
    for (let i = Math.max(0, Math.floor(x0)); i < Math.min(nx, x0 + W); i++) { let u = Math.floor((i + 0.5 - x0) / W * mw); if (u < 0 || u >= mw) continue; if (flip) u = mw - 1 - u; if (!B[o + v * mw + u]) continue; const k = j * nx + i; if (clip && (LAND[k] ? 1 : 2) !== clip) continue; out.push(k); } }
}
const uniq = (L) => { L.sort((a, b) => a - b); return L.filter((v, i) => !i || v !== L[i - 1]); };
const VAR = [0, -0.8, 0.8];
function calCells(q) {   // union des douze mois : un sprite d'hiver ne doit pas non plus en toucher un autre
  const seen = new Set(), out = [];
  for (let m = 0; m < 12; m++) for (const sh of q.reg === 'Japon' && [2, 3, 9, 10].includes(m) ? VAR : [0]) for (const o of calqueOps([q], m, { shift: sh, dT: sh * 2.5 }).ops) {
    const f = o.base ? q.f : o.f.endsWith('.webp') ? o.f.slice(0, -5) : 'd_' + o.f, k = [f, o.x, o.y, o.flip].join(); if (seen.has(k)) continue; seen.add(k); cells(f, o.x, o.y, o.w, o.a, o.flip, 1, out); }
  return uniq(out);
}
const TREE = /foret|cedres|pin|bambou|erable|cerisier|bouleau/;
const T = [];   // tous les dessins : { t: type, prio, get(dx,dy,z) -> cases, src }
PLACED.forEach((q, i) => { const [k, x, y, w, mois, nv, ph] = q, fs = mois ? [...Array(nv).keys()].map((n) => (n ? `${k}_${n + 1}` : k)).concat(ph || []) : [k]; T.push({ t: 'scène', p: 0, s: w, q, get: (dx, dy, z) => { const o = []; for (const f of fs) cells(f, x + dx, y + dy, w * z, 0.88, false, 0, o); return uniq(o); } }); });
const dev = JSON.parse(fs.readFileSync('assets/v2/dev_place.json'));
dev.forEach((q) => { const [k, vi, x, y, w, an, pi] = q, ph = DEV_SWAP[k], fs2 = [vi <= 0 ? `d_${k}` : `d_${k}_${vi + 1}`, ...(ph ? [pi > 0 ? `d_${ph}_${pi + 1}` : `d_${ph}`] : [])].map((f) => (idx[f] ? f : f + '_1')).filter((f) => idx[f]); T.push({ t: 'ancienne scène', p: 0.5, s: w, q, dev: true, get: (dx, dy, z) => { const o = []; for (const f of fs2) cells(f, x + dx, y + dy, w * z, an, false, 0, o); return uniq(o); } }); });
for (const [n, x, y, w] of M.side) T.push({ t: 'route', p: 1, s: w, q: [n], side: `${n}|${x.toFixed(2)}|${y.toFixed(2)}`, fixe: true, get: () => { const o = []; cells('route:' + n, x, y, w, 0.9, false, 0, o); return uniq(o); } });
for (const s of ['sea', 'land']) base[s].forEach((q) => { const [f, x, y, w, a] = q; T.push({ t: s === 'sea' ? 'mer' : 'animal', p: 2, s: w, q, get: (dx, dy, z) => { const o = []; cells(base.f[f], x + dx, y + dy, w * z, a, false, s === 'sea' ? 2 : 1, o); return uniq(o); } }); });
cal.forEach((q) => T.push({ t: /chaine|mont|volcan|colline/.test(q.k) ? 'relief' : 'forêt', p: /chaine|mont|volcan/.test(q.k) ? 1.2 : TREE.test(q.k) ? 1.4 : 3, s: q.w, q, cal: true, get: (dx, dy, z) => calCells(dx || dy || z !== 1 ? { ...q, x: q.x + dx, y: q.y + dy, w: q.w * z } : q) }));
T.sort((a, b) => a.p - b.p || b.s - a.s);
const seaScene = (cs) => { let n = 0; for (const k of cs) n += LAND[k]; return n; };
if (!fix) {
  const R = {}, sideBad = []; let tot = 0;
  T.forEach((d, n) => { const cs = d.get(0, 0, 1), hit = new Map(); for (const k of cs) { if (occ[k]) hit.set(occ[k] - 1, (hit.get(occ[k] - 1) || 0) + 1); else occ[k] = n + 1; } const e = R[d.t] ||= { n: 0, touchent: 0, avec: {} }; e.n++; let h = 0; for (const [o, c] of hit) if (c > 3) { h = 1; e.avec[T[o].t] = (e.avec[T[o].t] || 0) + 1; } e.touchent += h; tot += h; if (h && d.fixe) sideBad.push(d.side); });
  if (process.argv[3]) console.log('ROUTE ' + JSON.stringify(sideBad));
  console.log(JSON.stringify(R, null, 0), 'total', tot, '/', T.length, 'images absentes', miss.size, [...miss].slice(0, 5)); process.exit(0);
}
const free = (cs) => { for (const k of cs) if (occ[k]) return false; return true; };
const spots = []; for (let r = 0.15; r <= 2.6; r *= 1.35) { const n = Math.max(6, Math.round(r * 9)); for (let a = 0; a < n; a++) spots.push([Math.cos(a * 6.283 / n + r) * r, Math.sin(a * 6.283 / n + r) * r * 0.85]); }
const st = {}; const t0 = Date.now();
T.forEach((d, n) => {
  const e = st[d.t] ||= { gardé: 0, déplacé: 0, réduit: 0, retiré: 0 }; let cs = d.get(0, 0, 1), dx = 0, dy = 0, z = 1; const full = cs.length;
  if (!full) { e.gardé++; d.ok = true; return; }
  if (!d.fixe && !free(cs)) {
    let ok = false; const near = d.p === 0 ? spots : spots.filter(([a, b]) => Math.hypot(a, b) < (d.p === 2 || d.p === 1.2 ? 2.6 : 1.7)), land0 = seaScene(cs) / full;
    for (const zz of d.p === 0 ? [1, 0.85, 0.7, 0.55] : d.p === 1.2 ? [1, 0.85, 0.7, 0.55, 0.42, 0.32] : [1, 0.8, 0.62, 0.48]) { for (const [a, b] of [[0, 0], ...near]) { const c2 = d.get(a, b, zz); if (c2.length < full * zz * zz * 0.75 || !free(c2)) continue; if (d.p === 0 && Math.abs(seaScene(c2) / c2.length - land0) > 0.15) continue; cs = c2; dx = a; dy = b; z = zz; ok = true; break; } if (ok) break; }
    if (!ok) { e.retiré++; if (d.p === 0) console.log('scène sans place', d.q[0]); return; }
    e[z < 1 ? 'réduit' : 'déplacé']++;
  } else e.gardé++;
  d.ok = true; d.mv = [dx, dy, z]; for (const k of cs) occ[k] = n + 1;
});
const r3 = (v) => +v.toFixed(3);
for (const d of T) if (d.ok && d.mv && !d.fixe) { const [dx, dy, z] = d.mv; if (!dx && !dy && z === 1) continue; if (d.dev) { d.q[2] = r3(d.q[2] + dx); d.q[3] = r3(d.q[3] + dy); d.q[4] = r3(d.q[4] * z); } else if (d.cal) { d.q.x += dx; d.q.y += dy; d.q.w *= z; } else { d.q[1] = r3(d.q[1] + dx); d.q[2] = r3(d.q[2] + dy); d.q[3] = r3(d.q[3] * z); } }
const keep = new Set(T.filter((d) => d.ok).map((d) => d.q)), byY = (a, b) => a[2] - b[2];
base.sea = base.sea.filter((q) => keep.has(q)).sort(byY); base.land = base.land.filter((q) => keep.has(q)).sort(byY);
fs.writeFileSync('assets/v2/base_ops.json', JSON.stringify(base)); fs.writeFileSync('assets/v2/dev_place.json', JSON.stringify(dev.filter((q) => keep.has(q)))); const c2 = cal.filter((q) => keep.has(q)); fs.writeFileSync('assets/v2/calque_items.json', JSON.stringify(c2)); fs.writeFileSync('tools/v2/jp_items.json', JSON.stringify(c2));
const old = fs.readFileSync('js/data/placed.js', 'utf8').split('\n'); fs.writeFileSync('js/data/placed.js', old.slice(0, 2).join('\n') + '\nexport const PLACED = ' + JSON.stringify(PLACED.filter((q) => keep.has(q)).sort((a, b) => a[2] - b[2])) + ';\n');
let cov = 0, lt = 0; for (let k = 0; k < occ.length; k++) if (LAND[k]) { lt++; if (occ[k]) cov++; }
console.log(JSON.stringify(st), 'terre couverte', (100 * cov / lt).toFixed(1) + ' %', Math.round((Date.now() - t0) / 1000) + ' s');
