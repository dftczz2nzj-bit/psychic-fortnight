// Compose la carte dans l'ordre voulu : 1. reliefs et forêts (ils se chevauchent, version de chaque mois), 2. grands animaux dans les espaces libres,
// 3. scènes de vie dans leur province, 4. décors de saison (un même emplacement change de dessin selon le mois), 5. mer.
// Seuls reliefs et végétation peuvent se toucher. Avant : python3 tools/v2/masques.py ; python3 tools/v2/couche1.py (serveur 8767). Usage : node tools/v2/compose.mjs
import fs from 'fs';
import { calqueOps } from '../../js/calques.js';
import { FAUNE, SIZE, ALIAS } from '../../js/data/faune_regions.js';
import { LAND_X } from '../../js/data/placement2.js';
import { SAISONS_PLAN } from '../../js/data/saisons_plan.js';
import { REGION_LABELS } from '../../js/data/labels.js';
import { RIVERS } from '../../js/data/relief.js';
import { BORDS } from '../../js/data/bords.js';
import { regionAt } from '../../js/climat.js';
import { project, unproject, mulberry32 } from '../../js/geo.js';
import { Game } from '../../js/game.js';
const J = (f) => JSON.parse(fs.readFileSync(f)), M = J('/tmp/ov/meta.json'), B = fs.readFileSync('/tmp/ov/masks.bin'), L48 = fs.readFileSync('/tmp/ov/land.bin'), C1 = J('/tmp/ov/couche1.json'), items = J('tools/placed_items.json'), { idx } = M;
const G = 24, nx = M.nx >> 1, ny = M.ny >> 1, N = nx * ny, rnd = mulberry32(20261226);
const LAND = new Uint8Array(N); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) LAND[j * nx + i] = L48[2 * j * M.nx + 2 * i];
const cells = (f, x, y, w, a, flip, clip, out) => {
  const m = idx[f]; if (!m) return; const [o, mw, mh, ar] = m, h = w * ar, x0 = (x - w / 2) * G, y0 = (y - h * a) * G, W = w * G, H = h * G;
  for (let j = Math.max(0, Math.floor(y0)); j < Math.min(ny, y0 + H); j++) { const v = Math.floor((j + 0.5 - y0) / H * mh); if (v < 0 || v >= mh) continue;
    for (let i = Math.max(0, Math.floor(x0)); i < Math.min(nx, x0 + W); i++) { let u = Math.floor((i + 0.5 - x0) / W * mw); if (u < 0 || u >= mw) continue; if (flip) u = mw - 1 - u; if (!B[o + v * mw + u]) continue; const k = j * nx + i; if (clip && (LAND[k] ? 1 : 2) !== clip) continue; out.push(k); } }
};
const uniq = (L) => { L.sort((a, b) => a - b); return L.filter((v, i) => !i || v !== L[i - 1]); };
const YC = [0, -0.8, 0.8];
const calCells = (q) => { const seen = new Set(), out = []; for (let m = 0; m < 12; m += 1) for (const sh of q.reg === 'Japon' && [2, 3, 9, 10].includes(m) ? YC : [0]) for (const o of calqueOps([q], m, { shift: sh, dT: sh * 2.5 }).ops) { const f = o.base ? q.f : o.f.endsWith('.webp') ? o.f.slice(0, -5) : 'd_' + o.f, k = [f, o.x, o.y].join(); if (seen.has(k)) continue; seen.add(k); cells(f, o.x, o.y, o.w, o.a, o.flip, 1, out); } return uniq(out); };
// ---------- 1. reliefs et forêts ----------
// massifs que le relief d'origine rendait mal : tracé (lat, lon), dessins, largeur, écart latéral
const CHAINES = [[[[20.5, 73.7], [17, 73.9], [14, 74.9], [11.5, 76.4], [9, 77.2]], ['chaine_forestiere', 'colline_tropicale'], 1.0, 0.35], [[[13.3, 79], [16, 79.2], [18.6, 83.2]], ['colline_tropicale', 'mont_rond'], 0.8, 0.5], [[[22.3, 74.5], [23, 78], [23.8, 81.5]], ['colline', 'mont_rond'], 0.8, 0.4], [[[24.5, 72.7], [26.3, 74.4], [27.8, 76]], ['colline_aride', 'mont_rond'], 0.75, 0.3],
  [[[40.6, 141], [38.6, 140.5], [36.9, 139]], ['chaine_forestiere', 'mont_rond'], 0.95, 0.3], [[[36.8, 137.9], [35.4, 137.8], [35.1, 136.2]], ['chaine_forestiere', 'chaine_volcanique'], 1.15, 0.35], [[[35.2, 134.6], [34.7, 132.4]], ['colline_tempere', 'chaine_forestiere'], 0.8, 0.2], [[[33.7, 134.1], [33.6, 132.8]], ['chaine_forestiere'], 0.8, 0.1], [[[33, 131.1], [31.8, 130.9]], ['volcan', 'chaine_forestiere'], 0.8, 0.15], [[[44, 142.9], [42.7, 142.8]], ['chaine_forestiere', 'mont_rond'], 1.0, 0.4],
  [[[41, 127.5], [38.8, 127.4], [37, 128.7], [35.6, 128.9]], ['chaine_forestiere', 'colline_tempere'], 0.95, 0.35], [[[4.8, 96.5], [1.5, 99.3], [-1.5, 101.2], [-4.6, 103.8]], ['chaine_forestiere', 'volcan'], 1.0, 0.3], [[[-6.8, 106.8], [-7.3, 109.5], [-7.9, 112.6], [-8.1, 114.2]], ['volcan', 'chaine_volcanique', 'colline_rizieres'], 0.8, 0.12], [[[5.6, 116.4], [3, 115], [0.8, 113.4], [-0.6, 111.6]], ['chaine_forestiere', 'colline_tropicale'], 1.15, 0.5],
  [[[17.6, 121], [15.8, 120.8]], ['chaine_forestiere', 'colline_rizieres'], 0.9, 0.3], [[[8.6, 125.2], [6.8, 125]], ['chaine_forestiere', 'volcan'], 0.8, 0.3], [[[-1.2, 119.8], [-3.4, 119.8]], ['chaine_forestiere'], 0.8, 0.25], [[[-3.6, 136.5], [-5, 141], [-6.4, 145]], ['chaine_forestiere', 'mont_neige'], 1.3, 0.45], [[[6.2, 101.6], [4, 102]], ['chaine_forestiere', 'chaine_karst'], 0.85, 0.2], [[[24.4, 121.3], [22.9, 120.8]], ['chaine_forestiere'], 0.8, 0.1], [[[7.3, 80.7], [6.7, 80.8]], ['chaine_forestiere', 'colline_tropicale'], 0.7, 0.15],
  [[[18.8, 104.4], [16.3, 107], [12.8, 108.5]], ['chaine_forestiere', 'chaine_karst'], 0.95, 0.35], [[[19, 98.6], [15.5, 98.6], [12.5, 99.2]], ['chaine_forestiere', 'colline_tropicale'], 0.95, 0.35], [[[21, 93.6], [18, 94.6]], ['chaine_forestiere'], 0.9, 0.3], [[[43.4, 41], [42.6, 44.5], [41.5, 47.5]], ['chaine_himalaya', 'chaine_forestiere'], 1.3, 0.35], [[[35.6, 46.4], [32.6, 49.6], [29.4, 52.6]], ['chaine_aride', 'mont_rond'], 1.15, 0.6], [[[36.7, 49.8], [36.1, 53.5]], ['chaine_aride', 'mont_neige'], 1.15, 0.25]];
