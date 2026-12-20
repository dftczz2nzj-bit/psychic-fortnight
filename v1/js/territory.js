// Le territoire découle du contrôle des lieux.
// Chaque case de terre revient au lieu possédé dont elle est la plus proche « par rapport à son rayon
// d'influence » (un fort pèse plus qu'un hameau). La distance est mesurée en contournant les FLEUVES :
// ils sont des barrières, qu'on ne franchit que par les PONTS. Qui tient un pont tient l'autre rive.
import { BUILDINGS } from './data/buildings.js';
import { POLITY_IDS, POLITIES } from './data/polities.js';
import { LAND_RINGS } from './data/land.js';
import { RIVERS } from './data/relief.js';
import { WORLD_W, WORLD_H, project } from './geo.js';

// grille fine : masque des terres (décors, relief)
export const TW = 1000;
export const TH = Math.round((TW * WORLD_H) / WORLD_W);
// grille des territoires
const GW = 440;
const GH = Math.round((GW * WORLD_H) / WORLD_W);
const GPX = GW / WORLD_W;

const polityIndex = Object.fromEntries(POLITY_IDS.map((p, i) => [p, i + 1]));

function landRaster(w) {
  const h = Math.round((w * WORLD_H) / WORLD_W);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const k = w / WORLD_W;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  for (const ring of LAND_RINGS) {
    ring.forEach(([lon, lat], i) => {
      const [x, y] = project(lat, lon);
      if (i === 0) ctx.moveTo(x * k, y * k); else ctx.lineTo(x * k, y * k);
    });
    ctx.closePath();
  }
  ctx.fill('evenodd');
  const data = ctx.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  let count = 0;
  for (let i = 0; i < mask.length; i++) { mask[i] = data[i * 4 + 3] > 127 ? 1 : 0; count += mask[i]; }
  return { mask, count };
}

let fine = null;
let coarse = null;
let barrier = null;

export function getLandMask() {
  if (!fine) fine = landRaster(TW);
  return fine.mask;
}

function prepare() {
  if (coarse) return;
  coarse = landRaster(GW);
  const c = document.createElement('canvas');
  c.width = GW; c.height = GH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const r of RIVERS) {
    ctx.lineWidth = r.major ? 2.8 : 2.2;
    ctx.beginPath();
    r.pts.forEach(([lat, lon], i) => {
      const [x, y] = project(lat, lon);
      if (i === 0) ctx.moveTo(x * GPX, y * GPX); else ctx.lineTo(x * GPX, y * GPX);
    });
    ctx.stroke();
  }
  const data = ctx.getImageData(0, 0, GW, GH).data;
  barrier = new Uint8Array(GW * GH);
  for (let i = 0; i < barrier.length; i++) barrier[i] = data[i * 4 + 3] > 70 ? 1 : 0;
}

class Heap {
  constructor() { this.k = new Float32Array(1 << 16); this.v = new Int32Array(1 << 16); this.n = 0; this.out = 0; }
  push(key, val) {
    if (this.n === this.k.length) {
      const k2 = new Float32Array(this.n * 2); k2.set(this.k); this.k = k2;
      const v2 = new Int32Array(this.n * 2); v2.set(this.v); this.v = v2;
    }
    let i = this.n++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.k[p] <= key) break;
      this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p;
    }
    this.k[i] = key; this.v[i] = val;
  }
  pop() {
    const topV = this.v[0];
    this.out = this.k[0];
    const key = this.k[--this.n], val = this.v[this.n];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= this.n) break;
      if (c + 1 < this.n && this.k[c + 1] < this.k[c]) c++;
      if (this.k[c] >= key) break;
      this.k[i] = this.k[c]; this.v[i] = this.v[c]; i = c;
    }
    this.k[i] = key; this.v[i] = val;
    return topV;
  }
}

const S5 = Math.sqrt(5);
const DIRS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  [2, 1, S5], [2, -1, S5], [-2, 1, S5], [-2, -1, S5],
  [1, 2, S5], [1, -2, S5], [-1, 2, S5], [-1, -2, S5],
];

