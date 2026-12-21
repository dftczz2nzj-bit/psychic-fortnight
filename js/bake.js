// Fige tous les décors illustrés en UNE image (fond de carte) : tailles très variées, découpe par la côte.
import { WORLD_W, WORLD_H, clamp, project, unproject, mulberry32 } from './geo.js';
import { BBOX } from './data/land.js';
import { FAUNE, ALIAS, SIZE, RARETE } from './data/faune_regions.js';
import { ROUTES_HIST } from './data/routes_hist.js';
import { DECOR_MAP, SEA_KINDS, decorImg, setVariantUsage, decorKey, mountKey } from './decorsprites.js';

const rnd = (i) => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };
const vary = (i) => 0.4 + 1.7 * Math.pow(rnd(i), 1.8); // 0.4 … 2.1, surtout du petit

// espèce selon la région (lat, lon)
function species(lat, lon, r) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  if (lat < 10) return pick(lon > 95 ? ['rhino', 'tigre', 'singe', 'crocodile', 'elephant'] : ['elephant', 'singe', 'crocodile', 'antilope']);
  if (lat < 28 && lon >= 68 && lon < 102) return pick(['elephant', 'tigre', 'singe', 'rhino', 'antilope', 'crocodile', 'elephant']);
  if (lat < 32 && lon < 62) return pick(['chameau', 'antilope', 'lion', 'chameau']);
  if (lat < 42 && lon < 70) return pick(['chameau', 'cheval', 'antilope', 'lion']);
  if (lat < 40 && lon >= 74 && lon < 100 && lat > 28) return pick(['yack', 'yack', 'antilope', 'chameau']);
  if (lat < 34 && lon >= 100) return pick(['panda', 'tigre', 'singe', 'grues']);
  if (lat >= 34 && lon >= 100) return lat > 44 && lon > 120 ? pick(['ours', 'tigre', 'grues']) : pick(['cheval', 'chameau', 'grues', 'cheval']);
  return pick(['cheval', 'chameau', 'ours', 'antilope']);
}

/** Pose les animaux sans chevauchement, entièrement lisibles (haut du corps sur la bonne surface). */
function placeAnimals(r, dimg, sea, landTest, ctx, KA, KM) {
  const rng = mulberry32(7);
  const placed = [];
  const rects = [];
  const fits = (img, x, y, w, anchor, wantLand) => {
    const h = w * img.height / img.width, x0 = x - w / 2, y0 = y - h * anchor;
    for (const q of rects) {   // pas de chevauchement (rectangles réduits)
      const m = 0.07;
      if (x0 + w * m < q.x1 && x0 + w * (1 - m) > q.x0 && y0 + h * m < q.y1 && y0 + h * (1 - m) > q.y0) return false;
    }
    let tot = 0, ok = 0, top = 0, topok = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const px = x0 + w * (0.12 + 0.76 * i / 5), py = y0 + h * (0.1 + 0.8 * j / 5);
      const good = landTest(px, py) === wantLand;
      tot++; ok += good; if (j < 3) { top++; topok += good; }
    }
    return topok / top >= 0.85 && ok / tot >= 0.6 ? [x0, y0, x0 + w, y0 + h] : false;
  };
  const tryPlace = (k, x, y, w, idx) => {
    const img = decorImg(dimg, k, idx, x, y); if (!img) return;
    const anchor = sea ? 0.85 : 0.88;
    for (const rad of [0, 0.8, 1.6, 2.4, 3.4, 4.6, 6.2, 8, 10]) for (let a = 0; a < (rad ? 10 : 1); a++) {
      const ang = a * 0.628 + rad;
      const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad * 0.8;
      const b = fits(img, px, py, w, anchor, !sea);
      if (b) { rects.push({ x0: b[0], y0: b[1], x1: b[2], y1: b[3] }); placed.push({ img, x: px, y: py, w, anchor, k }); return px; }
    }
  };
  return { rects, placed, tryPlace };
}