// part de forêt visée dans les provinces boisées, et leurs essences
const TROP = ['jungle', 'foret_feuillus', 'colline_tropicale', 'jungle'], BOIS = { 'Japon': [0.62, ['foret_feuillus', 'cedres', 'foret_feuillus', 'cerisier', 'erable', 'bambous', 'foret_coniferes']], 'Corée': [0.55, ['foret_feuillus', 'foret_coniferes', 'erable', 'colline_tempere']], 'Formose': [0.7, ['foret_feuillus', 'bambous', 'cedres']], 'Malabar': [0.7, TROP], 'Ceylan': [0.6, TROP], 'Malaisie': [0.75, TROP], 'Sumatra': [0.72, TROP], 'Java': [0.55, ['colline_rizieres', 'jungle', 'foret_feuillus']], 'Bornéo': [0.75, TROP], 'Célèbes': [0.7, TROP], 'Philippines': [0.65, TROP], 'Nouvelle-Guinée': [0.75, TROP], 'Birmanie': [0.6, TROP], 'Siam': [0.5, ['foret_feuillus', 'jungle', 'bambous']], 'Cambodge': [0.55, TROP], 'Annam': [0.6, TROP], 'Tonkin': [0.6, TROP], 'Assam': [0.65, TROP], 'Orissa': [0.5, ['foret_feuillus', 'jungle']], 'Carnatic': [0.32, ['foret_feuillus', 'palmiers']], 'Deccan': [0.28, ['foret_feuillus', 'colline']], 'Malwa': [0.35, ['foret_feuillus', 'colline']], 'Bengale': [0.45, ['mangrove', 'bambous', 'foret_feuillus']], 'Hindoustan': [0.25, ['foret_feuillus', 'manguier']], 'Côte swahilie': [0.45, ['foret_feuillus', 'baobab', 'jungle']], 'Chine du Nord': [0.42, ['foret_feuillus', 'colline_tempere', 'foret_coniferes']], 'Caucase': [0.6, ['foret_feuillus', 'foret_coniferes']], 'Anatolie': [0.4, ['foret_coniferes', 'colline_mediterraneenne', 'cedres']] };
const HARDK = /^(chaine_|volcan|mont_neige|mont_rocs)/, hard = new Uint8Array(N), soft = new Uint16Array(N), layer = [];
// dessins coupés au carré ou à moitié effacés : remplacés par une autre version ; images au fond rose raté : jamais posées
const MIEUX = { d_chaine_forestiere_3: 'd_chaine_forestiere_2', d_colline_boreale_4: 'd_colline_boreale_2', d_colline_mediterraneenne_4: 'd_colline_mediterraneenne' };
const RATE = new Set(['d_h_cafe_arabe', 'd_dv_malaisie_bain_riviere', 'd_dv_malaisie_bain_riviere_2', 'd_dvp_malaisie_bain_riviere', 'd_s_cueillette_the_vietnamien']), VI = new Map(C1.cal.map((q) => [q.f, q.vi]));
for (const q of C1.cal) if (MIEUX[q.f] && VI.has(MIEUX[q.f])) { q.f = MIEUX[q.f]; q.vi = VI.get(q.f); }
for (const f in MIEUX) delete idx[f]; for (const f of RATE) delete idx[f];
// pas de cèdres ni de sapins sous les tropiques ou dans les déserts chauds
const CHAUD = new Set('Égypte Nubie Soudan Abyssinie Somalie Hedjaz Arabie Yémen Oman Rajputana Gujarat Sindh Malwa Deccan Carnatic Bengale Hindoustan Orissa Malabar Ceylan Siam Cambodge Annam Tonkin Birmanie Malaisie Sumatra Java Bornéo Célèbes Philippines Assam Baloutchistan Mésopotamie'.split(' ').concat('Côte swahilie', 'Nouvelle-Guinée'));
C1.cal = C1.cal.filter((q) => !(CHAUD.has(q.reg) && /^(cedres|foret_coniferes|colline_boreale|bouleau)$/.test(q.k)));
for (const q of C1.cal) layer.push({ q, cal: true, hard: HARDK.test(q.k) && q.w > (q.k.startsWith('mont') ? 1.15 : 0.9), c: calCells(q) });
for (const o of C1.base.land) { const c = []; cells(C1.base.f[o[0]], o[1], o[2], o[3], o[4], false, 1, c); layer.push({ q: o, c }); }
const variant = (k, n) => { const L = Object.keys(idx).filter((f) => new RegExp(`^d_${k}(_\\d+)?$`).test(f)), g = L.filter((f) => !BORDS[f]); let A = g.length ? g : L; if (CALK.has(k)) { const V = A.filter((f) => VI.has(f)); if (V.length) A = V; } return A[n % A.length]; };
const CALK = new Set(C1.cal.map((q) => q.k)); let nadd = 0;
/** Ajoute un relief ou une forêt : dans les calques du mois si le dessin change avec les saisons, sinon dans le fond. */
const add1 = (k, x, y, w) => { const f = variant(k, nadd++); if (!f || !LAND[Math.floor(y * G) * nx + Math.floor(x * G)]) return null; let e;
  if (CALK.has(k)) { const [la, lo] = unproject(x, y), q = { f, k, x, y, w, a: 0.9, vi: VI.get(f) ?? 0, reg: regionAt(la, lo) }; e = { q, cal: true, hard: HARDK.test(k) && w > 0.75, c: calCells(q) }; }
  else { let i = C1.base.f.indexOf(f); if (i < 0) { i = C1.base.f.length; C1.base.f.push(f); C1.base.ar.push(+idx[f][3].toFixed(4)); } const c = []; cells(f, x, y, w, 0.92, false, 1, c); e = { q: [i, x, y, w, 0.92], c }; }
  layer.push(e); return e; };
