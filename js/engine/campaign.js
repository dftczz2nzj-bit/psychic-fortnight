// Grandes campagnes des royaumes de l'IA : un royaume riche ou puissant vise une cible lointaine, par terre ou par mer,
// et déclare la guerre aux petits royaumes qui lui barrent la route.
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';

/** File de priorité minimale [coût, valeur]. */
export class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(k, v) { const a = this.a; let i = a.length; a.push([k, v]); while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, r = a[0], x = a.pop(); if (a.length) { a[0] = x; let i = 0; for (;;) { let l = 2 * i + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (++l < a.length && a[l][0] < a[m][0]) m = l; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return r; }
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const AGGR = { expansionniste: 1, opportuniste: 0.8, religieux: 0.7, marchand: 0.45, defensif: 0.3 };

export const campaign = {
  /** Plafond de soldats d'un royaume : part de la population (15 % en paix, 30 % en guerre), avec un minimum pour les petits. */
  menCap(pop, mob) { return Math.max(1500, pop * (mob ? 0.3 : 0.15)); },
  /** Nombre d'armées en campagne qu'un royaume peut mener de front. */
  maxForces(pid, owned) { return Math.round(clamp(4 + owned.length / 10 + this.polities[pid].gold / 8000, 8, 24)); },
  inCampaign(pid, q) { const c = this.polities[pid].camp; return !!c && c.foes.includes(q); },

  campaignMonth(pid, prof, owned, notes) {
    const p = this.polities[pid];
    if (p.camp) {
      const c = p.camp; c.foes = c.foes.filter((q) => this.polities[q]?.alive && this.atWar(pid, q));
      if (!c.foes.includes(c.to) || this.t >= c.until || (this.warGap(pid, c.to) <= -30 && p.weary > 12)) { p.camp = null; p.campNext = this.t + 18; return; }
      if (this.t - c.t0 >= 24 && !c.foes.some((q) => (this.pair(pid, q).act || 0) > c.t0)) { p.camp = null; p.campNext = this.t + 6; return; }   // rien en deux ans : on renonce
      p.mobil = Math.max(p.mobil || 0, this.t + 6);
      // l'intendance achète des vivres pour les convois
      const cap = 150 + 40 * owned.length, g = p.granary || 0;
      if (g < cap * 0.7 && p.gold > 1000) { const buy = Math.min(cap * 0.7 - g, p.gold * 0.08); p.gold -= buy; p.granary = g + buy; }
      return;
    }
    const raid = this.raider(pid);
    if (this.t < 12 || this.t < (p.campNext || 0) || p.gold < (raid ? 350 : 800) + p.upkeep * (raid ? 1 : 3) || this.lordOf(pid) || this.warsOf(pid).length > 3) return;
    const rich = clamp(p.gold / 20000, 0, 1), aggr = Math.max(POLITIES[pid].culture === 'eu' ? 0.6 : AGGR[prof] || 0.4, clamp((p.gold - 20000) / 60000, 0, 1));   // un trésor immense rend entreprenant
    if (this.rand() > 0.05 * (raid ? 1.8 : 1) * aggr * (1 + 2 * rich)) return;
    const plan = this.campaignPlan(pid, owned, (raid ? 0.7 : 0.95) - 0.3 * rich, raid);
    if (!plan) { p.campNext = this.t + 6; return; }
    if (!this.atWar(pid, plan.to) && !this.declareWar(pid, plan.to, notes)) return;
    for (const q of plan.obs) this.declareWar(pid, q, notes);
    p.camp = { to: plan.to, foes: [plan.to, ...plan.obs].filter((q) => this.atWar(pid, q)), goal: plan.goal, base: plan.base, sea: plan.sea, t0: this.t, until: this.t + 72 };
    p.mobil = this.t + 48;
    this.campN = (this.campN || 0) + 1;
    notes.push({ type: 'diplo', p: [pid, ...p.camp.foes], text: `${this.polityName(pid)} lance une grande campagne ${plan.sea ? 'par la mer ' : ''}contre ${this.polityName(plan.to)}${plan.obs.length ? ', et marche sur ' + plan.obs.map((q) => this.polityName(q)).join(', ') : ''}` });
  },

  /** Levée de campagne : mercenaires engagés autour du point de rassemblement, tant que l'or et la population le permettent. */
  campaignLevy(pid, men, cap) {
    const p = this.polities[pid], c = p.camp, B = this.sites[c.base]; let n = clamp(Math.floor(p.gold / 1500), 1, 8);
    const S = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont' && (s.lv.urb >= 1 || s.lv.def >= 1) && dist(s, B) < 6).sort((a, b) => (b.index === c.base) - (a.index === c.base) || dist(a, B) - dist(b, B)).slice(0, 4);
    for (let i = 0; S.length && n > 0; i++, n--) {
      const s = S[i % S.length], r = this.rand(), cls = r < 0.25 && s.lv.urb >= 3 ? 'cav' : r < 0.4 && s.tech >= 6 && s.lv.def >= 2 ? 'art' : 'inf', cost = this.recruitCost(pid, cls, s, true);
      if (men + 500 > cap * (1.15 + 0.35 * clamp(p.gold / 200000, 0, 1)) || p.gold < cost + 300) break;
      p.gold -= cost; men += this.makeUnit(pid, cls, s, { merc: true }).men;
    }
  },

  /** Choisit la cible : { to, obs (royaumes à écraser en chemin), goal, base, sea } ou null. */
  campaignPlan(pid, owned, need, raid = false, only = null) {
    // un pillard cherche les pays peuplés : habitants par lieu de la cible
    const W = {}; if (raid) { const c = {}; for (const s of this.sites) if (s.owner && s.kind !== 'pont') { W[s.owner] = (W[s.owner] || 0) + s.pop; c[s.owner] = (c[s.owner] || 0) + 1; } for (const q in W) W[q] = clamp(W[q] / c[q] / 900, 0.4, 2.5); }
    const pow = this.power(pid), S = this.sites, n = S.length;
    const foe = (q) => q && q !== pid && !this.friendly(pid, q) && !this.canDeclareOrWar(pid, q) && !(this.pair(pid, q).truce > 0) && this.polities[q].alive;
    // propagation depuis tout le royaume : les petits pays se traversent de force, les grands arrêtent la marche
    const D = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), H = new Heap(), best = new Map();
    const open = new Map(), pass = (o) => { if (!o || o === pid) return 0; let v = open.get(o); if (v === undefined) { v = this.canEnter(pid, o) ? 0 : only ? (o === only ? 0 : -1) : foe(o) && this.power(o) < pow * 0.45 ? 0.6 : -1; open.set(o, v); } return v; };
    for (const s of owned) if (s.kind !== 'mer') { D[s.index] = 0; H.push(0, s.index); }
    while (H.size) {
      const [d, u] = H.pop(); if (d > D[u] || d > 3200) continue;
      const o = S[u].owner;
      if (o && o !== pid) { if (!best.has(o) && S[u].kind !== 'pont') best.set(o, u); if (pass(o) < 0) continue; }
      for (const e of this.adj[u]) { if (e.kind !== 'land') continue; const t = S[e.to], v = pass(t.owner), nd = d + this.edgeKm(u, e.to, e) * (1 + Math.max(0, v)); if (nd < D[e.to]) { D[e.to] = nd; prev[e.to] = u; H.push(nd, e.to); } }
    }
    const L = [];
    for (const [q, i] of best) {
      if ((only && q !== only) || !foe(q) || (q === this.player && this.t < 12)) continue;
      const ratio = pow / Math.max(1, this.power(q)); if (ratio < need) continue;
      const obs = new Set(); let v = prev[i], base = i; for (; v >= 0; v = prev[v]) { const o = S[v].owner; if (o && o !== pid && o !== q && !this.canEnter(pid, o)) obs.add(o); base = v; }
      if (obs.size > 3) continue;
      L.push({ to: q, obs: [...obs], goal: i, base, sea: false, sc: this.points(q, true) ** 0.8 / (1 + D[i] / 900) * Math.min(1.6, ratio) * (0.6 + 0.8 * this.rand()) * (1 + Math.min(1, this.polities[q].gold / 40000)) * (W[q] || 1) });   // un trésor plein attire les conquérants
    }
    // par la mer : depuis un grand port
    const ports = owned.filter((s) => s.lv.port >= 2 && s.coastal).sort((a, b) => b.pop - a.pop).slice(0, 4);
    if (ports.length) {
      const near = new Map();
      for (const h of ports) { const d = this.seaDist(h.index, this.oceanCapable(pid)); for (const i of this.coastIdx()) { const o = S[i].owner; if (!o || o === pid || d[i] > 2600) continue; const b = near.get(o); if (!b || d[i] < b.d) near.set(o, { d: d[i], i, h: h.index }); } }
      for (const [q, b] of near) {
        if ((only && q !== only) || !foe(q) || (q === this.player && this.t < 12)) continue;
        const ratio = pow / Math.max(1, this.power(q)); if (ratio < (only ? 0 : need + 0.15)) continue;
        L.push({ to: q, obs: [], goal: b.i, base: b.h, sea: true, sc: 0.75 * this.points(q, true) ** 0.8 / (1 + b.d / 1500) * Math.min(1.6, ratio) * (0.6 + 0.8 * this.rand()) * (1 + Math.min(1, this.polities[q].gold / 40000)) });
      }
    }
    return L.sort((a, b) => b.sc - a.sc)[0] || null;
  },
  /** Raison d'impossibilité d'une guerre, sauf si elle est déjà en cours. */
  canDeclareOrWar(a, b) { return this.atWar(a, b) ? null : this.canDeclare(a, b); },

