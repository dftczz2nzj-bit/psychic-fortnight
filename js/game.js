import { palace } from './engine/palace.js';
import { embassy } from './engine/embassy.js';
import { envoys } from './engine/envoys.js';
import { trade } from './engine/trade.js';
import { naval } from './engine/naval.js';
import { statecraft } from './engine/statecraft.js';
import { pact } from './engine/pact.js';
import { colony } from './engine/colony.js';
import { fort } from './engine/fort.js';
import { splendor } from './engine/splendor.js';
import { campaign } from './engine/campaign.js';
import { SITES, ROADS } from './data/sites.js';
import { POLITIES } from './data/polities.js';
import { REGION_LABELS } from './data/labels.js';
import { project } from './geo.js';
import { ERAS, assignOwners, eraPolities } from './data/eras.js';
import { assignResources, activeResource } from './data/resources.js';
import { POP_MAX, TECH_REQ, displayBuilding } from './data/slots.js';
import { cultureOf } from './data/cultures.js';
import { GENERALS, GOVERNORS, fictional } from './data/people.js';
import { mulberry, clamp, KM } from './engine/util.js';
import { economy } from './engine/economy.js';
import { war } from './engine/war.js';
import { diplo } from './engine/diplo.js';
import { ai } from './engine/ai.js';
import { fog } from './engine/fog.js';
import { events } from './engine/events.js';

export const START_YEAR = 1515;
export const GAME_MONTHS = 480;

const SLOTS_BY_TIER = [4, 3, 2, 1];
const BIG = new Set(['delhi', 'agra', 'vijayanagara', 'bijapur', 'lahore', 'ahmedabad', 'gaur', 'kaboul', 'goa', 'calicut', 'cuttack', 'samarcande', 'boukhara', 'herat', 'le_caire', 'constantinople', 'ispahan', 'tabriz', 'pekin', 'nankin', 'hangzhou', 'canton', 'kyoto', 'edo', 'osaka', 'seoul', 'ayutthaya', 'thang_long', 'malacca', 'batavia', 'manille', 'bagdad', 'damas', 'alep', 'sanaa', 'aden', 'mascate', 'ormuz', 'lhassa', 'xi_an', 'suzhou', 'chengdu', 'gondar', 'kilwa', 'mombasa']);

export class Game {
  constructor(opts = {}) {
    this.listeners = new Set();
    this.version = 0;
    this.selected = null;
    this.multi = new Set();
    this.start(opts.era || 1, opts.player || 'pt', opts.seed || 1);
  }

  onChange(fn) { this.listeners.add(fn); }
  emit(structural = false) { if (structural) this.version++; for (const fn of this.listeners) fn(structural); }
  rand() { return this.rng(); }

