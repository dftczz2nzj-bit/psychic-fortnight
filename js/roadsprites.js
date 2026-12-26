// Routes en sprites continus, dessinées en direct au-dessus du décor (largeur réglable).
import { project, unproject } from './geo.js';
import { ROUTES_HIST } from './data/routes_hist.js';
function roadTerrain(lat, lon) {
  if (lat >= 52) return 'ne';
  if (lat >= 28 && lat <= 38 && lon >= 74 && lon <= 100) return 'mo';
  if (lat < 32 && lon < 62) return 'de';
  if (lat >= 38 && lat <= 46 && lon >= 88 && lon <= 115) return 'de';
  if (lat >= 40 && lon >= 50 && lon <= 130) return 'st';
  if (lat >= 30 && lat < 40 && lon >= 60 && lon < 75) return 'st';
  if (lat < 24 && lon >= 95 && lon <= 125) return 'ri';
  if (lat < 24) return 'tr';
  if (lon >= 100 && lat >= 24 && lat <= 42) return 'ch';
  return 'pl';
}
/** Points d'une route (mêmes courbes que le rendu en direct). */
export function roadPoints(rd, a, b) {
  const pts = [];
  if (rd.path) {
    const P = rd.path.map(([la, lo]) => project(la, lo));
    let cur = P[0];
    for (let i = 1; i < P.length - 1; i++) {
      const m = [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2];
      for (let t = 0; t < 1; t += 0.1) { const u = 1 - t; pts.push([u * u * cur[0] + 2 * u * t * P[i][0] + t * t * m[0], u * u * cur[1] + 2 * u * t * P[i][1] + t * t * m[1]]); }
      cur = m;
    }
    const l = P[P.length - 1]; pts.push(cur, l);
    return pts;
  }
  const h = (Math.imul(rd.a + 1, 73856093) ^ Math.imul(rd.b + 1, 19349663)) >>> 0;
  const r1 = ((h & 0xffff) / 65535 - 0.5) * 2, r2 = (((h >>> 16) & 0xffff) / 65535 - 0.5) * 2;
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, bend = Math.min(len * 0.2, 0.55);
  const c1 = [a.x + dx * 0.3 + nx * r1 * bend, a.y + dy * 0.3 + ny * r1 * bend], c2 = [a.x + dx * 0.7 + nx * r2 * bend, a.y + dy * 0.7 + ny * r2 * bend];
  const N = Math.max(8, Math.ceil(len / 0.06));
  for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; pts.push([u ** 3 * a.x + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * b.x, u ** 3 * a.y + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * b.y]); }
  return pts;
}

