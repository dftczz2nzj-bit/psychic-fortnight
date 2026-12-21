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
function roadPoints(rd, a, b) {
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
    out.push({ pts, tex, wd: hid ? 0.5 : WID[imp], imp, a, b, x0, y0, x1, y1 });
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
        const ty = (dist * pxu) % Th, sl = ds * pxu;
        c.save(); c.translate(x, y); c.rotate(ang - Math.PI / 2);
        const d1 = (sy, sh, dy0, dh) => c.drawImage(tex, 0, sy, tex.width, sh, -wd / 2, dy0, wd, dh);
        if (ty + sl <= Th) d1(ty, sl, 0, ds * 1.12); else { const s1 = Th - ty; d1(ty, s1, 0, ds * 1.12 * s1 / sl); d1(0, sl - s1, ds * 1.12 * s1 / sl, ds * 1.12 * (sl - s1) / sl); }
        c.restore();
        dist += ds; pos += ds; left -= ds; acc += ds; if (acc >= step - 1e-9) acc = 0;
      }
      prev = p;
    }
  }
  c.globalAlpha = 1;
}
