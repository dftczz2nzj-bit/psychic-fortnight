import { PLACED } from './data/placed.js';
import { DEV_SWAP } from './data/placement2.js';
import { BORDS } from './data/bords.js';
import { buildRoadSprites, drawRoadSprites, buildRoadside, drawRoadside } from './roadsprites.js';
import { LAND_RINGS, BBOX } from './data/land.js';
import { RIVERS, MOUNTS } from './data/relief.js';
import { REGION_LABELS } from './data/labels.js';
import { POLITIES } from './data/polities.js';
import { BUILDINGS, KINDS, SPECIALTIES } from './data/buildings.js';
import { WORLD_W, WORLD_H, KX, project, unproject, clamp, mulberry32 } from './geo.js';
import { GLYPHS, glyphFor, drawMountain } from './glyphs.js';
import { buildSprites } from './sprites.js';
import { paintWash, scatterDecor, isLandAt } from './terrain.js';
import { bakeDecor, tinyFauna } from './bake.js';
import { CULT_FONT } from './fonts.js';
import { Toponymes } from './toponymes.js';
import { snowLayer } from './saisons.js';
import { drawSeasonSprites } from './saisonsprites.js';
import { calquesView, renderCalque, calqueSig } from './calques.js';
import { TileCache, renderBase } from './livetiles.js';
import { yearClimate, weather, regionAt } from './climat.js';
import { siteBuildingKey, crossKey } from './icons.js';
import { drawLevelBadge, onUnitLoad } from './unitsprites.js';
import { reliefKey } from './relief_keys.js';
import { loadDecorSprites, decorKey, mountKey, decorImg, assignVariants, DECOR_MAP, SHIP_BY, FAUNA, SEA_KINDS } from './decorsprites.js';
import { drawScene, drawFlag, setPalette } from './scenes.js';
import { drawPennant, flagDisc } from './flags.js';
import { STYLES, STYLE_ORDER } from './styles.js';
import { buildEngravedSprites, drawEngravedScene, drawEngravedFlag, drawHill } from './engraved.js';

const SEA_TOP = '#c3dbe6';
const SEA_BOTTOM = '#9fc4d6';
const LAND = '#eee3c6';
const COAST = '#6f5a3c';
const NEUTRAL = '#8d8577';

function buildLandPath() {
  const p = new Path2D();
  for (const ring of LAND_RINGS) {
    ring.forEach(([lon, lat], i) => {
      const [x, y] = project(lat, lon);
      if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
    });
    p.closePath();
  }
  return p;
}

/** Simplification de Douglas-Peucker d'un anneau (coordonnées de la carte). */
function simplifyRing(pts, tol) {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let md = 0, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol && mi > 0) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

function buildSimplePath(tol) {
  const p = new Path2D();
  for (const ring of LAND_RINGS) {
    const pts = simplifyRing(ring.map(([lon, lat]) => project(lat, lon)), tol);
    if (pts.length < 3) continue;
    pts.forEach(([x, y], i) => { if (i === 0) p.moveTo(x, y); else p.lineTo(x, y); });
    p.closePath();
  }
  return p;
}

/** Trace une route maritime en lissant sa suite de points [lat, lon] (déjà calculée dans l'eau). */
function seaCurve(p, path) {
  const pts = path.map(([lat, lon]) => project(lat, lon));
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  }
  const l = pts[pts.length - 1];
  p.lineTo(l[0], l[1]);
}

function smoothPath(points) {
  const p = new Path2D();
  const pts = points.map(([lat, lon]) => project(lat, lon));
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    p.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const last = pts[pts.length - 1];
  p.lineTo(last[0], last[1]);
  return p;
}

function makeNoise() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(7);
  for (let i = 0; i < 2600; i++) {
    const a = 0.025 + rnd() * 0.05;
    ctx.fillStyle = rnd() < 0.5 ? `rgba(120,92,52,${a})` : `rgba(255,252,238,${a * 1.4})`;
    const s = 1 + rnd() * 2.2;
    ctx.fillRect(rnd() * 256, rnd() * 256, s, s);
  }
  return c;
}

function generateMountains() {
  // MOUNTS : [lon, lat, taille, neige], déjà triés du nord au sud
  const VOLC = [[35.36, 138.73], [-7.54, 110.44], [-7.94, 112.95], [2.6, 98.8], [13.26, 123.69], [31.9, 130.66], [-6.1, 105.42], [-2.5, 101.7], [36.4, 138.5], [42.5, 141.0], [37.5, 127.0 + 0]];
  const out = MOUNTS.map(([lon, lat, size, snow]) => { const [x, y] = project(lat, lon); return { x, y, s: size, snow: !!snow, lat, lon }; });
  out.sort((a, b) => a.y - b.y);
  out.forEach((m, i) => {
    if (VOLC.slice(0, 10).some(([la, lo]) => Math.hypot(m.lat - la, m.lon - lo) < 0.9) && !m.snow) m.key = 'volcan';
    else if (!m.snow && m.s <= 1.05 && m.lat > 14 && m.lat < 33 && m.lon > 34 && m.lon < 58 && ((i * 37) % 10) < 4) m.key = 'mesa';
    else { const k = reliefKey(m, i); if (k) m.key = k; }
  });
  return out;
}

/** Indice du premier élément (trié par y) dont y >= v. */
function lowerBound(arr, v) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m].y < v) lo = m + 1; else hi = m; }
  return lo;
}

// Niveaux de détail : plus on zoome, plus de lieux apparaissent.
const LOD_STEPS = [0, 8, 18, 28, 40];
const SPRITE_MIN = 14; // échelle à partir de laquelle les lieux passent de pastilles à sprites
const SCENE_MIN = 19; // échelle à partir de laquelle les lieux sont dessinés en petites scènes

export function visibleLevel(scale) {
  let level = 0;
  LOD_STEPS.forEach((min, i) => { if (scale >= min) level = i; });
  return level;
}

export function siteLevel(site) {
  const rank = BUILDINGS[site.building].rank;
  if (site.kind === 'mer') return 1;
  if (site.kind === 'pont') return rank >= 2 ? 1 : 2;
  if (site.kind === 'ville') {
    const byTier = site.tier === 1 ? 0 : site.tier === 2 ? 1 : site.tier === 3 ? 2 : 3;
    const byBuilding = rank >= 3 ? 0 : rank === 2 ? 1 : rank === 1 ? 2 : 3;
    return Math.min(byTier, byBuilding);
  }
  return rank >= 1 ? 2 : 3;
}

function markerRadius(site) {
  const b = site.building;
  if (b === 'none') return 4.8;
  return { village: 7, town: 9, city: 11.5, tradingPost: 8, port: 9, fort: 9, fortress: 11.5, rural1: 7, rural2: 8.5 }[b] || 7;
}

