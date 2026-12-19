import { LAND_RINGS, BBOX } from './data/land.js';
import { RIVERS, RANGES, REGION_LABELS } from './data/relief.js';
import { POLITIES } from './data/polities.js';
import { BUILDINGS } from './data/buildings.js';
import { WORLD_W, WORLD_H, KX, project, clamp, mulberry32 } from './geo.js';
import { GLYPHS, glyphFor, drawMountain } from './glyphs.js';
import { TW, TH, getLandMask } from './territory.js';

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
  const mask = getLandMask();
  const rnd = mulberry32(2026);
  const out = [];
  for (const range of RANGES) {
    const pts = range.pts.map(([lat, lon]) => project(lat, lon));
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const len = Math.hypot(x1 - x0, y1 - y0);
      const nx = -(y1 - y0) / len;
      const ny = (x1 - x0) / len;
      const step = 0.34 / Math.sqrt(range.size);
      const count = Math.max(1, Math.floor(len / step));
      for (let k = 0; k <= count; k++) {
        const t = k / count;
        for (let r = 0; r < range.rows; r++) {
          const side = (r - (range.rows - 1) / 2) * 0.42 + (rnd() - 0.5) * 0.22;
          const x = x0 + (x1 - x0) * t + nx * side + (rnd() - 0.5) * 0.18;
          const y = y0 + (y1 - y0) * t + ny * side + (rnd() - 0.5) * 0.18;
          const gx = Math.floor((x / WORLD_W) * TW);
          const gy = Math.floor((y / WORLD_H) * TH);
          if (gx < 0 || gy < 0 || gx >= TW || gy >= TH || !mask[gy * TW + gx]) continue;
          const big = range.rows === 1 ? 1 : (r === Math.floor(range.rows / 2) ? 1.25 : 0.9);
          out.push({ x, y, s: range.size * big * (0.8 + rnd() * 0.45), snow: range.snow && rnd() < 0.8 });
        }
      }
    }
  }
  out.sort((a, b) => a.y - b.y);
  return out;
}

// Niveaux de détail : plus on zoome, plus de lieux apparaissent.
const LOD_STEPS = [0, 16, 28, 38, 48];

export function visibleLevel(scale) {
  let level = 0;
  LOD_STEPS.forEach((min, i) => { if (scale >= min) level = i; });
  return level;
}

