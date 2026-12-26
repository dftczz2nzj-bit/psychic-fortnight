// Drapeaux historiques simplifiés, dessinés en code (canvas). Repère : rectangle 0..w × 0..h.
import { POLITIES2 } from './data/polities2.js';
import { drawFlagSpec } from './flags2.js';
const TAU = Math.PI * 2;
const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const crescent = (c, col, bg, x, y, r) => { disc(c, col, x, y, r); disc(c, bg, x + r * 0.38, y, r * 0.82); };
const star = (c, col, x, y, r, n = 5) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); };
const sun = (c, col, x, y, r, rays = 12) => { disc(c, col, x, y, r * 0.55); c.strokeStyle = col; c.lineWidth = Math.max(1, r * 0.14); for (let i = 0; i < rays; i++) { const a = (i * TAU) / rays; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); } };
const hstripes = (c, w, h, cols) => cols.forEach((col, i) => rect(c, col, 0, (h * i) / cols.length, w, h / cols.length + 0.5));
const border = (c, col, w, h, t) => { c.strokeStyle = col; c.lineWidth = t * 2; c.strokeRect(0, 0, w, h); };
const pennant = (c, col, w, h, swallow = true) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); if (swallow) { c.lineTo(w * 0.8, h / 2); c.lineTo(w, h); } else c.lineTo(w, h / 2 + 0.01); c.lineTo(0, h); c.closePath(); c.fill(); };

