// Terrains : lavis de couleurs par type de région (forêt, plaine, désert…) et décors semés dessus.
import { BBOX } from './data/land.js';
import { WORLD_W, WORLD_H, KX, mulberry32 } from './geo.js';
import { TW, TH, getLandMask } from './territory.js';

// [type, latMin, latMax, lonMin, lonMax] ; les zones suivantes recouvrent les précédentes.
const ZONES = [
  ['steppe', 34, 42, 58, 80],
  ['highland', 28.5, 37, 78, 98],
  ['highland', 31, 38, 66, 77],
  ['dry', 12.5, 22, 74, 80.5],
  ['dry', 21, 26.5, 73, 79],
  ['desert', 24, 30.5, 69, 74.7],
  ['desert', 27.5, 33, 60, 66.5],
  ['desert', 25, 28.5, 58, 66],
  ['desert', 35.5, 40.5, 58, 62.5],
  ['desert', 39.5, 42, 62, 67.5],
  ['desert', 36.5, 40, 78, 90],
  ['desert', 23, 24.6, 68, 71],
  ['plain', 29.5, 32.8, 71, 76.8],
  ['plain', 24, 29.8, 76, 88],
  ['plain', 21.3, 26.2, 87.5, 92.5],
  ['plain', 21, 24.6, 72, 74.2],
  ['plain', 22.6, 25.2, 74, 78.5],
  ['plain', 9.5, 13.6, 78.6, 80.4],
  ['plain', 15.4, 18.2, 79.4, 82.8],
  ['plain', 24.4, 28.2, 67, 70],
  ['plain', 36, 41, 64, 70.5],
  ['plain', 36, 38, 66, 70],
  ['forest', 8, 20.5, 73, 75.9],
  ['forest', 26.4, 28.6, 79, 88],
  ['forest', 18.5, 23.4, 79, 85],
  ['forest', 19, 22.6, 83, 86.6],
  ['forest', 22.5, 29, 91.5, 98],
  ['forest', 5.8, 8, 79.8, 81.2],
  ['forest', 8, 12.6, 75, 77.3],
  ['forest', 21.5, 22.7, 88.3, 90.3],
  ['forest', 4, 22, 94, 98],
  ['forest', 29, 33, 77.5, 80],
];

export const BIOMES = {
  steppe:   { color: [220, 218, 166], trees: 0.0,  tufts: 0.22, label: 'steppe' },
  highland: { color: [206, 190, 156], trees: 0.0,  pine: 0.26 },
  dry:      { color: [226, 208, 152], bush: 0.28,  tufts: 0.1 },
  desert:   { color: [233, 210, 150], dune: 0.34 },
  plain:    { color: [196, 214, 140], field: 0.34, broad: 0.14 },
  forest:   { color: [150, 184, 112], broad: 0.95 },
  base:     { color: [233, 224, 190], bush: 0.06, tufts: 0.06 },
};

function warp(lat, lon) {
  const a = Math.sin(lon * 1.7 + lat * 0.9) * 0.9 + Math.sin(lat * 2.3 - lon * 1.1) * 0.6;
  const b = Math.sin(lat * 1.9 - lon * 0.8) * 0.9 + Math.sin(lon * 2.1 + lat * 1.3) * 0.6;
  return [lat + a * 0.6, lon + b * 0.7];
}

export function biomeAt(lat, lon) {
  const [la, lo] = warp(lat, lon);
  let type = 'base';
  for (const [t, a0, a1, o0, o1] of ZONES) {
    if (la >= a0 && la <= a1 && lo >= o0 && lo <= o1) type = t;
  }
  return type;
}

function toLatLon(x, y) {
  return [BBOX.latMax - y, BBOX.lonMin + x / KX];
}

/** Lavis de couleurs : petite image agrandie en douceur par le navigateur. */
export function paintWash() {
  const w = 150;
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

/** Décors semés : arbres, palmiers, dunes, champs… chacun à une position fixe. */
export function scatterDecor(sites) {
  const mask = getLandMask();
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
  const step = 0.26;
  for (let y = step / 2; y < WORLD_H; y += step) {
    for (let x = step / 2; x < WORLD_W; x += step) {
      const px = x + (rnd() - 0.5) * step * 0.9;
      const py = y + (rnd() - 0.5) * step * 0.9;
      const gx = Math.floor((px / WORLD_W) * TW);
      const gy = Math.floor((py / WORLD_H) * TH);
      if (gx < 0 || gy < 0 || gx >= TW || gy >= TH || !mask[gy * TW + gx]) continue;
      const [lat, lon] = toLatLon(px, py);
      const biome = BIOMES[biomeAt(lat, lon)];
      const r = rnd();
      const near = taken.has(`${Math.floor(px / cell)},${Math.floor(py / cell)}`);
      let kind = null;
      let size = 1;
      let variant = 0;
      if (biome.broad && r < biome.broad * 0.78) {
        const southern = lat < 17 || (lat < 24 && lon > 88);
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
      out.push({ x: px, y: py, kind, variant, size, fade: rnd() });
    }
  }
  out.sort((a, b) => a.y - b.y);
  return out;
}