/** { owner, w, h } : propriétaire de chaque case (indice de puissance + 1, 0 = personne). */
export function computeTerritory(sites) {
  prepare();
  const N = GW * GH;
  const land = coarse.mask;
  const block = Uint8Array.from(barrier);

  // un lieu posé sur un fleuve ouvre un petit passage ; un pont, un passage large
  for (const s of sites) {
    const r = s.kind === 'pont' ? 4.5 : 1.6;
    const cx = Math.round(s.x * GPX), cy = Math.round(s.y * GPX);
    const ri = Math.ceil(r);
    for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      const x = cx + dx, y = cy + dy;
      if (x >= 0 && y >= 0 && x < GW && y < GH) block[y * GW + x] = 0;
    }
  }

  const val = new Float32Array(N).fill(1);
  const owner = new Uint8Array(N);
  const src = new Int16Array(N).fill(-1);
  const heap = new Heap();
  const radius = [];

  for (const s of sites) {
    if (!s.owner) continue;
    const cx = Math.floor(s.x * GPX), cy = Math.floor(s.y * GPX);
    let found = -1;
    for (let r = 0; r <= 4 && found < 0; r++) {
      for (let dy = -r; dy <= r && found < 0; dy++) for (let dx = -r; dx <= r; dx++) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        const i = y * GW + x;
        if (land[i] && !block[i]) { found = i; break; }
      }
    }
    if (found < 0 || val[found] === 0) continue;
    radius.push(BUILDINGS[s.building].radius);
    val[found] = 0; owner[found] = polityIndex[s.owner]; src[found] = radius.length - 1;
    heap.push(0, found);
  }

  while (heap.n > 0) {
    const i = heap.pop();
    const v = heap.out;
    if (v > val[i]) continue;
    const x = i % GW, y = (i / GW) | 0;
    const R = radius[src[i]];
    for (let d = 0; d < 16; d++) {
      const dx = DIRS[d][0], dy = DIRS[d][1];
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = ny * GW + nx;
      if (!land[j] || block[j]) continue;
      if (d >= 4 && d < 8) {
        if (block[y * GW + nx] || block[ny * GW + x]) continue;
      } else if (d >= 8) {
        const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
        if (Math.abs(dx) === 2) { if (block[y * GW + x + sx] || block[ny * GW + x + sx]) continue; }
        else if (block[(y + sy) * GW + x] || block[(y + sy) * GW + nx]) continue;
      }
      const nv = v + DIRS[d][2] / GPX / R;
      if (nv < val[j]) { val[j] = nv; owner[j] = owner[i]; src[j] = src[i]; heap.push(nv, j); }
    }
  }

  // les cases de fleuve vont à la rive voisine la plus proche : le fleuve sert de frontière
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    if (!land[i] || !block[i] || owner[i]) continue;
    let best = 1, o = 0;
    for (let d = 0; d < 8; d++) {
      const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const j = ny * GW + nx;
      if (owner[j] && val[j] < best) { best = val[j]; o = owner[j]; }
    }
    if (o) owner[i] = o;
  }
  return { owner, w: GW, h: GH };
}

/** Remplissage translucide des territoires (les frontières sont tracées à part, en pointillés). */
export function paintTerritory(ter, canvas) {
  const raw = document.createElement('canvas');
  raw.width = ter.w; raw.height = ter.h;
  const rctx = raw.getContext('2d');
  const img = rctx.createImageData(ter.w, ter.h);
  const px = img.data;
  const rgb = [null, ...POLITY_IDS.map((p) => POLITIES[p].rgb)];
  for (let i = 0; i < ter.owner.length; i++) {
    const o = ter.owner[i];
    if (!o) continue;
    const c = rgb[o], k = i * 4;
    px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; px[k + 3] = 96;
  }
  rctx.putImageData(img, 0, 0);
  canvas.width = 1760;
  canvas.height = Math.round((1760 * ter.h) / ter.w);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if ('filter' in ctx) ctx.filter = 'blur(3px)';
  ctx.drawImage(raw, 0, 0, canvas.width, canvas.height);
  if ('filter' in ctx) ctx.filter = 'none';
}

/** Frontières lissées de chaque puissance (Path2D en unités de carte), à tracer en pointillés. */
export function traceBorders(ter) {
  prepare();
  const W = ter.w, H = ter.h;
  const land = coarse.mask;
  const lists = POLITY_IDS.map(() => []);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const o = ter.owner[i];
    if (!o) continue;
    const L = lists[o - 1];
    if (y > 0 && ter.owner[i - W] !== o && land[i - W]) L.push(x, y, x + 1, y);
    if (x < W - 1 && ter.owner[i + 1] !== o && land[i + 1]) L.push(x + 1, y, x + 1, y + 1);
    if (y < H - 1 && ter.owner[i + W] !== o && land[i + W]) L.push(x + 1, y + 1, x, y + 1);
    if (x > 0 && ter.owner[i - 1] !== o && land[i - 1]) L.push(x, y + 1, x, y);
  }
  const key = (x, y) => y * (W + 1) + x;
  const result = [];
  lists.forEach((L, pi) => {
    const m = L.length / 4;
    if (!m) return;
    const starts = new Map();
    const ends = new Set();
    for (let e = 0; e < m; e++) {
      const k0 = key(L[e * 4], L[e * 4 + 1]);
      if (!starts.has(k0)) starts.set(k0, []);
      starts.get(k0).push(e);
      ends.add(key(L[e * 4 + 2], L[e * 4 + 3]));
    }
    const visited = new Uint8Array(m);
    const path = new Path2D();
    const walk = (first) => {
      const v = [[L[first * 4], L[first * 4 + 1]]];
      let cur = first;
      for (;;) {
        visited[cur] = 1;
        v.push([L[cur * 4 + 2], L[cur * 4 + 3]]);
        const cand = starts.get(key(L[cur * 4 + 2], L[cur * 4 + 3]));
        const next = cand && cand.find((c) => !visited[c]);
        if (next === undefined) break;
        cur = next;
      }
      if (v.length < 4) return;
      const kept = v.filter((_, i) => i % 3 === 0 || i === v.length - 1);
      const sm = [kept[0]];
      for (let i = 0; i < kept.length - 1; i++) {
        const a = kept[i], b = kept[i + 1];
        sm.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
      }
      sm.push(kept[kept.length - 1]);
      sm.forEach(([x, y], i) => { if (i === 0) path.moveTo(x / GPX, y / GPX); else path.lineTo(x / GPX, y / GPX); });
    };
    for (let e = 0; e < m; e++) if (!visited[e] && !ends.has(key(L[e * 4], L[e * 4 + 1]))) walk(e);
    for (let e = 0; e < m; e++) if (!visited[e]) walk(e);
    result.push({ polity: POLITY_IDS[pi], path });
  });
  return result;
}

export function shareOf(ter, polity) {
  prepare();
  const o = polityIndex[polity];
  let mine = 0;
  for (let i = 0; i < ter.owner.length; i++) if (ter.owner[i] === o) mine++;
  return coarse.count ? mine / coarse.count : 0;
}