for (const [ll, ks, w, sp] of CHAINES) { const P = ll.map(([a, b]) => project(a, b)); let n = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), m = Math.max(1, Math.round(d / (w * 0.42))); for (let t = 0; t < m; t++) for (const side of sp > 0.3 ? [-1, 1] : [0]) { const u = (t + rnd() * 0.6) / m, W = w * (0.75 + rnd() * 0.6); add1(ks[(n++) % ks.length], P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u + (side * 0.6 + rnd() - 0.5) * sp, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u + (side * 0.4 + rnd() - 0.5) * sp * 0.8, W); } } }
for (const e of layer) for (const k of e.c) if (e.hard) hard[k] = 1; else soft[k]++;
// ---------- terrain ----------
const REG = REGION_LABELS.filter((l) => l[3] === 'land').map((l) => l[0]), pool = {}, river = new Uint8Array(N), site = new Uint8Array(N);
const disc = (A, x, y, r) => { for (let j = Math.max(0, Math.floor((y - r) * G)); j <= Math.min(ny - 1, (y + r) * G); j++) for (let i = Math.max(0, Math.floor((x - r) * G)); i <= Math.min(nx - 1, (x + r) * G); i++) if (Math.hypot((i + 0.5) / G - x, (j + 0.5) / G - y) <= r) A[j * nx + i] = 1; };
for (const r of RIVERS) { const P = r.pts.map(([a, b]) => project(a, b)); for (let i = 1; i < P.length; i++) { const n = Math.ceil(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 0.05); for (let t = 0; t <= n; t++) disc(river, P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t / n, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t / n, 0.06); } }
const game = new Game({ era: 3, player: 'gb', seed: 1 }); for (const s of game.sites) if (s.kind === 'ville') disc(site, s.x, s.y - 0.1, s.tier === 1 ? 0.45 : s.tier === 2 ? 0.32 : 0.2);
const CS = 0.25; for (let y = CS / 2; y < M.H; y += CS) for (let x = CS / 2; x < M.W; x += CS) { if (!LAND[Math.floor(y * G) * nx + Math.floor(x * G)]) continue; const [la, lo] = unproject(x, y), r = regionAt(la, lo); (pool[r] ||= []).push([x, y]); }
const area = (r) => (pool[r] || []).length * CS * CS;
const couv = (r) => { let n = 0; for (const [x, y] of pool[r]) { const k = Math.floor(y * G) * nx + Math.floor(x * G); if (hard[k] || soft[k]) n++; } return n / pool[r].length; };
for (const [r, [but, ks]] of Object.entries(BOIS)) { if (!pool[r]) continue; let n = 0; for (let g = 0; g < 1500 && (g % 12 || couv(r) < but); g++) {   // par massifs : on s'étend autour d'un arbre déjà posé
    const p = pool[r][Math.floor(rnd() * pool[r].length)], m = 3 + Math.floor(rnd() * 5); for (let i = 0; i < m; i++) { const e = add1(ks[(n + (i % 2)) % ks.length], p[0] + (rnd() - 0.5) * 1.6, p[1] + (rnd() - 0.5) * 1.1, 0.5 + rnd() * 0.75); if (e) for (const k of e.c) soft[k]++; } n++; } }
