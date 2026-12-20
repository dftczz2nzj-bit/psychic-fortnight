// Sprites de décor illustrés (assets/v2/decor/*.png, fond transparent) — chargés à la demande.
import { project } from './geo.js';

const KEYS = ['mont_neige', 'mont_rocs', 'mont_rond', 'colline', 'foret_feuillus', 'foret_coniferes', 'palmiers', 'jungle', 'bambous',
  'cedres', 'dunes', 'oasis', 'rochers', 'roseaux', 'terrasses', 'herbes', 'volcan', 'mesa', 'mangrove',
  'boutre', 'jonque', 'caraque', 'galion', 'pirogue', 'sampan', 'felouque', 'galere', 'barque_peche', 'radeau',
  'baleine', 'serpent_mer', 'kraken', 'dauphins', 'tortue', 'poisson_volant', 'sirene', 'leviathan', 'requin', 'raie',
  'elephant', 'tigre', 'chameau', 'yack', 'panda', 'rhino', 'lion', 'crocodile', 'singe', 'grues', 'antilope', 'ours', 'cheval',
  'ours_polaire', 'esturgeon', 'phoque', 'dragon', 'phenix', 'astrolabe', 'boussole', 'sextant', 'rose_1', 'rose_2', 'cartouche', 'ancre', 'lanterne', 'anguille', 'baleine_ile', 'crabe_geant', 'galere_fantome', 'hippocampe', 'hydre_mer', 'leviathan_chinois', 'makara', 'meduse', 'naga', 'narval', 'nautile', 'orque', 'poisson_lune', 'poulpe_geant', 'requin_baleine', 'roc', 'serpent_bicephale', 'triton'];

const MYTH = ['amazones', 'griffon', 'licorne', 'sphinx', 'centaure', 'harpie', 'chimere', 'manticore', 'simurgh', 'garuda', 'qilin', 'yeti', 'kitsune', 'haetae', 'fourmis_geantes', 'cynocephale', 'basilic', 'bai_ze', 'tengu', 'lamassu'];

export async function loadDecorSprites() {
  const out = {};
  const load = (name, key) => new Promise((res) => {
    const im = new Image();
    im.onload = () => { out[key] = im; res(); };
    im.onerror = () => res();
    im.src = `assets/v2/decor/${name}.webp?v=12`;
  });
  const ALL = KEYS.concat(MYTH);
  await Promise.all(ALL.map((k) => load(`d_${k}`, k)));
  // variantes 2 à 4 : chargées ensuite, utilisées dès qu'elles sont là
  out.__var = {};
  out.__ready = Promise.all(ALL.flatMap((k) => (out[k] ? [2, 3, 4] : []).map((n) => load(`d_${k}_${n}`, `${k}_${n}`)))).then(() => {
    for (const k of ALL) out.__var[k] = [out[k], out[`${k}_2`], out[`${k}_3`], out[`${k}_4`]].filter(Boolean);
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
  ['elephant', 22, 84, 1], ['elephant', 12, 76, 1], ['elephant', 17, 98, 1], ['elephant', 8, 80.5, 0.9], ['elephant', 25, 92, 1],
  ['tigre', 22.5, 88.5, 1], ['tigre', 21, 80, 1], ['tigre', 45, 130, 1], ['tigre', 17, 106, 0.9],
  ['chameau', 24, 46, 1], ['chameau', 31, 56, 1], ['chameau', 40, 90, 1], ['chameau', 38, 64, 1], ['chameau', 30, 36, 1],
  ['yack', 31, 90, 1], ['yack', 33, 98, 1], ['panda', 30.5, 103, 1], ['rhino', 26.5, 93.5, 1], ['rhino', -7.5, 110, 0.9],
  ['lion', 28, 71, 1], ['lion', 8, 38, 1], ['lion', 33, 44, 1], ['crocodile', 24, 87, 0.9], ['crocodile', 11, 105, 0.9],
  ['singe', 15, 100, 0.9], ['singe', 3, 102, 0.9], ['singe', 11, 77, 0.9], ['grues', 36, 140, 0.9], ['grues', 31, 114, 0.9],
  ['antilope', 27, 74, 1], ['antilope', 12, 42, 1], ['antilope', 47, 100, 1], ['ours', 48, 131, 1], ['ours', 42, 143, 1], ['ours', 49, 95, 1],
  ['cheval', 45, 110, 1], ['cheval', 42, 70, 1], ['cheval', 38, 34, 1], ['phenix', 28, 122, 1],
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
  ['rose_2', 37, 61, 1.6], ['astrolabe', -9, 55, 1.2], ['sextant', 40, 146, 1.2], ['ancre', -9.5, 135, 1], ['boussole', -9, 82, 1.1],
  ['cartouche', -9.5, 70, 1.8],
  // mers intérieures (Caspienne, mer Noire) : hors du test de mer ouverte
  ['esturgeon', 41.5, 50.7, 0.75], ['esturgeon', 38.5, 51.5, 0.65], ['dauphins', 43.2, 34.5, 0.8], ['esturgeon', 44.5, 33, 0.6], ['phoque', 44.8, 51.2, 0.6]
];
export const INLAND_SEA = new Set(['esturgeon@41.5', 'esturgeon@38.5', 'dauphins@43.2', 'esturgeon@44.5', 'phoque@44.8']);
export const SEA_KINDS = new Set(['esturgeon', 'phoque', 'baleine', 'dauphins', 'tortue', 'poisson_volant', 'serpent_mer', 'kraken', 'leviathan', 'sirene', 'requin', 'raie', 'dragon', 'anguille', 'baleine_ile', 'crabe_geant', 'galere_fantome', 'hippocampe', 'hydre_mer', 'leviathan_chinois', 'makara', 'meduse', 'naga', 'narval', 'nautile', 'orque', 'poisson_lune', 'poulpe_geant', 'requin_baleine', 'roc', 'serpent_bicephale', 'triton', 'rose_2', 'astrolabe', 'sextant', 'ancre', 'boussole', 'cartouche']);
export const FAUNA = RAW_FAUNA.map(([k, lat, lon, size]) => { const [x, y] = project(lat, lon); return { k, lat, lon, x, y, size, inland: INLAND_SEA.has(`${k}@${lat}`) }; }).sort((a, b) => a.y - b.y);

/** Une des 4 versions d'un sprite de décor, choisie de façon stable par `seed`. */
let USED = null;   // compteur d'emploi des variantes pendant la cuisson de la carte : on prend d'abord les moins utilisées
export function setVariantUsage(on) { USED = on ? {} : null; }
export function decorImg(dimg, k, seed = 0, x, y) {
  const v = dimg.__var && dimg.__var[k];
  if (v && v.length && USED) {
    const n = v.length, s0 = Math.abs(seed | 0) % n, h = USED[k] || (USED[k] = { n: v.map(() => 0), pts: [] });
    let bi = s0, bs = Infinity;
    for (let j = 0; j < n; j++) {
      const i = (s0 + j) % n; let sc = h.n[i] * 0.02;
      if (x !== undefined) for (const p of h.pts) if (p.i === i) { const d2 = (p.x - x) ** 2 + (p.y - y) ** 2; if (d2 < 400) sc += 1 / (1 + d2 / 25); }   // les voisins (≈20 unités) comptent
      if (sc < bs - 1e-9) { bs = sc; bi = i; }
    }
    h.n[bi]++; if (x !== undefined) h.pts.push({ x, y, i: bi }); return v[bi];
  }
  if (v && v.length) return v[Math.abs(seed | 0) % v.length];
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
