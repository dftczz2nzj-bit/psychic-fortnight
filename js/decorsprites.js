import { BORDS } from './data/bords.js';
// Sprites de décor illustrés (assets/v2/decor/*.png, fond transparent) — chargés à la demande.
import { project } from './geo.js';
import { FAUNE } from './data/faune_regions.js';
import { SEA_ALL } from './data/placement2.js';

const KEYS = ['mont_neige', 'mont_rocs', 'mont_rond', 'colline', 'foret_feuillus', 'foret_coniferes', 'palmiers', 'jungle', 'bambous',
  'cedres', 'dunes', 'oasis', 'rochers', 'roseaux', 'terrasses', 'herbes', 'volcan', 'mesa', 'mangrove',
  'boutre', 'jonque', 'caraque', 'galion', 'pirogue', 'sampan', 'felouque', 'galere', 'barque_peche', 'radeau',
  'baleine', 'serpent_mer', 'kraken', 'dauphins', 'tortue', 'poisson_volant', 'sirene', 'leviathan', 'requin', 'raie',
  'elephant', 'tigre', 'chameau', 'yack', 'panda', 'rhino', 'lion', 'crocodile', 'singe', 'grues', 'antilope', 'ours', 'cheval',
  'ours_polaire', 'esturgeon', 'phoque', 'dragon', 'phenix', 'astrolabe', 'boussole', 'sextant', 'rose_1', 'rose_2', 'cadran', 'sablier', 'globe_arm', 'cartouche', 'ancre', 'lanterne', 'anguille', 'baleine_ile', 'crabe_geant', 'galere_fantome', 'hippocampe', 'hydre_mer', 'leviathan_chinois', 'makara', 'meduse', 'naga', 'narval', 'nautile', 'orque', 'poisson_lune', 'poulpe_geant', 'requin_baleine', 'roc', 'serpent_bicephale', 'triton',
  'chaine_aride', 'chaine_forestiere', 'chaine_himalaya', 'chaine_karst', 'chaine_steppe', 'chaine_volcanique',
  'colline_aride', 'colline_boreale', 'colline_mediterraneenne', 'colline_rizieres', 'colline_steppe', 'colline_tempere', 'colline_tropicale',
  'desert_erg', 'desert_gobi', 'desert_hamada', 'desert_iranien', 'desert_rocheux', 'desert_sel', 'desert_taklamakan', 'desert_thar'];

const TREES = ['bouleau', 'meleze', 'pin_parasol', 'cypres', 'olivier', 'acacia', 'baobab', 'palmier_dattier', 'cocotier', 'erable', 'cerisier', 'pin_japonais', 'teck', 'banian', 'peuplier', 'camphrier', 'manguier', 'saxaoul'];
const MYTH = ['amazones', 'griffon', 'licorne', 'sphinx', 'centaure', 'harpie', 'chimere', 'manticore', 'simurgh', 'garuda', 'qilin', 'yeti', 'kitsune', 'haetae', 'fourmis_geantes', 'cynocephale', 'basilic', 'bai_ze', 'tengu', 'lamassu'];

// décors les plus utilisés sur la carte : jusqu'à 6 variantes (les autres 4)
const HIGH = new Set(['cedres', 'dunes', 'foret_feuillus', 'herbes', 'mont_rond', 'rochers']);

export async function loadDecorSprites() {
  const out = {};
  const load = (name, key) => new Promise((res) => {
    const im = new Image();
    im.onload = () => { out[key] = im; res(); };
    im.onerror = () => res();
    im.src = `assets/v2/decor/${name}.webp?v=16`;
  });
  const ALL = [...new Set([...KEYS, ...MYTH, ...TREES, ...Object.values(FAUNE).flat(), ...SEA_ALL])];
  await Promise.all(ALL.map((k) => load(`d_${k}`, k).then(() => (out[k] ? null : load(`d_${k}_1`, k)))));
  // variantes 2 à 4 : chargées ensuite, utilisées dès qu'elles sont là
  out.__var = {};
  out.__ready = Promise.all(ALL.flatMap((k) => (out[k] || KEYS.includes(k) ? (HIGH.has(k) ? [2, 3, 4, 5, 6] : [2, 3, 4]) : []).map((n) => load(`d_${k}_${n}`, `${k}_${n}`)))).then(() => {
    for (const k of ALL) out.__var[k] = [out[k], out[`${k}_2`], out[`${k}_3`], out[`${k}_4`], out[`${k}_5`], out[`${k}_6`]].filter(Boolean);
    out.__varReady = true;
  });
  return out;
}

// décor par type (kind du terrain) -> sprites
export const DECOR_MAP = {
  broad: ['foret_feuillus'], palm: ['palmiers'], pine: ['foret_coniferes', 'cedres'], dune: ['dunes'],
  bush: ['herbes', 'rochers'], tuft: ['herbes', 'roseaux'], field: null,
};

