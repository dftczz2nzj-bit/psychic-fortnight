// Retire les routes terrestres dont le tracé double d'autres routes : ≥70 % superposées ET même trajet possible par étapes (≤15 % plus long).
// Garde : routes historiques, au moins 2 liaisons par lieu. Usage : node tools/v2/routes_redondantes.mjs [--apply]
import { readFileSync, writeFileSync } from 'fs';
import { Game } from '../../js/game.js';
import { roadPoints } from '../../js/roadsprites.js';
import { ROUTES_HIST } from '../../js/data/routes_hist.js';
const g = new Game({ era: 3, player: 'mu', seed: 1 }), S = g.sites, hist = new Set(ROUTES_HIST.flatMap((r) => r.routes));
const deg = g.adj.map((l) => new Set(l.map((e) => e.to)).size);
const L = []; g.roads.forEach((r, i) => { if (r.kind !== 'land') return; const P = roadPoints(r, S[r.a], S[r.b]), pts = []; let len = 0; for (let k = 1; k < P.length; k++) { const [x0, y0] = P[k - 1], [x1, y1] = P[k], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 0.04)); len += d; for (let q = 0; q < n; q++) pts.push([x0 + (x1 - x0) * q / n, y0 + (y1 - y0) * q / n]); } L.push({ i, r, pts, len, on: true }); });
const C = 0.1, H = new Map(); L.forEach((o, n) => { for (const [x, y] of o.pts) { const k = Math.floor(x / C) + ',' + Math.floor(y / C); (H.get(k) || H.set(k, new Set()).get(k)).add(n); } });
const cover = (o, n) => { let c = 0; for (const [x, y] of o.pts) { let ok = false; for (let a = -1; a < 2 && !ok; a++) for (let b = -1; b < 2 && !ok; b++) for (const m of H.get((Math.floor(x / C) + a) + ',' + (Math.floor(y / C) + b)) || []) if (m !== n && L[m].on && L[m].pts.some(([u, v]) => (u - x) ** 2 + (v - y) ** 2 < 0.0025)) { ok = true; break; } c += ok; } return c / o.pts.length; };
const adj = S.map(() => []); L.forEach((o, n) => { adj[o.r.a].push([o.r.b, o.len, n]); adj[o.r.b].push([o.r.a, o.len, n]); });
const alt = (o, n) => { const d = new Map([[o.r.a, 0]]), pv = new Map(), Q = [[0, o.r.a]]; while (Q.length) { Q.sort((a, b) => a[0] - b[0]); const [c, u] = Q.shift(); if (c > d.get(u)) continue; if (u === o.r.b || c > o.len * 1.2) break; for (const [v, w, m] of adj[u]) { if (m === n || !L[m].on) continue; const e = c + w; if (e < (d.get(v) ?? 1e9)) { d.set(v, e); pv.set(v, u); Q.push([e, v]); } } } if (!d.has(o.r.b) || !pv.has(o.r.b)) return null; const via = []; for (let v = pv.get(o.r.b); v !== o.r.a; v = pv.get(v)) via.unshift(S[v].name); return { k: d.get(o.r.b) / o.len, via }; };
const rem = [], kept = [];
for (const [n, o] of [...L.entries()].sort((a, b) => b[1].len - a[1].len)) {
  if (cover(o, n) < 0.7) continue; const a = alt(o, n); if (!a || a.k > 1.15) continue;
  const nom = `${S[o.r.a].name} – ${S[o.r.b].name} (par ${a.via.join(', ')})`;
  const dbl = g.roads.some((r, i) => i !== o.i && ((r.a === o.r.a && r.b === o.r.b) || (r.a === o.r.b && r.b === o.r.a)));   // liaison maritime parallèle : le voisin reste compté
  if (hist.has(o.i) || (!dbl && Math.min(deg[o.r.a], deg[o.r.b]) <= 2)) { kept.push(nom); continue; }
  o.on = false; rem.push(o.i); if (!dbl) { deg[o.r.a]--; deg[o.r.b]--; } console.log('retirée :', nom);
}
console.log(rem.length, 'retirées ;', kept.length, 'gardées (historique ou lieu à 2 liaisons) :', kept.join(' ; '), '; degré min', Math.min(...deg));
if (process.argv.includes('--apply')) {
  const del = new Set(rem), f = 'js/data/sites.js', s = readFileSync(f, 'utf8'), i = s.indexOf('export const ROADS = ') + 21, j = s.indexOf('];', i) + 1, R = JSON.parse(s.slice(i, j)), map = new Map(); let k = 0; R.forEach((_, q) => { if (!del.has(q)) map.set(q, k++); });
  writeFileSync(f, s.slice(0, i) + JSON.stringify(R.filter((_, q) => !del.has(q))) + s.slice(j));
  const hf = 'js/data/routes_hist.js', h = readFileSync(hf, 'utf8'), a = h.indexOf('export const ROUTES_HIST = ') + 27, b = h.lastIndexOf(']') + 1, RH = JSON.parse(h.slice(a, b)); for (const r of RH) r.routes = r.routes.filter((q) => map.has(q)).map((q) => map.get(q)); writeFileSync(hf, h.slice(0, a) + JSON.stringify(RH) + h.slice(b));
  console.log('écrit :', k, 'routes');
}
