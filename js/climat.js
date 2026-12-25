// Climat et météo par RÉGION (les 62 terres de REGION_LABELS) : température, neige, pluie, crue, récolte, cols fermés.
// Sert à la teinte saisonnière (saisons.js), aux vivres (récolte), à la vitesse des armées et aux routes fermées (engine/war.js).
import { REGION_LABELS } from './data/labels.js';
const M = (a, b) => { const o = []; for (let m = a; m !== (b % 12) + 1 || !o.length; m = (m % 12) + 1) { o.push(m); if (o.length > 12) break; if (m === b) break; } return o; };
// mois humains 1..12 -> index 0..11
const mm = (...r) => { const s = new Set(); for (const x of r) { if (Array.isArray(x)) { const [a, b] = x; let m = a; for (let k = 0; k < 13; k++) { s.add(m - 1); if (m === b) break; m = m % 12 + 1; } } else s.add(x - 1); } return s; };
// ar : aridité 0-1 ; alt : °C en moins (altitude) ; ct : continentalité (amplitude) ; dT : °C en plus ; sn : °C en moins pour la neige (hiver) ;
// wet : mois de pluies ; fl : mois de crue ; hv : mois de récolte ; pass : mois où les cols sont fermés ; ty : saison des typhons/cyclones (mer)
const P = {
  'Égypte': { ar: .96, dT: 2, ct: .9, fl: mm([7, 10]), hv: mm(3, 4, 11) },
  'Nubie': { ar: .97, dT: 3, fl: mm([8, 10]), hv: mm(3, 4) },
  'Soudan': { ar: .6, dT: 3, wet: mm([6, 9]), fl: mm(8, 9), hv: mm(10, 11) },
  'Abyssinie': { alt: 6, wet: mm([6, 9]), hv: mm(11, 12, 1) },
  'Somalie': { ar: .85, dT: 3, wet: mm(4, 5, 10, 11), hv: mm(7, 8) },
  'Côte swahilie': { dT: 1, wet: mm([3, 5], 11), hv: mm(7, 8) },
  'Hedjaz': { ar: .97, dT: 4, hv: mm(8, 9, 10) },
  'Arabie': { ar: .97, dT: 4, ct: 1.1, hv: mm(8, 9, 10) },
  'Yémen': { alt: 5, ar: .5, wet: mm(7, 8), hv: mm(10, 11) },
  'Oman': { ar: .85, dT: 3, wet: mm(7, 8, 9), hv: mm(6, 7) },
  'Syrie': { ar: .5, hv: mm(5, 6, 9, 10), wet: mm([11, 3]) },
  'Mésopotamie': { ar: .75, dT: 3, fl: mm(4, 5), hv: mm(5, 6), wet: mm([12, 3]) },
  'Anatolie': { alt: 4, ct: 1.1, hv: mm(7, 8, 9), wet: mm([11, 4]), sn: 2 },
  'Caucase': { alt: 6, hv: mm(8, 9, 10), wet: mm([4, 6]), pass: mm([11, 3]), sn: 3 },
  'Perse': { ar: .7, alt: 4, dT: 1, ct: 1.2, hv: mm(6, 7, 9), wet: mm([12, 3]) },
  'Khorassan': { ar: .6, alt: 4, ct: 1.3, hv: mm(6, 7, 9) },
  'Transoxiane': { ar: .55, alt: 2, ct: 1.4, hv: mm(7, 8, 9, 10) },
  'Steppe kirghize': { ar: .5, alt: 2, ct: 1.6, hv: mm(7, 8) },
  'Turkestan oriental': { ar: .9, alt: 4, ct: 1.5, hv: mm(7, 8, 9) },
  'Tibet': { ar: .5, alt: 16, ct: 1.0, hv: mm(9), pass: mm([11, 4]), sn: 2 },
  'Gobi': { ar: .92, alt: 3, ct: 1.6, hv: mm(8) },
  'Mongolie': { ar: .5, alt: 4, ct: 1.8, hv: mm(8, 9), sn: 2 },
  'Mandchourie': { ct: 1.7, hv: mm(9, 10), wet: mm(7, 8), sn: 2 },
  'Corée': { ct: 1.3, hv: mm(9, 10), wet: mm(7, 8), ty: mm(8, 9), sn: 2 },
  'Japon': { ct: .85, hv: mm(9, 10), wet: mm(6, 7), ty: mm(8, 9, 10), sn: 8 },
  'Chine du Nord': { ar: .3, ct: 1.5, hv: mm(6, 9, 10), wet: mm(7, 8), fl: mm(7, 8), sn: 2 },
  'Chine du Sud': { ct: 1.0, dT: 1, wet: mm([4, 9]), fl: mm(6, 7), hv: mm(6, 7, 10, 11), ty: mm([7, 10]) },
  'Sichuan': { dT: 1, wet: mm([6, 9]), hv: mm(5, 6, 9, 10) },
  'Yunnan': { alt: 5, wet: mm([6, 9]), hv: mm(9, 10) },
  'Annam': { dT: 1, wet: mm([9, 12]), ty: mm([8, 11]), hv: mm(5, 6, 10, 11) },
  'Tonkin': { dT: 1, wet: mm([5, 9]), ty: mm([7, 9]), hv: mm(6, 11) },
  'Cambodge': { dT: 2, wet: mm([5, 10]), fl: mm([8, 11]), hv: mm(11, 12) },
  'Siam': { dT: 2, wet: mm([5, 10]), fl: mm([8, 10]), hv: mm(11, 12) },
  'Birmanie': { dT: 2, wet: mm([5, 10]), fl: mm([7, 9]), hv: mm(11, 12) },
  'Malaisie': { dT: 1, wet: mm([10, 12]), hv: mm(3, 4, 9, 10) },
  'Sumatra': { wet: mm([10, 3]), hv: mm(3, 4, 9) },
  'Java': { wet: mm([11, 3]), hv: mm(4, 5, 9, 10) },
  'Bornéo': { wet: mm([10, 3]), hv: mm(3, 4) },
  'Célèbes': { wet: mm([12, 4]), hv: mm(4, 5, 9) },
  'Philippines': { wet: mm([6, 10]), ty: mm([7, 10]), hv: mm(10, 11) },
  'Formose': { wet: mm([5, 9]), ty: mm([7, 10]), hv: mm(6, 7, 10, 11) },
  'Nouvelle-Guinée': { wet: mm([11, 3]), hv: mm(5, 6) },
  'Sibérie': { ct: 1.7, alt: 0, hv: mm(8, 9), sn: 3 },
  'Plateau iranien': { ar: .8, alt: 5, ct: 1.3, hv: mm(6, 7, 9) },
  'Hindoustan': { dT: 3, wet: mm([6, 9]), fl: mm([7, 9]), hv: mm(3, 4, 10, 11) },
  'Pendjab': { dT: 2, ct: 1.2, wet: mm(7, 8), fl: mm(7, 8), hv: mm(4, 5, 10) },
  'Rajputana': { dT: 3, ar: .7, wet: mm(7, 8), hv: mm(3, 4, 10, 11) },
  'Gujarat': { dT: 3, ar: .45, wet: mm([6, 9]), hv: mm(10, 11, 3) },
  'Malwa': { dT: 3, wet: mm([6, 9]), hv: mm(10, 11, 3) },
  'Deccan': { dT: 3, wet: mm([6, 9]), hv: mm(10, 11, 2, 3) },
  'Carnatic': { dT: 4, wet: mm(10, 11, 12), ty: mm([10, 11]), hv: mm(1, 2, 9) },
  'Bengale': { dT: 3, wet: mm([6, 9]), fl: mm([7, 9]), ty: mm(4, 5, 10, 11), hv: mm(4, 5, 11, 12) },
  'Assam': { dT: 2, wet: mm([5, 9]), fl: mm([6, 9]), hv: mm(11, 12) },
  'Orissa': { dT: 3, wet: mm([6, 9]), ty: mm(10, 11), hv: mm(11, 12) },
  'Malabar': { dT: 3, wet: mm([6, 9]), hv: mm(10, 11, 1, 2) },
  'Sindh': { dT: 4, ar: .88, fl: mm([7, 9]), hv: mm(4, 5, 10) },
  'Cachemire': { alt: 7, ct: 1.0, hv: mm(9, 10), pass: mm([11, 4]), sn: 3 },
  'Afghanistan': { alt: 5, ar: .6, ct: 1.4, hv: mm(6, 7, 9), pass: mm([12, 3]), sn: 2 },
  'Baloutchistan': { ar: .93, dT: 2, hv: mm(5, 6) },
  'Népal': { alt: 6, wet: mm([6, 9]), hv: mm(10, 11), pass: mm([12, 3]) },
  'Ceylan': { dT: 3, wet: mm([5, 9], [10, 12]), hv: mm(2, 3, 8, 9) },
  'Himalaya': { alt: 16, wet: mm([6, 8]), hv: mm(9, 10), pass: mm([11, 4]), sn: 2 },
};
// ancres supplémentaires pour les grandes régions (le plus proche d'un point décide de la région)
const EXTRA = [['Sibérie', 62, 95], ['Sibérie', 56, 125], ['Sibérie', 57, 65], ['Mandchourie', 50, 128], ['Arabie', 20, 50], ['Arabie', 28, 42], ['Tibet', 33, 95], ['Tibet', 31, 80],
  ['Gobi', 42, 110], ['Steppe kirghize', 50, 75], ['Steppe kirghize', 48, 55], ['Chine du Nord', 38, 117], ['Chine du Nord', 35, 108], ['Chine du Sud', 24, 114], ['Chine du Sud', 30, 118], ['Perse', 30, 52], ['Plateau iranien', 33, 60],
  ['Hindoustan', 25, 84], ['Hindoustan', 29.5, 77.4], ['Hindoustan', 28.4, 77.6], ['Hindoustan', 26.8, 82.6], ['Himalaya', 31.4, 78.4], ['Himalaya', 30.1, 79.7], ['Deccan', 17, 76], ['Sumatra', 3, 98], ['Sumatra', -3, 104], ['Bornéo', 0, 112], ['Nouvelle-Guinée', -5, 145], ['Mongolie', 48, 108], ['Turkestan oriental', 41, 87], ['Soudan', 11, 30], ['Anatolie', 38, 31], ['Anatolie', 39, 38]];