const WID = { 1: 0.24, 2: 0.32, 3: 0.44 };
/** Prépare les routes terrestres (points + texture) ; `shown(site)` filtre selon le brouillard. */
export function buildRoadSprites(game, T, shown) {
  const hist = new Map(); ROUTES_HIST.forEach((rt, ri) => rt.routes.forEach((q) => hist.set(q, rt.id)));
  const S = game.sites, out = [];
  const pickTex = (terr, imp) => {
    for (const t of [terr, 'ch', 'st', 'tr', 'pl']) for (const d of [0, 1, -1, 2, -2]) { const k = `ro_${t}_${imp + d}`; if (T[k] && T[k].length) return k; }
    return null;
  };
  game.roads.forEach((rd, ri) => {
    if (rd.kind !== 'land') return;
    const a = S[rd.a], b = S[rd.b]; if (a.kind === 'mer' || b.kind === 'mer' || !shown(a) || !shown(b)) return;
    const pts = roadPoints(rd, a, b); if (pts.length < 2) return;
    const tier = Math.min(a.tier || 3, b.tier || 3), imp = tier <= 1 ? 3 : tier === 2 ? 2 : 1;
    const hid = hist.get(ri);
    const mid = pts[pts.length >> 1], [lat, lon] = unproject(mid[0], mid[1]);
    const key = hid && T['ro_h_' + hid] ? 'ro_h_' + hid : pickTex(roadTerrain(lat, lon), imp); if (!key) return;
    const arr = T[key], hh = (Math.imul(rd.a + 7, 2654435761) ^ Math.imul(rd.b + 3, 40503)) >>> 0;
    const tex = hid ? arr[(hid.length * 3) % arr.length] : arr[hh % arr.length];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    out.push({ pts, tex, wd: hid ? 0.5 : WID[imp], imp, a, b, x0, y0, x1, y1, ri, hid, lat, lon });
  });
  return out;
}
/** Dessine les routes visibles ; `mult` = réglage de largeur, `vis(site)` niveau d'affichage. */
export const ROAD_STRETCH = 1.8;   // allonge les motifs le long de la route (plus d'espace entre les pointillés)
export function drawRoadSprites(c, list, s, mult, view, alphaOf) {
  const step = Math.max(0.05, 3 / s);
  for (const r of list) {
    if (r.x1 < view[0] || r.x0 > view[2] || r.y1 < view[1] || r.y0 > view[3]) continue;
    const al = alphaOf(r); if (al <= 0) continue;
    c.globalAlpha = al;
    const { pts, tex } = r, wd = r.wd * mult, pxu = tex.width / wd / ROAD_STRETCH, Th = tex.height;
    let dist = 0, prev = pts[0], acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], seg = Math.hypot(p[0] - prev[0], p[1] - prev[1]); if (seg < 1e-6) continue;
      const ang = Math.atan2(p[1] - prev[1], p[0] - prev[0]);
      let left = seg, pos = 0;
      while (left > 1e-6) {
        const ds = Math.min(left, step - acc), x = prev[0] + (p[0] - prev[0]) * (pos / seg), y = prev[1] + (p[1] - prev[1]) * (pos / seg);
        const ty = (dist * pxu) % Th, sl = ds * pxu, mg = wd + ds;
        if (x > view[0] - mg && x < view[2] + mg && y > view[1] - mg && y < view[3] + mg) {   // hors cadre : on avance sans dessiner
        c.save(); c.translate(x, y); c.rotate(ang - Math.PI / 2);
        const d1 = (sy, sh, dy0, dh) => c.drawImage(tex, 0, sy, tex.width, sh, -wd / 2, dy0, wd, dh);
        if (ty + sl <= Th) d1(ty, sl, 0, ds * 1.12); else { const s1 = Th - ty; d1(ty, s1, 0, ds * 1.12 * s1 / sl); d1(0, sl - s1, ds * 1.12 * s1 / sl, ds * 1.12 * (sl - s1) / sl); }
        c.restore(); }
        dist += ds; pos += ds; left -= ds; acc += ds; if (acc >= step - 1e-9) acc = 0;
      }
      prev = p;
    }
  }
  c.globalAlpha = 1;
}