// ---------- pose ----------
const occ = new Uint8Array(N), stat = {}, manque = [];
const mark = (cs) => { for (const k of cs) { occ[k] = 1; for (const d of [1, -1, nx, -nx]) if (k + d >= 0 && k + d < N) occ[k + d] = 1; } };   // une case de marge
const boxC = (x, y, w, h, out) => { for (let j = Math.floor((y - h * 0.88) * G); j < (y + h * 0.12) * G; j++) for (let i = Math.floor((x - w / 2) * G); i < (x + w / 2) * G; i++) { if (j < 0 || i < 0 || j >= ny || i >= nx) { out.push(-1); continue; } out.push(j * nx + i); } };
/** Cherche dans les provinces données l'endroit le plus dégagé. Rend [x, y, w] ou null. */
function place(kind, regs, w, shape, zs = [1, 0.82, 0.66, 0.52, 0.42], tries = 150) {
  let P = []; for (const r of regs) if (pool[r]) P = P.concat(pool[r]); if (!P.length) return null; const e = stat[kind] ||= { posés: 0, sans_place: 0 };
  for (let zi = 0; zi < zs.length; zi++) { const lim = [0.3, 0.45, 0.65, 0.9, 1.1][zi] ?? 1.1; let best = null;
    for (let t = 0; t < tries; t++) { const p = P[Math.floor(rnd() * P.length)], x = p[0] + (rnd() - 0.5) * CS, y = p[1] + (rnd() - 0.5) * CS + w * zs[zi] * 0.3, cs = shape(x, y, w * zs[zi]); if (!cs.length) continue;
      let s = 0, r = 0, st = 0, ok = true, sea = 0; for (const k of cs) { if (k < 0 || occ[k] || hard[k]) { ok = false; break; } if (!LAND[k]) { if (++sea > cs.length * 0.02) { ok = false; break; } continue; } if (soft[k]) s++; if (river[k]) r++; if (site[k]) st++; }
      if (!ok) continue; const c = s / cs.length + 2.5 * r / cs.length + 2 * st / cs.length; if (!best || c < best[0]) best = [c, x, y, cs]; if (c < 0.02) break; }
    if (best && best[0] <= lim) { mark(best[3]); e.posés++; return [best[1], best[2], w * zs[zi]]; } }
  e.sans_place++; return null;
}
const used = {}, files = (k) => { const re = new RegExp(`^d_${k}(_\\d+)?$`), L = Object.keys(idx).filter((f) => re.test(f)), g = L.filter((f) => !BORDS[f]); return g.length ? g : L; };
const pick = (k) => { const L = files(k); if (!L.length) return null; const f = L.sort((a, b) => (used[a] || 0) - (used[b] || 0))[0]; used[f] = (used[f] || 0) + 1; return f; };
const spr = (f) => (x, y, w) => { const o = []; cells(f, x, y, w, 0.88, false, 0, o); return o; };
const ANIM = new Set('dromadaire hyene ane flamant crocodile lion girafe autruche hippopotame elephant gnou guepard zebre babouin gazelle leopard antilope rhino onagre chameau chevre_montagne cigogne sanglier buffle_eau loup cerf ours_brun aigle cheval chameau_bactriane saiga argali leopard_neiges yack cheval_przewalski tigre cerf_sika grues ours singe faisan panda paon gaur cobra tapir orang_outan komodo casoar oiseau_paradis kangourou renne lynx zebu markhor pelicans grue_couronnee gorille buffle_laineux loutres paons martin_pecheur panthere_noire tigre_blanc'.split(' '));
const MARIN = /navigateur|dhow|pinisi|insulaires_pirogue|guerriers_maori|port_swahili/;
const animals = [], placed = [];
// 2. grands animaux : chaque province a les siens, les grandes provinces en reçoivent plusieurs
const ord = REG.map((r, i) => [r, i]).sort((a, b) => area(a[0]) - area(b[0])), tour = [];
for (const [r, i] of ord) { const L = (FAUNE[i] || []).filter((k) => ANIM.has(k)).map((k) => (files(k).length ? k : ALIAS[k])).filter((k, j, A) => k && files(k).length && A.indexOf(k) === j); if (!L.length) continue; const A = area(r), n = Math.max(2, Math.min(16, Math.round(A / 11))); for (let q = 0; q < n; q++) tour.push([Math.floor(q / L.length), r, L[q % L.length], Math.max(0.5, Math.min(1.15, Math.sqrt(A / 60)))]); }
tour.sort((a, b) => a[0] - b[0] || b[3] - a[3]);
for (const [q, r, k, ka] of tour) { const f = pick(k), p = place('grands animaux', [r], 3.1 * (SIZE[k] || 1) * ka * (q ? 0.62 : 0.9 + rnd() * 0.25), spr(f)); if (p) animals.push([f, ...p, 0.88]); else manque.push(`${k}@${r}`); }
// 3. scènes de vie : DEV (province et mois fixés), scènes propres à la province, peuples
const old = new Function(fs.readFileSync('/tmp/ov/placed_dev.js', 'utf8').replace('export const PLACED =', 'return'))();
const REGDEV = Object.fromEntries(items.filter((i) => i.cat === 'DEV').map((i) => [i.f, i.reg]));
for (const [k, , , , mo, nv, ph] of old) if (k.startsWith('d_dv_') && idx[k] && !RATE.has(k)) { const fsx = [...Array(nv).keys()].map((n) => (n ? `${k}_${n + 1}` : k)).concat(ph || []); const p = place('scènes DEV', REGDEV[k] || [], 1.6, (x, y, w) => { const o = []; for (const f of fsx) cells(f, x, y, w, 0.88, false, 0, o); return uniq(o); }); if (p) placed.push([k, ...p, mo, nv, ph]); else manque.push(k); }
const scen = []; REG.forEach((r, i) => { for (const k of new Set([...(FAUNE[i] || []), ...(LAND_X[i] || [])])) if (!ANIM.has(k) && !MARIN.test(k) && files(k).length) scen.push([k, r]); });
for (const [k, r] of scen) { const f = pick(k), p = place('scènes de province', [r], 1.45, spr(f)); if (p) placed.push([f, ...p, 0, 1, '']); else manque.push(`${k}@${r}`); }
for (const it of items) if (it.cat === 'peuple' && idx[it.f] && it.reg.length && !used[it.f]) { const p = place('peuples', it.reg, 1.25, spr(it.f)); if (p) { placed.push([it.f, ...p, 0, 1, '']); used[it.f] = 1; } else manque.push(it.f); }
// 4. décors de saison : un emplacement, plusieurs dessins au fil des mois
const LOIN = /Relief et neige|Mer et vents|Atmosphère/, NON = /^d_s_(fleuve_|banquise|baie_|phoques|harengs|thons|baleines|sechage_poissons|algues|crue_nappe|route_glace)/, ARB = /^d_s_(feuillus|erable|chene|bouleau|ginkgo|conifere|cedre|bambou_neige|pin_japonais_neige|kaki)/;
const KS = Object.keys(SAISONS_PLAN).filter((k) => !LOIN.test(SAISONS_PLAN[k].g) && !NON.test(k) && !ARB.test(k)); let rows = 0;
for (const r of REG) {
  const L = KS.filter((k) => SAISONS_PLAN[k].r.includes(r)); if (!L.length) continue; const cnt = {}, n = Math.max(4, Math.min(34, Math.round(area(r) / 3.2))); let fail = 0;
  for (let s = 0; s < n; s++) {
    const p = place('emplacements de saison', [r], 1.0, (x, y, w) => { const o = []; boxC(x, y, w * 0.86, w * 0.86, o); return o; }, [1, 0.8, 0.62], 90); if (!p) { if (++fail > 3) break; continue; } const by = {}; let cur = null;
    for (let m = 1; m <= 12; m++) { const ok = L.filter((k) => SAISONS_PLAN[k].m.includes(m)); if (!ok.length) { cur = null; continue; } if (!cur || !ok.includes(cur)) cur = ok.sort((a, b) => (cnt[a] || 0) - (cnt[b] || 0) || a.localeCompare(b))[0]; cnt[cur] = (cnt[cur] || 0) + 1; (by[cur] ||= []).push(m); }
    for (const k in by) { const F = SAISONS_PLAN[k].f.map((f) => f.replace('.webp', '')).filter((f) => idx[f]); if (!F.length) continue; const f = F[s % F.length], ar = idx[f][3], w = p[2] * 0.86 / Math.max(1, ar); placed.push([f, p[0], p[1], w, by[k], 1, f]); rows++; } } }
