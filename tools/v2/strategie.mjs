// Valeur stratégique de chaque lieu (0 à 9) : part des trajets terrestres du monde qui y passent, renforcée si le détour est long.
// Usage : node tools/v2/strategie.mjs  -> js/data/strategie.js
import { Game } from '../../js/game.js';
import { Heap } from '../../js/engine/campaign.js';
import { writeFileSync } from 'fs';
const g = new Game({ era: 3, player: 'mu', seed: 1 }), S = g.sites, n = S.length, C = new Float64Array(n);
for (let s = 0; s < n; s++) {
  if (S[s].kind === 'pont' || S[s].kind === 'mer') continue;
  const D = new Float64Array(n).fill(Infinity), P = new Int32Array(n).fill(-1), H = new Heap(), O = []; D[s] = 0; H.push(0, s);
  while (H.size) { const [d, u] = H.pop(); if (d > D[u]) continue; O.push(u); if (d > 1500) continue; for (const e of g.adj[u]) { if (e.kind !== 'land') continue; const v = d + g.edgeKm(u, e.to, e); if (v < D[e.to]) { D[e.to] = v; P[e.to] = u; H.push(v, e.to); } } }
  const W = new Float64Array(n); for (const u of O) W[u] = u === s ? 0 : 5 - Math.min(4, S[u].tier);
  for (let k = O.length - 1; k > 0; k--) { const u = O[k]; if (P[u] >= 0 && P[u] !== s) { C[P[u]] += W[u]; W[P[u]] += W[u]; } }
}
const L = [...C.keys()].filter((i) => S[i].kind !== 'mer'), out = {}, r = [...L].sort((a, b) => C[a] - C[b]);
// rang local : comparé aux lieux à moins de 10 unités (~1 100 km), pour que chaque région ait ses verrous
for (const i of L) { let lo = 0, t = 0; for (const k of L) if (Math.hypot(S[k].x - S[i].x, S[k].y - S[i].y) < 10) { t++; if (C[k] < C[i]) lo++; } const q = lo / Math.max(8, t); const v = q > 0.97 ? 9 : q > 0.93 ? 8 : q > 0.88 ? 7 : q > 0.82 ? 6 : q > 0.74 ? 5 : q > 0.65 ? 4 : 0; if (v) out[S[i].id] = v; }
writeFileSync('js/data/strategie.js', '// Généré par tools/v2/strategie.mjs : points de passage stratégiques (4 à 9), id -> valeur.\nexport const STRATEGIE = ' + JSON.stringify(out) + ';\n');
console.log(Object.keys(out).length, 'points ;', L.filter((i) => out[S[i].id] === 9).map((i) => S[i].name).join(', '));
