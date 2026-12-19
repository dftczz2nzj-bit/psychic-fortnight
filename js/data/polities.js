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