stat['dessins de saison'] = rows;
// 1 bis. la végétation laisse la place : ce qui touche un animal ou une scène rétrécit, se décale ou s'en va ; puis de petites touffes comblent les vides
const hits = (c) => { let n = 0; for (const k of c) if (occ[k] && ++n > 1) return true; return false; }, shape1 = (e, q) => { if (e.cal) return calCells(q); const o = []; cells(C1.base.f[q[0]], q[1], q[2], q[3], q[4], false, 1, o); return o; };
const mod = (e, dx, dy, z) => (e.cal ? { ...e.q, x: e.q.x + dx, y: e.q.y + dy, w: e.q.w * z } : [e.q[0], e.q[1] + dx, e.q[2] + dy, e.q[3] * z, e.q[4]]);
const veg = stat['végétation'] = { gardée: 0, ajustée: 0, retirée: 0 };
for (const e of layer) { if (e.hard || !hits(e.c)) { veg.gardée++; continue; } let ok = false; const w = e.cal ? e.q.w : e.q[3];
  for (const z of [0.8, 0.6, 0.42]) { for (let t = 0; t < 14 && !ok; t++) { const a = rnd() * 6.283, d = t ? rnd() * w * 0.9 : 0, q = mod(e, Math.cos(a) * d, Math.sin(a) * d, z), c = shape1(e, q); if (c.length && !hits(c)) { e.q = q; e.c = c; ok = true; } } if (ok) break; }
  if (ok) veg.ajustée++; else { e.out = true; veg.retirée++; } }