const FLAGS = {
  // Croix de l'Ordre du Christ sur fond blanc
  pt: (c, w, h) => { rect(c, '#f4f1e6', 0, 0, w, h); rect(c, '#c4161c', w * 0.4, h * 0.12, w * 0.2, h * 0.76); rect(c, '#c4161c', w * 0.18, h * 0.38, w * 0.64, h * 0.24); rect(c, '#f4f1e6', w * 0.46, h * 0.2, w * 0.08, h * 0.6); rect(c, '#f4f1e6', w * 0.26, h * 0.44, w * 0.48, h * 0.12); },
  mu: (c, w, h) => { rect(c, '#1f6b3a', 0, 0, w, h); sun(c, '#e9b92b', w / 2, h / 2, h * 0.36, 16); border(c, '#e9b92b', w, h, h * 0.06); },
  gu: (c, w, h) => { rect(c, '#e6b422', 0, 0, w, h); crescent(c, '#1d6f3a', '#e6b422', w / 2, h / 2, h * 0.3); },
  ra: (c, w, h) => { rect(c, '#e8751a', 0, 0, w, h); sun(c, '#f6d02a', w / 2, h / 2, h * 0.34, 14); },
  be: (c, w, h) => { rect(c, '#6a2d8f', 0, 0, w, h); crescent(c, '#f3eddc', '#6a2d8f', w / 2, h / 2, h * 0.28); },
  su: (c, w, h) => { rect(c, '#5a3a22', 0, 0, w, h); crescent(c, '#e6c16a', '#5a3a22', w * 0.42, h / 2, h * 0.26); star(c, '#e6c16a', w * 0.64, h / 2, h * 0.14); },
  de: (c, w, h) => { rect(c, '#b3202a', 0, 0, w, h); crescent(c, '#f3eddc', '#b3202a', w / 2, h / 2, h * 0.3); star(c, '#f3eddc', w * 0.66, h * 0.5, h * 0.1); },
  vi: (c, w, h) => { rect(c, '#f2a21c', 0, 0, w, h); sun(c, '#a8231f', w * 0.36, h / 2, h * 0.28, 10); crescent(c, '#a8231f', '#f2a21c', w * 0.68, h / 2, h * 0.22); },
  or: (c, w, h) => { rect(c, '#c92a4a', 0, 0, w, h); sun(c, '#f6d02a', w / 2, h / 2, h * 0.3, 8); disc(c, '#c92a4a', w / 2, h / 2, h * 0.1); },
  go: (c, w, h) => { rect(c, '#356b2a', 0, 0, w, h); star(c, '#e6c16a', w / 2, h / 2, h * 0.3, 6); disc(c, '#356b2a', w / 2, h / 2, h * 0.1); },
  ka: (c, w, h) => { rect(c, '#2a8fd0', 0, 0, w, h); crescent(c, '#fff', '#2a8fd0', w / 2, h / 2, h * 0.28); },
  si: (c, w, h) => { rect(c, '#7a55b8', 0, 0, w, h); crescent(c, '#fff', '#7a55b8', w * 0.45, h / 2, h * 0.26); star(c, '#fff', w * 0.66, h / 2, h * 0.13); },
  // Lion et soleil safavide
  sa: (c, w, h) => { hstripes(c, w, h, ['#1d7a3e', '#f3eddc', '#c4161c']); disc(c, '#e6b422', w / 2, h / 2, h * 0.2); disc(c, '#f3eddc', w / 2, h / 2, h * 0.1); },
  uz: (c, w, h) => { rect(c, '#1f4f8f', 0, 0, w, h); crescent(c, '#e6c16a', '#1f4f8f', w * 0.36, h / 2, h * 0.28); star(c, '#e6c16a', w * 0.64, h / 2, h * 0.12); },
  ke: (c, w, h) => { rect(c, '#2e8b3a', 0, 0, w, h); rect(c, '#b3202a', 0, h * 0.78, w, h * 0.22); disc(c, '#e6c16a', w / 2, h * 0.42, h * 0.22); },
  la: (c, w, h) => { rect(c, '#8a1a1f', 0, 0, w, h); border(c, '#e6b422', w, h, h * 0.07); disc(c, '#e6b422', w / 2, h / 2, h * 0.22); disc(c, '#8a1a1f', w / 2, h / 2, h * 0.1); },
  as: (c, w, h) => { rect(c, '#b3202a', 0, 0, w, h); c.fillStyle = '#e6b422'; for (let i = 0; i < 3; i++) { const x = w * (0.2 + i * 0.3); c.beginPath(); c.moveTo(x, h * 0.2); c.lineTo(x + w * 0.1, h * 0.5); c.lineTo(x, h * 0.8); c.lineTo(x - w * 0.1, h * 0.5); c.closePath(); c.fill(); } },
  // Double fanion du Népal
  ne: (c, w, h) => { rect(c, '#e8e4d4', 0, 0, w, h); c.fillStyle = '#c4161c'; c.beginPath(); c.moveTo(w * 0.1, h * 0.05); c.lineTo(w * 0.85, h * 0.5); c.lineTo(w * 0.35, h * 0.5); c.lineTo(w * 0.85, h * 0.95); c.lineTo(w * 0.1, h * 0.95); c.closePath(); c.fill(); c.strokeStyle = '#1f4fa0'; c.lineWidth = h * 0.08; c.stroke(); disc(c, '#fff', w * 0.27, h * 0.7, h * 0.09); },
  // Prinsenvlag
  nl: (c, w, h) => hstripes(c, w, h, ['#e8731a', '#f4f1e6', '#21468b']),
  fr: (c, w, h) => { rect(c, '#f4f1e6', 0, 0, w, h); c.fillStyle = '#e6b422'; for (const [x, y] of [[0.5, 0.3], [0.28, 0.66], [0.72, 0.66]]) { c.beginPath(); c.ellipse(w * x, h * y, h * 0.1, h * 0.17, 0, 0, TAU); c.fill(); } border(c, '#1f3a8a', w, h, h * 0.05); },
  // Pavillon de la Compagnie : 13 bandes, canton Union
  gb: (c, w, h) => { for (let i = 0; i < 13; i++) rect(c, i % 2 ? '#f4f1e6' : '#c4161c', 0, (h * i) / 13, w, h / 13 + 0.5); rect(c, '#1c2f6e', 0, 0, w * 0.46, h * 0.54); rect(c, '#f4f1e6', w * 0.19, 0, w * 0.08, h * 0.54); rect(c, '#f4f1e6', 0, h * 0.23, w * 0.46, h * 0.08); rect(c, '#c4161c', w * 0.21, 0, w * 0.04, h * 0.54); rect(c, '#c4161c', 0, h * 0.25, w * 0.46, h * 0.04); },
  // Bhagwa Jhenda
  ma: (c, w, h) => { rect(c, 'rgba(0,0,0,0)', 0, 0, w, h); pennant(c, '#f08a12', w, h); },
  my: (c, w, h) => { rect(c, '#b3202a', 0, 0, w, h); c.strokeStyle = '#f4f1e6'; c.lineWidth = h * 0.08; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w * (0.1 + i * 0.25), 0); c.lineTo(w * (0.35 + i * 0.25), h); c.stroke(); } },
  ni: (c, w, h) => { rect(c, '#2c2a6b', 0, 0, w, h); crescent(c, '#e6c16a', '#2c2a6b', w / 2, h / 2, h * 0.3); star(c, '#e6c16a', w * 0.67, h * 0.35, h * 0.1); },
  aw: (c, w, h) => { rect(c, '#2e7d52', 0, 0, w, h); c.fillStyle = '#e6c16a'; for (const dy of [-0.16, 0.16]) { c.beginPath(); c.ellipse(w / 2, h * (0.5 + dy), w * 0.22, h * 0.09, dy * 1.2, 0, TAU); c.fill(); } },
  sk: (c, w, h) => { rect(c, '#f08a12', 0, 0, w, h); c.strokeStyle = '#1f3a8a'; c.lineWidth = h * 0.09; c.beginPath(); c.arc(w / 2, h / 2, h * 0.24, 0, TAU); c.stroke(); rect(c, '#1f3a8a', w / 2 - h * 0.04, h * 0.14, h * 0.08, h * 0.72); },
  af: (c, w, h) => { rect(c, '#1a1a1a', 0, 0, w, h); sun(c, '#f4f1e6', w / 2, h / 2, h * 0.3, 8); },
  pr: (c, w, h) => { rect(c, '#2f8f4a', 0, 0, w, h); crescent(c, '#f4f1e6', '#2f8f4a', w * 0.4, h / 2, h * 0.28); star(c, '#f4f1e6', w * 0.66, h / 2, h * 0.14); },
  tv: (c, w, h) => { rect(c, '#b3202a', 0, 0, w, h); c.fillStyle = '#f4f1e6'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.2, h * 0.3, 0.5, 0, TAU); c.fill(); c.strokeStyle = '#b3202a'; c.lineWidth = 1; c.beginPath(); c.arc(w / 2, h / 2, h * 0.12, 0, 4); c.stroke(); },
  ru: (c, w, h) => hstripes(c, w, h, ['#f4f1e6', '#1f4fa0', '#c4161c']),
};

