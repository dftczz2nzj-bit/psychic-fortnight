// Saisons : teinte climatique par région et par mois (calque basse résolution, dessiné sur la terre au-dessus du fond cuit).
import { WORLD_W, WORLD_H, unproject } from './geo.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (x, m, s) => Math.exp(-((x - m) * (x - m)) / (2 * s * s));
const lerp = (a, b, t) => a + (b - a) * t;
// arrêts [température °C, [r,g,b], alpha]
const RISE = [[-12, [240, 246, 255], 0.85], [-3, [236, 243, 253], 0.66], [3, [120, 98, 66], 0.46], [9, [140, 196, 80], 0.44], [16, [96, 160, 56], 0.32], [26, [206, 176, 84], 0.2]];
const FALL = [[-12, [240, 246, 255], 0.85], [-2, [236, 243, 253], 0.62], [5, [140, 152, 180], 0.34], [11, [196, 92, 36], 0.48], [18, [232, 170, 40], 0.48], [26, [206, 176, 84], 0.2]];
function ramp(stops, T) {
  if (T <= stops[0][0]) return [stops[0][1], stops[0][2]];
  for (let i = 1; i < stops.length; i++) if (T <= stops[i][0]) {
    const [t0, c0, a0] = stops[i - 1], [t1, c1, a1] = stops[i], u = (T - t0) / (t1 - t0);
    return [[lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), lerp(c0[2], c1[2], u)], lerp(a0, a1, u)];
  }
  const l = stops[stops.length - 1]; return [l[1], l[2]];
}
// température moyenne d'un lieu en °C pour le mois m (0 = janvier), saisonnalité continentale
function temp(lat, lon, m) {
  const a = Math.abs(lat), north = lat >= 0 ? 1 : -1;
  const cont = 0.7 + 0.9 * gauss(lat, 52, 14) * sm(40, 80, lon) * (1 - 0.6 * sm(125, 145, lon)) + 0.5 * gauss(lat, 45, 10) * gauss(lon, 105, 22);   // Sibérie, Mongolie, Mandchourie
  const mean = 27.5 - 0.0074 * a * a, amp = 0.28 * a * cont;
  return mean + north * amp * Math.cos(((m + 0.5 - 6.5) / 12) * Math.PI * 2);
}
function colorAt(lat, lon, m) {
  const T = temp(lat, lon, m), Tn = temp(lat, lon, (m + 1) % 12), Tp = temp(lat, lon, (m + 11) % 12);
  const w = sm(-0.6, 0.6, (Tn - Tp) / 2);                    // 1 = on se réchauffe
  let [cr, ar] = ramp(RISE, T), [cf, af] = ramp(FALL, T);
  let col = [lerp(cf[0], cr[0], w), lerp(cf[1], cr[1], w), lerp(cf[2], cr[2], w)], al = lerp(af, ar, w);
  // déserts : peu d'effet (sauf froid)
  const des = Math.max(gauss(lat, 24, 8) * sm(-18, 0, lon) * (1 - sm(62, 70, lon)) + gauss(lat, 24, 8) * sm(30, 40, lon) * (1 - sm(60, 66, lon)), 0.85 * gauss(lat, 42, 4) * gauss(lon, 98, 18), 0.8 * gauss(lat, 36, 4) * gauss(lon, 85, 8), 0.7 * gauss(lat, 27, 3) * gauss(lon, 71, 5));
  if (T > 4) { const d = Math.min(1, des); col = [lerp(col[0], 214, d), lerp(col[1], 190, d), lerp(col[2], 140, d)]; al *= 1 - 0.55 * d; }
  // mousson d'Asie : saison sèche brune, moiteur verte et sombre en juin-septembre
  const mon = gauss(lat, 18, 11) * sm(66, 78, lon) * (1 - sm(128, 140, lon)) * (1 - 0.5 * des);
  if (mon > 0.05) {
    const wet = Math.max(0, Math.cos(((m - 7.2) / 12) * Math.PI * 2)), pre = gauss(m, 4, 1.2);
    const tm = wet > 0.35 ? [[40, 120, 100], 0.26 + 0.3 * wet] : pre > 0.5 ? [[214, 160, 70], 0.28 + 0.15 * pre] : [[196, 160, 90], 0.3 * (1 - wet)];
    col = [lerp(col[0], tm[0][0], mon), lerp(col[1], tm[0][1], mon), lerp(col[2], tm[0][2], mon)]; al = lerp(al, tm[1], mon);
  }
  // Insulinde / équatorial : pluies toute l'année, léger vert
  const eq = gauss(lat, 0, 8) * sm(95, 105, lon);
  if (eq > 0.05) { col = [lerp(col[0], 70, eq * 0.8), lerp(col[1], 130, eq * 0.8), lerp(col[2], 92, eq * 0.8)]; al = lerp(al, 0.3, eq * 0.8); }
  return [col, al];
}
const cache = new Map();
export function seasonLayer(m) {
  if (cache.has(m)) return cache.get(m);
  const w = 360, h = Math.round((w * WORLD_H) / WORLD_W), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [lat, lon] = unproject(((i + 0.5) / w) * WORLD_W, ((j + 0.5) / h) * WORLD_H), [col, al] = colorAt(lat, lon, m), k = (j * w + i) * 4;
    im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2]; im.data[k + 3] = Math.min(255, al * 255);
  }
  x.putImageData(im, 0, 0); cache.set(m, c); return c;
}
export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
