import { POLITIES } from '../data/polities.js';
import { KM } from './util.js';

export const fog = {
  initKnowledge() {
    const n = this.sites.length;
    this.vis = new Uint8Array(n);
    this.known = new Array(n).fill(null);
    const me = this.player;
    const mark = (i) => { this.vis[i] = 1; };
    for (const s of this.sites) if (s.owner === me) mark(s.index);
    for (const s of this.sites) if (s.owner === me) for (const e of this.adj[s.index]) { mark(e.to); for (const e2 of this.adj[e.to]) mark(e2.to); }
    for (const s of this.sites) if (s.kind === 'pont' && this.adj[s.index].some((e) => this.vis[e.to])) this.vis[s.index] = 1;
    this.knownReg = new Set();
    this.revealRegions();
    this.snapshotAll();
  },
  /** Province (region) connue entière dès que nous (ou nos alliés) y tenons 20 % des lieux ; la connaissance reste acquise. */
  revealRegions() {
    if (!this.knownReg) this.knownReg = new Set();
    const mine = new Set(this.allies(this.player));
    const tot = new Map(), own = new Map();
    for (const s of this.sites) {
      if (s.region == null) continue;
      tot.set(s.region, (tot.get(s.region) || 0) + 1);
      if (s.owner && mine.has(s.owner)) own.set(s.region, (own.get(s.region) || 0) + 1);
    }
    let changed = false;
    for (const [r, k] of own) if (!this.knownReg.has(r) && k / tot.get(r) >= 0.2) { this.knownReg.add(r); changed = true; }
    for (const s of this.sites) if (s.region != null && this.knownReg.has(s.region) && !this.vis[s.index]) { this.vis[s.index] = 1; this.known[s.index] = { owner: s.owner, building: s.building, turn: this.t }; changed = true; }
    if (changed) this.fogVer = (this.fogVer || 0) + 1;
  },
  snapshotAll() { for (const s of this.sites) if (this.vis[s.index]) this.known[s.index] = { owner: s.owner, building: s.building, turn: this.t }; },
  forcePos(f) {
    if (f.at != null) { const s = this.sites[f.at]; return [s.x, s.y]; }
    const a = this.sites[f.edge.from], b = this.sites[f.edge.to];
    const t = f.edge.done / f.edge.km;
    return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
  },
  allies(pid) { return Object.keys(this.polities).filter((q) => this.friendly(pid, q)); },
  refreshFog() {
    if (!this.vis) return;
    const n = this.sites.length;
    for (let i = 0; i < n; i++) if (this.vis[i] === 2) this.vis[i] = 1;
    const mine = new Set(this.allies(this.player));
    const sources = [];
    for (const s of this.sites) if (s.owner && mine.has(s.owner)) sources.push([s.x, s.y, (80 + 20 * s.lv.def + (s.lv.port ? 20 : 0)) / KM]);
    for (const i of this.netEyes(this.player)) sources.push([this.sites[i].x, this.sites[i].y, 25 / KM]);   // nouvelles des confréries amies
    for (const f of this.forces.values()) if (mine.has(f.owner)) {
      const us = this.forceUnits(f); const [x, y] = this.forcePos(f);
      const cav = us.some((u) => u.cls === 'cav');
      const g = this.generalOf(f);
      let r = (cav ? 90 : 60) * (1 + 0.03 * (g ? g.march : 0));
      const site = this.forceSite(f);
      if (site.lat > 31.2 || site.culture === 'tr') r *= 0.5;
      sources.push([x, y, r / KM]);
    }
    this.sources = sources;
    this.fogN = this.vis.reduce((a, v) => a + (v >= 1 ? 1 : 0), 0);
    this.revealRegions();
    for (const s of this.sites) {
      for (const [x, y, r] of sources) if ((s.x - x) ** 2 + (s.y - y) ** 2 <= r * r) { this.vis[s.index] = 2; break; }
      if (this.vis[s.index] === 2) this.known[s.index] = { owner: s.owner, building: s.building, turn: this.t };
    }
  },
  isVisible(i) { return this.vis[i] === 2; },
  isKnown(i) { return this.vis[i] >= 1; },
  forceVisible(f) {
    if (f.owner !== this.player && this.seesInto(this.player, f.owner)) return true;   // un ambassadeur observateur sur place
    if (f.owner === this.player || this.friendly(this.player, f.owner)) return true;
    const [x, y] = this.forcePos(f);
    for (const [sx, sy, r] of this.sources || []) if ((x - sx) ** 2 + (y - sy) ** 2 <= r * r) return true;
    return false;
  },
  visibleForces() { return [...this.forces.values()].filter((f) => this.forceVisible(f)); },
  /** Âge (en tours) de l'information sur un lieu connu mais hors de vue. */
  infoAge(i) { const k = this.known[i]; return k ? this.t - k.turn : null; },
};
