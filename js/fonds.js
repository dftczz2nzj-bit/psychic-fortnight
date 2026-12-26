// Fonds dessinés des fiches : motif de chaque confrérie, et vue gravée derrière une ville. Tout est en SVG, sans image à charger.
import { NETS } from './data/reseaux.js';
const uri = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;
const S = (d, w = 1.4) => `<path d='${d}' fill='none' stroke='#f6e7c1' stroke-width='${w}' stroke-linejoin='round'/>`, F = (d) => `<path d='${d}' fill='#f6e7c1'/>`, O = (x, y, r) => `<circle cx='${x}' cy='${y}' r='${r}' fill='#f6e7c1'/>`, R = (x, y, r, w = 1.3) => `<circle cx='${x}' cy='${y}' r='${r}' fill='none' stroke='#f6e7c1' stroke-width='${w}'/>`;
/** Motifs inspirés des étoffes, bois et céramiques que chaque réseau fabriquait ou transportait. */
const MOTIF = {
  juifs: [32, 32, S('M0 32V14Q0 2 16 2Q32 2 32 14V32M8 32V16Q8 9 16 9Q24 9 24 16V32') + O(16, 20, 2)],                              // arcades et balcons de bois
  armeniens: [36, 36, S('M18 3C24 10 24 14 18 18C12 14 12 10 18 3M18 33C24 26 24 22 18 18C12 22 12 26 18 33M3 18C10 12 14 12 18 18C14 24 10 24 3 18M33 18C26 12 22 12 18 18C22 24 26 24 33 18')],   // fleur des carreaux de Djoulfa
  chinois: [40, 20, S('M0 20A20 20 0 0 1 40 20M7 20A13 13 0 0 1 33 20M14 20A6 6 0 0 1 26 20M-20 10A20 20 0 0 1 20 10M20 10A20 20 0 0 1 60 10', 1.1)],                                   // vagues de porcelaine
  banians: [34, 34, S('M17 28C8 28 6 18 13 13C17 10 22 7 20 3C27 8 29 28 17 28') + O(16, 21, 2.4) + O(3, 3, 1.4) + O(31, 31, 1.4)],                                                  // cotonnade imprimée
  hadramis: [28, 28, S('M0 9L7 2L14 9L21 2L28 9M0 15L7 8L14 15L21 8L28 15') + F('M5 28V20H9V28ZM19 28V20H23V28Z')],                                                               // frises des maisons-tours
  parsis: [30, 30, S('M0 15A15 15 0 0 0 30 15M-15 0A15 15 0 0 0 15 0M15 0A15 15 0 0 0 45 0M-15 30A15 15 0 0 0 15 30M15 30A15 15 0 0 0 45 30', 1.1) + O(15, 22, 1.6)],              // soie brodée
  marakkars: [26, 26, S('M13 0L26 13L13 26L0 13Z', 1.1) + O(13, 13, 3) + O(0, 0, 2) + O(26, 0, 2) + O(0, 26, 2) + O(26, 26, 2)],                                                   // perles
  bugis: [36, 36, S('M6 0V36M12 0V36M30 0V36M0 6H36M0 12H36M0 30H36', 1.1) + `<rect x='6' y='6' width='6' height='6' fill='#f6e7c1' opacity='.6'/>`],                              // sarong à carreaux
  boukhariotes: [28, 40, S('M14 2L26 20L14 38L2 20Z') + F('M14 11L20 20L14 29L8 20Z') + S('M0 0L4 5M28 0L24 5M0 40L4 35M28 40L24 35')],                                            // ikat
  multanis: [34, 34, S('M17 3L21 13L31 17L21 21L17 31L13 21L3 17L13 13Z') + R(17, 17, 4) + O(0, 0, 2.4) + O(34, 0, 2.4) + O(0, 34, 2.4) + O(34, 34, 2.4)],                         // carreaux bleus de Multan
  huis: [40, 26, S('M0 20L10 7L18 17L27 4L40 20M4 24L10 16L15 24M22 24L28 14L35 24', 1.2)],                                                                                       // montagnes de la route du thé
};
const memo = {};
/** Style CSS (attribut style) du fond d'une confrérie. */
export function netBg(k) { return (memo[k] ||= (() => { const [w, h, b] = MOTIF[k]; return `background:linear-gradient(100deg,rgba(24,18,12,.82) 25%,rgba(24,18,12,.35)),${uri(w, h, `<g opacity='.42'>${b}</g>`)},${NETS[k].col}`.replace(/"/g, '&quot;'); })()); }

// Paysage derrière une ville : image gravée de sa région (assets/v2/fonds), version d'hiver s'il y en a une ; simple parchemin tant qu'elle n'existe pas.
const FH = new Set(); if (typeof fetch === 'function') fetch('assets/v2/fonds/manifest.json').then((r) => (r.ok ? r.json() : [])).then((a) => a.forEach((k) => FH.add(k))).catch(() => {});
const GH = new Set(); if (typeof fetch === 'function') fetch('assets/v2/galantes/manifest.json').then((r) => (r.ok ? r.json() : [])).then((a) => a.forEach((k) => GH.add(k))).catch(() => {});
/** Portrait avec son décor d'une femme engagée pour une intrigue, ou '' tant qu'il n'existe pas. */
export const galanteUrl = (art) => (GH.has(`${art}_1`) ? `assets/v2/galantes/${art}_1.webp` : '');
const LAND = { desert: 'Nubie,Soudan,Arabie,Baloutchistan,Rajputana,Somalie,Gobi,Turkestan oriental', oasis: 'Égypte,Mésopotamie,Sindh', plateaux: 'Abyssinie,Yémen', levant: 'Syrie,Anatolie,Caucase', iran: 'Perse,Khorassan,Plateau iranien,Afghanistan', steppe: 'Transoxiane,Steppe kirghize,Mongolie', himalaya: 'Tibet,Népal,Himalaya,Cachemire', gange: 'Hindoustan,Pendjab,Bengale,Assam', deccan: 'Deccan,Malwa,Orissa,Carnatic,Gujarat', tropique: 'Côte swahilie,Malabar,Ceylan,Malaisie,Sumatra,Bornéo,Célèbes,Philippines,Nouvelle-Guinée', rizieres: 'Java,Siam,Birmanie,Cambodge,Annam', karst: 'Chine du Sud,Sichuan,Yunnan,Tonkin', loess: 'Chine du Nord', japon: 'Japon', taiga: 'Mandchourie,Corée,Sibérie', cote_aride: 'Hedjaz,Oman', cote_pins: 'Formose' };
const SHORE = { desert: 'cote_aride', plateaux: 'cote_aride', iran: 'cote_aride', gange: 'tropique', deccan: 'tropique', rizieres: 'tropique', karst: 'cote_pins', loess: 'cote_pins', taiga: 'cote_pins' };
const OF = {}; for (const k in LAND) for (const r of LAND[k].split(',')) OF[r] = k;
export function landOf(s, region) { const k = OF[region] || 'gange'; return s.coastal ? SHORE[k] || k : k; }
/** Style CSS du fond d'une ville. */
export function cityBg(s, month, region) {
  const k = landOf(s, region), w = month <= 1 || month === 11 ? `f_${k}_h` : `f_${k}`, f = [`${w}_1`, `${w}_2`, `f_${k}_1`, `f_${k}_2`].find((x) => FH.has(x));
  return f ? `background-image:url(assets/v2/fonds/${f}.webp)` : 'background:radial-gradient(ellipse at 50% 85%,#efe3c6,#d9c69b 60%,#b99f6d)';
}