// ---------- routes en sprites continus (cuites dans le fond) ----------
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
function drawRoads(c, r, stats) {
  const T = r.roadTex; if (!T) return;
  const hist = new Map(); ROUTES_HIST.forEach((rt, ri) => rt.routes.forEach((q) => hist.set(q, rt.id)));
  const S = r.game.sites;
  const pickTex = (terr, imp) => {
    for (const t of [terr, 'ch', 'st', 'tr', 'pl']) for (const d of [0, 1, -1, 2, -2]) { const k = `ro_${t}_${imp + d}`; if (T[k] && T[k].length) return k; }
    return null;
  };
  const WID = { 1: 0.24, 2: 0.32, 3: 0.44 }; let n = 0;
  r.game.roads.forEach((rd, ri) => {
    if (rd.kind !== 'land') return;
    const a = S[rd.a], b = S[rd.b]; if (a.kind === 'mer' || b.kind === 'mer') return;
    const pts = roadPoints(rd, a, b); if (pts.length < 2) return;
    const tier = Math.min(a.tier || 3, b.tier || 3), imp = tier <= 1 ? 3 : tier === 2 ? 2 : 1;
    const hid = hist.get(ri);
    const mid = pts[pts.length >> 1], [lat, lon] = unproject(mid[0], mid[1]);
    const key = hid && T['ro_h_' + hid] ? 'ro_h_' + hid : pickTex(roadTerrain(lat, lon), imp); if (!key) return;
    const arr = T[key], hh = (Math.imul(rd.a + 7, 2654435761) ^ Math.imul(rd.b + 3, 40503)) >>> 0;
    const tex = hid ? arr[(hid.length * 3) % arr.length] : arr[hh % arr.length];
    const wd = hid ? 0.5 : WID[imp], pxu = tex.width / wd, Th = tex.height;
    let dist = 0, prev = pts[0]; const step = 0.05;
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], seg = Math.hypot(p[0] - prev[0], p[1] - prev[1]); if (seg < 1e-6) continue;
      const ang = Math.atan2(p[1] - prev[1], p[0] - prev[0]);
      let left = seg, pos = 0;
      while (left > 1e-6) {
        const ds = Math.min(left, step - acc), x = prev[0] + (p[0] - prev[0]) * (pos / seg), y = prev[1] + (p[1] - prev[1]) * (pos / seg);
        let ty = (dist * pxu) % Th, sl = ds * pxu;
        c.save(); c.translate(x, y); c.rotate(ang - Math.PI / 2);
        const draw1 = (sy, sh, dy0, dh) => c.drawImage(tex, 0, sy, tex.width, sh, -wd / 2, dy0, wd, dh);
        if (ty + sl <= Th) draw1(ty, sl, 0, ds * 1.12); else { const s1 = Th - ty; draw1(ty, s1, 0, ds * 1.12 * s1 / sl); draw1(0, sl - s1, ds * 1.12 * s1 / sl, ds * 1.12 * (sl - s1) / sl); }
        c.restore();
        dist += ds; pos += ds; left -= ds; acc += ds; if (acc >= step - 1e-9) acc = 0;
      }
      prev = p;
    }
    n++;
  });
  stats.ROUTES = n;
}

