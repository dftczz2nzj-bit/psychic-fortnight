// Sprites d'unités dessinés en code (provisoires) : silhouettes gravées sur fond de parchemin.
// Repère : pied du sprite en (0,0), hauteur ≈ s, centré horizontalement.
const INK = '#2b1d12', SKIN = '#e9d3a8', CLOTH = '#f3e6c8';
const line = (c, w = 1) => { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; };
const dot = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); c.stroke(); };

function soldier(c, s, cult, tint) {
  // jambes, corps, tête, coiffe, fusil ou lance
  c.beginPath(); c.moveTo(-s * 0.1, 0); c.lineTo(-s * 0.08, -s * 0.28); c.moveTo(s * 0.1, 0); c.lineTo(s * 0.08, -s * 0.28); c.stroke();
  c.beginPath(); c.roundRect(-s * 0.17, -s * 0.62, s * 0.34, s * 0.36, s * 0.05); c.fillStyle = tint; c.fill(); c.stroke();
  dot(c, 0, -s * 0.74, s * 0.11, SKIN);
  c.beginPath();
  if (cult === 'eu') { c.moveTo(-s * 0.14, -s * 0.78); c.lineTo(0, -s * 0.97); c.lineTo(s * 0.14, -s * 0.78); c.closePath(); }
  else { c.ellipse(0, -s * 0.84, s * 0.14, s * 0.09, 0, 0, 7); }
  c.fillStyle = cult === 'eu' ? '#2b1d12' : '#fff6e0'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(s * 0.26, -s * 0.2); c.lineTo(s * 0.2, -s * 1.0); c.stroke(); // arme
  if (cult === 'eu') { c.beginPath(); c.moveTo(s * 0.2, -s * 0.3); c.lineTo(s * 0.26, -s * 0.24); c.stroke(); }
}
function rider(c, s, cult, tint) {
  // cheval
  c.beginPath(); c.ellipse(0, -s * 0.36, s * 0.34, s * 0.16, 0, 0, 7); c.fillStyle = '#c9a877'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(s * 0.26, -s * 0.44); c.lineTo(s * 0.4, -s * 0.66); c.lineTo(s * 0.5, -s * 0.6); c.lineTo(s * 0.34, -s * 0.34); c.closePath(); c.fill(); c.stroke();
  for (const x of [-0.24, -0.1, 0.14, 0.26]) { c.beginPath(); c.moveTo(s * x, -s * 0.26); c.lineTo(s * x - s * 0.03, 0); c.stroke(); }
  c.beginPath(); c.moveTo(-s * 0.34, -s * 0.4); c.quadraticCurveTo(-s * 0.46, -s * 0.3, -s * 0.4, -s * 0.16); c.stroke();
  // cavalier
  c.beginPath(); c.roundRect(-s * 0.1, -s * 0.78, s * 0.2, s * 0.28, s * 0.04); c.fillStyle = tint; c.fill(); c.stroke();
  dot(c, 0, -s * 0.9, s * 0.09, SKIN);
  c.beginPath(); c.moveTo(s * 0.12, -s * 0.5); c.lineTo(s * 0.46, -s * 1.0); c.stroke(); // lance
}
function cannon(c, s, cult) {
  for (const x of [-0.2, 0.18]) { c.beginPath(); c.arc(s * x, -s * 0.17, s * 0.17, 0, 7); c.fillStyle = '#b48a56'; c.fill(); c.stroke(); c.beginPath(); c.moveTo(s * x, -s * 0.17); c.lineTo(s * x, -s * 0.0); c.moveTo(s * x - s * 0.17, -s * 0.17); c.lineTo(s * x + s * 0.17, -s * 0.17); c.stroke(); }
  c.save(); c.translate(-s * 0.02, -s * 0.34); c.rotate(-0.28);
  c.beginPath(); c.roundRect(-s * 0.36, -s * 0.1, s * 0.8, s * 0.2, s * 0.08); c.fillStyle = '#5a4a3a'; c.fill(); c.stroke();
  c.beginPath(); c.rect(s * 0.4, -s * 0.13, s * 0.07, s * 0.26); c.fill(); c.stroke();
  c.restore();
  c.beginPath(); c.moveTo(-s * 0.3, -s * 0.1); c.lineTo(s * 0.0, -s * 0.28); c.stroke();
}
function elephant(c, s, cult, tint) {
  c.beginPath(); c.ellipse(-s * 0.05, -s * 0.46, s * 0.38, s * 0.26, 0, 0, 7); c.fillStyle = '#a79c8e'; c.fill(); c.stroke();
  c.beginPath(); c.ellipse(s * 0.34, -s * 0.54, s * 0.17, s * 0.2, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(s * 0.46, -s * 0.5); c.quadraticCurveTo(s * 0.58, -s * 0.3, s * 0.48, -s * 0.08); c.lineWidth = s * 0.09; c.stroke(); c.lineWidth = 1;
  c.beginPath(); c.moveTo(s * 0.44, -s * 0.42); c.quadraticCurveTo(s * 0.62, -s * 0.4, s * 0.62, -s * 0.28); c.strokeStyle = '#fff6e0'; c.lineWidth = s * 0.05; c.stroke(); line(c, 1);
  for (const x of [-0.28, -0.1, 0.1, 0.24]) { c.beginPath(); c.rect(s * x - s * 0.05, -s * 0.28, s * 0.1, s * 0.28); c.fillStyle = '#a79c8e'; c.fill(); c.stroke(); }
  c.beginPath(); c.roundRect(-s * 0.2, -s * 0.78, s * 0.34, s * 0.16, s * 0.04); c.fillStyle = tint; c.fill(); c.stroke(); // howdah
  dot(c, -s * 0.03, -s * 0.9, s * 0.08, SKIN);
}
function ship(c, s, cult, tint) {
  c.beginPath(); c.moveTo(-s * 0.46, -s * 0.2); c.lineTo(s * 0.46, -s * 0.2); c.lineTo(s * 0.3, -s * 0.02); c.lineTo(-s * 0.3, -s * 0.02); c.closePath(); c.fillStyle = '#6b4a2b'; c.fill(); c.stroke();
  for (const x of [-0.2, 0.14]) {
    c.beginPath(); c.moveTo(s * x, -s * 0.2); c.lineTo(s * x, -s * 0.98); c.stroke();
    c.beginPath(); c.moveTo(s * x + s * 0.02, -s * 0.92); c.quadraticCurveTo(s * x + s * 0.3, -s * 0.66, s * x + s * 0.02, -s * 0.3); c.closePath(); c.fillStyle = CLOTH; c.fill(); c.stroke();
  }
  c.beginPath(); c.moveTo(-s * 0.46, -s * 0.2); c.lineTo(-s * 0.62, -s * 0.3); c.stroke();
  c.beginPath(); c.moveTo(-s * 0.2, -s * 0.98); c.lineTo(-s * 0.2, -s * 1.12); c.lineTo(-s * 0.02, -s * 1.07); c.lineTo(-s * 0.2, -s * 1.02); c.fillStyle = tint; c.fill(); c.stroke();
}

// Images optionnelles : assets/units/manifest.json liste les fichiers disponibles (ex. ["inf_eu","cav_ind"]).
const IMGS = {};
if (typeof fetch === 'function' && typeof Image === 'function') {
  fetch('assets/units/manifest.json').then((r) => (r.ok ? r.json() : [])).then((names) => {
    for (const n of names) { const im = new Image(); im.onload = () => { IMGS[n] = im; }; im.src = `assets/units/${n}.png`; }
  }).catch(() => {});
}
const group = (cult) => (cult === 'eu' ? 'eu' : 'ind');
const pick = (cls, cult) => IMGS[`${cls}_${cult}`] || IMGS[`${cls}_${group(cult)}`];

/** Dessine le sprite de la classe cls ; (x, y) = pied, s = hauteur en pixels ; tint = couleur du royaume. */
export function drawUnitSprite(ctx, cls, x, y, s, { cult = 'hi', tint = '#c44' } = {}) {
  const im = pick(cls, cult);
  if (im) { ctx.drawImage(im, x - s * 0.62, y - s * 1.2, s * 1.24, s * 1.24); return; }
  ctx.save(); ctx.translate(x, y); line(ctx, Math.max(0.8, s * 0.045));
  ctx.beginPath(); ctx.ellipse(0, s * 0.02, s * 0.38, s * 0.07, 0, 0, 7); ctx.fillStyle = 'rgba(43,29,18,.22)'; ctx.fill();
  line(ctx, Math.max(0.8, s * 0.045));
  if (cls === 'cav') rider(ctx, s, cult, tint);
  else if (cls === 'art') cannon(ctx, s, cult);
  else if (cls === 'ship') ship(ctx, s, cult, tint);
  else if (cls === 'spe') { if (cult === 'eu') soldier(ctx, s, cult, tint); else elephant(ctx, s, cult, tint); }
  else soldier(ctx, s, cult, tint);
  ctx.restore();
}

const cache = {};
/** Sprite en data URL pour les listes HTML. */
export function unitSpriteURL(cls, cult = 'hi', tint = '#b9462f') {
  const im = pick(cls, cult); if (im) return im.src;
  const k = cls + cult + tint; if (cache[k]) return cache[k];
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
  const c = cv.getContext('2d'); drawUnitSprite(c, cls, 32, 58, 48, { cult, tint });
  return (cache[k] = cv.toDataURL());
}
export const spriteImg = (cls, cult, tint) => `<img class="usp" src="${unitSpriteURL(cls, cult, tint)}" alt="">`;

export const hasUnitImage = (cls, cult) => !!pick(cls, cult);
