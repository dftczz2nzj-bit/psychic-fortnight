import { desertKey } from './relief_keys.js';
// Terrains (v2) : la carte des biomes (assets/v2/biomes.png, une case = 0,1°) colore le lavis et décide des décors.
import { BBOX } from './data/land.js';
import { WORLD_W, WORLD_H, mulberry32, unproject } from './geo.js';

export const BIOME_NAMES = ['sea', 'base', 'steppe', 'highland', 'dry', 'desert', 'plain', 'forest', 'jungle', 'taiga', 'paddy', 'alpine', 'plateau'];
const RES = 0.1;
let GRID = null, GW = 0, GH = 0;

/** Charge la grille des biomes (à appeler une fois avant de créer le rendu). */
export async function loadBiomes(url = 'assets/v2/biomes.png') {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = GW = img.width; c.height = GH = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, GW, GH).data;
  GRID = new Uint8Array(GW * GH);
  // l'image est en niveaux de gris indexés : l'indice du biome est la valeur du canal rouge
  for (let i = 0; i < GRID.length; i++) GRID[i] = d[i * 4];
}

export const BIOMES = {
  sea:      { color: [233, 224, 190] },
  base:     { color: [233, 224, 190], bush: 0.06, tufts: 0.06 },
  steppe:   { color: [220, 218, 166], tufts: 0.22 },
  highland: { color: [206, 190, 156], pine: 0.26 },
  dry:      { color: [226, 208, 152], bush: 0.28, tufts: 0.1 },
  desert:   { color: [233, 210, 150], dune: 0.34 },
  plain:    { color: [196, 214, 140], field: 0.34, broad: 0.14 },
  forest:   { color: [150, 184, 112], broad: 0.95 },
  jungle:   { color: [118, 164, 98], broad: 1.0 },
  taiga:    { color: [176, 190, 146], pine: 0.8 },
  paddy:    { color: [176, 208, 128], field: 0.5, broad: 0.1 },
  alpine:   { color: [222, 220, 210], pine: 0.12, tufts: 0.1 },
  plateau:  { color: [214, 200, 160], tufts: 0.16, bush: 0.07 },
};

export function biomeAt(lat, lon) {
  if (!GRID) return 'base';
  const c = Math.min(GW - 1, Math.max(0, Math.floor((lon - BBOX.lonMin) / RES)));
  const r = Math.min(GH - 1, Math.max(0, Math.floor((BBOX.latMax - lat) / RES)));
  return BIOME_NAMES[GRID[r * GW + c]] || 'base';
}

export function isLandAt(lat, lon) { return biomeAt(lat, lon) !== 'sea'; }

function toLatLon(x, y) { return unproject(x, y); }