export function bakeDecor(r, W = 4096, o = {}) {
  setVariantUsage(true);
  const KA = o.animaux ?? 2.3, KR = o.relief ?? 0.6, KM = o.mer ?? 1.15; // facteurs de taille réglables
  const H = Math.round(W * WORLD_H / WORLD_W), k = W / WORLD_W;
  const [ti, tj, tn] = o.tile || [0, 0, 1];   // tuile (ti,tj) d'une grille tn×tn : même placement, seul le cadrage change
  const TWd = Math.ceil(W / tn), THd = Math.ceil(H / tn), OX = ti * TWd, OY = tj * THd;
  const cv = document.createElement('canvas'); cv.width = tn > 1 ? TWd : W; cv.height = tn > 1 ? THd : H;
  const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  const dimg = r.dimg;
  const put = (img, x, y, w, anchor = 0.88) => { const h = w * img.height / img.width; c.drawImage(img, x - w / 2, y - h * anchor, w, h); };
  const stats = {}; const cnt = (k) => { stats[k] = (stats[k] || 0) + 1; };
  const fa = r.fauna.map((f, i) => ({ f, i }));
  const sea = new Path2D(); sea.rect(-50, -50, WORLD_W + 100, WORLD_H + 100); sea.addPath(r.landPath);
  // mer
  c.save(); c.setTransform(k, 0, 0, k, -OX, -OY); c.clip(sea, 'evenodd');
  // masque de terre rapide (1 px = 1/12 d'unité)
  const MK = 12, mw = Math.ceil(WORLD_W * MK), mh = Math.ceil(WORLD_H * MK);
  const mc = document.createElement('canvas'); mc.width = mw; mc.height = mh;
  const mx = mc.getContext('2d'); mx.setTransform(MK, 0, 0, MK, 0, 0); mx.fillStyle = '#000'; mx.fill(r.landPath);
  const md = mx.getImageData(0, 0, mw, mh).data;
  const landTest = (x, y) => { const i = Math.round(x * MK), j = Math.round(y * MK); return i >= 0 && j >= 0 && i < mw && j < mh && md[(j * mw + i) * 4 + 3] > 127; };
  const SS = placeAnimals(r, dimg, true, landTest, c, KA, KM);
  fa.filter(({ f }) => SEA_KINDS.has(f.k)).sort((a, b) => b.f.size - a.f.size).forEach(({ f, i }) => {
    const w = KM * 5.2 * f.size * (f.size >= 2 ? 1 : 0.6 + 0.9 * rnd(i + 7));
    if (f.inland) { const img = decorImg(dimg, f.k, i, f.x, f.y); if (img) { put(img, f.x, f.y, w * 0.6, 0.85); cnt(f.k); } return; }
    SS.tryPlace(f.k, f.x, f.y, w, i);
  });
  for (const q of SS.placed) { put(q.img, q.x, q.y, q.w, q.anchor); cnt(q.k); }
  // côtes : beaucoup de petits décors marins (poissons, tortues, barques, rochers…) selon la latitude, sans chevaucher
  if (o.seaFill ?? 1) {
    const CS = 0.3, cols = Math.ceil(WORLD_W / CS) + 1, rows = Math.ceil(WORLD_H / CS) + 1, occ = new Uint8Array(cols * rows);
    const mark = (x0, y0, x1, y1) => { for (let j = Math.max(0, Math.floor(y0 / CS)); j <= Math.min(rows - 1, Math.floor(y1 / CS)); j++) for (let i = Math.max(0, Math.floor(x0 / CS)); i <= Math.min(cols - 1, Math.floor(x1 / CS)); i++) occ[j * cols + i] = 1; };
    const free = (x0, y0, x1, y1) => { for (let j = Math.max(0, Math.floor(y0 / CS)); j <= Math.min(rows - 1, Math.floor(y1 / CS)); j++) for (let i = Math.max(0, Math.floor(x0 / CS)); i <= Math.min(cols - 1, Math.floor(x1 / CS)); i++) if (occ[j * cols + i]) return false; return true; };
    for (const q of SS.rects) mark(q.x0, q.y0, q.x1, q.y1);
    const COLD = ['phoque', 'esturgeon', 'dauphins', 'barque_peche', 'rochers', 'poisson_lune', 'barque_peche'];
    const TEMP = ['dauphins', 'tortue', 'raie', 'barque_peche', 'jonque', 'poisson_volant', 'meduse', 'rochers', 'esturgeon', 'barque_peche'];
    const TROP = ['poisson_volant', 'tortue', 'meduse', 'raie', 'poisson_lune', 'dauphins', 'hippocampe', 'nautile', 'barque_peche', 'rochers', 'jonque', 'poisson_volant'];
    const SPN = 0.3; let nsf = 0, si = 0;
    for (let y = 0.2; y < WORLD_H; y += SPN) for (let x = 0.2; x < WORLD_W; x += SPN) {
      si++; const px = x + (rnd(si * 3 + 5) - 0.5) * SPN, py = y + (rnd(si * 7 + 1) - 0.5) * SPN;
      stats.sf0 = (stats.sf0 || 0) + 1;
      if (landTest(px, py)) continue;
      stats.sf1 = (stats.sf1 || 0) + 1;
      let dist = 9; for (const rr of [1.2, 2.6, 4.2, 6]) { let hit = false; for (let a = 0; a < 8 && !hit; a++) hit = landTest(px + Math.cos(a * 0.785) * rr, py + Math.sin(a * 0.785) * rr); if (hit) { dist = rr; break; } }
      if (dist > 7) continue;
      stats.sf2 = (stats.sf2 || 0) + 1;
      if (rnd(si * 11 + 2) > (dist < 1.5 ? 0.9 : dist < 3 ? 0.6 : dist < 5 ? 0.3 : 0.12)) continue;
      const [lat, lon] = unproject(px, py); let L = lat > 40 ? COLD : lat > 25 ? TEMP : TROP;
      // identité régionale : navires et pêche propres à chaque mer
      if (lon >= 32 && lon < 78 && lat < 32) L = [...L, 'boutre', 'boutre', 'boutre', 'felouque'];            // mer Rouge, golfes, mer d'Arabie
      else if (lon >= 78 && lon < 100 && lat < 24) L = [...L, 'sampan', 'sampan', 'boutre'];                  // golfe du Bengale
      else if (lon >= 98 && lon < 128 && lat < 24) L = [...L, 'jonque', 'jonque', 'sampan', 'pirogue'];      // Insulinde, Siam, mer de Chine méridionale
      else if (lon >= 112 && lat >= 24 && lat < 40) L = [...L, 'jonque', 'jonque', 'sampan'];                 // mers de Chine orientale et Jaune
      else if (lon >= 128 && lat < 24) L = [...L, 'pirogue', 'pirogue'];                                      // Pacifique tropical
      else if (lon < 42 && lat >= 30) L = [...L, 'galere', 'galere', 'felouque'];                            // Méditerranée orientale, mer Noire
      const kk = L[Math.floor(rnd(si * 13 + 3) * L.length)];
      const img = decorImg(dimg, kk, si, px, py); if (!img) { stats['sfmiss_' + kk] = (stats['sfmiss_' + kk] || 0) + 1; continue; }
      stats.sf3 = (stats.sf3 || 0) + 1;
      const w = (['barque_peche', 'jonque', 'boutre', 'galere', 'sampan', 'pirogue', 'felouque'].includes(kk) ? 1.2 : 0.75) * (0.6 + 0.8 * rnd(si * 17 + 4)), h = w * img.height / img.width;
      const bx0 = px - w * 0.5, bx1 = px + w * 0.5, by0 = py - h * 0.85, by1 = py + h * 0.15;
      if (landTest(bx0, py) || landTest(bx1, py)) continue;
      stats.sf4 = (stats.sf4 || 0) + 1;
      if (!free(bx0 + w * 0.3, by0 + h * 0.3, bx1 - w * 0.3, by1 - h * 0.3)) continue;
      mark(bx0 + w * 0.3, by0 + h * 0.3, bx1 - w * 0.3, by1 - h * 0.3); put(img, px, py, w, 0.85); nsf++; cnt(kk);
    }
    stats.SEAFILL = nsf;
  }
  c.restore();
  // terre
  c.save(); c.setTransform(k, 0, 0, k, -OX, -OY); c.clip(r.landPath);
  const items = [];
  if (!o.noRelief) r.decor.forEach((d, i) => { const dk = decorKey(d); if (d.fade > (o.fade ?? 0.3) || !dk) return; const img = decorImg(dimg, dk, d.variant * 7 + (d.x * 131 | 0), d.x, d.y); if (img) cnt(dk), items.push({ y: d.y, img, x: d.x, w: KR * 1.15 * d.size * vary(i), a: 0.92 }); });
  if (!o.noRelief) r.mountains.forEach((m, i) => { if (i % (o.mstep ?? 2)) return; const img = decorImg(dimg, mountKey(m, i), i, m.x, m.y); if (img) items.push({ y: m.y, img, x: m.x, w: KR * 1.75 * m.s * vary(i + 99), a: 0.9 }); });
  // remplissage : sur toute la terre, un décor de biome (repris des éléments voisins) pour que la carte paraisse habillée de loin
  if (!o.noRelief && (o.fill ?? 1)) {
    const src = [...r.decor.filter((d) => decorKey(d)), ...r.mountains.map((m, i) => ({ x: m.x, y: m.y, m, i, size: m.s }))];
    const G = 3, hash = new Map();
    src.forEach((d) => { const q = Math.floor(d.x / G) + ',' + Math.floor(d.y / G); (hash.get(q) || hash.set(q, []).get(q)).push(d); });
    const near = (x, y) => { let best = null, bd = 1e9; const gx = Math.floor(x / G), gy = Math.floor(y / G);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const d of hash.get((gx + a) + ',' + (gy + b)) || []) { const dd = (d.x - x) ** 2 + (d.y - y) ** 2; if (dd < bd) { bd = dd; best = d; } }
      return bd < 36 ? best : null; };
    const SP = o.fillStep ?? 0.62; let nf = 0, fi = 0;
    for (let y = 0.3; y < WORLD_H; y += SP) for (let x = 0.3; x < WORLD_W; x += SP) {
      fi++; const px = x + (rnd(fi * 3 + 1) - 0.5) * SP * 0.9, py = y + (rnd(fi * 5 + 2) - 0.5) * SP * 0.9;
      if (!landTest(px, py)) continue;
      if (rnd(fi * 7 + 3) < 0.25) continue;
      const d = near(px, py); if (!d) continue;
      const key = d.m ? mountKey(d.m, d.i) : decorKey(d);
      const img = decorImg(dimg, key, fi, px, py); if (!img) continue;
      cnt(key); items.push({ y: py, img, x: px, w: KR * (d.m ? 1.5 : 1.0) * (d.size || 1) * vary(fi + 17) * 0.9, a: d.m ? 0.9 : 0.92 }); nf++;
    }
    stats.FILL = nf;
  }
  const SL = placeAnimals(r, dimg, false, landTest, c, KA, KM);
  const rng = mulberry32(11), centers = [];
  fa.filter(({ f }) => !SEA_KINDS.has(f.k)).forEach(({ f, i }) => {
    const before = SL.placed.length;
    SL.tryPlace(f.k, f.x, f.y, KA * 3.0 * f.size * (0.55 + 1.0 * rnd(i + 3)), i);
    if (SL.placed.length > before) centers.push([f.x, f.y]);
  });
  // faune par province : chaque espèce au plus une fois par province (espèce sans sprite -> équivalent, sinon ignorée)
  { const reg = new Map();
    for (const s of r.game.sites) if (s.region != null && s.kind !== 'mer') { if (!reg.has(s.region)) reg.set(s.region, []); reg.get(s.region).push(s); }
    const tasks = [];
    for (const [id, list] of Object.entries(FAUNE)) {
      const ss = reg.get(+id); if (!ss) continue;
      const cx = ss.reduce((q, s) => q + s.x, 0) / ss.length, cy = ss.reduce((q, s) => q + s.y, 0) / ss.length;
      const sp = Math.sqrt(ss.reduce((q, s) => q + (s.x - cx) ** 2 + (s.y - cy) ** 2, 0) / ss.length);
      const used = new Set();
      list.forEach((k0, j) => {
        let k = k0; const v = dimg.__var && dimg.__var[k]; if (!(v && v.length)) k = ALIAS[k0]; if (!k || used.has(k)) return;
        const v2 = dimg.__var && dimg.__var[k]; if (!(v2 && v2.length)) return; used.add(k);
        const ang = (j / list.length) * 6.283 + rnd(+id * 7 + 1) * 6, rad = sp * (0.35 + 0.45 * rnd(+id * 13 + j));
        const x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad * 0.85;
        const w = KA * 3.0 * (SIZE[k] || 1) * (0.85 + 0.3 * rnd(+id * 5 + j));
        const cand = [[x, y]]; for (let q = 0; q < 24; q++) { const s2 = ss[Math.floor(rnd(+id * 97 + j * 13 + q) * ss.length)]; cand.push([s2.x + (rnd(q + j) - 0.5) * 3, s2.y + (rnd(q * 3 + j) - 0.5) * 3]); }
        tasks.push({ k, id, j, w, cand, rare: RARETE[k0] || 99 });
      });
    }
    // les espèces les plus rares d'abord : elles ont la meilleure place
    tasks.sort((p, q) => p.rare - q.rare);
    for (const { k, id, j, w, cand } of tasks) {
      let okp = false;
      for (const f of [1, 0.75, 0.55, 0.4, 0.3, 0.22]) { for (const [cx2, cy2] of cand) { const n0 = SL.placed.length; SL.tryPlace(k, cx2, cy2, w * f, +id * 31 + j); if (SL.placed.length > n0) { okp = true; break; } } if (okp) break; }
      if (!okp) tasks.fail = (tasks.fail || []).concat([{ k, id, j, w }]);
    }
    // seconde chance : toute la province, plus petit
    for (const { k, id, j, w } of tasks.fail || []) {
      const ss = reg.get(+id); let okp = false;
      for (const f of [0.5, 0.35, 0.25, 0.18, 0.12]) { for (let q = 0; q < ss.length * 3 && !okp; q++) { const s2 = ss[q % ss.length]; const n0 = SL.placed.length; SL.tryPlace(k, s2.x + (rnd(q * 7 + j) - 0.5) * 2.5, s2.y + (rnd(q * 3 + id) - 0.5) * 2.5, w * f, +id * 31 + j); if (SL.placed.length > n0) okp = true; } if (okp) break; }
      if (!okp) cnt('ECHEC_' + k + '_r' + id);
    } }
  for (const q of SL.placed) cnt(q.k);
  for (const q of SL.placed) items.push({ y: q.y, img: q.img, x: q.x, w: q.w, a: q.anchor, an: true });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) if (!it.an) put(it.img, it.x, it.y, it.w, it.a);
  if (!o.noRelief && (o.routes ?? 1)) drawRoads(c, r, stats);   // routes par-dessus la végétation, sous les grands animaux
  for (const it of items) if (it.an) put(it.img, it.x, it.y, it.w, it.a);
  c.restore();
  { const pk = (q, sea) => { const v = dimg.__var && dimg.__var[q.k]; const vi = v ? v.indexOf(q.img) : -1; return [q.k, vi, +q.x.toFixed(3), +q.y.toFixed(3), +q.w.toFixed(3), q.anchor, sea ? 1 : 0]; };
    cv.placements = [...SS.placed.map((q) => pk(q, true)), ...SL.placed.map((q) => pk(q, false))].sort((a, b) => a[3] - b[3]); }
  cv.stats = stats; setVariantUsage(false);
  return cv;
}