  // ---------- initialisation ----------
  start(era, player, seed = 1) {
    this.era = era; this.player = player; this.seed = seed;
    this.rng = mulberry(seed * 7919 + era);
    this.t = 0; this.endless = false;
    this.startYear = ERAS[era - 1].start;
    this.selected = null; this.multi = new Set();
    this.alerts = []; this.reports = []; this.history = [];
    this.over = null; this.nextId = 1; this.evDone = new Set();
    this.units = new Map(); this.forces = new Map();
    this.demands = []; this.tolls = []; this.envoys = []; this.envGone = [];
    this._ov = (this._ov || 0) + 1; this._bd = null; this._pts = null; this._tot = null; this._lc = null;   // caches (propriétaires, frontières, points)
    this.pairs = new Map(); this.lanes = new Map(); this.hot = new Map(); this._coast = null;

    const base = SITES.map((s, index) => { const [x, y] = project(s.lat, s.lon); return { ...s, index, x, y }; });
    const resMap = assignResources(base);
    const owners = assignOwners(era, base, ROADS);
    const techBase = 1 + ((this.startYear - 1498) * 49) / 416;
    const bonus = { eu: 3, mu: 0, ar: 0, pe: 0, hi: -1, sk: -1, zh: 1, ja: 0, ko: -1, bu: -2, ma: -2, no: -3, af: -3, tr: -4 };
    this.sites = base.map((s, i) => {
      const culture = cultureOf(s, era);
      const bridge = s.kind === 'pont';
      const tierIdx = clamp(s.tier, 1, 4) - 1;
      const tech = bridge ? 1 : clamp(Math.round(techBase + bonus[culture] + (s.tier === 1 ? 1 : 0)), 1, 50);
      return {
        ...s, owner: owners[i], culture, resource: resMap[s.id] || null,
        res: resMap[s.id] ? activeResource(s, resMap[s.id], era) : null,
        slots: bridge ? 1 : SLOTS_BY_TIER[tierIdx], lv: { res: 0, urb: 0, def: 0, rel: 0, port: 0 }, wall: 0,
        pop: 0, content: 55, food: 0, reserve: 0, vets: 0, tech, techPts: 0, queue: [], garrison: [],
        region: 0, conquered: 0, comptoir: null, siege: null, building: 'none', gold: 0, foodNet: 0, order: 0,
        seenBy: null,
      };
    });
    this.byId = new Map(this.sites.map((s) => [s.id, s]));
    this.roads = ROADS.map(([a, b, kind, len, path]) => ({ a, b, kind, len, km: len * KM, path }));
    this.adj = this.sites.map(() => []);
    for (const r of this.roads) {
      this.adj[r.a].push({ to: r.b, kind: r.kind, len: r.len, km: r.km });
      this.adj[r.b].push({ to: r.a, kind: r.kind, len: r.len, km: r.km });
    }
    this.assignRegions();
    for (const s of this.sites) this.develop(s);

    // royaumes
    this.polities = {};
    for (const id of eraPolities(this.sites, era)) {
      this.polities[id] = { id, gold: 0, alive: true, tax: 1, rep: 70, weary: 0, unpaid: 0, ai: id !== player, income: 0, foodNet: 0, upkeep: 0, gov: {}, prio: {} };
    }
    if (!this.polities[player]) this.polities[player] = { id: player, gold: 0, alive: true, tax: 1, rep: 70, weary: 0, unpaid: 0, ai: false, income: 0, foodNet: 0, upkeep: 0, gov: {}, prio: {} };
    for (const p of Object.values(this.polities)) {
      p.gold = Math.round(300 + 9 * this.points(p.id, true));
    }
    this.hadCore = this.sites.some((s) => s.owner === player && s.tier <= 2 && s.kind !== 'pont');
    this.initPeople();
    this.initArmies();
    for (const id of Object.keys(this.polities)) this.capitalOf(id);
    this.initKnowledge(); this.refreshNat(); this.initEmbassies();
    this.recompute();
    this.emit(true);
  }

  assignRegions() {
    const lands = REGION_LABELS.filter((r) => r[3] === 'land');
    this.regions = lands.map((r, i) => ({ id: i, name: r[0], lat: r[1], lon: r[2] }));
    const kx = Math.cos((24 * Math.PI) / 180);
    for (const s of this.sites) {
      let best = 0, bd = Infinity;
      lands.forEach((r, i) => { const d = Math.hypot((s.lon - r[2]) * kx, s.lat - r[1]); if (d < bd) { bd = d; best = i; } });
      s.region = best;
    }
  }

