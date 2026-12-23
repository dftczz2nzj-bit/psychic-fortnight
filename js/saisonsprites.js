// Sprites saisonniers (test) : semés de façon stable sur la terre d'une région pour le mois choisi, dessinés en direct.
import { SAISONS_PLAN } from './data/saisons_plan.js';
import { project, mulberry32, WORLD_W, WORLD_H } from './geo.js';
import { regionAt } from './climat.js';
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
const CACHE = new Map();
function placements(m, region, landPath) {
  const key = m + '|' + region; if (CACHE.has(key)) return CACHE.get(key);
  const rnd = mulberry32(7000 + m * 31), cand = [];
  const keys = Object.keys(SAISONS_PLAN).filter((k) => SAISONS_PLAN[k].m.includes(m + 1) && SAISONS_PLAN[k].r.includes(region));
  // points candidats de la région (grille jittérée)
  const pts = [];
  for (let lat = 30; lat <= 46; lat += 0.35) for (let lon = 128; lon <= 146.5; lon += 0.35) {
    const la = lat + (rnd() - 0.5) * 0.3, lo = lon + (rnd() - 0.5) * 0.3;
    if (regionAt(la, lo) !== region) continue;
    const [x, y] = project(la, lo); if (onLand(landPath, x, y)) pts.push([x, y, la, lo]);
  }
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  const n = Math.min(pts.length, Math.round(24 + keys.length * 2.5));
  for (let i = 0; i < n && keys.length; i++) {
    const k = keys[Math.floor(rnd() * keys.length)], d = SAISONS_PLAN[k];
    cand.push({ x: pts[i][0], y: pts[i][1], f: d.f[Math.floor(rnd() * d.f.length)], s: (SIZE[d.g] || 1.2) * (0.85 + rnd() * 0.3), flip: rnd() < 0.5 });
  }
  cand.sort((a, b) => a.y - b.y); CACHE.set(key, cand); return cand;
}
export function drawSeasonSprites(ctx, m, landPath, region, redraw, alpha = 1) {
  const L = placements(m, region, landPath);
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha);
  for (const p of L) {
    if (DEV_FILES.has(p.f) && !window.__dev) continue;
    const im = img(p.f, redraw); if (!im) continue;
    const w = p.s, h = w * im.naturalHeight / im.naturalWidth;
    ctx.save(); ctx.translate(p.x, p.y); if (p.flip) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
  }
  ctx.restore();
}