// ---------- décors de bord de route (petits, de part et d'autre, jamais sur la route) ----------
const STYLES = (lat, lon) => {
  if (lon >= 128 && lat >= 30) return ['torii', 'lanterne', 'bouddha', 'panneau'];
  if (lat >= 27 && lat <= 37 && lon >= 78 && lon < 100) return ['chorten', 'mani', 'cairn', 'bouddha'];
  if (lon >= 100 && lat >= 20 && lat < 44) return ['paifang', 'lanterne', 'tour', 'bouddha', 'terrasse', 'auberge', 'peage'];
  if (lat < 22 && lon >= 95) return ['bouddha', 'terrasse', 'etal', 'stele', 'arbre'];
  if (lat < 31 && lon >= 66 && lon < 98) return ['borne', 'arbre', 'abreuvoir', 'stele', 'relais', 'halte', 'etal', 'marabout'];
  if (lon >= 36 && lon < 76) return ['relais', 'halte', 'marabout', 'tour', 'abreuvoir', 'cairn', 'charrette'];
  if (lon < 36 && lat >= 34) return ['croix', 'borne', 'moulin', 'auberge', 'panneau', 'forge', 'gibet', 'peage'];
  if (lon < 50 && lat < 34) return ['arbre', 'relais', 'halte', 'etal', 'marabout'];
  return ['borne', 'arbre', 'croix', 'relais', 'halte'];
};
const hsh = (a, b, c = 0) => { let h = (Math.imul(a + 11, 2654435761) ^ Math.imul(b + 5, 40503) ^ Math.imul(c + 3, 73856093)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h >>> 0) / 4294967296; };
/** Liste des décors de bord de route : {x, y, n (nom de fichier), w}. */
export function buildRoadside(list, have) {
  const out = [];
  for (const r of list) {
    const st = STYLES(r.lat, r.lon), a = r.a.id ?? 0, b = r.b.id ?? 0;
    const ia = Math.floor(hsh(r.ri, 1) * st.length), style = st[ia];
    const hxName = r.hid ? `ro_hx_${r.hid}` : null;
    const pick = (base, k) => { const v = 1 + Math.floor(hsh(r.ri, k) * 3); return have.has(`${base}_${v}`) ? `${base}_${v}` : have.has(`${base}_1`) ? `${base}_1` : null; };
    const step = r.hid ? 0.9 : r.imp >= 3 ? 1.1 : 1.7;
    let dist = 0, next = 0.35 + hsh(r.ri, 2) * 0.5, prev = r.pts[0], side = hsh(r.ri, 3) < 0.5 ? 1 : -1, k = 0, nhx = 0;
    for (let i = 1; i < r.pts.length; i++) {
      const p = r.pts[i], seg = Math.hypot(p[0] - prev[0], p[1] - prev[1]); if (seg < 1e-6) continue;
      while (dist + seg >= next) {
        const t = (next - dist) / seg, x = prev[0] + (p[0] - prev[0]) * t, y = prev[1] + (p[1] - prev[1]) * t;
        const nx = -(p[1] - prev[1]) / seg, ny = (p[0] - prev[0]) / seg;
        // pas trop près des lieux
        const da = Math.hypot(x - r.pts[0][0], y - r.pts[0][1]), db = Math.hypot(x - r.pts[r.pts.length - 1][0], y - r.pts[r.pts.length - 1][1]);
        if (da > 0.3 && db > 0.3) {
          const isHx = hxName && (k % 3 === 2);
          const n = isHx ? pick(hxName, 10 + k) : pick(`ro_x_${style}`, 20 + k);
          if (n) { const w = isHx ? 0.2 : 0.12 * (0.85 + 0.3 * hsh(r.ri, 30 + k)), off = r.wd * 0.5 * 0.1 + w * 0.42 + 0.025; out.push({ x: x + nx * off * side, y: y + ny * off * side, n, w }); }
        }
        side = -side; k++; next += step * (0.8 + 0.4 * hsh(r.ri, 40 + k));
      }
      dist += seg; prev = p;
    }
  }
  out.sort((p, q) => p.y - q.y);
  return out;
}
// décors qui toucheraient un autre sprite (tools/v2/sans_chevauchement.mjs mesure x)
const NO_SIDE = new Set(["ro_x_marabout_1|41.23|23.20","ro_x_stele_3|36.45|25.30","ro_x_borne_2|55.96|28.98","ro_x_etal_2|38.30|32.36","ro_x_abreuvoir_3|39.40|28.10","ro_x_halte_1|35.24|24.67","ro_x_marabout_3|39.74|32.98","ro_x_arbre_3|38.41|32.70","ro_x_borne_2|39.90|31.47","ro_x_etal_2|39.01|32.16","ro_x_borne_1|39.08|32.44","ro_x_arbre_3|45.33|33.76"]);
export function drawRoadside(c, items, imgs, view, mult, alpha) {
  c.globalAlpha = alpha;
  for (const it of items) {
    if (NO_SIDE.has(`${it.n}|${it.x.toFixed(2)}|${it.y.toFixed(2)}`)) continue;
    if (it.x < view[0] || it.x > view[2] || it.y < view[1] || it.y > view[3] + 0.3) continue;
    const im = imgs[it.n]; if (!im) continue;
    const w = it.w * mult, h = w * im.height / im.width;
    c.drawImage(im, it.x - w / 2, it.y - h * 0.9, w, h);
  }
  c.globalAlpha = 1;
}
