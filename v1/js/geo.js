// Repère de la carte : x = longitude (corrigée par cos 24°), y = latitude vers le bas. Unité : degré.
import { BBOX } from './data/land.js';

export const KX = Math.cos((24 * Math.PI) / 180);
export const WORLD_W = (BBOX.lonMax - BBOX.lonMin) * KX;
export const WORLD_H = BBOX.latMax - BBOX.latMin;

export function project(lat, lon) {
  return [(lon - BBOX.lonMin) * KX, BBOX.latMax - lat];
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