  /** Bâtiments de départ : données de 1536 pour l'époque 1, puis remplissage selon l'importance historique. */
  develop(s) {
    const T = clamp(s.tier, 1, 4) - 1;
    const lv = s.lv;
    const owned = !!s.owner;
    const set = (cat, v) => { if (v > 0 && lv[cat] === 0 && (cat === 'port' || this.usedSlots(s) < s.slots)) lv[cat] = v; };
    if (s.kind === 'pont') { if (owned) lv.def = 1; this.finish(s); return; }
    if (this.era === 1) {
      const b = s.building;
      if (b === 'city') set('urb', BIG.has(s.id) ? 5 : 4);
      else if (b === 'town') set('urb', 3);
      else if (b === 'village') set('urb', 2);
      else if (b === 'tradingPost') { if (s.coastal) set('port', 1); else set('urb', 1); }
      else if (b === 'port') { set('port', 2); set('urb', 2); }
      else if (b === 'fort') set('def', 2);
      else if (b === 'fortress') { set('def', 3); s.wall = 2; }
      else if (b === 'rural1') set('res', 2);
      else if (b === 'rural2') set('res', 3);
    }
    if (owned) {
      if (s.kind === 'ville') {
        set('urb', [4, 3, 2, 1][T]); set('def', [3, 2, 1, 0][T]); set('rel', [3, 2, 1, 0][T]); set('res', [2, 2, 1, 1][T]);
        if (s.coastal && T <= 1) set('port', 2);
      } else set('res', [2, 2, 1, 1][T] + 1);
    } else if (s.kind === 'ville' && T <= 2) set('urb', 1);
    if (s.wall === 0 && lv.def >= 3) s.wall = 1;
    this.finish(s);
  }

  finish(s) {
    for (const cat of ['res', 'urb', 'def', 'rel', 'port']) while (s.lv[cat] > 0 && TECH_REQ[s.lv[cat]] > s.tech) s.lv[cat]--;
    if (!s.resource) s.lv.res = 0;
    const rural = s.kind !== 'ville' && s.kind !== 'pont';
    const popMax = POP_MAX[s.lv.urb];
    const tierBase = [3200, 1500, 600, 250][clamp(s.tier, 1, 4) - 1];
    s.pop = Math.round((rural ? 150 + 60 * s.lv.res : Math.max(popMax, tierBase)) * (0.6 + 0.2 * this.rand()));
    if (s.kind === 'pont') s.pop = 0;
    s.food = Math.round((s.pop / 100) * 3);
    s.reserve = Math.round(s.pop * 0.08);
    s.building = displayBuilding(s);
  }

  usedSlots(s) { return Object.entries(s.lv).filter(([k, v]) => v > 0 && k !== 'port').length; } // le quai d'un port n'occupe pas d'emplacement
  freeSlots(s) { return s.slots - this.usedSlots(s); }

  initPeople() {
    this.gen = new Map(); this.gov = new Map();
    const present = new Set(Object.keys(this.polities));
    for (const g of GENERALS) if (present.has(g.k)) this.gen.set(g.id, { ...g, xp: 0, owner: null, force: null, status: 'free', wounds: 0 });
    for (const v of GOVERNORS) if (present.has(v.k)) this.gov.set(v.id, { ...v, xp: 0, owner: null, region: null, status: 'free' });
    // chaque royaume démarre avec son meilleur général et son meilleur gouverneur
    for (const p of Object.keys(this.polities)) {
      const gs = [...this.gen.values()].filter((g) => g.k === p).sort((a, b) => b.lvl - a.lvl);
      if (gs[0]) { gs[0].owner = p; gs[0].status = 'hired'; }
      const vs = [...this.gov.values()].filter((v) => v.k === p).sort((a, b) => b.lvl - a.lvl);
      if (vs[0]) { vs[0].owner = p; vs[0].status = 'hired'; }
    }
  }

  newGeneral(polity) {
    const pol = POLITIES[polity];
    const f = fictional('general', this.cultOf(polity), this.nextId * 3 + polity.charCodeAt(0));
    f.id = `fg${this.nextId++}`; f.k = polity;
    const g = { ...f, xp: 0, owner: polity, force: null, status: 'hired', wounds: 0 };
    this.gen.set(g.id, g);
    return g;
  }
  newGovernor(polity) {
    const pol = POLITIES[polity];
    const f = fictional('governor', this.cultOf(polity), this.nextId * 5 + polity.charCodeAt(0));
    f.id = `fv${this.nextId++}`; f.k = polity;
    const v = { ...f, xp: 0, owner: polity, region: null, status: 'hired' };
    this.gov.set(v.id, v);
    return v;
  }

