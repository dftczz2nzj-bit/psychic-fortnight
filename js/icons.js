import { drawPennant } from './flags.js';
import { drawUnitSprite, hasUnitImage } from './unitsprites.js';
// Icônes provisoires dessinées en code (SVG 24×24). À remplacer par de vrais sprites plus tard :
// il suffit de réécrire ces fonctions pour qu'elles renvoient une <img> ou un autre SVG.
const S = (body, extra = '') => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${extra}>${body}</svg>`;

const CLS = {
  inf: S('<path d="M5 21 17 4"/><path d="m15 3 3 3-3 1z" fill="currentColor"/><path d="M4 9h6v5a3 3 0 0 1-6 0z"/>'),
  cav: S('<path d="M6 20c0-5 1-8 4-10l1-4 3 2 4 3v3l-3 1-1 5"/><path d="M10 6 9 3"/><circle cx="14.5" cy="9.5" r=".6" fill="currentColor"/>'),
  art: S('<path d="M3 11h13l3-2v5l-3-2H3z" fill="currentColor" fill-opacity=".25"/><circle cx="8" cy="17" r="3.5"/><path d="M20 12h2"/>'),
  spe: S('<path d="m12 3 2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 16.4 6.8 19.3l1-5.9L3.5 9.2l5.9-.8z"/>'),
  ship: S('<path d="M3 15h18l-3 5H6z" fill="currentColor" fill-opacity=".25"/><path d="M12 3v12"/><path d="M12 4c4 1 6 4 6 9h-6zM12 6c-3 1-5 4-5 7h5"/>'),
};
export const unitIcon = (cls) => CLS[cls] || CLS.inf;

const REL = {
  mu: S('<path d="M5 20V12a7 7 0 0 1 14 0v8z" fill="currentColor" fill-opacity=".2"/><path d="M12 2v3M3 20h18M3 20V9M21 20V9"/>'),
  hi: S('<path d="M6 20 8 13l2-4 2-6 2 6 2 4 2 7z" fill="currentColor" fill-opacity=".2"/><path d="M4 20h16M12 3v-1"/>'),
  bu: S('<path d="M4 20c0-5 3-8 8-8s8 3 8 8z" fill="currentColor" fill-opacity=".2"/><path d="M12 12V3M9 6h6M12 20v-4"/>'),
  sk: S('<path d="M5 20v-8h14v8z"/><path d="M7 12c0-4 2-6 5-8 3 2 5 4 5 8" fill="currentColor" fill-opacity=".3"/><path d="M12 2v2"/>'),
  eu: S('<path d="M6 20V10l6-6 6 6v10z" fill="currentColor" fill-opacity=".2"/><path d="M12 4V1M10.5 2.5h3M10 20v-5h4v5"/>'),
  tr: S('<path d="M12 3v18M7 7h10M8 11h8M9 15h6"/><circle cx="12" cy="5" r="1.2"/>'),
};
const BASE = {
  res: S('<path d="M12 21V9"/><path d="M12 9c-3 0-4-2-4-4 3 0 4 2 4 4zm0 0c3 0 4-2 4-4-3 0-4 2-4 4zm0 5c-3 0-4-2-4-4 3 0 4 2 4 4zm0 0c3 0 4-2 4-4-3 0-4 2-4 4z"/>'),
  urb: S('<path d="M3 20V10l4-3 4 3v10zM13 20V6l4-3 4 3v14z" fill="currentColor" fill-opacity=".2"/><path d="M3 20h18"/>'),
  def: S('<path d="M5 21V9h3V6h2v3h4V6h2v3h3v12z" fill="currentColor" fill-opacity=".2"/><path d="M10 21v-5h4v5"/>'),
  port: S('<circle cx="12" cy="5" r="2"/><path d="M12 7v14M7 11h10M5 15c0 4 3 6 7 6s7-2 7-6"/>'),
  wall: S('<path d="M2 20V8h4v3h4V8h4v3h4V8h4v12z" fill="currentColor" fill-opacity=".2"/>'),
};
// Images de bâtiments (v2) : assets/v2/buildings/manifest.json liste les clés livrées (<clé>_1.webp).
// Une image par niveau ; à défaut le niveau inférieur, puis la version générique, puis le dessin SVG.
const BIMG = new Set();
if (typeof fetch === 'function') fetch('assets/v2/buildings/manifest.json?v=6').then((r) => (r.ok ? r.json() : [])).then((n) => n.forEach((k) => BIMG.add(k.replace(/_1$/, '')))).catch(() => {});
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export const CAT_COLOR = { res: '#6f9a3c', urb: '#c9822b', def: '#b8483c', rel: '#8a5fb0', port: '#3f86b8', wall: '#8b8b86' };
// jeu d'images à utiliser selon la culture
const SETS = {
  urb: { eu: 'eu', ar: 'ar', pe: 'pe', hi: 'hi', sk: 'sk', zh: 'zh', ko: 'ko', ja: 'ja', no: 'no', bu: 'bu', ma: 'ma', af: 'af' },
  fort: { eu: 'eu', ar: 'ar', pe: 'mu', hi: 'hi', sk: 'hi', zh: 'zh', ko: 'ko', ja: 'ja', no: 'no', bu: 'as', ma: 'ma', af: 'af' },
  def: { eu: 'eu', ar: 'ar', pe: 'mu', hi: 'mu', sk: 'mu', zh: 'zh', ko: 'zh', ja: 'ja', no: 'zh', bu: 'zh', ma: 'ar', af: 'ar' },
  port: { eu: 'eu', ar: 'ar', pe: 'ar', af: 'ar', hi: 'in', sk: 'in', zh: 'zh', ko: 'zh', ja: 'ja', no: 'zh', bu: 'ma', ma: 'ma' },
  rel: { eu: 'eu', ar: 'mu', pe: 'mu', hi: 'hi', sk: 'sk', zh: 'zh', ko: 'zh', ja: 'ja', no: 'no', bu: 'bu', ma: 'mu', af: 'af' },
};
export const buildingKey = (cat, culture, lv) => {
  const set = SETS[cat] && SETS[cat][culture];
  const alt = (cat === 'urb' || cat === 'fort') ? { pe: 'mu', sk: 'hi', bu: 'as' }[culture] : null;   // jeu voisin tant que le propre jeu n'est pas livré
  const bases = set ? [`b_${cat}_${set}`, ...(alt ? [`b_${cat}_${alt}`] : []), `b_${cat}`] : [`b_${cat}`];
  for (const base of bases) for (let l = Math.max(1, lv || 1); l >= 1; l--) if (BIMG.has(`${base}_${l}`)) return `${base}_${l}`;
  return null;
};
/** Image de bâtiment représentant un lieu sur la carte (urbain d'abord, sinon défense), ou null. */
const RURAL = { ferme: 'b_ferme', plantation: 'b_plant', mine: 'b_mine', saline: 'b_saline', perles: 'b_perles', foret: 'b_foret' };
export function siteBuildingKey(site) {
  if (site.kind === 'pont') {
    const n = { none: 1, fort: 2 }[site.building] || 3, la = site.lat, lo = site.lon;
    // style selon la région : Himalaya, Asie de l'Est, Asie du Sud-Est, sinon Perse / Inde / monde ottoman
    const st = la >= 27 && lo >= 70 && lo <= 100 ? 'hm' : lo >= 100 && la >= 22 ? 'ea' : lo >= 95 && la < 22 ? 'sea' : 'pm';
    // styles plus précis dès que leurs images existent : Afrique et Nil, Inde ; gués et bacs (« Passage ») ont leur propre image
    const af = (lo < 44 && la < 25) || (la < 12 && lo < 52), inde = lo >= 68 && lo < 95 && la < 27, steppe = la >= 38 && lo >= 45 && lo <= 118, nm = site.name || '';
    if (/^Gué /.test(nm)) { const k = `b_gue_${af ? 'af' : steppe || st === 'pm' ? 'st' : st === 'sea' ? 'ea' : st}`; if (BIMG.has(k)) return k; }
    if (/^Passage /.test(nm)) { const k = `b_bac_${af ? 'af' : st}`; if (BIMG.has(k)) return k; }
    for (const k of [...(af ? [`b_pont_af_${n}`] : inde ? [`b_pont_in_${n}`] : []), `b_pont_${st}_${n}`, `b_pont_${n}`]) if (BIMG.has(k)) return k;
    return null;
  }
  if (site.kind !== 'ville') {
    const pre = RURAL[site.kind]; if (!pre) return null;
    const lv = site.building === 'rural2' ? 2 : 1, la = site.lat, lo = site.lon;
    // variante régionale : Afrique de l'Est, steppe, Moyen-Orient, Inde, Asie de l'Est, Asie du Sud-Est
    const st = (lo < 44 && la < 20) || (la < 12 && lo < 52) ? 'af' : la >= 41 && lo >= 50 && lo <= 122 ? 'st' : lo < 68 ? 'pm' : lo < 95 ? 'in' : (lo >= 100 && la >= 22) || lo >= 118 ? 'ea' : 'sea';
    for (const k of [`${pre}_${st}_${lv}`, `${pre}_${lv}`]) if (BIMG.has(k)) return k;
    return null;
  }
  const lv = site.lv || {};
  const cult = site.culture || 'hi';
  // un seul bâtiment : on montre celui-là ; plusieurs : urbain d'abord, puis défense, religion, port, ressource
  if (lv.urb > 0 && (lv.def > 0 || site.wall > 0)) { const f = buildingKey('fort', cult, lv.urb); if (f && f.startsWith('b_fort')) return f; }
  for (const cat of ['urb', 'def', 'rel', 'port', 'res']) {
    if (lv[cat] > 0) { const k = buildingKey(cat, cult, lv[cat]); if (k) return k; }
  }
  return buildingKey('urb', cult, 1) || null;
}
/** Première image livrée parmi ces clés, ou null. */
export const haveB = (...keys) => keys.find((x) => BIMG.has(x)) || null;
/** Petite traversée d'une route : pont, pontons, gue, bac ou glace, dans le style de la région ; null tant que l'image n'existe pas. */
export function crossKey(type, la, lo) {
  const af = (lo < 44 && la < 25) || (la < 12 && lo < 52), inde = lo >= 68 && lo < 95 && la < 27, steppe = la >= 38 && lo >= 45 && lo <= 118;
  const st = la >= 27 && lo >= 70 && lo <= 100 ? 'hm' : lo >= 100 && la >= 22 ? 'ea' : lo >= 95 && la < 22 ? 'sea' : 'pm';
  if (type === 'pontons') return haveB('b_pontons'); if (type === 'glace') return haveB('b_glace');
  if (type === 'gue') return haveB(`b_gue_${af ? 'af' : steppe || st === 'pm' ? 'st' : st === 'sea' ? 'ea' : st}`);
  if (type === 'bac') return haveB(`b_bac_${af ? 'af' : st}`);
  return haveB(...(af ? ['b_pont_af_1'] : inde ? ['b_pont_in_1'] : []), `b_pont_${st}_1`);
}
/** Image d'un bâtiment nommé (palais, monument, quartier), ou '' tant qu'elle n'est pas dessinée. */
export const bImg = (...keys) => { const k = keys.find((x) => BIMG.has(x)); return k ? `<img class="bimg" loading="lazy" src="assets/v2/buildings/${k}_1.webp?v=8" alt="">` : ''; };
/** Quartier marchand, selon la confrérie qui le tient et son niveau (1 à 3). */
export const quartImg = (net, n) => { return bImg(...[3, 2, 1].filter((x) => x <= n).map((x) => `b_quart_${net}_${x}`)); };
export const catIcon = (cat, culture = 'hi', lv = 0) => {
  const key = buildingKey(cat, culture, lv);
  if (!key) return cat === 'rel' ? REL[culture] || REL.hi : BASE[cat] || BASE.res;
  const num = lv > 0 ? `<i class="rn">${ROMAN[Math.min(lv, 5)]}</i>` : '';
  return `<span class="bicw" style="--bc:${CAT_COLOR[cat] || '#888'}"><img class="bic" src="assets/v2/buildings/${key}_1.webp?v=7" alt="">${num}</span>`;
};


export const ICON = {
  gold: S('<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9 10h6M9 14h6" />'),
  food: BASE.res, flag: S('<path d="M5 21V3M5 4h12l-2 4 2 4H5" fill="currentColor" fill-opacity=".25"/>'),
  sword: S('<path d="m4 20 12-12M14 4h6v6l-9 9zM7 17l-3 3"/>'),
  bell: S('<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>'),
  scroll: S('<path d="M7 4h11a2 2 0 0 1 2 2v12H9a2 2 0 0 1-2-2zM7 4a2 2 0 0 0-2 2v2h2M11 9h6M11 13h6"/>'),
  map: S('<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'),
  crown: S('<path d="m3 8 4 4 5-7 5 7 4-4-2 11H5z" fill="currentColor" fill-opacity=".2"/>'),
  hand: S('<path d="M3 13l5 5 4-1 5-5-3-3-3 1-3-3-5 3zM14 7l3-3 4 4-3 3"/>'),
  hourglass: S('<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>'),
  star: CLS.spe, close: S('<path d="M6 6l12 12M18 6 6 18"/>'),
  eye: S('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
};
export const resIcon = (res) => BASE.res;
/** Vignette illustrée d'une ressource (v2) ; disparaît si l'image manque. */
export const resImg = (id, cls = '') => `<img class="rimg ${cls}" src="assets/v2/resources/r_${id}_1.webp?v=2" alt="" onerror="this.remove()">`;

/** Dessine un petit étendard de force sur le canvas (provisoire). */
export const UI_SCALE = { army: 1, fleet: 1 }; // curseurs de taille des armées et des flottes
export function drawBanner(ctx, x, y, color, men, opts = {}) {
  const { fleet = false, selected = false, enemy = false, pid = null, cls = fleet ? 'ship' : 'inf', cult = 'hi' } = opts;
  ctx.save(); ctx.translate(x, y);
  { const k = fleet ? UI_SCALE.fleet : UI_SCALE.army; ctx.scale(k, k); }
  if (selected) { ctx.beginPath(); ctx.arc(0, -8, 20, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b1a17'; ctx.stroke(); }
  // sprite de l'unité dominante, fanion du royaume planté à côté, effectif en dessous
  const big = hasUnitImage(cls, cult);
  drawUnitSprite(ctx, cls, 0, 6, big ? 32 : 26, { cult, tint: color });
  drawPennant(ctx, pid, big ? 19 : 13, 6, big ? 32 : 27, color);
  const txt = men >= 1000 ? `${(men / 1000).toFixed(men >= 10000 ? 0 : 1)}k` : `${Math.round(men / 50) * 50}`;
  ctx.font = '700 9.5px -apple-system, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width + 8;
  ctx.beginPath(); ctx.roundRect(-w / 2, 8, w, 12, 6); ctx.fillStyle = enemy ? 'rgba(120,20,20,.92)' : 'rgba(27,26,23,.9)'; ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = enemy ? '#ffefe0' : '#fffaf0'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 14.5);
  ctx.restore();
}
