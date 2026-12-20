// Repère de la carte (v2, Suez -> Japon) : projection de Mercator.
// x = longitude × cos 24°, y = ordonnée de Mercator vers le bas × cos 24°. À 24° de latitude, 1 unité ≈ 1° (comme la v1).
import { BBOX } from './data/land.js';

export const KX = Math.cos((24 * Math.PI) / 180);
const DEG = Math.PI / 180;
export function merc(lat) { return Math.log(Math.tan(Math.PI / 4 + (lat * DEG) / 2)) / DEG; }
const Y_TOP = merc(BBOX.latMax);

export const WORLD_W = (BBOX.lonMax - BBOX.lonMin) * KX;
export const WORLD_H = (Y_TOP - merc(BBOX.latMin)) * KX;

export function project(lat, lon) {
  return [(lon - BBOX.lonMin) * KX, (Y_TOP - merc(lat)) * KX];
}

export function unproject(x, y) {
  const m = Y_TOP - y / KX;
  return [(2 * Math.atan(Math.exp(m * DEG)) - Math.PI / 2) / DEG, BBOX.lonMin + x / KX];
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// petit générateur pseudo-aléatoire reproductible
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
