// Calques saisonniers : relief et forêts d'une région, cuits à part (un calque transparent par mois) pour remplacer exactement ce que le fond figé ne contient plus.
import { SAISONS_PLAN } from './data/saisons_plan.js';
import { unproject, mulberry32 } from './geo.js';
import { sprite, DECOR_V } from './livetiles.js';
import { snowAt, regionAt, weather } from './climat.js';
import { seasonLayer, snowLayer } from './saisons.js';
import { WORLD_W, WORLD_H } from './geo.js';

/** Teinte du mois, posée uniquement sur les pixels des reliefs et de la végétation déjà dessinés dans c (repère du monde actif). */
function tint(c, m) {
  const cv = c.canvas, k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; const q = k.getContext('2d'); q.drawImage(cv, 0, 0);
  c.save(); c.imageSmoothingQuality = 'high';
  c.globalCompositeOperation = 'color'; c.globalAlpha = 1; c.drawImage(seasonLayer(m), 0, 0, WORLD_W, WORLD_H);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.24; c.drawImage(seasonLayer(m), 0, 0, WORLD_W, WORLD_H);
  c.globalAlpha = 0.38; c.drawImage(snowLayer(m), 0, 0, WORLD_W, WORLD_H);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(k, 0, 0); c.restore();
}

const cl = (x) => Math.min(1, Math.max(0, x));
const fl = (n) => (SAISONS_PLAN['d_s_' + n] || { f: [] }).f;
// espèces d'arbres : [poids, vert, automne, nu, neige, lat min, lat max]
const SP = [
  [4, 'feuillus_printemps', 'feuillus_automne', 'feuillus_nus', 'feuillus_neige', 0, 90], [2, 'chene_printemps', 'chene_automne', 'feuillus_nus', 'chene_neige', 0, 90],
  [2, 'erable_printemps', 'erable_rouge', 'feuillus_nus', 'feuillus_neige', 0, 90], [1, 'feuillus_printemps', 'ginkgo_dore', 'feuillus_nus', 'feuillus_neige', 0, 40],
  [1, 'bouleau_printemps', 'bouleau_dore', 'bouleau_nu', 'bouleau_neige', 36, 90], [1, 'feuillus_printemps', 'feuillus_automne', 'kaki_nu', 'feuillus_neige', 0, 37],
];
const TREEY = new Set(['foret_feuillus', 'erable', 'cerisier', 'bouleau']);
const SNOWPAIR = { mont_rond: 'mont_neige', mont_rocs: 'mont_neige', mont_neige: 'mont_neige', colline: 'colline_neige_tempere', colline_tempere: 'colline_neige_tempere', colline_boreale: 'colline_neige_boreale', colline_steppe: 'colline_neige_steppe',
  colline_aride: 'colline_neige_steppe', colline_mediterraneenne: 'colline_neige_tempere', colline_rizieres: 'colline_neige_tempere', colline_tropicale: 'colline_neige_tempere',
  chaine_aride: 'chaine_aride_neige', chaine_forestiere: 'chaine_forestiere_neige', chaine_himalaya: 'chaine_himalaya_neige', chaine_karst: 'chaine_forestiere_neige', chaine_steppe: 'chaine_steppe_neige', chaine_volcanique: 'chaine_volcanique_neige',
  volcan: 'chaine_volcanique_neige', foret_coniferes: 'conifere_neige', cedres: 'cedre_neige', pin_japonais: 'pin_japonais_neige', bambous: 'bambou_neige' };

