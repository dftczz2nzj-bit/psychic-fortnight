// Portraits des généraux et gouverneurs : historiques (p_<id>, p_gv_<id>) ou de la civilisation (p_<cult>_<gm|gf|am|af><NN>).
import { POLITIES } from './data/polities.js';

const HAVE = new Set();
let ready = false;
if (typeof fetch === 'function') fetch('assets/v2/portraits/manifest.json?v=2').then((r) => (r.ok ? r.json() : [])).then((a) => { a.forEach((k) => HAVE.add(k.replace(/_1$/, ''))); ready = true; }).catch(() => {});

// civilisation d'un lieu / puissance -> jeu de portraits ; à défaut on emprunte un jeu voisin
const CULT = { eu: 'eu', ar: 'ar', pe: 'pe', mu: 'pe', hi: 'hi', sk: 'sk', zh: 'zh', ja: 'ja', ko: 'ko', no: 'no', bu: 'bu', ma: 'ma', af: 'af', tr: 'hi' };
const NEAR = { no: ['zh', 'pe'], ma: ['ar', 'bu'], af: ['ar'], sk: ['hi'], ar: ['pe'], ko: ['zh'], bu: ['hi', 'zh'], pe: ['ar'], hi: ['pe'], zh: ['ko'], ja: ['zh'], eu: ['ar'] };
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const NUM = {};

function countOf(c, cat) {
  const key = c + cat;
  if (NUM[key] != null) return NUM[key];
  let n = 0; while (HAVE.has(`p_${c}_${cat}${String(n + 1).padStart(2, '0')}`)) n++;
  return (NUM[key] = n);
}

/** URL du portrait d'une personne (général 'g' ou gouverneur 'v'), ou '' si aucun n'est disponible. */
export function portraitUrl(kind, x) {
  if (!ready) return '';
  const hist = kind === 'v' ? `p_gv_${x.id}` : `p_${x.id}`;
  if (!x.fictional && HAVE.has(hist)) return `assets/v2/portraits/${hist}_1.webp?v=4`;
  if (!x.fictional && kind === 'v' && HAVE.has(`p_${x.id}`)) return `assets/v2/portraits/p_${x.id}_1.webp?v=4`;
  const pol = POLITIES[x.k];
  const base = CULT[pol ? pol.culture : 'hi'] || 'hi';
  const cat = (kind === 'v' ? 'a' : 'g') + (x.female ? 'f' : 'm');
  for (const c of [base, ...(NEAR[base] || [])]) {
    const n = countOf(c, cat);
    if (n) return `assets/v2/portraits/p_${c}_${cat}${String(1 + (hash(x.id) % n)).padStart(2, '0')}_1.webp?v=4`;
  }
  return '';
}
