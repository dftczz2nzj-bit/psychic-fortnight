// Sprites saisonniers (test) : semés de façon stable sur la terre d'une région pour le mois choisi, dessinés en direct.
import { SAISONS_PLAN } from './data/saisons_plan.js';
import { project, mulberry32, WORLD_W, WORLD_H } from './geo.js';
import { regionAt, snowAt } from './climat.js';
import { DEV_FILES } from './data/dev_files.js';
const IMG = new Map();
function img(f, redraw) {
  let o = IMG.get(f); if (o) return o.ok ? o.im : null;
  const im = new Image(); o = { im, ok: false }; IMG.set(f, o);
  im.onload = () => { o.ok = true; redraw && redraw(); }; im.src = `assets/v2/decor/${f}?v=1`; return null;
}
const SIZE = { 'Arbres': 0.5, 'Champs et récoltes': 0.95, 'Relief et neige': 1.1, 'Glace et eau': 0.9, 'Faune migratrice': 0.42, 'Nomades et élevage': 0.55, 'Fêtes et scènes': 0.6, 'Mer et vents': 0.8, 'Atmosphère': 0.8 };
let landTest = null, landFor = null;
function onLand(path, x, y) {
  if (landFor !== path) { const c = document.createElement('canvas'); c.width = c.height = 1; landTest = c.getContext('2d'); landFor = path; }
  landTest.setTransform(100, 0, 0, 100, 0, 0);
  return landTest.isPointInPath(path, x * 100, y * 100);
}
// paliers de lisibilité : [zoom mini d'apparition, taille mini à l'écran en px, taille maxi à l'écran en px]
const TIER = { 'Relief et neige': [0, 26, 150], 'Mer et vents': [0, 26, 150], 'Glace et eau': [0, 22, 130], 'Champs et récoltes': [16, 18, 120], 'Fêtes et scènes': [24, 16, 90], 'Nomades et élevage': [24, 14, 80], 'Faune migratrice': [30, 14, 70], 'Arbres': [40, 11, 60] };
const TIER_D = [30, 14, 80];
function fit(w) { return w; }   // les sprites gardent leur taille sur la carte ; seul le zoom décide de leur apparition
function fade(s, t) { return Math.min(1, Math.max(0, (s - t[0]) / Math.max(4, t[0] * 0.35))); }
const CACHE = new Map();
// ---- arbres vivants : chaque arbre a un seuil propre, l'automne / la neige les gagnent un à un ----
const SP = [  // [poids, vert, automne, nu, neige, lat min, lat max]
  [4, 'feuillus_printemps', 'feuillus_automne', 'feuillus_nus', 'feuillus_neige', 0, 90], [2, 'chene_printemps', 'chene_automne', 'feuillus_nus', 'chene_neige', 0, 90],
  [2, 'erable_printemps', 'erable_rouge', 'feuillus_nus', 'feuillus_neige', 0, 90], [1, 'feuillus_printemps', 'ginkgo_dore', 'feuillus_nus', 'feuillus_neige', 0, 40],
  [1, 'bouleau_printemps', 'bouleau_dore', 'bouleau_nu', 'bouleau_neige', 36, 90], [1, 'feuillus_printemps', 'feuillus_automne', 'kaki_nu', 'feuillus_neige', 0, 37],
];
const EVER = [[3, 'conifere_neige'], [2, 'pin_japonais_neige'], [2, 'cedre_neige'], [1, 'bambou_neige']];   // toujours verts : visibles seulement sous la neige
const TREE_FILE = /^d_s_(feuillus|chene|erable|ginkgo|bouleau|kaki|conifere|pin_japonais|cedre|bambou_neige)_/;
const fl = (n) => (SAISONS_PLAN['d_s_' + n] || { f: [] }).f;
const cl = (x) => Math.min(1, Math.max(0, x));
const TREES = new Map();
function trees(region, landPath, N = 210, seed = 9100, step = 0.3) {
  const ck = region + N; if (TREES.has(ck)) return TREES.get(ck);
  const rnd = mulberry32(seed), pts = [];
  for (let lat = 30; lat <= 46; lat += step) for (let lon = 128; lon <= 146.5; lon += step) {
    const la = lat + (rnd() - 0.5) * step * 0.93, lo = lon + (rnd() - 0.5) * step * 0.93;
    if (regionAt(la, lo) !== region) continue; const [x, y] = project(la, lo); if (onLand(landPath, x, y)) pts.push([x, y, la]);
  }
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const L = [];
  for (const [x, y, la] of pts.slice(0, N)) {
    const ev = rnd() < 0.4, ok = ev ? EVER : SP.filter((s) => la >= s[5] && la <= s[6]), tot = ok.reduce((a, s) => a + s[0], 0); let u = rnd() * tot, sp = ok[0];
    for (const s of ok) { u -= s[0]; if (u <= 0) { sp = s; break; } }
    L.push({ x, y, la, ev, sp, r: rnd(), r2: rnd(), v: Math.floor(rnd() * 2), s: 0.5 * (0.85 + rnd() * 0.3), flip: rnd() < 0.5 });
  }
  L.sort((a, b) => a.y - b.y); TREES.set(ck, L); return L;
}
const pick = (n, v) => { const f = fl(n); return f.length ? f[Math.min(v, f.length - 1)] : null; };
function drawTrees(ctx, m, landPath, region, redraw, yc, sc = 40, list = null, k = 1, minZ = TIER['Arbres'][0]) {
  if (sc < minZ) return;
  const fa = minZ ? Math.min(1, Math.max(0, (sc - minZ) / Math.max(4, minZ * 0.35))) : 1; if (fa < 1) ctx.globalAlpha *= fa;
  const t = m + 0.5 + yc.shift, me = m + yc.shift - 0.0, reg = region, snowCache = new Map();
  for (const p of (list || trees(region, landPath))) {
    const k = Math.round(p.la * 2); let S = snowCache.get(k); if (S === undefined) { S = snowAt(reg, p.la, me, yc.dT); snowCache.set(k, S); }
    const dl = (p.la - 37) * 0.07, tA = t + dl, tS = t - dl; let f = null;
    if (p.ev) { if (S > p.r2) f = pick(p.sp[1], p.v); }
    else {
      const a = cl((tA - 8.0) / 2.6), fa = cl((tA - 9.6) / 1.8), g = cl((tS - 2.8) / 1.8); let st;
      if (t < 6.5) st = g > p.r ? 'v' : 'n'; else st = a <= p.r ? 'v' : fa <= p.r ? 'a' : 'n';
      if (st === 'n' && S > p.r2) st = 's';
      f = pick(st === 'v' ? p.sp[1] : st === 'a' ? p.sp[2] : st === 'n' ? p.sp[3] : p.sp[4], p.v);
    }
    if (!f) continue; const im = img(f, redraw); if (!im) continue;
    const w = p.s * k, h = w * im.naturalHeight / im.naturalWidth;
    ctx.save(); ctx.translate(p.x, p.y); if (p.flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
  }
}
function placements(m, region, landPath) {
  const key = m + '|' + region; if (CACHE.has(key)) return CACHE.get(key);
  const rnd = mulberry32(7000 + m * 31), cand = [];
  const keys = Object.keys(SAISONS_PLAN).filter((k) => SAISONS_PLAN[k].m.includes(m + 1) && SAISONS_PLAN[k].r.includes(region) && !TREE_FILE.test(k));
  // points candidats de la région (grille jittérée)
  const pts = [];
  for (let lat = 30; lat <= 46; lat += 0.35) for (let lon = 128; lon <= 146.5; lon += 0.35) {
    const la = lat + (rnd() - 0.5) * 0.3, lo = lon + (rnd() - 0.5) * 0.3;
    if (regionAt(la, lo) !== region) continue;
    const [x, y] = project(la, lo); if (onLand(landPath, x, y)) pts.push([x, y, la, lo]);
  }
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const n = Math.min(pts.length, Math.round(14 + keys.length * 1.1));
  // espacement : deux sprites ne se recouvrent pas (distance proportionnelle à leur taille), pour aérer la carte
  for (let i = 0; i < pts.length && cand.length < n && keys.length; i++) {
    const k = keys[Math.floor(rnd() * keys.length)], d = SAISONS_PLAN[k], sz = (SIZE[d.g] || 1.2) * (0.85 + rnd() * 0.3);
    if (cand.some((q) => Math.hypot(q.x - pts[i][0], q.y - pts[i][1]) < 0.62 * (q.s + sz) + 0.25)) continue;
    cand.push({ x: pts[i][0], y: pts[i][1], g: d.g, f: d.f[Math.floor(rnd() * d.f.length)], s: sz, flip: rnd() < 0.5 });
  }
  cand.sort((a, b) => a.y - b.y); CACHE.set(key, cand); return cand;
}
const TINY_G = ['d_herbes.webp', 'd_herbes_2.webp', 'd_rochers.webp', 'd_roseaux.webp', 'd_herbes_3.webp', 'd_rochers_2.webp'];
let TINYP = null;
function tinyGround(region, landPath) {
  if (TINYP) return TINYP;
  const rnd = mulberry32(9300), pts = [];
  for (let lat = 30; lat <= 46; lat += 0.14) for (let lon = 128; lon <= 146.5; lon += 0.14) {
    const la = lat + (rnd() - 0.5) * 0.13, lo = lon + (rnd() - 0.5) * 0.13;
    if (regionAt(la, lo) !== region) continue; const [x, y] = project(la, lo); if (onLand(landPath, x, y)) pts.push([x, y]);
  }
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  TINYP = pts.slice(0, 700).map(([x, y]) => ({ x, y, f: TINY_G[Math.floor(rnd() * TINY_G.length)], s: 0.1 + rnd() * 0.1, flip: rnd() < 0.5 })).sort((a, b) => a.y - b.y);
  return TINYP;
}
export function drawSeasonSprites(ctx, m, landPath, region, redraw, alpha = 1, yc = { shift: 0, dT: 0 }, sc = 40) {
  const L = placements(m, region, landPath);
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha);
  if (region === 'Japon' && !window.__calquesJP) drawTrees(ctx, m, landPath, region, redraw, yc, sc);
  if (region === 'Japon' && sc >= 70) {   // tout petits décors, de la taille des décors de route : visibles seulement tout près
    const fa = Math.min(1, (sc - 70) / 30), a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * fa;
    for (const p of tinyGround(region, landPath)) { const im = img(p.f, redraw); if (!im) continue; const w = p.s, h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.translate(p.x, p.y); if (p.flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }
    ctx.globalAlpha = a0;
    drawTrees(ctx, m, landPath, region, redraw, yc, sc, trees(region, landPath, 900, 9200, 0.13), 0.3, 70);
  }
  for (const p of L) {
    if (DEV_FILES.has(p.f) && !window.__dev) continue;
    const t = TIER[p.g] || TIER_D; if (sc < t[0]) continue; const fa = t[0] ? fade(sc, t) : 1;
    const im = img(p.f, redraw); if (!im) continue;
    const w = fit(p.s, sc, t), h = w * im.naturalHeight / im.naturalWidth;
    ctx.save(); ctx.globalAlpha = Math.min(1, alpha) * fa; ctx.translate(p.x, p.y); if (p.flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
  }
  ctx.restore();
}
