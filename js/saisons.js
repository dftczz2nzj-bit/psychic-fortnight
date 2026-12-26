// Saisons : teinte climatique par région et par mois (calque basse résolution, dessiné sur la terre au-dessus du fond cuit).
import { weather, regionsNear } from './climat.js';
import { WORLD_W, WORLD_H, unproject } from './geo.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (x, m, s) => Math.exp(-((x - m) * (x - m)) / (2 * s * s));
const lerp = (a, b, t) => a + (b - a) * t;
// arrêts [température °C, [r,g,b], alpha]
const RISE = [[-12, [240, 246, 255], 0.85], [-3, [236, 243, 253], 0.66], [3, [120, 98, 66], 0.46], [9, [168, 212, 78], 0.6], [16, [140, 200, 64], 0.56], [26, [120, 160, 58], 0.36]];
const FALL = [[-12, [240, 246, 255], 0.85], [-2, [236, 243, 253], 0.62], [5, [140, 152, 180], 0.34], [11, [200, 84, 30], 0.64], [18, [232, 162, 36], 0.58], [26, [206, 176, 84], 0.2]];
function ramp(stops, T) {
  if (T <= stops[0][0]) return [stops[0][1], stops[0][2]];
  for (let i = 1; i < stops.length; i++) if (T <= stops[i][0]) {
    const [t0, c0, a0] = stops[i - 1], [t1, c1, a1] = stops[i], u = (T - t0) / (t1 - t0);
    return [[lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), lerp(c0[2], c1[2], u)], lerp(a0, a1, u)];
  }
  const l = stops[stops.length - 1]; return [l[1], l[2]];
}
// teinte d'une région (météo de js/climat.js) : neige, boue du dégel, verdure, pluies, crue, récolte, sécheresse
function regionColor(w) {
  const T = w.T;
  let [cr, ar] = ramp(RISE, T), [cf, af] = ramp(FALL, T);
  const k = w.rising ? 1 : 0;
  let col = [lerp(cf[0], cr[0], k), lerp(cf[1], cr[1], k), lerp(cf[2], cr[2], k)], al = lerp(af, ar, k);
  const d = w.ar;
  if (T > 4 && d > 0.3) { const u = Math.min(1, (d - 0.3) / 0.6); col = [lerp(col[0], 214, u), lerp(col[1], 190, u), lerp(col[2], 140, u)]; al *= 1 - 0.5 * u; }
  const mix = (c, a2, u) => { col = [lerp(col[0], c[0], u), lerp(col[1], c[1], u), lerp(col[2], c[2], u)]; al = lerp(al, a2, u); };
  if (T > 8 && d < 0.8) {
    if (w.wet > 0) mix([36, 116, 58], 0.46 + 0.3 * w.wet, w.wet * (1 - d));                       // saison des pluies : vert sombre
    else if (T > 20 && d < 0.6) mix([212, 168, 78], 0.62, 0.8 * (1 - d));                           // saison sèche chaude : brun
  }
  if (w.harvest > 0 && T > 6) mix([226, 188, 60], 0.5, 0.75 * w.harvest);                            // moissons dorées
  if (w.flood > 0) mix([120, 130, 80], 0.42, 0.6 * w.flood);                                          // crue : limon et eau
  if (w.snow > 0.15) mix([240, 246, 255], 0.86, w.snow);
  return [col, al];
}
function colorAt(lat, lon, m) {
  const near = regionsNear(lat, lon); let r = 0, g = 0, b = 0, al = 0;
  for (const [n, wt] of near) { const [c, a] = regionColor(weather(n, lat, m)); r += c[0] * wt; g += c[1] * wt; b += c[2] * wt; al += a * wt; }
  return [[r, g, b], al];
}
const cache = new Map();
// bruit de valeurs (2 octaves) : variation locale de la teinte du sol
const H = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
function vn(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return (H(i, j) * (1 - su) + H(i + 1, j) * su) * (1 - sv) + (H(i, j + 1) * (1 - su) + H(i + 1, j + 1) * su) * sv; }
const nz = (x, y, f, o) => 0.65 * vn(x * f + o, y * f + o * 1.7) + 0.35 * vn(x * f * 2.3 + o * 3, y * f * 2.3 - o);
export function seasonLayer(m) {
  if (cache.has(m)) return cache.get(m);
  const w = 540, h = Math.round((w * WORLD_H) / WORLD_W), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = ((i + 0.5) / w) * WORLD_W, Y = ((j + 0.5) / h) * WORLD_H, [lat, lon] = unproject(X, Y);
    // « par endroit » : le climat local est décalé par un bruit (taches de neige, d'automne, de sécheresse…)
    const dl = (nz(X, Y, 0.55, 3) - 0.5) * 5.5;
    const [col, al] = colorAt(lat + dl, lon, m), k = (j * w + i) * 4, q = nz(X, Y, 1.6, 11) - 0.5, q2 = nz(X, Y, 2.4, 29) - 0.5;
    im.data[k] = Math.max(0, Math.min(255, col[0] + q * 46)); im.data[k + 1] = Math.max(0, Math.min(255, col[1] + q2 * 34)); im.data[k + 2] = Math.max(0, Math.min(255, col[2] - q * 30));
    im.data[k + 3] = Math.min(255, al * (0.8 + q2 * 0.7) * 255);
  }
  x.putImageData(im, 0, 0); cache.set(m, c); return c;
}
const snowC = new Map();
/** Neige au sol du mois : blanc opaque par plaques, plus large au nord et en altitude. */
export function snowLayer(m) {
  if (snowC.has(m)) return snowC.get(m);
  const w = 720, h = Math.round((w * WORLD_H) / WORLD_W), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = ((i + 0.5) / w) * WORLD_W, Y = ((j + 0.5) / h) * WORLD_H, [lat, lon] = unproject(X, Y); let sn = 0; for (const [n, wt] of regionsNear(lat, lon)) sn += weather(n, lat, m).snow * wt;
    const q = nz(X, Y, 0.9, 7) - 0.5, q2 = nz(X, Y, 3.1, 19) - 0.5, a = sm(0.12, 0.62, sn + q * 0.7 + q2 * 0.25), k = (j * w + i) * 4;
    im.data[k] = 244 + q2 * 14; im.data[k + 1] = 248 + q2 * 10; im.data[k + 2] = 255; im.data[k + 3] = (sn > 0.04 ? a : 0) * 235;
  }
  x.putImageData(im, 0, 0); snowC.set(m, c); return c;
}
export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