  /** Ordres du mois pour la campagne ; renvoie les forces dont l'IA ordinaire ne doit pas s'occuper. */
  campaignArmies(pid, owned) {
    const p = this.polities[pid], c = p.camp, busy = new Set(); if (!c) { this.recallFleets(pid); return busy; }
    const S = this.sites, base = S[c.base]; if (base.owner !== pid) { const o = owned.reduce((a, s) => (s.kind !== 'pont' && (!c.sea || s.lv.port >= 2) && (!a || dist(s, base) < dist(a, base)) ? s : a), null); if (!o) { if (c.sea) p.camp = null; return busy; } c.base = o.index; }
    const B = S[c.base], muster = this.t - c.t0 < 7;
    const land = [...this.forces.values()].filter((f) => f.owner === pid && !this.isFleet(f));
    // les garnisons en surplus forment des colonnes
    let made = 0; const lim = this.maxForces(pid, owned);
    if (land.filter((f) => f.role !== 'camp').length < lim) for (const s of owned.map((s) => [dist(s, B), s]).filter(([d]) => d < 26).sort((a, b) => a[0] - b[0]).map((x) => x[1])) {
      if (made >= 8) break;
      const units = this.garrisonUnits(s).filter((u) => u.cls !== 'ship'), front = this.neighborsAtWar(pid, s), need = front ? Math.max(1, Math.ceil((s.lv.def + s.wall) / 3)) : 1; if (units.length < need + 1) continue;
      const g = this.generalsOf(pid).find((x) => !x.force) || (this.generalsOf(pid).length < Math.min(10, 4 + owned.length / 30) && this.courtRoom(pid) > 0 ? this.newGeneral(pid) : null);
      land.push(this.createForce(pid, units.slice(need).map((u) => u.id), s.index, g ? g.id : null)); made++;
    }
    const idle = (f) => this.forces.has(f.id) && f.at != null && f.mode !== 'siege' && !f.route.length;
    for (const f of land) {
      if (!idle(f)) { if (f.role === 'camp') busy.add(f.id); continue; }
      const here = S[f.at];
      if (f.at === c.base) for (const o of land) if (o !== f && idle(o) && o.at === f.at && f.units.length + o.units.length <= 30) this.mergeForces(f.id, o.id);
      const rest = f.morale < 40 || (f.provisions < 1.5 && here.owner === pid);
      if (c.sea) { if (S[c.goal].owner !== pid && f.at !== c.base && here.owner === pid && dist(here, B) < 26 && this.aiOrder(f, c.base)) { busy.add(f.id); } else if (f.at === c.base) busy.add(f.id); continue; }
      if (muster) { if (f.at !== c.base && dist(here, B) < 22 && here.owner === pid) { if (this.aiOrder(f, c.base)) { f.role = 'camp'; busy.add(f.id); } } else if (f.at === c.base) { f.role = 'camp'; busy.add(f.id); } continue; }
      if (rest) { busy.add(f.id); continue; }
      const G = S[c.goal], P = this.forcePower(f), L = [];
      for (const s of S) {
        if (!s.owner || s.kind === 'pont' || !c.foes.includes(s.owner)) continue;
        const d = dist(s, here); if (d > 32) continue;
        const def = this.unitsPower(this.garrisonUnits(s)) * (1 + this.fortBonus(s)); if (def > P * 1.1) continue;
        L.push([this.weight(s) * 2 + (s.owner === c.to ? 3 : 0) + (this.polities[s.owner].capital === s.index ? 4 + Math.min(8, this.polities[s.owner].gold / 5000) : 0) - d * 1.3 - dist(s, G) * 0.25 - 4 * def / Math.max(1, P), s]);
      }
      // petite colonne : rejoint une armée de campagne proche au lieu d'attaquer seule
      if (f.units.length < 6) { const h = land.filter((o) => o !== f && this.forces.has(o.id) && o.role === 'camp' && o.at != null && o.units.length >= 6 && o.units.length < 26 && dist(S[o.at], here) < 26).sort((a, b) => dist(S[a.at], here) - dist(S[b.at], here))[0]; if (h && (h.at === f.at ? this.mergeForces(h.id, f.id) : this.aiOrder(f, h.at))) { if (this.forces.has(f.id)) { busy.add(f.id); } continue; } }
      L.sort((a, b) => b[0] - a[0]);
      for (const [, s] of L.slice(0, 3)) if (this.aiOrder(f, s.index)) { f.role = 'camp'; busy.add(f.id); break; }
    }
    if (c.sea) this.landing(pid, c, land.filter((f) => idle(f)));
    else this.recallFleets(pid);
    return busy;
  },

