// Fige tous les décors illustrés en UNE image (fond de carte) : tailles très variées, découpe par la côte.
import { WORLD_W, WORLD_H, clamp } from './geo.js';
import { DECOR_MAP, SEA_KINDS, decorImg } from './decorsprites.js';

const rnd = (i) => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };
const vary = (i) => 0.4 + 1.7 * Math.pow(rnd(i), 1.8); // 0.4 … 2.1, surtout du petit

export function bakeDecor(r, W = 4096, o = {}) {
  const KA = o.animaux ?? 2.3, KR = o.relief ?? 0.6, KM = o.mer ?? 1.15; // facteurs de taille réglables
  const H = Math.round(W * WORLD_H / WORLD_W), k = W / WORLD_W;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  const dimg = r.dimg;
  const put = (img, x, y, w, anchor = 0.88) => { const h = w * img.height / img.width; c.drawImage(img, x - w / 2, y - h * anchor, w, h); };
  const fa = r.fauna.map((f, i) => ({ f, i }));
  const sea = new Path2D(); sea.rect(-50, -50, WORLD_W + 100, WORLD_H + 100); sea.addPath(r.landPath);
  // mer
  c.save(); c.setTransform(k, 0, 0, k, 0, 0); c.clip(sea, 'evenodd');
  for (const { f, i } of fa) if (SEA_KINDS.has(f.k)) { const img = decorImg(dimg, f.k, i); if (img) put(img, f.x, f.y, KM * 5.2 * f.size * (f.size >= 2 ? 1 : 0.6 + 0.9 * rnd(i + 7)), 0.85); }
  c.restore();
  // terre
  c.save(); c.setTransform(k, 0, 0, k, 0, 0); c.clip(r.landPath);
  const items = [];
  r.decor.forEach((d, i) => { if (d.fade > 0.11 || !DECOR_MAP[d.kind]) return; const ks = DECOR_MAP[d.kind]; const img = decorImg(dimg, ks[d.variant % ks.length], d.variant * 7 + (d.x * 131 | 0)); if (img) items.push({ y: d.y, img, x: d.x, w: KR * 1.15 * d.size * vary(i), a: 0.92 }); });
  r.mountains.forEach((m, i) => { if (i % 5) return; const img = decorImg(dimg, m.snow ? 'mont_neige' : (m.s > 1.05 ? 'mont_rocs' : (i % 7 === 0 ? 'colline' : 'mont_rond')), i); if (img) items.push({ y: m.y, img, x: m.x, w: KR * 1.75 * m.s * vary(i + 99), a: 0.9 }); });
  for (const { f, i } of fa) if (!SEA_KINDS.has(f.k)) { const img = decorImg(dimg, f.k, i); if (img) items.push({ y: f.y, img, x: f.x, w: KA * 3.0 * f.size * (0.55 + 1.0 * rnd(i + 3)), a: 0.85 }); }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) put(it.img, it.x, it.y, it.w, it.a);
  c.restore();
  return cv;
}