// ---------- 5. mer ----------
const seaOcc = new Uint8Array(N), S = C1.base.sea.map((q) => ({ q, w: q[3], f: C1.base.f[q[0]] })), devO = []; stat.mer = { grands: 0, petits: 0, retirés: 0 };
for (const d of C1.dev) S.push({ dev: d, w: d[4], f: idx[`d_${d[0]}`] ? `d_${d[0]}` : `d_${d[0]}_1`, q: [0, d[2], d[3], d[4], d[5]] });
S.sort((a, b) => b.w - a.w); const seaOut = [];
for (const s of S) { const big = s.w >= 1.3; let ok = null; const [, x, y, w, a] = s.q, inland = !big && false;
  search: for (const z of big ? [1, 0.85, 0.7, 0.55, 0.42] : [1, 0.75]) for (const R of big ? [0, 1, 2, 3, 4.5, 6, 8, 10.5, 13] : [0, 0.3, 0.6, 1]) for (let t = 0; t < (R ? (big ? 16 : 7) : 1); t++) { const an = t * 6.283 / (big ? 16 : 7) + R, X = x + Math.cos(an) * R, Y = y + Math.sin(an) * R * 0.8; if (big && (X < w * z / 2 || X > M.W - w * z / 2 || Y > M.H - w * z * 0.1)) continue; const c = []; cells(s.f, X, Y, w * z, a, false, 0, c); if (!c.length) continue; let g = 0, bad = false; for (const k of c) { if (seaOcc[k]) { bad = true; break; } if (LAND[k]) g++; } if (bad || g > c.length * 0.012) continue; ok = [X, Y, w * z, c]; break search; }
  if (!ok) { stat.mer.retirés++; continue; } stat.mer[big ? 'grands' : 'petits']++;
  for (const k of ok[3]) { seaOcc[k] = 1; for (const d of [1, -1, nx, -nx]) if (k + d >= 0 && k + d < N) seaOcc[k + d] = 1; }
  if (s.dev) devO.push([s.dev[0], s.dev[1], ok[0], ok[1], ok[2], s.dev[5], s.dev[6]]); else seaOut.push([s.q[0], ok[0], ok[1], ok[2], a]); }