  /** Réserve de généraux et gouverneurs fictifs à engager : par civilisation, plafonnée (30 généraux dont 12 femmes, 25 gouverneurs dont 10 femmes). */
  spawnPool() {
    const CAP = { g: [28, 12], v: [15, 10] };
    const reps = {};
    for (const pid of Object.keys(this.polities)) { const c = POLITIES[pid].culture; if (c !== 'tr' && !reps[c]) reps[c] = pid; }
    const cnt = {};
    for (const [map, kind] of [[this.gen, 'g'], [this.gov, 'v']]) {
      for (const x of map.values()) {
        if (!x.fictional || x.status === 'dead') continue;
        const c = POLITIES[x.k] ? POLITIES[x.k].culture : null; if (!c) continue;
        const k = c + kind + (x.female ? 'f' : 'm'); const e = cnt[k] || (cnt[k] = { n: 0, free: 0 });
        e.n++; if (x.status === 'free') e.free++;
      }
    }
    for (const [c, pid] of Object.entries(reps)) {
      for (const kind of ['g', 'v']) {
        const nm = cnt[c + kind + 'm'] || { n: 0, free: 0 }, nf = cnt[c + kind + 'f'] || { n: 0, free: 0 };
        if (nm.free + nf.free >= 2) continue;
        const [cm, cf] = CAP[kind];
        if (nm.n >= cm && nf.n >= cf) continue;
        // alternance hommes / femmes en proportion des plafonds
        const fem = nf.n < cf && (nm.n >= cm || nf.n / cf < nm.n / cm);
        const k = this.nextId++;
        const seed = fem ? 4 * (k + 1) : 4 * k + 1 + (k % 3);
        const f = fictional(kind === 'g' ? 'general' : 'governor', c, seed);
        f.female = fem; f.id = `${kind === 'g' ? 'fg' : 'fv'}${k}`; f.k = pid;
        if (kind === 'g') this.gen.set(f.id, { ...f, xp: 0, owner: null, force: null, status: 'free', wounds: 0 });
        else this.gov.set(f.id, { ...f, xp: 0, owner: null, region: null, status: 'free' });
      }
    }
  }

  // ---------- accès ----------
  site(i) { return this.sites[i]; }
  polity(id) { return this.polities[id]; }
  get date() { return { year: this.startYear + Math.floor(this.t / 12), month: this.t % 12 }; }
  get year() { return this.date.year; }
  get month() { return this.date.month; }
  get turn() { return this.t + 1; }
  get treasury() { return Object.fromEntries(Object.entries(this.polities).map(([k, p]) => [k, Math.round(p.gold)])); }
  polityName(id) { return id && POLITIES[id] ? POLITIES[id].name : 'Territoire libre'; }
  neighbors(index) { return this.adj[index].map((e) => ({ site: this.sites[e.to], ...e })); }
  ownedBy(polity) { return this.sites.filter((s) => s.owner === polity); }
  countOwned(polity) { let n = 0; for (const s of this.sites) if (s.owner === polity) n++; return n; }
  newId(prefix) { return `${prefix}${this.nextId++}`; }
  select(index) { this.selected = index; this.emit(false); }
  setPlayer(polity) { this.player = polity; this.recompute(); this.emit(false); }
  /** Pendant la fin de tour (this.busy) les recalculs sont différés : endTurn les fait une seule fois à la fin. */
  recompute() { if (this.busy) return; this.economyPreview(); this.refreshFog(); this.buildAlerts(); }
}

Object.assign(Game.prototype, economy, war, diplo, ai, campaign, splendor, fort, colony, pact, statecraft, naval, trade, embassy, envoys, palace, fog, events);
