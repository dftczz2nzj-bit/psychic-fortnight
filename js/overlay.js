import { CLASSES } from './data/troops.js';
import { POLITIES } from './data/polities.js';
import { RESOURCES } from './data/resources.js';
import { drawBanner } from './icons.js';
import { getLandMask, TW, TH } from './territory.js';
import { WORLD_W, WORLD_H } from './geo.js';

const RES_COL = { 1: '#7cae5b', 2: '#d6a032', 3: '#b84db0' };

/** Calque dessiné par-dessus la carte : calques thématiques, forces, brouillard, sélection. */
export class Overlay {
  constructor(game, renderer, camera, ui) {
    this.game = game; this.r = renderer; this.cam = camera; this.ui = ui;
    this.fog = document.createElement('canvas'); this.dim = document.createElement('canvas');
    this.hits = [];
    this.layer = 'politique';
    this.fogOn = true;
    renderer.overlay = (ctx) => this.draw(ctx);
    renderer.overlayObj = this;
  }
  draw(ctx) {
    const g = this.game, cam = this.cam;
    if (!g.sites || !g.vis) return;
    if (this.layer !== 'politique') this.drawLayer(ctx);
    if (this.ui.multi.size) {
      ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd34d';
      for (const i of this.ui.multi) { const s = g.sites[i]; const [x, y] = cam.toScreen(s.x, s.y); ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.stroke(); }
      ctx.restore();
    }
    this.drawLanes(ctx);
    this.drawWar(ctx);
    if (this.fogOn) this.drawFog(ctx);
    this.drawForces(ctx);
    this.drawPath(ctx);
  }
  /** Routes maritimes ouvertes par la présence continue de navires (3 mois). */
  drawLanes(ctx) {
    const g = this.game, cam = this.cam;
    ctx.save(); ctx.setLineDash([3, 7]); ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const [k, l] of g.lanes) {
      if (g.t - l.t > 3) { g.lanes.delete(k); continue; }
      const a = g.sites[l.a], b = g.sites[l.b]; const [x1, y1] = cam.toScreen(a.x, a.y), [x2, y2] = cam.toScreen(b.x, b.y);
      ctx.strokeStyle = 'rgba(40,80,130,' + (0.8 - 0.2 * (g.t - l.t)) + ')';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 + (y2 - y1) * 0.12, (y1 + y2) / 2 - (x2 - x1) * 0.12, x2, y2); ctx.stroke();
    }
    ctx.restore();
  }
  /** Sièges (anneau rouge) et batailles récentes (épées croisées). */
  drawWar(ctx) {
    const g = this.game, cam = this.cam;
    ctx.save();
    for (const s of g.sites) {
      const hot = g.hot.get(s.index); const hotNow = hot != null && g.t - hot <= 3;
      if (!s.siege && !hotNow) continue;
      const [x, y] = cam.toScreen(s.x, s.y);
      if (x < -30 || y < -30 || x > cam.w + 30 || y > cam.h + 30 || !g.isKnown(s.index)) continue;
      if (s.siege) { ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.setLineDash([4, 3]); ctx.lineWidth = 3; ctx.strokeStyle = '#c0392b'; ctx.stroke(); ctx.setLineDash([]); }
      if (hotNow) {
        ctx.lineWidth = 3; ctx.strokeStyle = '#1b1a17'; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 8, y - 30); ctx.lineTo(x + 8, y - 14); ctx.moveTo(x + 8, y - 30); ctx.lineTo(x - 8, y - 14); ctx.stroke();
        ctx.lineWidth = 1.4; ctx.strokeStyle = '#ffe9a8'; ctx.stroke();
      }
    }
    ctx.restore();
  }
  drawLayer(ctx) {
    const g = this.game, cam = this.cam, L = this.layer;
    for (const s of g.sites) {
      if (s.kind === 'pont' || !g.isKnown(s.index)) continue;
      const [x, y] = cam.toScreen(s.x, s.y);
      if (x < -20 || y < -20 || x > cam.w + 20 || y > cam.h + 20) continue;
      let col = null, txt = '';
      if (L === 'food') { if (!s.owner) continue; col = s.foodNet < -0.5 ? '#d9534f' : s.foodNet > 5 ? '#4aa35a' : '#d6b36a'; txt = Math.round(s.foodNet); }
      else if (L === 'content') { if (!s.owner) continue; col = s.content < 30 ? '#d9534f' : s.content < 50 ? '#e0a040' : '#4aa35a'; txt = Math.round(s.content); }
      else if (L === 'tech') { col = `hsl(${200 - s.tech * 3} 60% 45%)`; txt = s.tech; }
      else if (L === 'ressources') { if (!s.res) continue; col = RES_COL[RESOURCES[s.res].cat]; txt = RESOURCES[s.res].name.slice(0, 6); }
      if (!col) continue;
      ctx.beginPath(); ctx.arc(x, y - 16, 10, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 9px -apple-system, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(txt), x, y - 16, 22);
    }
  }

  /** Province de chaque case (plus proche lieu), calculée une fois ; grille 500 px de large. */
  regionGrid() {
    if (this.rg) return this.rg;
    const g = this.game, W = 500, H = Math.round(W * WORLD_H / WORLD_W), mask = getLandMask(), k = TW / W;
    const reg = new Int16Array(W * H).fill(-1), land = new Uint8Array(W * H);
    const sx = g.sites.map((s) => s.x * W / WORLD_W), sy = g.sites.map((s) => s.y * W / WORLD_W), sr = g.sites.map((s) => s.region ?? -1);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (!mask[Math.min(TH - 1, Math.floor((j + 0.5) * k)) * TW + Math.min(TW - 1, Math.floor((i + 0.5) * k))]) continue;
      land[j * W + i] = 1;
      let best = 1e9, b = -1;
      for (let n = 0; n < sx.length; n++) { const d = (sx[n] - i) ** 2 + (sy[n] - j) ** 2; if (d < best) { best = d; b = n; } }
      reg[j * W + i] = sr[b];
    }
    return (this.rg = { W, H, reg, land });
  }
  /** Image du brouillard par province : terres inconnues voilées, mer libre sauf une frange le long des côtes inconnues. */
  fogImage() {
    const g = this.game;
    if (this.fi && this.fiVer === g.fogVer) return this.fi;
    const { W, H, reg, land } = this.regionGrid();
    const known = g.knownReg || new Set();
    const F = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) if (land[i] && !known.has(reg[i])) F[i] = 1;
    const blur = (src, r) => {
      const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
      for (let j = 0; j < H; j++) { let a = 0; for (let i = -r; i <= r; i++) a += src[j * W + Math.max(0, Math.min(W - 1, i))];
        for (let i = 0; i < W; i++) { tmp[j * W + i] = a / (2 * r + 1); a += src[j * W + Math.min(W - 1, i + r + 1)] - src[j * W + Math.max(0, i - r)]; } }
      for (let i = 0; i < W; i++) { let a = 0; for (let j = -r; j <= r; j++) a += tmp[Math.max(0, Math.min(H - 1, j)) * W + i];
        for (let j = 0; j < H; j++) { out[j * W + i] = a / (2 * r + 1); a += tmp[Math.min(H - 1, j + r + 1) * W + i] - tmp[Math.max(0, j - r) * W + i]; } }
      return out;
    };
    const near = blur(blur(F, 2), 2), far = blur(blur(F, 5), 5);
    if (!this.fiCv) { this.fiCv = document.createElement('canvas'); this.fiCv.width = W; this.fiCv.height = H; }
    const c = this.fiCv.getContext('2d'), im = c.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const a = land[i] ? Math.min(1, near[i] * 1.15) * 0.68 : Math.min(0.55, Math.max(0, far[i] * 1.5 - 0.12));
      im.data[i * 4] = 178; im.data[i * 4 + 1] = 174; im.data[i * 4 + 2] = 166; im.data[i * 4 + 3] = Math.round(a * 255);
    }
    c.putImageData(im, 0, 0);
    this.fiVer = g.fogVer; return (this.fi = this.fiCv);
  }
  drawFog(ctx) {
    const g = this.game, cam = this.cam, dpr = this.r.dpr || 1;
    const W = Math.round(cam.w * dpr), H = Math.round(cam.h * dpr);
    for (const c of [this.fog, this.dim]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const f = this.fog.getContext('2d'), d = this.dim.getContext('2d');
    f.setTransform(dpr, 0, 0, dpr, 0, 0); d.setTransform(dpr, 0, 0, dpr, 0, 0);
    f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, cam.w, cam.h);
    const [ox, oy] = cam.toScreen(0, 0), ww = WORLD_W * cam.scale, hh = WORLD_H * cam.scale;
    f.imageSmoothingEnabled = true; f.imageSmoothingQuality = 'high';
    f.drawImage(this.fogImage(), ox, oy, ww, hh);
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, cam.w, cam.h);
    d.save(); d.setTransform(dpr * cam.scale, 0, 0, dpr * cam.scale, dpr * ox, dpr * oy);
    d.fillStyle = 'rgba(70,52,28,0.30)'; d.fill(this.r.landPath, 'evenodd'); d.restore();
    f.globalCompositeOperation = 'destination-out';
    const kr = Math.max(26, cam.scale * 0.8);
    for (const s of g.sites) {
      if (g.vis[s.index] < 1) continue;
      const [x, y] = cam.toScreen(s.x, s.y);
      if (x < -kr || y < -kr || x > cam.w + kr || y > cam.h + kr) continue;
      const gr = f.createRadialGradient(x, y, kr * 0.35, x, y, kr);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = gr; f.beginPath(); f.arc(x, y, kr, 0, 7); f.fill();
    }
    d.globalCompositeOperation = 'destination-out';
    for (const [sx, sy, r] of g.sources || []) {
      const [x, y] = cam.toScreen(sx, sy); const R = r * cam.scale;
      if (x < -R || y < -R || x > cam.w + R || y > cam.h + R) continue;
      const gr = d.createRadialGradient(x, y, R * 0.7, x, y, R);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = gr; d.beginPath(); d.arc(x, y, R, 0, 7); d.fill();
      f.beginPath(); f.arc(x, y, R * 0.85, 0, 7); f.fillStyle = 'rgba(0,0,0,.9)'; f.fill();
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.dim, 0, 0); ctx.drawImage(this.fog, 0, 0);
    ctx.restore();
  }
  /** Classe dominante (par effectifs pondérés par la force) d'une force : sert à choisir son sprite. */
  mainClass(f) {
    const g = this.game; if (g.isFleet(f)) return 'ship';
    const by = {}; for (const u of g.forceUnits(f)) by[u.cls] = (by[u.cls] || 0) + u.men * (CLASSES[u.cls] ? CLASSES[u.cls].k : 1);
    let best = 'inf', bv = -1; for (const k in by) if (by[k] > bv) { bv = by[k]; best = k; }
    return best;
  }
  forcePosScreen(f) { const [x, y] = this.game.forcePos(f); return this.cam.toScreen(x, y); }
  drawForces(ctx) {
    const g = this.game, cam = this.cam; this.hits = [];
    const list = g.visibleForces();
    // décalage quand plusieurs forces sont au même lieu
    const stack = new Map();
    for (const f of list) {
      let [x, y] = this.forcePosScreen(f);
      if (x < -30 || y < -30 || x > cam.w + 30 || y > cam.h + 30) continue;
      const k = `${Math.round(x)}|${Math.round(y)}`; const n = stack.get(k) || 0; stack.set(k, n + 1);
      x += n * 14 + 14; y += 14 - n * 3;
      const own = f.owner === g.player;
      const men = own ? g.forceMen(f) : Math.round(g.forceMen(f) * (0.85 + ((f.id.length * 7 + g.t) % 30) / 100));
      drawBanner(ctx, x, y, POLITIES[f.owner].css, men, { pid: f.owner, cls: this.mainClass(f), cult: POLITIES[f.owner].culture, fleet: g.isFleet(f), selected: this.ui.selForce === f.id, enemy: !own });
      this.hits.push({ f, x, y });
    }
  }
  pickForce(sx, sy) {
    let best = null, bd = 22;
    for (const h of this.hits) { const d = Math.hypot(h.x - sx, h.y - sy); if (d < bd) { bd = d; best = h.f; } }
    return best;
  }
  drawPath(ctx) {
    const g = this.game, cam = this.cam;
    const f = this.ui.selForce ? g.forces.get(this.ui.selForce) : null;
    const pts = [];
    if (f && (f.route.length || f.edge)) {
      pts.push(this.forcePosScreen(f));
      if (f.edge) pts.push(cam.toScreen(g.sites[f.edge.to].x, g.sites[f.edge.to].y));
      for (const i of f.route.slice(f.edge ? 1 : 0)) pts.push(cam.toScreen(g.sites[i].x, g.sites[i].y));
    }
    if (this.ui.preview) { pts.length = 0; pts.push(this.forcePosScreen(f)); for (const i of this.ui.preview.path) pts.push(cam.toScreen(g.sites[i].x, g.sites[i].y)); }
    if (pts.length < 2) return;
    ctx.save(); ctx.setLineDash([7, 6]); ctx.lineWidth = 3; ctx.strokeStyle = this.ui.preview ? '#ffd34d' : '#1b1a17'; ctx.lineCap = 'round';
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    const [ex, ey] = pts[pts.length - 1]; ctx.setLineDash([]); ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    ctx.restore();
  }
}
