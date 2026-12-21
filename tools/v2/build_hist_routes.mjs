// Calcule, pour chaque route historique, la suite de tronçons terrestres (plus court chemin entre étapes) -> js/data/routes_hist.js
import { SITES, ROADS } from '../../js/data/sites.js';
import fs from 'fs';
const H = [
  ['soie', 'Route de la soie', ['Chang\'an', 'Lanzhou', 'Dunhuang', 'Turfan', 'Kachgar', 'Samarcande', 'Boukhara', 'Merv', 'Nichapour', 'Hamadan', 'Mossoul', 'Alep', 'Antioche']],
  ['gtr', 'Grand Trunk Road (route de Kim)', ['Kaboul', 'Peshawar', 'Lahore', 'Delhi', 'Agra', 'Bénarès', 'Patna', 'Dacca']],
  ['royale', 'Voie royale d\'Orient', ['Smyrne', 'Konya', 'Mossoul', 'Ctésiphon', 'Hamadan', 'Ispahan']],
  ['encens', 'Route de l\'encens', ['Sanaa', 'La Mecque', 'Médine', 'Pétra', 'Gaza']],
  ['romaine', 'Voie romaine', ['Alexandrie', 'Gaza', 'Damas', 'Alep', 'Antioche', 'Konya', 'Smyrne', 'Constantinople']],
  ['tokaido', 'Tōkaidō', ['Edo', 'Kamakura', 'Kyoto', 'Ōsaka']],
  ['the', 'Route du thé et des chevaux', ['Lijiang', 'Dali', 'Lhassa']],
  ['karakoram', 'Route du Karakoram', ['Srinagar', 'Leh', 'Yarkand', 'Kachgar']],
  ['canal', 'Chaussée impériale du Grand Canal', ['Pékin', 'Kaifeng', 'Nankin', 'Hangzhou']],
];
const id = new Map(SITES.map((s, i) => [s.name, i]));
const adj = SITES.map(() => []);
ROADS.forEach(([a, b, k, l], i) => { if (k === 'land') { adj[a].push([b, l, i]); adj[b].push([a, l, i]); } });
function path(a, b) {
  const d = new Map([[a, 0]]), prev = new Map(), todo = [[0, a]], done = new Set();
  while (todo.length) {
    todo.sort((x, y) => x[0] - y[0]); const [dd, u] = todo.shift(); if (done.has(u)) continue; done.add(u); if (u === b) break;
    for (const [v, l, ri] of adj[u]) { const nd = dd + l; if (nd < (d.get(v) ?? 1e9)) { d.set(v, nd); prev.set(v, [u, ri]); todo.push([nd, v]); } }
  }
  if (!prev.has(b)) return null;
  const out = []; for (let c = b; c !== a;) { const [p, ri] = prev.get(c); out.push(ri); c = p; } return out.reverse();
}
const res = []; let report = '';
for (const [key, nom, wp] of H) {
  const ok = wp.filter((w) => id.has(w)), miss = wp.filter((w) => !id.has(w));
  const roads = new Set();
  for (let i = 0; i + 1 < ok.length; i++) { const p = path(id.get(ok[i]), id.get(ok[i + 1])); if (!p) { miss.push(`${ok[i]}→${ok[i + 1]}`); continue; } p.forEach((r) => roads.add(r)); }
  res.push({ id: key, nom, etapes: ok, routes: [...roads].sort((a, b) => a - b) });
  report += `${key}: ${roads.size} tronçons, étapes ${ok.length}/${wp.length}${miss.length ? ' manque ' + miss.join(',') : ''}\n`;
}
fs.writeFileSync('js/data/routes_hist.js', '// Généré par tools/v2/build_hist_routes.mjs — indices dans ROADS (js/data/sites.js).\nexport const ROUTES_HIST = ' + JSON.stringify(res) + ';\n');
console.log(report);
