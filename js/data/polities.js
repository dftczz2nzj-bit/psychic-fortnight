// Les puissances de la carte vers 1536. Couleurs en teinte / saturation / luminosité.
import { POLITIES2 } from './polities2.js';
// v2 Orient : les puissances viennent de polities2.js (culture, profil et drapeau inclus).
export const POLITIES = POLITIES2;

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

