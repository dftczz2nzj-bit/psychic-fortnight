// Le territoire découle du contrôle des lieux : chaque case de terre revient au lieu dont elle est
// la plus proche *par rapport à son rayon d'influence*. Un fort ou une grande ville pèse donc plus
// qu'un hameau. Hors du rayon de tout lieu possédé, la case n'est à personne.
import { BUILDINGS } from './data/buildings.js';
import { POLITY_IDS, POLITIES } from './data/polities.js';
import { LAND_RINGS } from './data/land.js';
import { WORLD_W, WORLD_H, project } from './geo.js';

export const TW = 1000;
export const TH = Math.round((TW * WORLD_H) / WORLD_W);
const PX = TW / WORLD_W; // cases par unité

let landMask = null;
let landCount = 0;

function buildLandMask() {
  const c = document.createElement('canvas');
  c.width = TW; c.height = TH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  for (const ring of LAND_RINGS) {
    ring.forEach(([lon, lat], i) => {
      const [x, y] = project(lat, lon);
      if (i === 0) ctx.moveTo(x * PX, y * PX); else ctx.lineTo(x * PX, y * PX);
    });
    ctx.closePath();
  }
  ctx.fill('evenodd');
  const data = ctx.getImageData(0, 0, TW, TH).data;
  const mask = new Uint8Array(TW * TH);
  landCount = 0;
  for (let i = 0; i < mask.length; i++) {
    mask[i] = data[i * 4 + 3] > 127 ? 1 : 0;
    landCount += mask[i];
  }
  return mask;
}

const polityIndex = Object.fromEntries(POLITY_IDS.map((p, i) => [p, i + 1]));

export function computeTerritory(sites) {
  if (!landMask) landMask = buildLandMask();
  const owner = new Uint8Array(TW * TH);
  const best = new Float32Array(TW * TH).fill(1);

  for (const s of sites) {
    if (!s.owner) continue;
    const R = BUILDINGS[s.building].radius;
    const o = polityIndex[s.owner];
    const x0 = Math.max(0, Math.floor((s.x - R) * PX));
    const x1 = Math.min(TW - 1, Math.ceil((s.x + R) * PX));
    const y0 = Math.max(0, Math.floor((s.y - R) * PX));
    const y1 = Math.min(TH - 1, Math.ceil((s.y + R) * PX));
    for (let gy = y0; gy <= y1; gy++) {
      const dy = (gy + 0.5) / PX - s.y;
      for (let gx = x0; gx <= x1; gx++) {
        const i = gy * TW + gx;
        if (!landMask[i]) continue;
        const dx = (gx + 0.5) / PX - s.x;
        const d = Math.sqrt(dx * dx + dy * dy) / R;
        if (d < best[i]) { best[i] = d; owner[i] = o; }
      }
    }
  }
  return owner;
}

/** Peint la grille de propriétaires dans un canvas : remplissage translucide + frontières. */
export function paintTerritory(owner, canvas) {
  const raw = document.createElement('canvas');
  raw.width = TW; raw.height = TH;
  const rctx = raw.getContext('2d');
  const img = rctx.createImageData(TW, TH);
  const px = img.data;
  const rgb = [null, ...POLITY_IDS.map((p) => POLITIES[p].rgb)];
  for (let y = 0; y < TH; y++) {
    for (let x = 0; x < TW; x++) {
      const i = y * TW + x;
      const o = owner[i];
      if (!o) continue;
      const border =
        x === 0 || y === 0 || x === TW - 1 || y === TH - 1 ||
        owner[i - 1] !== o || owner[i + 1] !== o || owner[i - TW] !== o || owner[i + TW] !== o;
      const c = rgb[o];
      const k = i * 4;
      if (border) {
        px[k] = c[0] * 0.55; px[k + 1] = c[1] * 0.55; px[k + 2] = c[2] * 0.55; px[k + 3] = 215;
      } else {
        px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; px[k + 3] = 112;
      }
    }
  }
  rctx.putImageData(img, 0, 0);

  // on agrandit deux fois avec un léger flou : les bords perdent leur aspect en escalier
  canvas.width = TW * 2; canvas.height = TH * 2;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if ('filter' in ctx) ctx.filter = 'blur(1.6px)';
  ctx.drawImage(raw, 0, 0, TW * 2, TH * 2);
  if ('filter' in ctx) ctx.filter = 'none';
}

export function shareOf(owner, polity) {
  if (!landMask) landMask = buildLandMask();
  const o = polityIndex[polity];
  let mine = 0;
  for (let i = 0; i < owner.length; i++) if (owner[i] === o) mine++;
  return landCount ? mine / landCount : 0;
}

export function getLandMask() {
  if (!landMask) landMask = buildLandMask();
  return landMask;
}