  /** Débarquement : réunir navires et troupes au port, traverser, assiéger un port ennemi, débarquer, puis renvoyer la flotte chercher la suite. */
  landing(pid, c, land) {
    const S = this.sites, B = S[c.base], p = this.polities[pid];
    const fleets = [...this.forces.values()].filter((f) => f.owner === pid && this.isFleet(f) && f.at != null && f.mode !== 'siege' && !f.route.length);
    for (const f of fleets) {
      const here = S[f.at], troops = this.forceUnits(f).some((u) => u.cls !== 'ship');
      if (troops && here.owner === pid && f.at !== c.base) { const nf = this.disembark(f.id); if (nf) { nf.role = null; if (f.general) { const g = f.general; f.general = null; nf.general = g; this.gen.get(g).force = nf.id; } } }
      else if (troops && here.owner && this.atWar(pid, here.owner)) { f.mode = 'siege'; if (!here.siege) here.siege = { breach: 0, months: 0, starve: 0 }; continue; }
      if (f.at !== c.base && !this.forceUnits(f).some((u) => u.cls !== 'ship')) this.seaOrder(f, c.base);
    }
    const dock = fleets.filter((f) => this.forces.has(f.id) && f.at === c.base).sort((a, b) => b.units.length - a.units.length);
    for (const o of dock.slice(1)) this.mergeForces(dock[0].id, o.id);
    const army = land.filter((f) => f.at === c.base).sort((a, b) => this.forcePower(b) - this.forcePower(a))[0];
    const docked = this.garrisonUnits(B).filter((u) => u.cls === 'ship');
    let fleet = fleets.find((f) => this.forces.has(f.id) && f.at === c.base);
    if (docked.length) { if (!fleet) fleet = this.createForce(pid, docked.map((u) => u.id), c.base, null); else for (const u of docked) this.addToForce(u.id, fleet.id); }
    const ships = fleet ? this.forceUnits(fleet).filter((u) => u.cls === 'ship').length : 0, men = army ? this.forceMen(army) : 0, need = clamp(Math.ceil(men / 2000), 1, 8);
    for (let k = ships, cost = this.recruitCost(pid, 'ship', B, true); k < Math.max(2, need) && k < ships + 3 && p.gold > cost + 300; k++) { p.gold -= cost; this.makeUnit(pid, 'ship', B, { merc: true }); }   // navires affrétés
    if (!army || !fleet || ships < need || this.t - c.t0 < 7 || army.morale < 45) return;
    const P = this.forcePower(army), L = [], d = this.seaDist(c.base, this.oceanCapable(pid));
    for (const i of this.coastIdx()) { const s = S[i]; if (!c.foes.includes(s.owner) || d[i] > 3000) continue; const def = this.unitsPower(this.garrisonUnits(s)) * (1 + this.fortBonus(s)); if (def * 1.15 > P) continue; L.push([this.weight(s) * 2 - d[i] / 250 - 6 * def / Math.max(1, P) - this.siegeNeed(s) / 12, i]); }
    L.sort((a, b) => b[0] - a[0]);
    for (const [, i] of L.slice(0, 3)) if (this.route(c.base, i, pid, true)) { if (!this.embark(army.id, fleet.id)) return; if (this.seaOrder(fleet, i)) { fleet.role = 'land'; this.landN = (this.landN || 0) + 1; } return; }
  },
  seaOrder(f, to) { const r = this.route(f.at, to, f.owner, true); if (!r) return false; f.route = r.path; f.mode = 'move'; f.pillage = false; return true; },
  /** Hors campagne navale : les troupes encore à bord débarquent en terre amie ou rentrent. */
  recallFleets(pid) {
    for (const f of [...this.forces.values()]) {
      if (f.owner !== pid || f.role !== 'land' || f.at == null || f.mode === 'siege' || f.route.length || !this.isFleet(f)) continue;
      if (this.sites[f.at].owner === pid) { const nf = this.disembark(f.id); if (nf) nf.role = null; f.role = null; continue; }
      const home = this.coastIdx().filter((i) => this.sites[i].owner === pid).sort((a, b) => this.seaKm(f.at, a, pid) - this.seaKm(f.at, b, pid))[0];
      if (home === undefined || !this.seaOrder(f, home)) f.role = null;
    }
  },
};