const OWN = {};
/** Drapeaux créés en cours de partie : renvoie true si l'un d'eux a changé (les images en cache sont alors refaites). */
export function syncFlags(polities) {
  let ch = false; for (const id in polities) { const v = polities[id].flag || null; if ((OWN[id] || null) === v) continue; ch = true; if (v) OWN[id] = v; else delete OWN[id]; delete cache[id]; for (const k in discs) if (k.startsWith(id + '|')) delete discs[k]; }
  return ch;
}
/** Image d'un drapeau d'après sa description. */
export function specURL(spec) { const cv = document.createElement('canvas'); cv.width = 72; cv.height = 48; drawFlagSpec(cv.getContext('2d'), spec, 0, 0, 72, 48); return cv.toDataURL(); }

/** Dessine le drapeau du royaume pid dans le rectangle (x,y,w,h). */
export function drawFlag(ctx, pid, x, y, w, h, fallback = '#888') {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  const f = FLAGS[pid];
  if (OWN[pid]) { ctx.restore(); drawFlagSpec(ctx, OWN[pid], x, y, w, h); return; }
  if (f) f(ctx, w, h);
  else if (POLITIES2[pid]) { ctx.restore(); drawFlagSpec(ctx, POLITIES2[pid].flag, x, y, w, h); return; }
  else { ctx.fillStyle = fallback; ctx.fillRect(0, 0, w, h); }
  ctx.restore();
}

const cache = {};
/** Drapeau sous forme d'image (data URL) pour les listes HTML. */
export function flagURL(pid, fallback) {
  if (cache[pid]) return cache[pid];
  const cv = document.createElement('canvas'); cv.width = 72; cv.height = 48;
  const c = cv.getContext('2d'); drawFlag(c, pid, 0, 0, 72, 48, fallback);
  return (cache[pid] = cv.toDataURL());
}
export const hasFlag = (pid) => pid in FLAGS || pid in POLITIES2;

/** Petit fanion à queue d'hirondelle aux couleurs du royaume, planté sur une hampe (x,y = pied, h = hauteur). */
export function drawPennant(c, pid, x, y, h, color, ink = '#2b1d12') {
  const w = h * 0.7, ph = h * 0.38, top = y - h;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, top - h * 0.04); c.strokeStyle = ink; c.lineWidth = 1; c.stroke();
  c.save(); c.beginPath();
  c.moveTo(x, top); c.quadraticCurveTo(x + w * 0.5, top - ph * 0.12, x + w, top + ph * 0.04);
  c.lineTo(x + w * 0.8, top + ph * 0.5); c.lineTo(x + w, top + ph * 0.96);
  c.quadraticCurveTo(x + w * 0.5, top + ph * 0.8, x, top + ph); c.closePath();
  c.clip();
  if (pid && (FLAGS[pid] || POLITIES2[pid])) drawFlag(c, pid, x, top, w, ph, color); else { c.fillStyle = color; c.fillRect(x, top, w, ph); }
  c.restore();
  c.beginPath();
  c.moveTo(x, top); c.quadraticCurveTo(x + w * 0.5, top - ph * 0.12, x + w, top + ph * 0.04);
  c.lineTo(x + w * 0.8, top + ph * 0.5); c.lineTo(x + w, top + ph * 0.96);
  c.quadraticCurveTo(x + w * 0.5, top + ph * 0.8, x, top + ph); c.closePath();
  c.lineWidth = 0.9; c.strokeStyle = ink; c.stroke();
}

const discs = {};
/** Pastille ronde au drapeau du royaume (image en cache, 96 px) ; sans drapeau connu : couleur unie. */
export function flagDisc(pid, color) {
  const key = (pid || '') + '|' + color; if (discs[key]) return discs[key];
  const S = 96, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d');
  c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2); c.clip();
  if (pid && (FLAGS[pid] || POLITIES2[pid])) drawFlag(c, pid, S / 2 - S * 0.75, 0, S * 1.5, S, color); else { c.fillStyle = color; c.fillRect(0, 0, S, S); }
  c.restore();
  c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2); c.lineWidth = 7; c.strokeStyle = '#fffaf0'; c.stroke();
  c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 2.5, 0, Math.PI * 2); c.lineWidth = 3; c.strokeStyle = 'rgba(30,20,10,0.85)'; c.stroke();
  return (discs[key] = cv);
}