export const SHIP_BY = (lat, lon, i) => {
  if (lon < 78 || (lat > 8 && lon < 100 && i % 2)) return ['boutre', 'felouque', 'galere'][i % 3];
  if (lon > 105) return ['jonque', 'sampan', 'radeau', 'pirogue'][i % 4];
  return ['caraque', 'galion', 'boutre', 'barque_peche'][i % 4];
};

// [sprite, lat, lon, taille]
const RAW_FAUNA = [
  
  
  
  
  
  
  
  ['phenix', 28, 122, 1],
  // bêtes mythologiques (apparaissent quand les sprites existent)
  ['amazones', 47.5, 40, 1.2], ['amazones', 48.5, 52, 1.2], ['griffon', 49, 86, 1], ['griffon', 44, 70, 1], ['licorne', 24, 80, 1], ['sphinx', 29.5, 31, 1.1], ['centaure', 41, 60, 1],
  ['harpie', 38, 36, 1], ['chimere', 36.5, 30, 1], ['manticore', 31, 55, 1], ['simurgh', 35, 50, 1], ['garuda', 20, 79, 1], ['qilin', 32, 112, 1], ['yeti', 28, 88, 1],
  ['kitsune', 36, 138, 0.9], ['haetae', 37, 127.5, 1], ['fourmis_geantes', 33.5, 67, 0.9], ['cynocephale', 21, 93, 1], ['basilic', 30, 35, 0.9], ['bai_ze', 30, 100, 1], ['tengu', 38, 140, 0.9], ['lamassu', 29.9, 52.9, 1.1], ['lamassu', 36.3, 43.2, 1.1],
  // mer
  ['baleine', 6, 66, 1.1], ['baleine', 28, 135, 1.1], ['baleine', 30, 123, 1.1], ['dauphins', 12, 69, 1], ['dauphins', 4, 105, 1],
  ['tortue', -2, 74, 1], ['tortue', 10, 117, 1], ['poisson_volant', 9, 85, 1], ['poisson_volant', 0, 110, 1], ['poisson_volant', -7, 64, 1],
  ['serpent_mer', 7, 92, 1.2], ['kraken', -9, 100, 1.2], ['kraken', 25, 145, 1.2], ['leviathan', -9, 128, 1.2], ['leviathan', 16, 138, 1.2],
  ['sirene', 18, 62, 0.6], ['sirene', 12, 134, 2.4], ['sirene', 33.7, 32.5, 1.1], ['requin', 15, 52, 1], ['requin', 22, 117, 1], ['raie', 13, 91, 1], ['raie', 4, 120, 1], ['dragon', 20, 128, 1.5],
  ['x',0,0,0],
  ['anguille', 8, 60, 1], ['baleine_ile', 33, 140, 1.3], ['crabe_geant', 18, 112, 1], ['galere_fantome', 33, 30, 1], ['hippocampe', -2, 88, 0.8], ['hydre_mer', 21, 63, 1.2], ['leviathan_chinois', 26, 127, 1.3], ['makara', -8, 92, 0.8], ['meduse', 6, 126, 0.8], ['naga', 16, 90, 1], ['narval', 47, 140, 1], ['nautile', -8, 104, 0.8], ['orque', 43, 147, 1], ['poisson_lune', -4, 68, 1], ['poulpe_geant', 2, 80, 1.1], ['requin_baleine', 12, 56, 1.2], ['roc', -5, 52, 1.4], ['serpent_bicephale', 31, 133, 1.1], ['triton', 18, 58, 0.8],
  // cartes
  ['rose_2', 37, 61, 1.6], ['cadran', -3, 76, 1.1], ['sablier', -11, 96, 1.1], ['globe_arm', 17, 66, 1.2], ['rose_1', 24, 140, 1.5], ['astrolabe', -9, 55, 1.2], ['sextant', 40, 146, 1.2], ['ancre', -9.5, 135, 1], ['boussole', -9, 82, 1.1],
  ['cartouche', -9.5, 70, 1.8],
  // mers intérieures (Caspienne, mer Noire) : hors du test de mer ouverte
  ['esturgeon', 41.5, 50.7, 0.75], ['esturgeon', 38.5, 51.5, 0.65], ['dauphins', 43.2, 34.5, 0.8], ['esturgeon', 44.5, 33, 0.6], ['phoque', 44.8, 51.2, 0.6]
];
export const INLAND_SEA = new Set(['esturgeon@41.5', 'esturgeon@38.5', 'dauphins@43.2', 'esturgeon@44.5', 'phoque@44.8']);
export const SEA_KINDS = new Set(['esturgeon', 'phoque', 'baleine', 'dauphins', 'tortue', 'poisson_volant', 'serpent_mer', 'kraken', 'leviathan', 'sirene', 'requin', 'raie', 'dragon', 'anguille', 'baleine_ile', 'crabe_geant', 'galere_fantome', 'hippocampe', 'hydre_mer', 'leviathan_chinois', 'makara', 'meduse', 'naga', 'narval', 'nautile', 'orque', 'poisson_lune', 'poulpe_geant', 'requin_baleine', 'roc', 'serpent_bicephale', 'triton', 'rose_2', 'rose_1', 'cadran', 'sablier', 'globe_arm', 'astrolabe', 'sextant', 'ancre', 'boussole', 'cartouche']);
export const FAUNA = RAW_FAUNA.map(([k, lat, lon, size]) => { const [x, y] = project(lat, lon); return { k, lat, lon, x, y, size, inland: INLAND_SEA.has(`${k}@${lat}`) }; }).sort((a, b) => a.y - b.y);

