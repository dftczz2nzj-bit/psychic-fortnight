// Mode visionneuse de la v2 : la carte seule (lieux sans propriétaire), en attendant les civilisations.
import { SITES, ROADS } from './data/sites.js';
import { project } from './geo.js';
import { REGION_LABELS } from './data/labels.js';

export class MapGame {
  constructor() {
    this.version = 1;
    this.selected = null;
    this.listeners = new Set();
    this.sites = SITES.map((s, index) => { const [x, y] = project(s.lat, s.lon); return { ...s, index, x, y, owner: null }; });
    this.roads = ROADS.map(([a, b, kind, len, path]) => ({ a, b, kind, len, path }));
    this.adj = this.sites.map(() => []);
    for (const r of this.roads) { this.adj[r.a].push(r.b); this.adj[r.b].push(r.a); }
    const lands = REGION_LABELS.filter((r) => r[3] === 'land');
    for (const s of this.sites) {
      let best = null, bd = Infinity;
      for (const r of lands) { const d = Math.hypot((s.lon - r[2]) * 0.9, s.lat - r[1]); if (d < bd) { bd = d; best = r[0]; } }
      s.region = best;
    }
  }
  onChange(fn) { this.listeners.add(fn); }
  select(i) { this.selected = i; for (const fn of this.listeners) fn(false); }
}