const ANCH = [];
for (const [n, lat, lon, t] of REGION_LABELS) if (t === 'land') ANCH.push([n, lat, lon]);
for (const a of EXTRA) ANCH.push(a);
const DEF = { ar: 0, alt: 0, ct: 1, dT: 0, sn: 0 };
const prof = (n) => Object.assign({}, DEF, P[n] || {});
export function regionAt(lat, lon) {
  let best = null, bd = 1e9; const c = Math.cos(lat * Math.PI / 180);
  for (const a of ANCH) { const dy = lat - a[1], dx = (lon - a[2]) * c; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = a[0]; } }
  return best;
}
/** régions voisines pondérées par la distance (fondu doux des teintes entre provinces) */
export function regionsNear(lat, lon) {
  const c = Math.cos(lat * Math.PI / 180), best = new Map();
  for (const a of ANCH) { const dy = lat - a[1], dx = (lon - a[2]) * c, d = Math.sqrt(dx * dx + dy * dy); const w = 1 / Math.pow(d + 1.2, 3.2); best.set(a[0], Math.max(best.get(a[0]) || 0, w)); }
  const arr = [...best].sort((x, y) => y[1] - x[1]).slice(0, 4), tot = arr.reduce((q, x) => q + x[1], 0);
  return arr.map(([n, w]) => [n, w / tot]);
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mem = (set, m) => !set ? 0 : set.has(m) ? 1 : (set.has((m + 11) % 12) || set.has((m + 1) % 12)) ? 0.35 : 0;
function temp(lat, p, m) {
  const a = Math.abs(lat), north = lat >= 0 ? 1 : -1;
  const mean = 27.5 - 0.0074 * a * a - p.alt + p.dT, amp = 0.28 * a * p.ct * (1 - 0.35 * p.ar * 0);
  return mean + north * amp * Math.cos(((m + 0.5 - 6.5) / 12) * Math.PI * 2);
}
const cache = new Map();
/** météo d'une région pour un mois (0 = janvier) à une latitude donnée (la latitude affine la température) */
export function weather(reg, lat, m) {
  const k = reg + '|' + Math.round(lat) + '|' + m; let w = cache.get(k); if (w) return w;
  const p = prof(reg), T = temp(lat, p, m), Tn = temp(lat, p, (m + 1) % 12), Tp = temp(lat, p, (m + 11) % 12);
  const winter = lat >= 0 ? (m <= 2 || m >= 10) : (m >= 4 && m <= 8);
  const Te = T - (winter ? p.sn : 0);
  const snow = sm(1, -6, Te) * (1 - 0.6 * p.ar), cold = sm(5, -2, T);
  const rising = (Tn - Tp) > 0;
  const mud = rising && T > -3 && T < 7 ? 1 - Math.abs(T - 2) / 5 : 0;
  const wet = Math.min(1, mem(p.wet, m)), flood = mem(p.fl, m), harvest = mem(p.hv, m) >= 1 ? 1 : mem(p.hv, m) * 0.5;
  const pass = p.pass && p.pass.has(m) ? 1 : 0, ty = mem(p.ty, m);
  const heat = sm(33, 40, T) * (0.5 + 0.5 * p.ar);
  w = { reg, T, snow, cold, mud, wet, flood, harvest, pass, ty, heat, ar: p.ar, rising, alt: p.alt };
  // vitesse des armées à pied : neige, boue du dégel, pluies, crues, chaleur
  let v = 1; v *= 1 - 0.45 * snow * (p.alt >= 10 ? 1.3 : 1); v *= 1 - 0.28 * mud; v *= 1 - 0.38 * wet * (1 - p.ar); v *= 1 - 0.3 * flood; v *= 1 - 0.2 * heat;
  w.speed = Math.max(0.3, v);
  w.sea = Math.max(0.5, 1 - 0.3 * ty - 0.15 * snow);
  cache.set(k, w); return w;
}
export const HARVEST_MULT = 1.5;                       // vivres produits pendant les mois de récolte de la région
export const regionOfSite = (s) => s._reg || (s._reg = regionAt(s.lat, s.lon));
export const weatherOfSite = (s, m) => weather(regionOfSite(s), s.lat, m);
/** une liaison terrestre est fermée si elle franchit la limite d'une région à cols fermés pendant ses mois de neige */
export function edgeClosed(a, b, m) {
  const ra = regionOfSite(a), rb = regionOfSite(b);
  if (ra === rb) return false;
  const pa = prof(ra).pass, pb = prof(rb).pass;
  return !!((pa && pa.has(m)) || (pb && pb.has(m)));
}
export function describe(s, m) {
  const w = weatherOfSite(s, m), out = [];
  if (w.snow > 0.55) out.push('neige'); else if (w.snow > 0.2) out.push('gel');
  if (w.mud > 0.45) out.push('dégel et boue');
  if (w.flood > 0.6) out.push('crue'); if (w.wet > 0.6 && w.ar < .6) out.push('pluies');
  if (w.heat > 0.6) out.push('canicule');
  if (w.harvest >= 1) out.push('récolte');
  if (w.ty > 0.6) out.push('tempêtes');
  return out;
}

/** neige au sol (0..1) pour un mois (fractionnaire autorisé) ; dT = écart de température de l'année */
export function snowAt(reg, lat, me, dT = 0) {
  const p = prof(reg), i0 = Math.floor(me), w = me - i0, f = (m) => { m = ((m % 12) + 12) % 12; const T = temp(lat, p, m) + dT, win = lat >= 0 ? (m <= 2 || m >= 10) : (m >= 4 && m <= 8); return sm(1, -6, T - (win ? p.sn : 0)) * (1 - 0.6 * p.ar); };
  return f(i0) * (1 - w) + f(i0 + 1) * w;
}
/** climat d'une année : { shift (mois, <0 = saisons en avance), dT (°C) } ; mode n/e/l/a (normale, précoce-froide, tardive-douce, selon l'année) */
export function yearClimate(mode, year) {
  if (mode === 'e') return { shift: -0.8, dT: -2 };
  if (mode === 'l') return { shift: 0.8, dT: 2 };
  if (mode !== 'a') return { shift: 0, dT: 0 };
  let h = (Math.imul(year | 0, 2654435761) ^ 0x9e3779b9) >>> 0; const r = () => { h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x7f4a7c15) >>> 0; return h / 4294967296; };
  const dT = (r() + r() - 1) * 2.2, shift = Math.max(-1, Math.min(1, dT * 0.35 + (r() - 0.5) * 0.5));
  return { shift, dT };
}