/** Une des 4 versions d'un sprite de décor, choisie de façon stable par `seed`. */
let USED = null;   // compteur d'emploi des variantes pendant la cuisson de la carte : on prend d'abord les moins utilisées
export function setVariantUsage(on) { USED = on ? {} : null; }
export const TREE_FALLBACK = { bouleau: 'foret_feuillus', meleze: 'foret_coniferes', pin_parasol: 'foret_coniferes', cypres: 'cedres', olivier: 'foret_feuillus', acacia: 'foret_feuillus', baobab: 'foret_feuillus',
  palmier_dattier: 'palmiers', cocotier: 'palmiers', erable: 'foret_feuillus', cerisier: 'foret_feuillus', pin_japonais: 'foret_coniferes', teck: 'foret_feuillus', banian: 'foret_feuillus', peuplier: 'foret_feuillus',
  camphrier: 'foret_feuillus', manguier: 'foret_feuillus', saxaoul: 'herbes' };
const _sv = new Map();
export function bordSev(im) { if (!im || !im.src) return 0; let v = _sv.get(im.src); if (v === undefined) { const m = /\/(d_[^/?]+)\.webp/.exec(im.src); v = m && BORDS[m[1]] ? BORDS[m[1]] : 0; _sv.set(im.src, v); } return v; }
export function decorImg(dimg, k, seed = 0, x, y) {
  if (!(dimg.__var && dimg.__var[k] && dimg.__var[k].length) && !dimg[k] && TREE_FALLBACK[k]) k = TREE_FALLBACK[k];
  const v = dimg.__var && dimg.__var[k];
  if (v && v.length && USED) {
    const n = v.length, s0 = Math.abs(seed | 0) % n, h = USED[k] || (USED[k] = { n: v.map(() => 0), pts: [] });
    let bi = s0, bs = Infinity;
    for (let j = 0; j < n; j++) {
      const i = (s0 + j) % n; let sc = h.n[i] * 0.02 + bordSev(v[i]) * 50;
      if (x !== undefined) for (const p of h.pts) if (p.i === i) { const d2 = (p.x - x) ** 2 + (p.y - y) ** 2; if (d2 < 400) sc += 1 / (1 + d2 / 25); }   // les voisins (≈20 unités) comptent
      if (sc < bs - 1e-9) { bs = sc; bi = i; }
    }
    h.n[bi]++; if (x !== undefined) h.pts.push({ x, y, i: bi }); return v[bi];
  }
  if (v && v.length) { const ok = v.filter((q) => !bordSev(q)), L = ok.length ? ok : v; return L[Math.abs(seed | 0) % L.length]; }
  return dimg[k];
}

/** Attribue une fois pour toutes une variante à chaque élément (selon ses voisins) : l'affichage de près suit ainsi la même règle que le fond figé. */
export function assignVariants(dimg, groups) {
  const saved = USED; USED = {};
  for (const { items, key, pos, seed } of groups) items.forEach((it, i) => {
    const k = key(it, i); if (!k) return; const [x, y] = pos(it);
    const v = dimg.__var && dimg.__var[k]; if (!v || !v.length) return;
    const img = decorImg(dimg, k, seed(it, i), x, y); it._img = img;
  });
  USED = saved;
}

/** Sprite d'un élément de décor (clé imposée par la région, sinon selon son type) et d'une montagne. */
export const decorKey = (d) => d.key || (DECOR_MAP[d.kind] ? DECOR_MAP[d.kind][d.variant % DECOR_MAP[d.kind].length] : null);
export const mountKey = (m, i) => m.key || (m.snow ? 'mont_neige' : (m.s > 1.05 ? 'mont_rocs' : (i % 7 === 0 ? 'colline' : 'mont_rond')));
