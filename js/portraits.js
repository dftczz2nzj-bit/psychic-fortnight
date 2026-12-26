// Portraits des généraux et gouverneurs : historiques (p_<id>) ou de la civilisation (p_<cult>_<gm|gf|am|af>_<version>, détourés, fond de couleur ajouté par le CSS).
import { POLITIES } from './data/polities.js';
import { PFAC } from './data/portraits_factions.js';
import { FACT } from './data/factions.js';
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
/** Portraits d'une faction : ceux du tri (data/portraits_factions.js), plus les nouveaux p_<civ>_<faction>[_m|_f]_<n>. Version DEV du même visage si elle existe. */
const POOL = {};
/** Portraits montrés seulement en mode DEV. */
const DEVONLY = new Set(['p_zh_gf_2', 'p_zh_gf_5']), devOn = () => typeof window !== 'undefined' && !!window.__dev;
const famUrl = (x) => {
  const F = FACT[x.fam]; if (!F) return ''; const k = F.id + (F.s === 'x' ? (x.female ? '_f' : '_m') : ''); let L = POOL[k];
  if (!L) { L = POOL[k] = (PFAC[k] || '').split(' ').filter((q) => q && HAVE.has(q)); for (let n = 1; HAVE.has(`p_${k}_${n}`); n++) L.push(`p_${k}_${n}`); }
  if (!devOn()) L = L.filter((q) => !DEVONLY.has(q)); if (!L.length) return ''; const q = L[hash(x.id) % L.length], m = q.match(/^(.*)_(\d+)$/), d = `${m[1]}_dv_${m[2]}`; return `assets/v2/portraits/${typeof window !== 'undefined' && window.__dev && HAVE.has(d) ? d : q}.webp?v=7`;
};

/** URL du portrait d'une personne (x.pk : 'g' homme de guerre, 'v' homme de cour), ou '' si aucun n'est disponible. */
export function portraitUrl(kind, x) {
  if (!ready) return '';
  if (!x.fictional) {
    for (const id of [x.id, ALIAS[x.id], x.gv, ALIAS[x.gv]]) if (id && HAVE.has(`p_${id}`)) return `assets/v2/portraits/p_${id}_1.webp?v=7`;
  }
  const pol = POLITIES[x.k];
  const base = CULT[pol ? pol.culture : 'hi'] || 'hi';
  if (x.fictional && famUrl(x)) return famUrl(x);
  const cat = ((x.pk || kind) === 'v' ? 'a' : 'g') + (x.female ? 'f' : 'm');
  for (const c of [base, ...(NEAR[base] || [])]) {
    const n = countOf(c, cat);
    if (n) { let i = 1 + (hash(x.id) % n); if (!devOn()) while (DEVONLY.has(`p_${c}_${cat}_${i}`)) i = 1 + (i % n); return pick(c, cat, i); }
  }
  return '';
}