/** Petits animaux supplémentaires, dessinés en direct seulement quand on zoome (le fond figé n'en contient pas). */
export function tinyFauna(r, max = 3500) {
  tinyFauna._c = {};
  const MK = 8, mw = Math.ceil(WORLD_W * MK), mh = Math.ceil(WORLD_H * MK);
  const mc = document.createElement('canvas'); mc.width = mw; mc.height = mh;
  const mx = mc.getContext('2d'); mx.setTransform(MK, 0, 0, MK, 0, 0); mx.fillStyle = '#000'; mx.fill(r.landPath);
  const md = mx.getImageData(0, 0, mw, mh).data;
  const land = (x, y) => { const i = Math.round(x * MK), j = Math.round(y * MK); return i >= 0 && j >= 0 && i < mw && j < mh && md[(j * mw + i) * 4 + 3] > 127; };
  const sites = r.game.sites.filter((s) => s.region != null && s.kind !== 'mer');
  const rng = mulberry32(23), out = [], G = 1.5, grid = new Map();
  const key = (x, y) => Math.floor(x / G) + ',' + Math.floor(y / G);
  for (let n = 0; n < 40000 && out.length < max; n++) {
    const lat = BBOX.latMin + rng() * (BBOX.latMax - BBOX.latMin), lon = BBOX.lonMin + rng() * (BBOX.lonMax - BBOX.lonMin);
    const [x, y] = project(lat, lon);
    if (!land(x, y) || !land(x - 0.4, y - 0.5) || !land(x + 0.4, y - 0.5)) continue;
    let near = false;
    const gx = Math.floor(x / G), gy = Math.floor(y / G);
    for (let a = -1; a <= 1 && !near; a++) for (let b = -1; b <= 1 && !near; b++) {
      for (const q of grid.get((gx + a) + ',' + (gy + b)) || []) if (Math.hypot(q.x - x, q.y - y) < G) { near = true; break; }
    }
    if (near) continue;
    // province du point = celle du lieu le plus proche ; espèce tirée (de façon fixe) dans la liste de la province
    let bs = null, bd = 1e9; for (const s of sites) { const d = (s.x - x) ** 2 + (s.y - y) ** 2; if (d < bd) { bd = d; bs = s; } }
    const list = bs && FAUNE[bs.region]; if (!list) continue;
    const cands = list.filter((q, ii) => list.indexOf(q) === ii), cntT = tinyFauna._c || (tinyFauna._c = {});
    cands.sort((p, q) => ((cntT[p] || 0) + 3 * (RARETE[p] || 9)) - ((cntT[q] || 0) + 3 * (RARETE[q] || 9)) + (rng() - 0.5) * 3);
    const k0 = cands[0], dm = r.dimg, has = (q) => dm && ((dm.__var && dm.__var[q] && dm.__var[q].length) || dm[q]);
    const k = has(k0) ? k0 : ALIAS[k0]; if (!k || !has(k)) { rng(); continue; }
    cntT[k0] = (cntT[k0] || 0) + 1;
    const t = { k, x, y, w: (0.55 + 0.55 * rng()) * 0.9 * (SIZE[k] || 1), seed: n };
    out.push(t);
    const kk = key(x, y); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(t);
  }
  return out.sort((a, b) => a.y - b.y);
}
