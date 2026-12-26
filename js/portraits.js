// Portraits des généraux et gouverneurs : historiques (p_<id>) ou de la civilisation (p_<cult>_<gm|gf|am|af>_<version>, détourés, fond de couleur ajouté par le CSS).
import { POLITIES } from './data/polities.js';
import { ALIAS } from './data/portrait_alias.js';

const HAVE = new Set();
let ready = false;
if (typeof fetch === 'function') fetch('assets/v2/portraits/manifest.json?v=5').then((r) => (r.ok ? r.json() : [])).then((a) => { a.forEach((k) => { HAVE.add(k); HAVE.add(k.replace(/_1$/, '')); }); ready = true; }).catch(() => {});

// civilisation d'un lieu / puissance -> jeu de portraits ; à défaut on emprunte un jeu voisin
const CULT = { eu: 'eu', ar: 'ar', pe: 'pe', mu: 'pe', hi: 'hi', sk: 'sk', zh: 'zh', ja: 'ja', ko: 'ko', no: 'no', bu: 'bu', ma: 'ma', af: 'af', tr: 'hi' };
const NEAR = { no: ['zh', 'pe'], ma: ['ar', 'bu'], af: ['ar'], sk: ['hi'], ar: ['pe'], ko: ['zh'], bu: ['hi', 'zh'], pe: ['ar'], hi: ['pe'], zh: ['ko'], ja: ['zh'], eu: ['ar'] };
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const NUM = {};

function countOf(c, cat) {
  const key = c + cat;
  if (NUM[key] != null) return NUM[key];
  let n = 0; while (HAVE.has(`p_${c}_${cat}_${n + 1}`)) n++;
  return (NUM[key] = n);
}

/** Version DEV du même personnage si elle existe et si le mode DEV est actif ; sinon la version normale. */
const pick = (c, cat, i) => `assets/v2/portraits/p_${c}_${cat}_${typeof window !== 'undefined' && window.__dev && HAVE.has(`p_${c}_${cat}_dv_${i}`) ? 'dv_' : ''}${i}.webp?v=7`;
/** Ambassadeurs : p_<cult>_<em|ef>_<n> ; à défaut, un portrait de gouverneur. */
function envoyUrl(x) {
  const base = CULT[POLITIES[x.k]?.culture] || 'hi', s = x.female ? 'f' : 'm';
  for (const cat of ['e' + s, 'a' + s]) for (const c of cat[0] === 'a' ? [base, ...(NEAR[base] || [])] : [base]) { const n = countOf(c, cat); if (n) return pick(c, cat, 1 + (hash(x.id) % n)); }
  return '';
}

/** URL du portrait d'une personne (général 'g', gouverneur 'v' ou ambassadeur 'amb'), ou '' si aucun n'est disponible. */
export function portraitUrl(kind, x) {
  if (!ready) return '';
  if (kind === 'amb') return envoyUrl(x);
  if (!x.fictional) {
    for (const id of [x.id, ALIAS[x.id]]) if (id && HAVE.has(`p_${id}`)) return `assets/v2/portraits/p_${id}_1.webp?v=7`;
  }
  const pol = POLITIES[x.k];
  const base = CULT[pol ? pol.culture : 'hi'] || 'hi';
  const cat = (kind === 'v' ? 'a' : 'g') + (x.female ? 'f' : 'm');
  for (const c of [base, ...(NEAR[base] || [])]) {
    const n = countOf(c, cat);
    if (n) return pick(c, cat, 1 + (hash(x.id) % n));
  }
  return '';
}