const IMG = new Map();
/** charge un sprite de décor (nom de fichier sans extension) ; résout null s'il manque */
export function loadImg(file) {
  if (IMG.has(file)) return IMG.get(file);
  const p = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = `assets/v2/decor/${file}.webp?v=${DECOR_V}`; });
  IMG.set(file, p); return p;
}
const hash = (x, y, n) => { const v = Math.sin(x * 12.9898 + y * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };

/** Liste des dessins d'un mois (sprites, positions) pour ces éléments, triée du fond vers l'avant. */
export function calqueOps(items, m, yc) {
  const ops = [], t = m + 0.5 + yc.shift, me = m + yc.shift, WARM = new Map();
  const warm = (reg, la) => { const k = reg + Math.round(la); let v = WARM.get(k); if (v === undefined) { let mn = 99; for (let i = 0; i < 12; i++) mn = Math.min(mn, weather(reg, la, i).T); v = mn > 13; WARM.set(k, v); } return v; };
  const snowC = new Map();
  const snow = (reg, la) => { const k = reg + Math.round(la * 2); let s = snowC.get(k); if (s === undefined) { s = snowAt(reg, la, me, yc.dT); snowC.set(k, s); } return s; };
  const want = new Set();
  const pickF = (list, v) => (list.length ? list[Math.min(v, list.length - 1)] : null);
  for (const q of items) {
    const [la] = unproject(q.x, q.y), r = hash(q.x, q.y, 1), r2 = hash(q.x, q.y, 2), v = Math.floor(hash(q.x, q.y, 3) * 2);
    const S = snow(q.reg, la);
    if (TREEY.has(q.k)) {
      // une forêt = plusieurs arbres, chacun avec son propre seuil (automne, chute des feuilles, neige)
      const n = Math.max(10, Math.round(q.w * 22));
      for (let i = 0; i < n; i++) {
        const sx = hash(q.x, q.y, 10 + i), sy = hash(q.x, q.y, 40 + i), ok0 = SP.filter((s) => Math.abs(la) >= s[5] && Math.abs(la) <= s[6]), ok = ok0.length ? ok0 : SP.slice(0, 3), tot = ok.reduce((a, s) => a + s[0], 0);
        let u = hash(q.x, q.y, 70 + i) * tot, sp = ok[0]; for (const s of ok) { u -= s[0]; if (u <= 0) { sp = s; break; } }
        const pr = hash(q.x + i, q.y, 5), pr2 = hash(q.x, q.y + i, 6), tv = Math.floor(hash(q.x, q.y, 90 + i) * 2);
        const dl = (la - 37) * 0.07, tA = t + dl, tS = t - dl;
        const a = cl((tA - 8.0) / 2.6), fa = cl((tA - 9.6) / 1.8), g = cl((tS - 2.8) / 1.8);
        let st; if (warm(q.reg, la)) st = 'v'; else if (t < 6.5) st = g > pr ? 'v' : 'n'; else st = a <= pr ? 'v' : fa <= pr ? 'a' : 'n';
        if (st === 'n' && S > pr2) st = 's';
        const f = pickF(fl(st === 'v' ? sp[1] : st === 'a' ? sp[2] : st === 'n' ? sp[3] : sp[4]), tv);
        if (!f) continue; want.add(f);
        const ts = 0.5 * (0.85 + hash(q.x, q.y, 120 + i) * 0.3) * 1.05;
        ops.push({ y: q.y + (sy - 0.35) * q.w * 0.45, x: q.x + (sx - 0.5) * q.w * 1.25, w: ts, a: 1, f, flip: hash(q.x, q.y, 150 + i) < 0.5 });
      }
      continue;
    }
    // relief et conifères : le dessin du fond, ou sa version enneigée quand le seuil propre à l'élément est franchi
    const alt = q.w > 1.2 ? 0.45 : q.w > 0.8 ? 0.25 : 0.1;            // les grands reliefs blanchissent plus tôt
    const S2 = Math.min(1, S * (1 + alt)), pair = SNOWPAIR[q.k];
    if (pair && S2 > r2 && S > 0.05) {
      const names = pair.startsWith('mont_') ? [pair, `${pair}_2`, `${pair}_3`, `${pair}_4`] : [`s_${pair}`, `s_${pair}_2`];
      const nm = names[Math.min(v, names.length - 1)]; want.add(nm); ops.push({ y: q.y, x: q.x, w: q.w, a: q.a, f: nm, flip: false }); continue;
    }
    want.add(q.f); ops.push({ y: q.y, x: q.x, w: q.w, a: q.a, base: q });
  }
  return { ops, want };
}

/** Dessine le calque d'un mois. items = placements du fond (x, y, w, a, k, vi). yc = { shift, dT } (précocité de l'année). Renvoie { canvas, x0, y0, w, h } en unités du monde. */
export async function bakeCalque(dimg, items, m, yc, K = 94) {
  const pad = 2.2; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const q of items) { x0 = Math.min(x0, q.x - q.w); x1 = Math.max(x1, q.x + q.w); y0 = Math.min(y0, q.y - q.w * 1.6); y1 = Math.max(y1, q.y + q.w * 0.4); }
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  const cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * K); cv.height = Math.ceil((y1 - y0) * K);
  const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  const { ops, want } = calqueOps(items, m, yc);
  const got = {}; await Promise.all([...want].map(async (f) => { got[f] = await loadImg(f.endsWith('.webp') ? f.slice(0, -5) : f.startsWith('d_') ? f : 'd_' + f); }));
  ops.sort((a, b) => a.y - b.y);
  for (const o of ops) {
    let im = o.base ? got[o.base.f] : got[o.f];
    if (!im) continue;
    const w = o.w, h = w * im.height / im.width;
    c.save(); c.translate((o.x - x0) * K, (o.y - y0) * K); if (o.flip) c.scale(-1, 1);
    c.drawImage(im, -w * K / 2, -h * K * o.a, w * K, h * K); c.restore();
  }
  c.setTransform(K, 0, 0, K, -x0 * K, -y0 * K); tint(c, m);
  return { canvas: cv, x0, y0, w: x1 - x0, h: y1 - y0 };
}