// ---------- écriture ----------
const r3 = (v) => (typeof v === 'number' ? +v.toFixed(3) : v), F = C1.base.f.slice(), AR = C1.base.ar.slice(), fi = (f) => { let i = F.indexOf(f); if (i < 0) { i = F.length; F.push(f); AR.push(+idx[f][3].toFixed(4)); } return i; }, yy = (a, b) => a[2] - b[2];
const kept = layer.filter((e) => !e.out);
// herbes, dunes, jungles… rejoignent les calques du mois : elles prennent ainsi la teinte de la saison ; le fond figé ne garde que la mer et les animaux
const flore = kept.filter((e) => !e.cal).map(({ q }) => { const [la, lo] = unproject(q[1], q[2]), f = C1.base.f[q[0]]; return { f, k: '-', x: r3(q[1]), y: r3(q[2]), w: r3(q[3]), a: q[4], vi: 0, reg: regionAt(la, lo) }; });
const land = [].concat(animals.map(([f, x, y, w, a]) => [fi(f), x, y, w, a]).sort(yy));
fs.writeFileSync('assets/v2/base_ops.json', JSON.stringify({ f: F, ar: AR, sea: seaOut.sort(yy).map((q) => q.map(r3)), land: land.map((q) => q.map(r3)) }));
const cj = JSON.stringify(kept.filter((e) => e.cal).map((e) => e.q).concat(flore)); fs.writeFileSync('assets/v2/calque_items.json', cj); fs.writeFileSync('tools/v2/jp_items.json', cj);
fs.writeFileSync('assets/v2/dev_place.json', JSON.stringify(devO.map((q) => q.map(r3))));
fs.writeFileSync('js/data/placed.js', '// Scènes de vie et décors de saison (généré par tools/v2/compose.mjs)\n// [fichier ou clé, x, y, largeur, mois (0 = toujours), nb variantes, image hors DEV]\nexport const PLACED = ' + JSON.stringify(placed.sort(yy).map((q) => q.map(r3))) + ';\n');
let cv = 0, co = 0, la = 0; for (const e of kept) for (const k of e.c) if (e.hard) hard[k] = 2; const sv = new Uint8Array(N); for (const e of kept) if (!e.hard) for (const k of e.c) sv[k] = 1; for (let k = 0; k < N; k++) if (LAND[k]) { la++; if (hard[k] || sv[k]) cv++; else if (occ[k]) co++; }
let touch = 0; for (const e of kept) if (hits(e.c)) touch++;
console.log(JSON.stringify(stat, null, 1), 'lignes', placed.length, '\nterre : relief et végétation', (100 * cv / la).toFixed(0) + ' %, animaux et scènes', (100 * co / la).toFixed(0) + ' %', '| végétation ou relief touchant une scène', touch, '\nsans place', manque.length, manque.slice(0, 40).join(' '));