/** Lavis de couleurs : petite image agrandie en douceur par le navigateur. */
export function paintWash() {
  const w = 900;
  const h = Math.round((w * WORLD_H) / WORLD_W);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const rnd = mulberry32(5);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const [lat, lon] = toLatLon(((i + 0.5) / w) * WORLD_W, ((j + 0.5) / h) * WORLD_H);
      const col = BIOMES[biomeAt(lat, lon)].color;
      const k = (j * w + i) * 4;
      const v = 0.96 + rnd() * 0.08;
      img.data[k] = col[0] * v; img.data[k + 1] = col[1] * v; img.data[k + 2] = col[2] * v; img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Essence d'arbre propre à la région (null = sprite par défaut du type). rr : tirage fixe dans [0,1[. */
function regionTree(kind, lat, lon, rr) {
  const pick = (L) => { let a = 0; for (const [k, p] of L) { a += p; if (rr < a) return k; } return undefined; };
  if (kind === 'palm') return lat > 18 && lat < 36 && lon < 62 ? pick([['palmier_dattier', 0.7]]) : pick([['cocotier', 0.4]]);
  if (kind === 'pine') {
    if (lat > 45 && lon > 70) return pick([['meleze', 0.45]]);
    if (lat > 28 && lat < 42 && lon < 45) return pick([['pin_parasol', 0.45]]);
    if (lat > 28 && lat < 40 && lon >= 45 && lon < 72) return pick([['cypres', 0.4]]);
    if (lon > 125 && lat < 46) return pick([['pin_japonais', 0.5]]);
    return undefined;
  }
  if (kind === 'bush') return lat > 37 && lat < 47 && lon > 78 && lon < 112 ? pick([['saxaoul', 0.5]]) : undefined;
  if (kind !== 'broad') return undefined;
  if (lat > 46) return pick([['bouleau', 0.35]]);
  if (lat > 36 && lon > 58 && lon < 92) return pick([['peuplier', 0.4]]);
  if (lat > 33 && lon > 126) return pick([['erable', 0.3], ['cerisier', 0.15]]);
  if (lat > 28 && lat < 42 && lon < 45) return pick([['olivier', 0.35]]);
  if (lat < 18 && lon < 50) return pick([['acacia', 0.45], ['baobab', 0.12]]);
  if (lat > 12 && lat < 28 && lon > 34 && lon < 58) return pick([['acacia', 0.3]]);
  if (lat > 22 && lat < 32 && lon > 105 && lon < 125) return pick([['camphrier', 0.3]]);
  if (lat > 10 && lat < 26 && ((lon > 92 && lon < 102) || (lon > 72 && lon < 86))) return pick([['teck', 0.3], ['manguier', 0.12], ['banian', 0.1]]);
  if (lat < 28 && lon > 66 && lon < 108) return pick([['manguier', 0.15], ['banian', 0.1]]);
  return undefined;
}

/** Décors semés : arbres, palmiers, dunes, champs… chacun à une position fixe. */
export function scatterDecor(sites) {
  const rnd = mulberry32(99);
  const out = [];
  // grille d'exclusion autour des lieux (on garde leur zone dégagée)
  const cell = 0.5;
  const taken = new Set();
  for (const s of sites) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      taken.add(`${Math.floor(s.x / cell) + dx},${Math.floor(s.y / cell) + dy}`);
    }
  }
  const step = 0.3;
  for (let y = step / 2; y < WORLD_H; y += step) {
    for (let x = step / 2; x < WORLD_W; x += step) {
      const px = x + (rnd() - 0.5) * step * 0.9;
      const py = y + (rnd() - 0.5) * step * 0.9;
      if (px < 0 || py < 0 || px >= WORLD_W || py >= WORLD_H) continue;
      const [lat, lon] = toLatLon(px, py);
      const bname = biomeAt(lat, lon);
      if (bname === 'sea') continue;
      const biome = BIOMES[bname];
      const r = rnd();
      const near = taken.has(`${Math.floor(px / cell)},${Math.floor(py / cell)}`);
      let kind = null;
      let size = 1;
      let variant = 0;
      if (biome.broad && r < biome.broad * 0.78) {
        const southern = bname === 'jungle' || lat < 17;
        if (southern && rnd() < 0.5) { kind = 'palm'; size = 0.9 + rnd() * 0.3; }
        else { kind = 'broad'; variant = Math.floor(rnd() * (rnd() < 0.2 ? 5 : 3)); size = 0.8 + rnd() * 0.5; }
      } else if (biome.pine && r < biome.pine) { kind = 'pine'; variant = Math.floor(rnd() * 2); size = 0.8 + rnd() * 0.5; }
      else if (biome.field && r < biome.field * 0.6) { kind = 'field'; variant = Math.floor(rnd() * 3); size = 0.9 + rnd() * 0.4; }
      else if (biome.broad === undefined && biome.field && r < biome.field * 0.6 + 0.12) { kind = 'broad'; variant = Math.floor(rnd() * 3); size = 0.6 + rnd() * 0.4; }
      else if (biome.dune && r < biome.dune) { kind = 'dune'; size = 0.8 + rnd() * 0.6; }
      else if (biome.bush && r < biome.bush) { kind = 'bush'; variant = Math.floor(rnd() * 2); size = 0.8 + rnd() * 0.4; }
      else if (biome.tufts && r < biome.tufts) { kind = 'tuft'; size = 0.8 + rnd() * 0.5; }
      if (!kind) continue;
      if (near && kind !== 'tuft') { if (rnd() < 0.8) continue; }
      let key;
      const rr = Math.abs(Math.sin(px * 127.1 + py * 311.7) * 43758.5453) % 1;
      if ((kind === 'broad' || kind === 'palm') && (bname === 'jungle' || (lat < 22 && lon > 95)) && rr < 0.35) key = 'jungle';
      else if (kind === 'broad' && lat > 22 && lat < 33 && lon > 100 && lon < 122 && rr < 0.25) key = 'bambous';
      else if ((kind === 'broad' || kind === 'palm') && lat < 26 && rr < 0.5 && [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].some(([a, b]) => !isLandAt(lat + a, lon + b))) key = 'mangrove';
      else if (kind === 'dune' && rr < 0.025) key = 'oasis';
      else if (kind === 'dune' && desertKey(lat, lon)) key = desertKey(lat, lon);
      else key = regionTree(kind, lat, lon, rr);
      out.push({ x: px, y: py, kind, variant, size, fade: rnd(), key });
    }
  }
  out.sort((a, b) => a.y - b.y);
  return out;
}