// ---- affichage dans le jeu ----
const LAY = new Map(), LAST = new Map(); let META = null, METAP = null, lf = 0;
const variantOf = (yc) => (yc.shift < -0.3 ? 'e' : yc.shift > 0.3 ? 'l' : 'n');
function loadLayer(slug, m, v, redraw) {
  const key = `${slug}_${m}_${v}`; let o = LAY.get(key);
  if (!o) { o = { im: new Image(), ok: false }; o.im.onload = () => { o.ok = true; redraw && redraw(); }; o.im.src = `assets/v2/calques/${key}.webp?v=${META.v || 1}`; LAY.set(key, o); }
  o.f = lf; if (o.ok) { LAST.set(slug, key); return o.im; }
  const p = LAY.get(LAST.get(slug)); if (p && p.ok) { p.f = lf; return p.im; }   // mois suivant pas encore chargé : on garde le précédent au lieu de laisser un trou
  return null;
}
const WN = 3, WM = 2;   // vue d'ensemble fine : 3×2 tuiles
/** calques du mois à dessiner selon la densité d = pixels réels par unité : ensemble, ensemble fin, régions. view = [x0, y0, x1, y1]. */
export function calquesView(m, yc, view, d, redraw, far = false) {
  if (METAP === null) { METAP = fetch('assets/v2/calques/meta.json?v=9').then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => { META = j; window.__calquesJP = !!(j && j.Japon); redraw && redraw(); }); }
  if (!META) return [];
  const out = [], W = META['*']; lf++;
  const whole = () => { const im = loadLayer(W.slug, m, 'n', redraw); return im ? [{ im, ...W }] : []; };
  if (far || d < 24) out.push(...whole());
  else if (d < 48) {
    const L = []; let miss = false;
    for (let j = 0; j < WM; j++) for (let i = 0; i < WN; i++) {
      const q = { x0: W.x0 + W.w * i / WN, y0: W.y0 + W.h * j / WM, w: W.w / WN, h: W.h / WM };
      if (q.x0 + q.w < view[0] || q.x0 > view[2] || q.y0 + q.h < view[1] || q.y0 > view[3]) continue;
      const im = loadLayer(`w2${i}${j}`, m, 'n', redraw); if (im) L.push({ im, ...q }); else miss = true;
    }
    out.push(...(miss ? whole() : L));
  } else {
    for (const [reg, q] of Object.entries(META)) {
      if (reg === 'v' || reg === '*') continue;
      if (q.x0 + q.w < view[0] || q.x0 > view[2] || q.y0 + q.h < view[1] || q.y0 > view[3]) continue;
      const v = (q.var || ['n']).includes(variantOf(yc)) && [2, 3, 9, 10].includes(m) ? variantOf(yc) : 'n';
      const im = loadLayer(q.slug, m, v, redraw); if (im) out.push({ im, ...q });
    }
  }
  if (LAY.size > 10) for (const [k] of [...LAY].filter(([k, o]) => o.f < lf - 20 && ![...LAST.values()].slice(-3).includes(k)).sort((a, b) => a[1].f - b[1].f).slice(0, LAY.size - 10)) LAY.delete(k);
  return out;
}

// ---- zoom proche : relief et forêts dessinés à partir des vrais sprites ----
let ITEMS = null, ITP = null;
/** clé du mois affiché (change seulement quand le dessin change) */
export const calqueSig = (m, yc) => `${m}${[2, 3, 9, 10].includes(m) ? variantOf(yc) : 'n'}`;
export function renderCalque(c, x0, y0, S, m, yc, landPath, redraw) {
  if (!ITEMS) { if (!ITP) ITP = fetch('assets/v2/calque_items.json?v=9').then((r) => r.json()).then((j) => { ITEMS = j; redraw(); }).catch(() => {}); return false; }
  const near = ITEMS.filter((q) => q.x + q.w * 1.1 + 0.6 > x0 && q.x - q.w * 1.1 - 0.6 < x0 + S && q.y + q.w * 0.7 + 0.6 > y0 && q.y - q.w * 2.2 - 0.8 < y0 + S);
  const v = [2, 3, 9, 10].includes(m) ? variantOf(yc) : 'n', yj = v === 'e' ? { shift: -0.8, dT: -2 } : v === 'l' ? { shift: 0.8, dT: 2 } : { shift: 0, dT: 0 };
  const a = calqueOps(near.filter((q) => q.reg !== 'Japon'), m, { shift: 0, dT: 0 }).ops.concat(calqueOps(near.filter((q) => q.reg === 'Japon'), m, yj).ops);
  a.sort((p, q) => p.y - q.y);
  let ok = true; const L = [];
  for (const o of a) { const f = o.base ? o.base.f : (o.f.endsWith('.webp') ? o.f.slice(0, -5) : 'd_' + o.f), s = sprite(f, redraw); if (!s.ok && !s.err) ok = false; L.push([o, s]); }
  if (!ok) return false;
  c.save(); c.clip(landPath);
  for (const [o, s] of L) { if (!s.ok) continue; const w = o.w, h = w * s.im.height / s.im.width; if (o.flip) { c.save(); c.translate(o.x, 0); c.scale(-1, 1); c.drawImage(s.im, -w / 2, o.y - h * o.a, w, h); c.restore(); } else c.drawImage(s.im, o.x - w / 2, o.y - h * o.a, w, h); }
  c.restore(); tint(c, m); return true;
}
export { regionAt };