export function siteLevel(site) {
  const rank = BUILDINGS[site.building].rank;
  if (site.kind === 'ville') {
    const byTier = site.tier === 1 ? 0 : site.tier === 2 ? 1 : site.tier === 3 ? 2 : 3;
    const byBuilding = rank >= 3 ? 0 : rank === 2 ? 1 : rank === 1 ? 2 : 3;
    return Math.min(byTier, byBuilding);
  }
  return rank >= 2 ? 2 : rank === 1 ? 3 : 4;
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
    this.rivers = RIVERS.map((r) => ({ path: smoothPath(r.pts), major: !!r.major }));
    this.mountains = generateMountains();
    this.noise = this.ctx.createPattern(makeNoise(), 'repeat');
    this.terrCanvas = document.createElement('canvas');
    this.roadVersion = -1;
    this.roadGroups = null;
    this.seaPath = null;
    this.dpr = 1;
    this.pending = false;
    this.labelBoxes = [];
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
  buildRoads() {
    const g = this.game;
    const groups = new Map(); // "niveau|couleur" -> chemin
    const sea = new Map();    // niveau -> chemin
    for (const r of g.roads) {
      const a = g.sites[r.a];
      const b = g.sites[r.b];
      const lvl = Math.max(siteLevel(a), siteLevel(b));
      if (r.kind === 'sea') {
        if (!sea.has(lvl)) sea.set(lvl, new Path2D());
        const p = sea.get(lvl);
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const bend = 0.16;
        p.moveTo(a.x, a.y);
        p.quadraticCurveTo(mx - dy * bend, my + dx * bend, b.x, b.y);
        continue;
      }
      const color = a.owner && a.owner === b.owner ? a.owner : '-';
      const key = `${lvl}|${color}`;
      if (!groups.has(key)) groups.set(key, new Path2D());
      const p = groups.get(key);
      p.moveTo(a.x, a.y);
      p.lineTo(b.x, b.y);
    }
    this.roadGroups = [...groups].map(([key, path]) => {
      const [lvl, color] = key.split('|');
      return { lvl: Number(lvl), color, path };
    });
    this.seaGroups = [...sea].map(([lvl, path]) => ({ lvl, path }));
    this.roadVersion = g.version;
  }

  // ---------- dessin ----------
  draw() {
    const { ctx, cam, dpr, game } = this;
    const w = cam.w;
    const h = cam.h;
    const s = cam.scale;
    if (this.roadVersion !== game.version) this.buildRoads();

    // cadre sombre autour de la carte
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(0, 0, w, h);

    // repère « monde » : (x,y) en unités de carte
    const tx = w / 2 - cam.cx * s;
    const ty = h / 2 - cam.cy * s;
    const world = () => ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
    const screen = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.save();
    world();
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_W, WORLD_H);
    ctx.clip();

    // mer
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, SEA_TOP);
    grad.addColorStop(1, SEA_BOTTOM);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // halo des côtes
    ctx.lineJoin = 'round';
    for (const [px, alpha] of [[26, 0.1], [17, 0.14], [9, 0.2]]) {
      ctx.lineWidth = px / s;
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
      ctx.stroke(this.landPath);
    }

    // terres
    ctx.fillStyle = LAND;
    ctx.fill(this.landPath, 'evenodd');

    ctx.save();
    ctx.clip(this.landPath, 'evenodd');
    // papier
    screen();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = this.noise;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    world();

    if (this.layers.relief) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const r of this.rivers) {
        const px = r.major ? clamp(0.9 + s * 0.035, 1.2, 3.2) : clamp(0.6 + s * 0.02, 0.8, 2);
        ctx.lineWidth = px / s;
        ctx.strokeStyle = 'rgba(96,152,190,0.95)';
        ctx.stroke(r.path);
      }
    }

    if (this.layers.territory) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(this.terrCanvas, 0, 0, WORLD_W, WORLD_H);
    }
    ctx.restore(); // fin du clip sur les terres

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
    ctx.lineWidth = 1.3 / s;
    ctx.strokeStyle = COAST;
    ctx.stroke(this.landPath);
    ctx.restore(); // fin du clip du cadre

    screen();

    // routes
    if (this.layers.roads) this.drawRoads(world, screen, s);

    // relief
    if (this.layers.relief) this.drawMountains();

    // noms de régions
    if (this.layers.labels) this.drawRegionLabels();

    this.drawSites();
    if (this.layers.labels) this.drawSiteLabels();
    this.drawFrame();
  }

  drawRoads(world, screen, s) {
    const { ctx } = this;
    const vis = visibleLevel(s);
    world();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const base = clamp(1.1 + s * 0.012, 1.3, 2.6);
    // liseré clair pour détacher le chemin du papier
    for (const g of this.roadGroups) {
      if (g.lvl > vis) continue;
      ctx.lineWidth = (base + 1.8) / s;
      ctx.strokeStyle = 'rgba(250,244,225,0.7)';
      ctx.stroke(g.path);
    }
    for (const g of this.roadGroups) {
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
    ctx.setLineDash([]);
    screen();
  }

  darker(polity) {
    const [h, sa, l] = POLITIES[polity].hsl;
    return `hsl(${h} ${sa}% ${Math.max(18, l - 12)}%)`;
  }

  drawMountains() {
    const { ctx, cam } = this;
    const s = cam.scale;
    const unit = clamp(s * 0.3, 5, 17);
    const pad = 30;
    for (const m of this.mountains) {
      const [sx, sy] = cam.toScreen(m.x, m.y);
      if (sx < -pad || sy < -pad || sx > cam.w + pad || sy > cam.h + pad) continue;
      drawMountain(ctx, sx, sy, unit * m.s, m.snow);
    }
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

  drawRegionLabels() {
    const { ctx, cam } = this;
    const s = cam.scale;
    const fade = clamp(1 - (s - 24) / 40, 0, 1);
    if (fade <= 0) return;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    for (const [text, lat, lon, type] of REGION_LABELS) {
      const [x, y] = project(lat, lon);
      const [sx, sy] = cam.toScreen(x, y);
      if (sx < -200 || sy < -50 || sx > cam.w + 200 || sy > cam.h + 50) continue;
      if (type === 'sea') {
        ctx.font = `italic ${clamp(s * 0.62, 11, 20)}px Georgia, 'Times New Roman', serif`;
        ctx.fillStyle = `rgba(52,100,140,${0.7 * fade})`;
        this.drawSpaced(text, sx, sy, 5);
      } else {
        ctx.font = `600 ${clamp(s * 0.55, 10, 17)}px Georgia, 'Times New Roman', serif`;
        ctx.fillStyle = `rgba(86,62,34,${0.5 * fade})`;
        this.drawSpaced(text.toUpperCase(), sx, sy, 4);
      }
    }
  }

  markerSize(site) {
    const zf = clamp(0.55 + this.cam.scale / 50, 0.78, 1.4);
    return markerRadius(site) * zf;
  }

  drawSites() {
    const { ctx, cam, game } = this;
    const vis = visibleLevel(cam.scale);
    const order = [...game.sites].sort((a, b) => BUILDINGS[a.building].rank - BUILDINGS[b.building].rank);
    for (const site of order) {
      if (siteLevel(site) > vis && game.selected !== site.index) continue;
      const [sx, sy] = cam.toScreen(site.x, site.y);
      if (sx < -30 || sy < -30 || sx > cam.w + 30 || sy > cam.h + 30) continue;
      const r = this.markerSize(site);
      const color = site.owner ? POLITIES[site.owner].css : NEUTRAL;
      const rural = site.kind !== 'ville';
      const selected = game.selected === site.index;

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
      ctx.beginPath();
      if (rural) {
        const d = r * 1.18;
        ctx.moveTo(0, -d); ctx.lineTo(d, 0); ctx.lineTo(0, d); ctx.lineTo(-d, 0); ctx.closePath();
      } else {
        ctx.arc(0, 0, r, 0, Math.PI * 2);
      }
      ctx.fillStyle = color;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#fffaf0';
      ctx.stroke();

      const glyph = GLYPHS[glyphFor(site)];
      if (glyph && r >= 6) {
        const faded = rural && site.building === 'none';
        ctx.globalAlpha = faded ? 0.6 : 1;
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#fff';
        glyph(ctx, r * (rural ? 0.52 : 0.62));
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  drawSiteLabels() {
    const { ctx, cam, game } = this;
    const s = cam.scale;
    const boxes = [];
    const candidates = [];
    const vis = visibleLevel(s);
    for (const site of game.sites) {
      const rank = BUILDINGS[site.building].rank;
      const rural = site.kind !== 'ville';
      const selected = game.selected === site.index;
      if (siteLevel(site) > vis && !selected) continue;
      let priority;
      if (selected) priority = 100;
      else if (rural) priority = s >= 44 ? 1 + rank : -1;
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
      const size = clamp(10 + s * 0.04, 10.5, 13.5);
      const bold = c.priority >= 50;
      ctx.font = `${bold ? '700' : '500'} ${size}px Georgia, 'Times New Roman', serif`;
      const text = c.site.name;
      const tw = ctx.measureText(text).width;
      const r = this.markerSize(c.site);
      const x = c.sx;
      const y = c.sy + r + 3;
      const box = [x - tw / 2 - 2, y - 1, x + tw / 2 + 2, y + size + 2];
      if (c.priority < 100 && boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
      boxes.push(box);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(247,239,216,0.92)';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = bold ? '#2c2113' : '#4a3a24';
      ctx.fillText(text, x, y);
    }
    // les marqueurs eux-mêmes bloquent les noms voisins : on les ajoute après coup, ce qui reste volontairement léger
  }

  drawFrame() {
    const { ctx, cam } = this;
    const [x0, y0] = cam.toScreen(0, 0);
    const [x1, y1] = cam.toScreen(WORLD_W, WORLD_H);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d6b66a';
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
