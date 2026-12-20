// Les puissances de la carte vers 1536. Couleurs en teinte / saturation / luminosité.
export const POLITIES = {
  pt: { name: 'Portugal (Estado da Índia)', short: 'Portugal', hsl: [222, 65, 50] },
  mu: { name: 'Empire moghol', short: 'Moghols', hsl: [145, 55, 38] },
  gu: { name: 'Sultanat du Gujarat et du Malwa', short: 'Gujarat', hsl: [45, 82, 47] },
  ra: { name: 'Royaumes rajputs', short: 'Rajputs', hsl: [24, 88, 52] },
  be: { name: 'Sultanat du Bengale', short: 'Bengale', hsl: [280, 45, 50] },
  su: { name: 'Afghans du Bihar (Sher Khan)', short: 'Bihar', hsl: [20, 45, 33] },
  de: { name: 'Sultanats du Deccan', short: 'Deccan', hsl: [2, 68, 50] },
  vi: { name: 'Empire de Vijayanagara', short: 'Vijayanagara', hsl: [178, 70, 36] },
  or: { name: "Royaume d'Orissa", short: 'Orissa', hsl: [330, 65, 55] },
  go: { name: 'Royaumes gonds', short: 'Gonds', hsl: [82, 50, 38] },
  ka: { name: 'Sultanat du Cachemire', short: 'Cachemire', hsl: [200, 75, 55] },
  si: { name: 'Sultanat du Sindh', short: 'Sindh', hsl: [262, 50, 62] },
  sa: { name: 'Perse safavide', short: 'Safavides', hsl: [340, 50, 38] },
  uz: { name: 'Khanats ouzbeks', short: 'Ouzbeks', hsl: [210, 50, 30] },
  ke: { name: 'Royaumes du Kerala', short: 'Kerala', hsl: [100, 45, 46] },
  la: { name: 'Royaumes de Ceylan', short: 'Ceylan', hsl: [35, 60, 45] },
  as: { name: 'Assam et Koch', short: 'Assam', hsl: [15, 70, 60] },
  ne: { name: 'Vallée du Népal', short: 'Népal', hsl: [190, 60, 45] },
  nl: { name: 'Provinces-Unies (VOC)', short: 'Hollande', hsl: [30, 88, 55] },
  fr: { name: 'France (Compagnie des Indes)', short: 'France', hsl: [205, 85, 62] },
  gb: { name: 'Compagnie anglaise des Indes', short: 'Angleterre', hsl: [355, 72, 46] },
  ma: { name: 'Confédération marathe', short: 'Marathes', hsl: [38, 92, 50] },
  my: { name: 'Sultanat de Mysore', short: 'Mysore', hsl: [105, 60, 30] },
  ni: { name: 'Nizam de Hyderabad', short: 'Hyderabad', hsl: [300, 40, 45] },
  aw: { name: "Nawabs d'Awadh", short: 'Awadh', hsl: [155, 50, 42] },
  sk: { name: 'Royaume sikh', short: 'Sikhs', hsl: [215, 80, 48] },
  af: { name: 'Afghans (Durrani)', short: 'Afghans', hsl: [185, 45, 34] },
  pr: { name: 'Nawabs du Carnatic et Tanjore', short: 'Carnatic', hsl: [15, 55, 56] },
  tv: { name: 'Royaume de Travancore', short: 'Travancore', hsl: [110, 50, 50] },
  ru: { name: 'Empire russe', short: 'Russie', hsl: [235, 15, 45] },
};

export const POLITY_IDS = Object.keys(POLITIES);

export function hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

for (const p of Object.values(POLITIES)) {
  p.rgb = hslToRgb(...p.hsl);
  p.css = `hsl(${p.hsl[0]} ${p.hsl[1]}% ${p.hsl[2]}%)`;
}

// culture dominante du pouvoir et profil de l'IA
const CULT = { pt: 'eu', nl: 'eu', fr: 'eu', gb: 'eu', ru: 'eu', mu: 'mu', gu: 'mu', be: 'mu', su: 'mu', de: 'mu', ka: 'mu', si: 'mu', sa: 'mu', uz: 'mu', my: 'mu', ni: 'mu', aw: 'mu', af: 'mu', ra: 'hi', vi: 'hi', or: 'hi', ke: 'hi', ma: 'hi', tv: 'hi', pr: 'hi', ne: 'hi', la: 'bu', sk: 'sk', as: 'tr', go: 'tr' };
const PROF_FULL = { exp: 'expansionniste', opp: 'opportuniste', rel: 'religieux', mar: 'marchand', def: 'defensif' };
const PROFILE = { pt: 'mar', nl: 'mar', fr: 'mar', gb: 'exp', ru: 'exp', mu: 'exp', gu: 'opp', be: 'opp', su: 'exp', de: 'opp', ka: 'def', si: 'def', sa: 'opp', uz: 'opp', my: 'exp', ni: 'opp', aw: 'opp', af: 'exp', ra: 'def', vi: 'opp', or: 'def', ke: 'mar', ma: 'exp', tv: 'def', pr: 'def', ne: 'def', la: 'rel', sk: 'exp', as: 'def', go: 'def' };
for (const [id, p] of Object.entries(POLITIES)) { p.id = id; p.culture = CULT[id] || 'hi'; p.profile = PROF_FULL[PROFILE[id] || 'def']; }