export class MapRenderer {
  constructor(canvas, game, camera) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.cam = camera;
    this.layers = { territory: true, roads: true, relief: true, labels: true };
    this.landPath = buildLandPath();
    this.simple = {};
    { const tot = {}; for (const r of RIVERS) if (r.name) tot[r.name] = (tot[r.name] || 0) + r.pts.length; const mx = Math.max(...Object.values(tot));
      this.rivers = RIVERS.map((r) => ({ path: smoothPath(r.pts), major: !!r.major, imp: Math.min(1, Math.pow((tot[r.name] || 4) / mx, 0.55) * (r.major ? 1 : 0.7)) })); }
    this.mountains = generateMountains();
    this.noise = this.ctx.createPattern(makeNoise(), 'repeat');
    this.terrCanvas = document.createElement('canvas');
    this.roadVersion = -1;
    this.bimgs = new Map();
    this.roadGroups = null;
    this.seaPath = null;
    this.dpr = 1;
    onUnitLoad(() => this.requestDraw());
    this.pending = false;
    this.labelBoxes = [];
    this.style = STYLES.default;
    this.spriteSets = {};
    this.sprites = buildSprites();
    this.spriteSets.default = this.sprites;
    this.wash = paintWash();
    this.decor = scatterDecor(game.sites);
    this.borders = [];
    this.dimg = null;
    this.useSprites = false;
    // faune : les marins ne touchent aucune terre, les terrestres restent entièrement sur terre
    const ring = (lat, lon, R) => [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R], [R * 0.7, R * 0.7], [-R * 0.7, R * 0.7], [R * 0.7, -R * 0.7], [-R * 0.7, -R * 0.7]].map(([a, b]) => isLandAt(lat + a, lon + b * 1.3));
    this.fauna = FAUNA.filter((f) => {
      if (f.inland) return true;
      const sea = SEA_KINDS.has(f.k), R = 0.35;
      return ring(f.lat, f.lon, R).every((l) => l !== sea);
    });
    this.ships = [[12, 60], [16, 64], [8, 70], [10, 90], [15, 86], [6, 96], [9, 104], [14, 112], [20, 114], [3, 112], [-5, 108], [-6, 118],
      [22, 123], [30, 127], [34, 131], [38, 133], [30, 140], [24, 135], [13, 135], [2, 123], [-3, 128], [26, 55], [20, 38], [14, 41], [32, 29], [41, 31], [-3, 45], [4, 60], [-2, 80], [13, 122]]
      .map(([lat, lon], i) => { const [x, y] = project(lat, lon); return { x, y, flip: i % 3 === 0, size: 0.8 + (i % 4) * 0.12, lat, lon }; })
      .filter((sh) => !isLandAt(sh.lat, sh.lon));
  }

  /** Réglage en direct : refait le fond illustré avec des facteurs de taille (animaux, relief et arbres, mer). */
  async rebake(o) {
    if (!this.dimg) this.dimg = await loadDecorSprites();
    await this.dimg.__ready;
    this.baked = bakeDecor(this, 4096, o);
    this.requestDraw();
  }

  async loadRoadTex() {
    if (this.roadTex) return;
    const man = await (await fetch('assets/v2/roads/manifest.json')).json(); this.roadTex = {};
    await Promise.all(Object.entries(man).flatMap(([k, ns]) => ns.map((n) => new Promise((res) => { const im = new Image(); im.onload = () => { (this.roadTex[k] = this.roadTex[k] || []).push([n, im]); res(); }; im.onerror = () => res(); im.src = `assets/v2/roads/${k}_${n}.webp?v=3`; }))));
    for (const k of Object.keys(this.roadTex)) this.roadTex[k] = this.roadTex[k].sort((p, q) => p[0] - q[0]).map((x) => x[1]);
  }

  async bake(W, o = {}) {
    await this.loadRoadTex();
    if (!this.dimg) this.dimg = await loadDecorSprites();
    await this.dimg.__ready;
    const cv = bakeDecor(this, W, o); window.__bakeStats = cv.stats; if (!o.tile) { window.__placements = cv.placements; window.__jpItems = cv.jpItems; window.__devList = cv.devList; window.__baseOps = cv.baseOps; window.__occ = cv.occ; }
    return cv.toDataURL('image/png');
  }

  async toggleSprites() {
    if (this.baked === undefined) {
      this.baked = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'assets/v2/decor_baked.webp?v=62'; });
    }
    if (!this.baked && !this.dimg) this.dimg = await loadDecorSprites();
    this.useSprites = !this.useSprites;
    this.requestDraw();
    return this.useSprites;
  }

  ensureVariants() {
    if (!this.dimg || !this.dimg.__varReady) return;
    const mk = mountKey;
    if (!this._va) {
      this._va = true;
      assignVariants(this.dimg, [
        { items: this.decor, key: decorKey, pos: (d) => [d.x, d.y], seed: (d) => d.variant * 7 + (d.x * 131 | 0) },
        { items: this.mountains, key: mk, pos: (m) => [m.x, m.y], seed: (m, i) => i },
        { items: this.fauna, key: (f) => f.k, pos: (f) => [f.x, f.y], seed: (f, i) => i },
      ]);
    }
  }

  drawFauna(sea) {
    this.ensureVariants();
    const { ctx, cam } = this;
    const s = cam.scale;
    if (s < 3.5) return;
    const zk = Math.pow(clamp(s / 10, 0.3, 2.0), 0.65); // taille liée à la carte : le décor grandit avec le zoom
    const base = 68 * zk;
    const SEAK = 1.35, LANDK = 1.05; // la faune de fond couvre une région ; plus grande en mer
    let fi = 0;
    ctx.globalAlpha = this.bgA || 1;
    for (const f of this.fauna) {
      if (SEA_KINDS.has(f.k) !== sea) { fi++; continue; }
      const img = f._img || decorImg(this.dimg, f.k, fi++);
      if (!img) continue;
      const [sx, sy] = cam.toScreen(f.x, f.y);
      if (sx < -100 || sy < -100 || sx > cam.w + 100 || sy > cam.h + 100) continue;
      const w = base * f.size * (SEA_KINDS.has(f.k) ? SEAK : LANDK) * (0.8 + 0.4 * ((fi * 37) % 10) / 10), h = w * (img.height / img.width);
      ctx.drawImage(img, sx - w / 2, sy - h * 0.85, w, h);
    }
    ctx.globalAlpha = 1;
  }

  /** Les petits animaux automatiques ont été supprimés (la faune est placée par province). */
  /** Tuiles du fond figé au niveau lvl (1 : 2×2, 2 : 4×4), chargées à la demande ; le niveau 0 sert de repli. */
  drawLevel(lvl, s) {
    const { ctx, cam } = this;
    const n = lvl === 1 ? 4 : 8, k = n * 2048 / WORLD_W, tw = 2048 / k, th = WORLD_H / n;
    const vx0 = cam.cx - cam.w / 2 / s, vx1 = cam.cx + cam.w / 2 / s, vy0 = cam.cy - cam.h / 2 / s, vy1 = cam.cy + cam.h / 2 / s;
    if (!this.ltiles) this.ltiles = new Map();
    const f = this._lf = (this._lf || 0) + 1, d = this.dpr;
    const m = ctx.getTransform(), X = (x) => Math.round(m.e + x * m.a), Y = (y) => Math.round(m.f + y * m.d);   // bords calés au pixel : pas de couture
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x0 = i * tw, y0 = j * th;
      if (vx1 < x0 || vx0 > x0 + tw || vy1 < y0 || vy0 > y0 + th) continue;
      const key = `${lvl}${i}${j}`; let t = this.ltiles.get(key);
      if (!t) { t = { im: null, f: 0 }; this.ltiles.set(key, t); const im = new Image(); im.onload = () => { t.im = im; this.requestDraw(); }; im.onerror = () => { t.err = true; }; im.src = `assets/v2/niv/${lvl}_${i}${j}.webp?v=62`; }
      t.f = f; const x = X(x0), y = Y(y0), w = X(x0 + tw) - x, h = Y(y0 + th) - y;
      if (t.im) ctx.drawImage(t.im, x, y, w, h);
      else { const b = this.baked, bw = b.width / n, bh = b.height / n; ctx.drawImage(b, i * bw, j * bh, bw, bh, x, y, w, h); }
    }
    ctx.restore();
    if (this.ltiles.size > 12) for (const [q] of [...this.ltiles].filter(([, t]) => t.f < f).sort((p, q) => p[1].f - q[1].f).slice(0, this.ltiles.size - 12)) this.ltiles.delete(q);   // mémoire : 12 tuiles de 10 Mo au plus
  }

  /** Vue courante pour les caches de tuiles. */
  tileView(s) { const c = this.cam; return { cx: c.cx, cy: c.cy, w: c.w, h: c.h, s, dpr: this.dpr }; }

  drawTiny() {}

  setStyle(id) {
    if (!STYLES[id]) return;
    this.style = STYLES[id];
    setPalette(this.style);
    document.body.classList.remove('style-portulan', 'style-atlas');
    if (this.style.body) document.body.classList.add(this.style.body);
    if (!this.spriteSets[id]) {
      const S = this.style.engraved ? buildEngravedSprites() : buildSprites();
      const t = this.style.decorTint;
      if (t) {
        for (const arr of Object.values(S)) for (const c of arr) {
          const x = c.getContext('2d');
          x.globalCompositeOperation = 'source-atop';
          x.fillStyle = `rgba(150,112,62,${t})`;
          x.fillRect(0, 0, c.width, c.height);
        }
      }
      this.spriteSets[id] = S;
    }
    this.sprites = this.spriteSets[id];
    this.noise = this.ctx.createPattern(makeNoise(), 'repeat');
    this.requestDraw();
  }

  nextStyle() {
    const i = STYLE_ORDER.indexOf(this.style.id);
    this.setStyle(STYLE_ORDER[(i + 1) % STYLE_ORDER.length]);
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.cam.resize(w, h);
    this.requestDraw();
  }

  requestDraw() {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => {
      this.pending = false;
      this.draw();
    });
  }

  // ---------- routes ----------
  /** Brouillard : un lieu inconnu n'est ni dessiné ni relié (seul le fond de carte apparaît). */
  fogKey() { const g = this.game; return (this.overlayObj && this.overlayObj.fogOn ? 1 : 0) + '|' + (g.fogN || 0) + '|' + (g.fogVer || 0); }

  siteShown(site) {
    const g = this.game;
    if (!this.overlayObj || !this.overlayObj.fogOn || !g.vis || site.kind === 'mer') return true;
    return g.vis[site.index] >= 1;
  }

  buildRoads() {
    const g = this.game;
    this.oceanPath = null;
    const groups = new Map(); // "niveau|couleur" -> chemin
    const sea = new Map();    // niveau -> chemin
    for (const r of g.roads) {
      const a = g.sites[r.a];
      const b = g.sites[r.b];
      if (!this.siteShown(a) || !this.siteShown(b)) continue;
      const lvl = a.kind === 'pont' && b.kind !== 'pont' ? siteLevel(b)
        : b.kind === 'pont' && a.kind !== 'pont' ? siteLevel(a)
        : Math.max(siteLevel(a), siteLevel(b));
      if (r.kind === 'ocean') {
        if (!this.oceanPath) this.oceanPath = new Path2D();
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
        if (r.path) { seaCurve(this.oceanPath, r.path); continue; }
        this.oceanPath.moveTo(a.x, a.y);
        this.oceanPath.quadraticCurveTo(mx - dy * 0.1, my + dx * 0.1, b.x, b.y);
        continue;
      }
      if (r.kind === 'sea') {
        if (!sea.has(lvl)) sea.set(lvl, new Path2D());
        const p = sea.get(lvl);
        if (r.path) { seaCurve(p, r.path); continue; }
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const bend = 0.07;
        p.moveTo(a.x, a.y);
        p.quadraticCurveTo(mx - dy * bend, my + dx * bend, b.x, b.y);
        continue;
      }
      const color = '-';   // une route est une route : même aspect quel que soit le propriétaire
      const key = `${lvl}|${color}`;
      if (!groups.has(key)) groups.set(key, new Path2D());
      const p = groups.get(key);
      if (r.path) { seaCurve(p, r.path); continue; } // tracé corrigé (reste sur la terre)
      // route sinueuse : courbe de Bézier à deux points de contrôle décalés (toujours la même pour un tronçon)
      const h = (Math.imul(r.a + 1, 73856093) ^ Math.imul(r.b + 1, 19349663)) >>> 0;
      const r1 = ((h & 0xffff) / 65535 - 0.5) * 2;
      const r2 = (((h >>> 16) & 0xffff) / 65535 - 0.5) * 2;
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const bend = Math.min(len * 0.2, 0.55);
      p.moveTo(a.x, a.y);
      p.bezierCurveTo(
        a.x + dx * 0.3 + nx * r1 * bend, a.y + dy * 0.3 + ny * r1 * bend,
        a.x + dx * 0.7 + nx * r2 * bend, a.y + dy * 0.7 + ny * r2 * bend,
        b.x, b.y,
      );
    }
    this.roadGroups = [...groups].map(([key, path]) => {
      const [lvl, color] = key.split('|');
      return { lvl: Number(lvl), color, path };
    });
    this.seaGroups = [...sea].map(([lvl, path]) => ({ lvl, path }));
    this.roadSprites = null; this.roadSide = null;
    this.roadVersion = g.version; this.roadFog = this.fogKey();
  }

  // ---------- dessin ----------
  draw() {
    const { ctx, cam, dpr, game } = this;
    const w = cam.w;
    const h = cam.h;
    const s = cam.scale;
    if (this.roadVersion !== game.version || this.roadFog !== this.fogKey()) this.buildRoads();

    // cadre sombre autour de la carte
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(0, 0, w, h);

    // repère « monde » : (x,y) en unités de carte
    const tx = w / 2 - cam.cx * s;
    const ty = h / 2 - cam.cy * s;
    if (!ctx.__laPatched) { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha'), me = this; Object.defineProperty(ctx, 'globalAlpha', { configurable: true, get() { return d.get.call(this) / (me._am || 1); }, set(v) { d.set.call(this, v * (me._am || 1)); } }); ctx.__laPatched = true; }
    if (!this.LA) this.LA = { fond: 0.62, calques: 0.62, vivants: 1, scenes: 0.62, territoire: 0.62, routes: 0.62, noms: 1, lieux: 1 };
    const LA = this.LA, withA = (f, fn) => { if (f >= 0.99) { fn(); return; } ctx.save(); this._am = f; ctx.globalAlpha = 1; fn(); this._am = 1; ctx.restore(); };
    const world = () => ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
    const screen = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.save();
    world();
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_W, WORLD_H);
    ctx.clip();

    // mer
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    const st = this.style;
    grad.addColorStop(0, st.sea[0]);
    grad.addColorStop(1, st.sea[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    if (st.rhumbs) this.drawRhumbs(s);

    // halo des côtes : les bandes larges se tracent sur un contour simplifié (bien plus rapide)
    ctx.lineJoin = 'round';
    const tol = s < 6 ? 0.3 : s < 12 ? 0.14 : s < 24 ? 0.06 : 0;
    if (tol && !this.simple[tol]) this.simple[tol] = buildSimplePath(tol);
    const bandPath = tol ? this.simple[tol] : this.landPath;
    if (st.coastMode === 'halo') {
      for (const [px, alpha] of [[26, 0.1], [17, 0.14], [9, 0.2]]) {
        ctx.lineWidth = px / s;
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.stroke(bandPath);
      }
    } else if (st.coastMode === 'dots') {
      // frange de points le long du rivage, comme les portulans
      ctx.lineCap = 'round';
      for (const [w, dash, alpha] of [[2.2, 6, 0.55], [1.6, 11, 0.3]]) {
        ctx.lineWidth = w / s;
        ctx.setLineDash([0.1 / s, dash / s]);
        ctx.strokeStyle = `rgba(59,38,22,${alpha})`;
        ctx.stroke(bandPath);
      }
      ctx.setLineDash([]);
      for (const [px, alpha] of [[14, 0.1], [7, 0.12]]) {
        ctx.lineWidth = px / s;
        ctx.strokeStyle = `rgba(122,76,36,${alpha})`;
        ctx.stroke(bandPath);
      }
    } else if (st.coastMode === 'lines') {
      // lignes d'eau concentriques le long du rivage (mer unie : on repeint la mer entre deux traits)
      for (const [w, a] of [[34, 0.25], [24, 0.35], [15, 0.5], [7, 0.65]]) {
        ctx.lineWidth = w / s;
        ctx.strokeStyle = `rgba(70,100,130,${a})`;
        ctx.stroke(bandPath);
        ctx.lineWidth = Math.max(0.5, w - 1.3) / s;
        ctx.strokeStyle = st.sea[0];
        ctx.stroke(bandPath);
      }
    } else if (st.coastMode === 'shade') {
      for (const [px, alpha] of [[34, 0.1], [24, 0.13], [15, 0.17], [8, 0.22]]) {
        ctx.lineWidth = px / s;
        ctx.strokeStyle = `rgba(88,134,168,${alpha})`;
        ctx.stroke(bandPath);
      }
    }

    // terres
    ctx.fillStyle = st.land;
    ctx.fill(this.landPath, 'evenodd');

    ctx.save();
    ctx.clip(bandPath, 'evenodd');
    // lavis de couleurs par région
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = st.washAlpha;
    ctx.drawImage(this.wash, 0, 0, WORLD_W, WORLD_H);
    // papier
    screen();
    ctx.globalAlpha = st.noiseAlpha;
    ctx.fillStyle = this.noise;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    world();

    if (this.layers.territory) {
      // territoires et frontières dessinés à part, puis les terres inconnues en sont retirées (rien à deviner hors de la zone explorée)
      const base = ctx, T = this.terrTmp || (this.terrTmp = document.createElement('canvas'));
      if (T.width !== base.canvas.width || T.height !== base.canvas.height) { T.width = base.canvas.width; T.height = base.canvas.height; }
      const tc = T.getContext('2d');
      tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, T.width, T.height); tc.setTransform(base.getTransform());
      {
        const ctx = tc;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.globalAlpha = Math.min(this.LA ? this.LA.territoire : 0.62, st.terrAlpha);
        ctx.drawImage(this.overlayObj ? this.overlayObj.provTint() : this.terrCanvas, 0, 0, WORLD_W, WORLD_H);
        ctx.globalAlpha = 1;
        ctx.lineJoin = 'round';
        for (const b of []) {
          const [hh, sa, l] = POLITIES[b.polity].hsl;
          ctx.setLineDash([]);
          ctx.lineWidth = 6 / s;
          ctx.strokeStyle = `hsla(${hh} ${sa}% ${l}% / 0.20)`;
          ctx.stroke(b.path);
          ctx.lineWidth = 1.8 / s;
          ctx.strokeStyle = `hsla(${hh} ${Math.min(90, sa + 8)}% ${Math.max(16, l - 22)}% / 0.75)`;
          ctx.setLineDash([8 / s, 6 / s]);
          ctx.stroke(b.path);
        }
        ctx.setLineDash([]);
      }
      const ov = this.overlayObj;
      if (ov && ov.fogOn) { tc.globalCompositeOperation = 'destination-out'; tc.imageSmoothingEnabled = true; tc.drawImage(ov.unknownMask(), 0, 0, WORLD_W, WORLD_H); tc.globalCompositeOperation = 'source-over'; }
      base.save(); base.setTransform(1, 0, 0, 1, 0, 0); base.drawImage(T, 0, 0); base.restore();
    }
    ctx.restore(); // fin du clip sur les terres

    // courbes de niveau : sous le décor illustré, réglables
    if (this.layers.relief && this.contourA > 0) {
      if (this.contourImg === undefined) { this.contourImg = null; const im = new Image(); im.onload = () => { this.contourImg = im; this.requestDraw(); }; im.src = 'assets/v2/contours.webp?v=1'; }
      if (this.contourImg) { ctx.save(); world(); ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = this.contourA; ctx.drawImage(this.contourImg, 0, 0, WORLD_W, WORLD_H); ctx.restore(); }
    }
    // neige au sol du mois, sous les décors (la teinte de saison, elle, n'est que dans les reliefs et la végétation : js/calques.js)
    const mois = this.seasonMonth(), sA = Math.min(1.6, this.seasonA ?? 1);
    if (mois >= 0 && this.useSprites) {
      ctx.save(); world(); ctx.clip(this.landPath); ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = Math.min(1, 0.72 * sA); ctx.drawImage(snowLayer(mois), 0, 0, WORLD_W, WORLD_H); ctx.restore();
    }
    // décors illustrés : tout au fond, pâlis, sous méridiens, côtes, routes et lieux
    if (this.useSprites && this.layers.relief && this.baked) {
      ctx.save(); world(); ctx.globalAlpha = LA.fond; ctx.imageSmoothingQuality = 'high';
      const lvl = s >= 36 ? 2 : s >= 22 ? 1 : 0;   // fond figé à niveaux : plus on zoome, plus il est détaillé (tuiles à la demande)
      const rd = () => this.requestDraw(), dens = s * dpr;
      const fixe = () => { world(); if (lvl === 0) ctx.drawImage(this.baked, 0, 0, WORLD_W, WORLD_H); else this.drawLevel(lvl, s); };
      if (dens >= 150) {   // au-delà de la finesse du fond figé : vrais sprites, tuile par tuile
        if (!this.seaPath) { this.seaPath = new Path2D(); this.seaPath.rect(-50, -50, WORLD_W + 100, WORLD_H + 100); this.seaPath.addPath(this.landPath); }
        if (!this.tcBase) this.tcBase = new TileCache((c, x, y, S) => renderBase(c, x, y, S, S, this.landPath, this.seaPath, rd));
        this.tcBase.draw(ctx, this.tileView(s), 'b', LA.fond, () => { ctx.globalAlpha = LA.fond; fixe(); }, rd); world(); ctx.globalAlpha = LA.fond;
      } else { fixe(); if (this.tcBase) this.tcBase.clear(); }
      { // calques saisonniers (relief et forêts du mois), cuits à part : ils remplacent ce que le fond figé ne contient plus
        const mo = this.season >= 0 ? this.season : ((window.__jeu && window.__jeu.game && window.__jeu.game.month) || 0), yc = yearClimate(this.seasonYear || 'n', (window.__jeu && window.__jeu.game && window.__jeu.game.year) || 1700);
        const cm = this.cam, vw = [cm.cx - cm.w / 2 / s - 1, cm.cy - cm.h / 2 / s - 1, cm.cx + cm.w / 2 / s + 1, cm.cy + cm.h / 2 / s + 1];
        const calq = (far) => { ctx.save(); world(); ctx.clip(this.landPath); ctx.globalAlpha = LA.calques; for (const cq of calquesView(mo, yc, vw, dens, rd, far)) ctx.drawImage(cq.im, cq.x0, cq.y0, cq.w, cq.h); ctx.restore(); };
        if (dens >= 80) {
          this._cq = [mo, yc]; if (!this.tcCalq) this.tcCalq = new TileCache((c, x, y, S) => renderCalque(c, x, y, S, this._cq[0], this._cq[1], this.landPath, rd));
          this.tcCalq.draw(ctx, this.tileView(s), calqueSig(mo, yc), LA.calques, () => calq(true), rd);
        } else { calq(false); if (this.tcCalq) this.tcCalq.clear(); }
      }
      ctx.restore();
      withA(LA.scenes / 0.62, () => { this.drawDevSprites(world, s); this.drawDevScenes(world, s); });
    } else if (this.useSprites && this.layers.relief && this.dimg) {
      this.bgA = 0.58;
      // mer : tout ce qui est marin est coupé par la côte
      ctx.save(); world();
      const seaClip = new Path2D(); seaClip.rect(-50, -50, WORLD_W + 100, WORLD_H + 100); seaClip.addPath(this.landPath);
      ctx.clip(seaClip, 'evenodd'); screen();
      this.drawFauna(true);
      ctx.restore();
      // terre : décor, relief et faune sont coupés par le trait de côte
      ctx.save(); world(); ctx.clip(this.landPath); screen();
      this.drawDecor(); this.drawMountains(); this.drawFauna(false);
      ctx.restore();
      this.bgA = 1;
      world();
    }

    // saison (test) : teinte climatique du mois, sur la terre
    if (this.season >= 0 && this.useSprites && this.seasonSprites === true) { ctx.save(); world(); ctx.clip(this.landPath); drawSeasonSprites(ctx, this.season, this.landPath, 'Japon', () => this.requestDraw(), LA.vivants, yearClimate(this.seasonYear || 'n', (window.__jeu && window.__jeu.game && window.__jeu.game.year) || 1700), s); ctx.restore(); }
    // fleuves : par-dessus le décor, largeur selon l'importance
    if (this.layers.relief) {
      ctx.save(); world(); ctx.clip(this.landPath); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const pass of [0, 1]) {
        for (const r of this.rivers) {
          const px = (1.1 + r.imp * (2.6 + s * 0.085)) * st.river.scale;
          ctx.lineWidth = (pass === 0 ? px + 2.4 : Math.max(0.9, px)) / s;
          ctx.strokeStyle = pass === 0 ? (st.river.bank || 'rgba(246,238,214,0.8)') : st.river.water;
          ctx.stroke(r.path);
        }
      }
      ctx.restore();
    }

    // graticule
    ctx.lineWidth = 1 / s;
    ctx.strokeStyle = 'rgba(70,55,35,0.13)';
    ctx.setLineDash([4 / s, 5 / s]);
    ctx.beginPath();
    for (let lat = Math.ceil(BBOX.latMin / 5) * 5; lat <= BBOX.latMax; lat += 5) {
      const [, y] = project(lat, BBOX.lonMin);
      ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y);
    }
    for (let lon = Math.ceil(BBOX.lonMin / 5) * 5; lon <= BBOX.lonMax; lon += 5) {
      const [x] = project(BBOX.latMin, lon);
      ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_H);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // trait de côte
    ctx.lineWidth = (st.coastMode === 'dots' ? 1.9 : 1.3) / s;
    ctx.strokeStyle = st.coast;
    ctx.stroke(this.landPath);
    ctx.restore(); // fin du clip du cadre

    screen();

    // fond de plan : mer (créatures, navires), puis terre (décor, relief, faune) — tout sous les routes et les lieux
    if (this.layers.relief && !this.useSprites) { this.drawShips(); this.drawDecor(); this.drawMountains(); }

    // routes
    if (this.layers.roads) withA(LA.routes / 0.62, () => { this.drawRoads(world, screen, s); this.drawBridges(world, s); });


    this.drawCompass();
    withA(LA.lieux, () => this.drawSites());
    if (this.layers.labels) withA(LA.noms, () => this.drawSiteLabels());
    if (this.overlay) this.overlay(ctx);
    this.drawFrame();
    if (this.style.vignette) this.drawVignette();
  }

  drawVignette() {
    const { ctx, cam } = this;
    const g = ctx.createRadialGradient(cam.w / 2, cam.h / 2, Math.min(cam.w, cam.h) * 0.35, cam.w / 2, cam.h / 2, Math.hypot(cam.w, cam.h) * 0.62);
    g.addColorStop(0, 'rgba(110,70,24,0)');
    g.addColorStop(1, `rgba(96,58,16,${this.style.vignette})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cam.w, cam.h);
  }

  /** Lignes de rhumb : faisceaux de 32 directions partant de deux centres en mer, tracés sur l'eau. */
  drawRhumbs(s) {
    const { ctx } = this;
    const hubs = [project(14, 66), project(8, 86), project(22, 118), project(2, 60), project(34, 134)];
    ctx.lineWidth = 0.9 / s;
    ctx.lineCap = 'butt';
    hubs.forEach(([hx, hy], h) => {
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16;
        const major = i % 4 === 0;
        ctx.strokeStyle = major ? 'rgba(150,50,34,0.3)' : (i % 2 ? 'rgba(52,110,80,0.2)' : 'rgba(60,70,110,0.2)');
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx + Math.cos(a) * 150, hy + Math.sin(a) * 150);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(150,50,34,0.35)';
      ctx.lineWidth = 1.2 / s;
      ctx.beginPath(); ctx.arc(hx, hy, 1.6 + h * 0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 0.9 / s;
    });
  }

  drawDecor() {
    this.ensureVariants();
    const { ctx, cam } = this;
    const s = cam.scale;
    const thr = Math.min(clamp((s - 9) / 26, 0.12, 0.85), this.style.decorThr) * (this.useSprites ? 0.4 : 1);
    const base = clamp(s * 0.42, 5, 34) * (this.style.engraved ? 0.62 : 1);
    const y0 = cam.cy - cam.h / 2 / s - 1, y1 = cam.cy + cam.h / 2 / s + 1;
    const x0 = cam.cx - cam.w / 2 / s - 1, x1 = cam.cx + cam.w / 2 / s + 1;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 0.95 * (this.bgA || 1);
    for (let di = lowerBound(this.decor, y0); di < this.decor.length; di++) {
      const d = this.decor[di];
      if (d.y > y1) break;
      if (d.x < x0 || d.x > x1 || d.fade > thr) continue;
      let img;
      if (this.useSprites && DECOR_MAP[d.kind]) {
        const ks = DECOR_MAP[d.kind];
        img = d._img || decorImg(this.dimg, decorKey(d), d.variant * 7 + (d.x * 131 | 0));
        if (!img) continue;
      } else {
        const arr = this.sprites[d.kind];
        if (!arr) continue;
        img = arr[d.variant % arr.length];
      }
      const w = this.useSprites ? 30 * Math.pow(clamp(s / 10, 0.3, 2.0), 0.65) * d.size * (0.8 + 0.5 * ((d.variant * 53 + ((d.x * 97) | 0)) % 10) / 10) : base * d.size;
      const h = w * (img.height / img.width);
      const [sx, sy] = cam.toScreen(d.x, d.y);
      ctx.drawImage(img, sx - w / 2, sy - h * 0.92, w, h);
    }
    ctx.globalAlpha = 1;
  }

  drawShips() {
    const { ctx, cam } = this;
    const s = cam.scale;
    const w = this.useSprites ? 84 * Math.pow(clamp(s / 10, 0.3, 2.0), 0.65) : clamp(s * 1.5, 26, 78);
    ctx.globalAlpha = this.bgA || 1;
    let img = this.sprites.ship[0];
    let si = 0;
    for (const sh of this.ships) {
      si++;
      if (this.useSprites) { img = decorImg(this.dimg, SHIP_BY(sh.lat, sh.lon, si), si) || img; }
      const [sx, sy] = cam.toScreen(sh.x, sh.y);
      if (sx < -80 || sy < -80 || sx > cam.w + 80 || sy > cam.h + 80) continue;
      const ww = w * sh.size, hh = ww * (img.height / img.width);
      ctx.save();
      ctx.translate(sx, sy);
      if (sh.flip) ctx.scale(-1, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(0, hh * 0.06, ww * 0.56, hh * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(img, -ww / 2, -hh * 0.85, ww, hh);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawCompass() {
    const { ctx, cam } = this;
    const s = cam.scale;
    const [x, y] = project(-3, 48);
    const [sx, sy] = cam.toScreen(x, y);
    const R = clamp(s * 1.9, 34, 70);
    if (sx < -R || sy < -R || sx > cam.w + R || sy > cam.h + R) return;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(70,52,30,0.75)';
    ctx.fillStyle = 'rgba(252,246,228,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.62, 0, Math.PI * 2); ctx.lineWidth = 0.9; ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const len = i % 2 === 0 ? R : R * 0.62;
      const w = i % 2 === 0 ? 0.13 : 0.08;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a + Math.PI / 2) * R * w, Math.sin(a + Math.PI / 2) * R * w);
      ctx.lineTo(0, 0);
      ctx.lineTo(Math.cos(a - Math.PI / 2) * R * w, Math.sin(a - Math.PI / 2) * R * w);
      ctx.closePath();
      ctx.fillStyle = i === 0 ? '#b4342a' : i % 2 === 0 ? '#3d2f1c' : '#a98b57';
      ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#3d2f1c';
    ctx.font = `700 ${Math.round(R * 0.26)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -R * 1.18);
    ctx.restore();
  }

  /** Tous les sprites de scène, placés sans chevauchement (data/placed.js). Scènes DEV : placeholder habillé hors DEV, vrai sprite en DEV, selon le mois. Fondu selon la taille à l'écran. */
  /** mois affiché : celui du jeu (-1, par défaut), un mois forcé (0 à 11) ou aucun (-2) */
  seasonMonth() { return this.season >= 0 ? this.season : this.season === -2 ? -1 : (this.game && this.game.month) || 0; }
  drawDevScenes(world, s) {
    if (!this.dsImgs) this.dsImgs = {};
    const mo = (this.season >= 0 ? this.season : ((window.__jeu && window.__jeu.game && window.__jeu.game.month) || 0)) + 1, cm = this.cam;
    const x0 = cm.cx - cm.w / 2 / s - 3, x1 = cm.cx + cm.w / 2 / s + 3, y0 = cm.cy - cm.h / 2 / s - 3, y1 = cm.cy + cm.h / 2 / s + 3;
    const { ctx } = this; ctx.save(); world(); ctx.imageSmoothingQuality = 'high';
    for (const [k, x, y, w, mois, nv, ph] of PLACED) {
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const px = s * w, a = Math.min(1, (px - 26) / 14); if (a <= 0) continue;
      let nm = k;
      if (mois) {
        if (!mois.includes(mo)) continue;
        const hv = (Math.abs(x * 7 + y * 13) | 0), ids = []; for (let q = 0; q < nv; q++) ids.push(q);
        const f0 = (q) => (q ? `${k}_${q + 1}` : k), ok = ids.filter((q) => !BORDS[f0(q)]), L = ok.length ? ok : ids;
        nm = window.__dev ? f0(L[hv % L.length]) : ph;
      }
      if (this.dsImgs[nm] === undefined) { this.dsImgs[nm] = null; const i2 = new Image(); i2.onload = () => { this.dsImgs[nm] = i2; this.requestDraw(); }; i2.src = `assets/v2/decor/${nm}.webp?v=20`; }
      const im = this.dsImgs[nm]; if (!im) continue; const h = w * im.height / im.width; ctx.globalAlpha = a * 0.62; ctx.drawImage(im, x - w / 2, y - h * 0.88, w, h);
    }
    ctx.restore();
  }

  /** Scènes marquées DEV (amazones, sirène…) : placeholder habillé quand DEV est éteint, vrai sprite sinon ; jamais les deux. Dessinées par-dessus le fond et les calques. */
  drawDevSprites(world, s) {
    if (!this.devPlace) { this.devPlace = []; this.devImgs = {}; fetch('assets/v2/dev_place.json?v=' + Date.now()).then((x) => x.json()).then((l) => { this.devPlace = l; this.requestDraw(); }).catch(() => {}); }
    const { ctx } = this; ctx.save(); world(); ctx.globalAlpha = 0.62; ctx.imageSmoothingQuality = 'high';
    for (const [k, vi, x, y, w, anchor, pi] of this.devPlace) {
      const names = window.__dev ? (vi <= 0 ? [`d_${k}`, `d_${k}_1`] : [`d_${k}_${vi + 1}`]) : (() => { const ph = DEV_SWAP[k]; return ph ? ((pi | 0) > 0 ? [`d_${ph}_${pi + 1}`] : [`d_${ph}`, `d_${ph}_1`]) : []; })();
      let im = null;
      for (const nm of names) { if (this.devImgs[nm] === undefined) { this.devImgs[nm] = null; const i2 = new Image(); i2.onload = () => { this.devImgs[nm] = i2; this.requestDraw(); }; i2.src = `assets/v2/decor/${nm}.webp?v=16`; } im = im || this.devImgs[nm]; }
      if (!im) continue; const h = w * im.height / im.width; ctx.drawImage(im, x - w / 2, y - h * anchor, w, h);
    }
    ctx.restore();
  }

  /** Un pont dessiné à chaque endroit où une route franchit un fleuve (sauf là où un lieu « pont » existe déjà). */
  drawBridges(world, s) {
    if (s < 12 || !this.roadSprites) return;
    if (!this._brs || this._brsFor !== this.roadSprites) {
      this._brsFor = this.roadSprites; const out = [], ponts = this.game.sites.filter((q) => q.kind === 'pont');
      const tot = {}; for (const q of RIVERS) if (q.name) tot[q.name] = (tot[q.name] || 0) + q.pts.length; const mxT = Math.max(...Object.values(tot));
      const riv = RIVERS.map((q) => { const p = q.pts.map(([la, lo]) => project(la, lo)); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const t of p) { x0 = Math.min(x0, t[0]); x1 = Math.max(x1, t[0]); y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1]); } return { p, x0, y0, x1, y1, imp: Math.min(1, Math.pow((tot[q.name] || 4) / mxT, 0.55) * (q.major ? 1 : 0.7)) }; });
      const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      for (const rd of this.roadSprites) {
        const done = new Set();
        for (const R of riv) {
          if (R.x1 < rd.x0 - 0.2 || R.x0 > rd.x1 + 0.2 || R.y1 < rd.y0 - 0.2 || R.y0 > rd.y1 + 0.2) continue;
          for (let i = 1; i < rd.pts.length; i++) for (let k = 1; k < R.p.length; k++) {
            const a = rd.pts[i - 1], b = rd.pts[i], c = R.p[k - 1], d = R.p[k];
            const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
            if ((d1 > 0) === (d2 > 0) || (d3 > 0) === (d4 > 0)) continue;
            const t = d3 / (d3 - d4), x = c[0] + (d[0] - c[0]) * t, y = c[1] + (d[1] - c[1]) * t, key = Math.round(x * 4) + ',' + Math.round(y * 4);
            if (done.has(key)) continue; done.add(key);
            if (rd.a.kind === 'pont' || rd.b.kind === 'pont' || ponts.some((q) => Math.hypot(q.x - x, q.y - y) < 0.8)) continue;
            { const [la, lo] = unproject(x, y); out.push({ x, y, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), imp: R.imp, ri: rd.imp, la, lo, reg: regionAt(la, lo), h: Math.abs(Math.round(x * 997 + y * 463)) % 7 }); }
          }
        }
      }
      this._brs = out;
    }
    const { ctx, cam } = this, v = [cam.cx - cam.w / 2 / s - 1, cam.cy - cam.h / 2 / s - 1, cam.cx + cam.w / 2 / s + 1, cam.cy + cam.h / 2 / s + 1];
    const mo = this.season >= 0 ? this.season : ((window.__jeu && window.__jeu.game && window.__jeu.game.month) || 0);
    const posed = [];   // images déjà posées : pas deux qui se touchent
    ctx.save(); world();
    for (const b of this._brs) {
      if (b.x < v[0] || b.x > v[2] || b.y < v[1] || b.y > v[3]) continue;
      // traversée selon la taille du fleuve, l'importance de la route et la saison (histoire : peu de ponts sur les grands fleuves)
      const w = b.reg ? weather(b.reg, b.la, mo) : { T: 15, flood: 0 };
      let type;
      if (b.imp >= 0.38) type = w.T < -6 ? 'glace' : (b.ri >= 3 && w.flood < 0.3 ? 'pontons' : 'bac');
      else if (b.imp >= 0.27) type = w.flood > 0.3 ? 'bac' : b.ri >= 2 ? 'pont' : w.T < -8 ? 'glace' : 'gue';
      else type = 'pont';
      // image de la région, une fois assez près et si elle est livrée ; sinon le dessin au trait
      const ck = s >= 20 ? crossKey(type, b.la, b.lo) : null;
      if (ck) {
        let im = this.bimgs.get(ck); if (!im) { im = new Image(); im.onload = () => this.requestDraw(); im.src = `assets/v2/buildings/${ck}_1.webp?v=8`; this.bimgs.set(ck, im); }
        const w = clamp(s * (0.3 + b.imp * 0.4), 11, 36); if (im.complete && im.naturalWidth && !posed.some((q) => Math.abs(q.x - b.x) * s < w * 1.15 && Math.abs(q.y - b.y) * s < w * 0.8)) { posed.push(b); const h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1 / s, 1 / s); ctx.globalAlpha = 0.95; ctx.drawImage(this.softImg(ck, im, w), -w / 2, -h * 0.62, w, h); ctx.restore(); continue; }
      }
      const rw = (1.1 + b.imp * (2.6 + s * 0.085)) / s, L = Math.max(0.16, rw * 2.1 + 0.08), W = 0.09;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.ang); ctx.globalAlpha = 0.95; ctx.lineWidth = 1.3 / s; ctx.strokeStyle = '#4b3a22'; ctx.fillStyle = '#e4d6b2';
      if (type === 'pont' || type === 'pontons') {
        if (type === 'pont') { ctx.beginPath(); ctx.rect(-L / 2, -W / 2, L, W); ctx.fill(); ctx.stroke(); }
        else { const n = Math.max(4, Math.round(L / 0.06)); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; ctx.beginPath(); ctx.ellipse(x, 0, L / n * 0.42, W * 0.75, 0, 0, 6.283); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-L / 2, -W / 2 - 0.012); ctx.lineTo(L / 2, -W / 2 - 0.012); ctx.moveTo(-L / 2, W / 2 + 0.012); ctx.lineTo(L / 2, W / 2 + 0.012); ctx.stroke();
      } else if (type === 'gue') {   // gué : pierres alignées en travers du lit
        ctx.fillStyle = '#c9b88e'; const n = Math.max(5, Math.round(L / 0.05)); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; ctx.beginPath(); ctx.ellipse(x, ((i % 2) - 0.5) * 0.02, 0.02, 0.014, 0, 0, 6.283); ctx.fill(); ctx.stroke(); }
      } else if (type === 'bac') {   // bac : une barque posée sur le fleuve, amarrée en travers
        const off = (b.h - 3) * 0.02; ctx.translate(off, 0); ctx.rotate(1.2); ctx.scale(1.7, 1.7); ctx.fillStyle = '#b79a62'; ctx.lineWidth = 1.1 / s / 1.7;
        ctx.beginPath(); ctx.moveTo(-0.08, 0); ctx.quadraticCurveTo(0, 0.045, 0.08, 0); ctx.quadraticCurveTo(0, -0.012, -0.08, 0); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0.004); ctx.lineTo(0, -0.07); ctx.moveTo(0, -0.07); ctx.lineTo(0.04, -0.04); ctx.lineTo(0, -0.02); ctx.stroke();
      } else {   // glace : bande blanche craquelée
        ctx.globalAlpha = 0.8; ctx.fillStyle = '#f3f7fb'; ctx.beginPath(); ctx.rect(-L / 2, -W * 0.7, L, W * 1.4); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#8fa3b8';
        ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(-L * 0.15, -0.01); ctx.lineTo(L * 0.1, 0.012); ctx.lineTo(L / 2, 0); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  drawRoads(world, screen, s) {
    const { ctx } = this;
    const vis = visibleLevel(s);
    world();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const base = clamp(1.1 + s * 0.012, 1.3, 2.6) * (this.style.roadScale || 1);
    // liseré clair pour détacher le chemin du papier (routes en sprites : déjà cuites dans le fond)
    if (this.useSprites && !this._rtl) { this._rtl = true; this.loadRoadTex().then(() => { this.roadSprites = null; this.roadSide = null; this.requestDraw(); }).catch(() => {}); }
    const T = this.roadTex, tex = this.useSprites && T && s >= 9;
    if (tex) {
      if (!this.roadSprites) { this.roadSprites = buildRoadSprites(this.game, T, (st) => this.siteShown(st)); let hq = 7; for (const q of this.roadSprites) hq = (Math.imul(hq, 31) + q.ri) | 0; this._rsig = hq; }
// routes rendues une fois par tuile, puis réutilisées ; secondaires pâlies à 30 %
      this._rvis = vis; const minor = (q) => Math.max(siteLevel(q.a), siteLevel(q.b)) > this._rvis;
      if (!this.tcRoad) this.tcRoad = new TileCache((c, x, y, S, K) => {
        const v = [x, y, x + S, y + S], z = K / this.dpr, w = this.roadW ?? 0.1;
        drawRoadSprites(c, this.roadSprites, z, w, v, (q) => (minor(q) ? 1 : 0));
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, 0, 512, 512); c.restore();
        drawRoadSprites(c, this.roadSprites, z, w, v, (q) => (minor(q) ? 0 : 1));
      });
      this.tcRoad.draw(ctx, this.tileView(s), `${this._rsig}|${vis}|${this.roadW ?? 0.1}`, 0.62, null, () => this.requestDraw());   // même pâlissement (0,62) que le fond
      world();
    }
    if (tex && s >= 26) {
      if (!this.rsImgs) { this.rsImgs = {}; fetch('assets/v2/roadside/manifest.json').then((x) => x.json()).then((man) => Promise.all(man.map((n) => new Promise((res) => { const im = new Image(); im.onload = () => { this.rsImgs[n] = im; res(); }; im.onerror = res; im.src = `assets/v2/roadside/${n}.webp?v=3`; })))).then(() => { this.roadSide = null; this.requestDraw(); }).catch(() => {}); }
      if (!this.roadSide && Object.keys(this.rsImgs).length) this.roadSide = buildRoadside(this.roadSprites, new Set(Object.keys(this.rsImgs)));
      if (this.roadSide) {
        const cm = this.cam, v = [cm.cx - cm.w / 2 / s - 1, cm.cy - cm.h / 2 / s - 1, cm.cx + cm.w / 2 / s + 1, cm.cy + cm.h / 2 / s + 1];
        drawRoadside(ctx, this.roadSide, this.rsImgs, v, this.roadDecoW ?? 1, 0.62);
      }
    }
    for (const g of (tex ? [] : this.roadGroups)) {
      if (g.lvl > vis) continue;
      ctx.lineWidth = (base + 1.8) / s;
      ctx.strokeStyle = 'rgba(250,244,225,0.7)';
      ctx.stroke(g.path);
    }
    for (const g of (tex ? [] : this.roadGroups)) {
      const faded = g.lvl > vis;
      ctx.globalAlpha = faded ? 0.28 : 1;
      ctx.lineWidth = (faded ? base * 0.6 : base) / s;
      ctx.strokeStyle = g.color === '-' ? 'rgba(112,86,52,0.85)' : this.darker(g.color);
      ctx.stroke(g.path);
    }
    ctx.globalAlpha = 1;
    // routes maritimes
    ctx.lineWidth = clamp(1 + s * 0.01, 1.2, 2.2) / s;
    ctx.strokeStyle = 'rgba(40,90,150,0.7)';
    ctx.setLineDash([6 / s, 5 / s]);
    for (const g of this.seaGroups) {
      ctx.globalAlpha = g.lvl > vis ? 0.18 : 1;
      ctx.stroke(g.path);
    }
    ctx.globalAlpha = 1;
    // traversées d'un bassin à l'autre : trait plein sombre, longs tirets
    if (this.oceanPath) {
      ctx.lineWidth = clamp(1.9 + s * 0.012, 2.1, 3.4) / s;
      ctx.strokeStyle = 'rgba(16,46,112,0.92)';
      ctx.setLineDash([12 / s, 5 / s]);
      ctx.stroke(this.oceanPath);
    }
    ctx.setLineDash([]);
    screen();
  }

  darker(polity) {
    const [h, sa, l] = POLITIES[polity].hsl;
    return `hsl(${h} ${sa}% ${Math.max(18, l - 12)}%)`;
  }

  drawMountains() {
    this.ensureVariants();
    const { ctx, cam } = this;
    const s = cam.scale;
    const unit = clamp(s * 0.3, 3.4, 17);
    const pad = 30;
    const ms = this.mountains;
    const y0 = cam.cy - (cam.h / 2 + pad) / s;
    const y1 = cam.cy + (cam.h / 2 + pad) / s;
    let thin = s < 4 ? 8 : s < 6 ? 5 : s < 8 ? 3 : s < 11 ? 2 : 1;
    if (this.useSprites) thin = Math.max(3, thin * 3);
    ctx.globalAlpha = this.bgA || 1; // en vue d'ensemble on n'en dessine qu'une partie
    for (let i = lowerBound(ms, y0); i < ms.length; i++) {
      const m = ms[i];
      if (m.y > y1) break;
      if (thin > 1 && i % thin) continue;
      const [sx, sy] = cam.toScreen(m.x, m.y);
      if (sx < -pad || sx > cam.w + pad) continue;
      if (this.useSprites) {
        const img = m._img || decorImg(this.dimg, mountKey(m, i), i);
        if (img) {
          const w = 38 * Math.pow(clamp(s / 10, 0.3, 2.0), 0.65) * m.s * (0.85 + 0.3 * ((i * 29) % 10) / 10), h = w * (img.height / img.width);
          ctx.drawImage(img, sx - w / 2, sy - h * 0.9, w, h);
          continue;
        }
      }
      if (this.style.engraved) drawHill(ctx, sx, sy, unit * m.s * 1.45, m.snow);
      else drawMountain(ctx, sx, sy, unit * m.s, m.snow);
    }
    ctx.globalAlpha = 1;
  }

  drawSpaced(text, x, y, spacing) {
    const { ctx } = this;
    const widths = [...text].map((ch) => ctx.measureText(ch).width + spacing);
    const total = widths.reduce((a, b) => a + b, 0) - spacing;
    let cx = x - total / 2;
    [...text].forEach((ch, i) => {
      ctx.fillText(ch, cx, y);
      cx += widths[i];
    });
  }

  sceneMode() { return this.cam.scale >= SCENE_MIN; }

  sceneSize(site) {
    const s = this.cam.scale;
    const rank = BUILDINGS[site.building].rank;
    const base = clamp(s * this.style.sceneScale, 22, this.style.sceneMax);
    return base * (rank >= 3 ? 1.12 : rank === 0 ? 0.82 : 1);
  }

  sceneKey(site) {
    const b = site.building;
    if (site.kind === 'pont') return b === 'none' ? 'pont' : b;
    if (site.kind !== 'ville' && (b === 'none' || b === 'rural1' || b === 'rural2')) return site.kind;
    return b;
  }

  /** Largeur (px écran) du sprite d'un lieu : suit le zoom, l'importance (tier) et le curseur de taille. */
  spriteW(site) {
    const tf = { 1: 1.4, 2: 1.05, 3: 0.78, 4: 0.58 }[site.tier] || 0.8;
    return (this.sceneMode() ? clamp(this.sceneSize(site) * 0.75, 30, 80) * 0.75 : clamp(11 + this.cam.scale * 0.6, 20, 44) * 0.75) * (this.citySize || 1) * tf;
  }
  markerSize(site) {
    if (this.sceneMode()) return this.sceneSize(site) * 0.4;
    const zf = clamp(0.55 + this.cam.scale / 50, 0.78, 1.4);
    return markerRadius(site) * zf;
  }

  drawSites() {
    const { ctx, cam, game } = this;
    const vis = visibleLevel(cam.scale);
    const scenes = this.sceneMode();
    const order = [...game.sites].sort(scenes ? (a, b) => a.y - b.y : (a, b) => BUILDINGS[a.building].rank - BUILDINGS[b.building].rank);
    for (const site of order) {
      if (siteLevel(site) > vis && game.selected !== site.index) continue;
      if (!this.siteShown(site)) continue;
      const [sx, sy] = cam.toScreen(site.x, site.y);
      if (sx < -30 || sy < -30 || sx > cam.w + 30 || sy > cam.h + 30) continue;
      if (site.kind === 'mer') {
        ctx.save(); ctx.translate(sx, sy);
        ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(235,243,246,0.9)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(16,46,112,0.95)'; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(0, 6.5); ctx.moveTo(-6.5, 0); ctx.lineTo(6.5, 0); ctx.stroke();
        ctx.restore();
        continue;
      }
      const r = this.markerSize(site);
      const color = site.owner ? POLITIES[site.owner].css : NEUTRAL;
      const rural = site.kind !== 'ville';
      const selected = game.selected === site.index;

      // deux modes, jamais mêlés : en dessous de SPRITE_MIN toutes les pastilles (drapeaux), au-dessus tous les sprites
      const wantSprite = cam.scale >= SPRITE_MIN;
      const bk = wantSprite ? siteBuildingKey(site) : null;
      if (bk) {
        let im = this.bimgs.get(bk);
        if (!im) { im = new Image(); im.onload = () => this.requestDraw(); im.src = `assets/v2/buildings/${bk}_1.webp?v=8`; this.bimgs.set(bk, im); }
        if (im.complete && im.naturalWidth) {
          const tf = { 1: 1.4, 2: 1.05, 3: 0.78, 4: 0.58 }[site.tier] || 0.8;
          const w = this.spriteW(site), h = w * im.naturalHeight / im.naturalWidth;
          ctx.save(); ctx.translate(sx, sy);
          if (selected) { ctx.beginPath(); ctx.ellipse(0, 0, w * 0.55, w * 0.22, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b1a17'; ctx.stroke(); }
          ctx.shadowColor = 'rgba(30,20,10,0.45)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
          ctx.drawImage(this.softImg(bk, im, w), -w / 2, -h * 0.86, w, h);
          ctx.shadowColor = 'transparent';
          { const fr = clamp(5 + (30 - cam.scale) * 0.08, 4.5, 8) * (0.8 + 0.2 * Math.min(1.4, tf)); ctx.drawImage(flagDisc(site.owner, color), w * 0.36 - fr, -h * 0.08 - fr, fr * 2, fr * 2); }
          { const lvN = site.kind === 'pont' ? 0 : site.kind === 'ville' ? site.lv.urb : site.lv.res; if (lvN > 0 && cam.scale >= 32 && w >= 20) drawLevelBadge(ctx, lvN, -w / 2, -h * 0.86, w, h); }
          ctx.restore();
          continue;
        }
      }
      if (scenes && !(site.kind === 'ville' && !wantSprite)) {
        const S = this.sceneSize(site);
        ctx.save();
        ctx.translate(sx, sy);
        if (selected) {
          ctx.beginPath(); ctx.ellipse(0, S * 0.3, S * 0.66, S * 0.26, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = '#1b1a17'; ctx.stroke();
        }
        const empty = site.building === 'none';
        ctx.globalAlpha = rural && empty ? 0.72 : 1;
        const level = site.building === 'rural2' ? 2 : 1;
        if (this.style.engraved) {
          drawEngravedScene(ctx, this.sceneKey(site), S, level, site.index + 1);
          ctx.globalAlpha = 1;
          drawPennant(ctx, site.owner, S * 0.36, S * 0.06, S * 0.34, color);
        } else {
          drawScene(ctx, this.sceneKey(site), S, color, level);
          ctx.globalAlpha = 1;
          drawPennant(ctx, site.owner, S * 0.34, S * 0.04, S * 0.5, color);
        }
        ctx.restore();
        continue;
      }

      ctx.save();
      ctx.translate(sx, sy);
      if (selected) {
        ctx.beginPath(); ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#1b1a17'; ctx.stroke();
      }
      ctx.shadowColor = 'rgba(30,20,10,0.45)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
      const disc = flagDisc(site.owner, color);
      if (rural) {
        const d = r * 1.22;
        ctx.beginPath(); ctx.moveTo(0, -d); ctx.lineTo(d, 0); ctx.lineTo(0, d); ctx.lineTo(-d, 0); ctx.closePath();
        ctx.fillStyle = color; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.save(); ctx.clip(); ctx.drawImage(disc, -d, -d, d * 2, d * 2); ctx.restore();
        ctx.lineWidth = 1.6; ctx.strokeStyle = '#fffaf0'; ctx.stroke();
        const glyph = GLYPHS[glyphFor(site)];
        if (glyph && r >= 6) {
          ctx.globalAlpha = site.building === 'none' ? 0.7 : 1;
          ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 2;
          ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
          glyph(ctx, r * 0.5);
          ctx.globalAlpha = 1; ctx.shadowColor = 'transparent';
        }
      } else {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.drawImage(disc, -r * 1.06, -r * 1.06, r * 2.12, r * 2.12);
      }
      ctx.restore();
    }
  }

  /** Version adoucie d'un sprite de lieu (voile parchemin, couleurs moins vives) pour mieux se fondre dans le fond de carte. */
  softImg(key, im, wpx = 9999) {
    this._soft = this._soft || new Map();
    let mips = this._soft.get(key);
    if (!mips) {
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const x = c.getContext('2d');
      x.drawImage(im, 0, 0);
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(206,184,140,0.26)'; x.fillRect(0, 0, c.width, c.height);
      mips = [c];
      // pyramide : réduction par moitiés successives (évite le crénelage d'une forte réduction directe)
      while (mips[mips.length - 1].width > 40) {
        const prev = mips[mips.length - 1], n = document.createElement('canvas');
        n.width = Math.max(1, prev.width >> 1); n.height = Math.max(1, prev.height >> 1);
        const q = n.getContext('2d'); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(prev, 0, 0, n.width, n.height);
        mips.push(n);
      }
      this._soft.set(key, mips);
    }
    const t = wpx * (this.dpr || 1);
    let best = mips[0];
    for (const m of mips) if (m.width >= t) best = m; else break;
    return best;
  }

  drawSiteLabels() {
    const { ctx, cam, game } = this;
    const s = cam.scale;
    const topo = this.topo || (this.topo = new Toponymes(this)), boxes = topo.before();
    const candidates = [];
    const vis = visibleLevel(s);
    for (const site of game.sites) {
      const rank = BUILDINGS[site.building].rank;
      const rural = site.kind !== 'ville';
      const selected = game.selected === site.index;
      if (siteLevel(site) > vis && !selected) continue;
      if (!this.siteShown(site)) continue;
      let priority;
      if (site.kind === 'mer') { if (!selected) continue; }
      if (selected) priority = 100;
      else if (site.kind === 'pont') priority = s >= 24 ? 20 + rank : -1;
      else if (rural) priority = s >= 30 ? 1 + rank : -1;
      else if (site.tier === 1 || rank >= 3) priority = 50 + rank;
      else if (site.tier === 2 || rank === 2) priority = s >= 16 ? 30 + rank : -1;
      else priority = s >= 30 ? 10 + rank : -1;
      if (priority < 0) continue;
      const [sx, sy] = cam.toScreen(site.x, site.y);
      if (sx < -60 || sy < -30 || sx > cam.w + 60 || sy > cam.h + 30) continue;
      candidates.push({ site, sx, sy, priority });
    }
    candidates.sort((a, b) => b.priority - a.priority);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    for (const c of candidates) {
      const size = clamp(10 + s * 0.04, 10.5, 13.5) * (this.nameSize || 1);
      const bold = c.priority >= 50;
      const L = this.style.label;
      const cf = CULT_FONT[c.site.culture];
      ctx.font = `${L.italic && !cf ? 'italic ' : ''}${bold ? '700' : '500'} ${size + (cf ? 1 : 0)}px ${cf ? `"${cf}", ` : ''}${L.font}`;
      const text = c.site.name;
      const tw = ctx.measureText(text).width;
      const spr = s >= SPRITE_MIN && siteBuildingKey(c.site) && this.bimgs.get(siteBuildingKey(c.site)) && this.bimgs.get(siteBuildingKey(c.site)).complete;
      const cap = c.site.owner && game.polities && game.polities[c.site.owner]?.capital === c.site.index, sub = s >= 34 && c.site.owner ? POLITIES[c.site.owner].short : null, prod = c.site.kind !== 'ville' && c.site.kind !== 'pont' && s >= 30;
      const r = spr ? this.spriteW(c.site) * 0.12 : this.markerSize(c.site);
      const x = c.sx;
      const y = c.sy + r + (spr ? 1 : 3);
      const box = [x - tw / 2 - 2, y - 1, x + tw / 2 + 2, y + size + (prod || sub ? size : 0) + 2];
      if (c.priority < 100 && boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
      boxes.push(box);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = L.halo;
      ctx.strokeText(text, x, y);
      ctx.fillStyle = bold ? L.major : L.color;
      ctx.fillText(text, x, y);
      if (cap) { const X = x - tw / 2 - 8, Y = y + size / 2; ctx.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? 2.6 : 6, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(X + q * Math.cos(a), Y + q * Math.sin(a)); } ctx.closePath(); ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = topo.color(c.site.owner, 40); ctx.fill(); }
      if (prod || sub) {
        const kind = prod ? (c.site.spec ? SPECIALTIES[c.site.spec].name : KINDS[c.site.kind].name) : '', txt = [kind, sub].filter(Boolean).join(' · ');
        ctx.font = `italic 500 ${size - 1.5}px Georgia, 'Times New Roman', serif`;
        ctx.lineWidth = 3;
        ctx.strokeText(txt, x, y + size + 1);
        ctx.fillStyle = sub ? topo.color(c.site.owner) : '#6b5a3c';
        ctx.fillText(txt, x, y + size + 1);
      }
    }
    topo.after();
    // les marqueurs eux-mêmes bloquent les noms voisins : on les ajoute après coup, ce qui reste volontairement léger
  }

  drawFrame() {
    const { ctx, cam } = this;
    const [x0, y0] = cam.toScreen(0, 0);
    const [x1, y1] = cam.toScreen(WORLD_W, WORLD_H);
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.style.frame;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#6d5530';
    ctx.strokeRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);

    // graduations en degrés sur le cadre
    ctx.font = '10px Georgia, serif';
    ctx.fillStyle = '#d6b66a';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (let lat = Math.ceil(BBOX.latMin / 5) * 5; lat <= BBOX.latMax; lat += 5) {
      const [, y] = project(lat, BBOX.lonMin);
      const [, sy] = cam.toScreen(0, y);
      if (sy > 8 && sy < cam.h - 8 && x0 > 28) ctx.fillText(`${lat}°N`, x0 - 8, sy);
    }
    ctx.textAlign = 'center';
    for (let lon = Math.ceil(BBOX.lonMin / 5) * 5; lon <= BBOX.lonMax; lon += 5) {
      const [x] = project(BBOX.latMin, lon);
      const [sx] = cam.toScreen(x, 0);
      if (sx > 20 && sx < cam.w - 20 && y0 > 14) ctx.fillText(`${lon}°E`, sx, y0 - 10);
    }
  }

  /** Lieu le plus proche d'un point de l'écran (dans un rayon de pointage confortable). */
  pick(sx, sy) {
    let best = null;
    let bestD = Infinity;
    const vis = visibleLevel(this.cam.scale);
    for (const site of this.game.sites) {
      if (siteLevel(site) > vis) continue;
      const [px, py] = this.cam.toScreen(site.x, site.y);
      const d = Math.hypot(px - sx, py - sy);
      const reach = Math.max(18, this.markerSize(site) + 8);
      if (d <= reach && d < bestD) { best = site; bestD = d; }
    }
    return best;
  }
}
