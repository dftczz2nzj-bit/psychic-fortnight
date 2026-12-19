import { SITES, ROADS } from './data/sites.js';
import { POLITIES, POLITY_IDS } from './data/polities.js';
import { BUILDINGS, upgradesFor, siteIncome } from './data/buildings.js';
import { project } from './geo.js';

export const CLAIM_COST = 60;
export const START_YEAR = 1536;
export const START_GOLD = 300;

export class Game {
  constructor() {
    this.sites = SITES.map((s, index) => {
      const [x, y] = project(s.lat, s.lon);
      return { ...s, index, x, y, owner: s.polity, building: s.building };
    });
    this.byId = new Map(this.sites.map((s) => [s.id, s]));
    this.roads = ROADS.map(([a, b, kind, len]) => ({ a, b, kind, len }));

    // graphe : voisins de chaque site
    this.adj = this.sites.map(() => []);
    for (const r of this.roads) {
      this.adj[r.a].push({ to: r.b, kind: r.kind, len: r.len });
      this.adj[r.b].push({ to: r.a, kind: r.kind, len: r.len });
    }

    this.treasury = Object.fromEntries(POLITY_IDS.map((p) => [p, START_GOLD]));
    this.player = 'pt';
    this.year = START_YEAR;
    this.turn = 1;
    this.selected = null; // index du site sélectionné
    this.listeners = new Set();
    this.version = 0; // augmente à chaque changement de propriétaire ou de bâtiment
  }

  onChange(fn) { this.listeners.add(fn); }
  emit(structural = false) {
    if (structural) this.version++;
    for (const fn of this.listeners) fn(structural);
  }

  neighbors(index) { return this.adj[index].map((e) => ({ site: this.sites[e.to], ...e })); }

  incomeOf(polity) {
    let total = 0;
    for (const s of this.sites) if (s.owner === polity) total += siteIncome(s);
    return total;
  }

  countOwned(polity) {
    let n = 0;
    for (const s of this.sites) if (s.owner === polity) n++;
    return n;
  }

  canAfford(cost) { return this.treasury[this.player] >= cost; }

  canClaim(site) {
    return !site.owner && this.adj[site.index].some((e) => this.sites[e.to].owner === this.player);
  }

  options(site) {
    return upgradesFor(site).map((id) => BUILDINGS[id]);
  }

  select(index) {
    this.selected = index;
    this.emit(false);
  }

  setPlayer(polity) {
    this.player = polity;
    this.emit(false);
  }

  build(buildingId, index) {
    const site = this.sites[index];
    if (!site || site.owner !== this.player) return false;
    if (!upgradesFor(site).includes(buildingId)) return false;
    const cost = BUILDINGS[buildingId].cost;
    if (!this.canAfford(cost)) return false;
    this.treasury[this.player] -= cost;
    site.building = buildingId;
    this.emit(true);
    return true;
  }

  claim(index) {
    const site = this.sites[index];
    if (!site || !this.canClaim(site) || !this.canAfford(CLAIM_COST)) return false;
    this.treasury[this.player] -= CLAIM_COST;
    site.owner = this.player;
    this.emit(true);
    return true;
  }

  endTurn() {
    for (const p of POLITY_IDS) {
      this.treasury[p] = Math.max(0, this.treasury[p] + this.incomeOf(p));
    }
    this.year += 1;
    this.turn += 1;
    this.emit(false);
  }

  polityName(id) { return id ? POLITIES[id].name : 'Territoire libre'; }
}
