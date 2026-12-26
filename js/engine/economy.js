import { COLONY_UP } from './colony.js';
import { POLITIES } from '../data/polities.js';
import { RESOURCES, FOOD_PROD, GOLD_MULT, NAT_CAP } from '../data/resources.js';
import { COST, PORT_COST, WALL_COST, DEF_COST, DEF_UP, WALL_UP, DEF_BONUS, WALL_BONUS, BUILD_MONTHS, TECH_REQ, POP_MAX, displayBuilding, slotName, wallName } from '../data/slots.js';
import { CLASSES, TECH_ART_MIN } from '../data/troops.js';
import { TROOP_NAMES, ART_NAMES, SHIP_NAMES, tierOf } from '../data/cultures.js';
import { weatherOfSite } from '../climat.js';
import { clamp, isMonsoon, MONTHS } from './util.js';

const AFG = new Set(['kaboul', 'ghazni', 'jalalabad', 'bamiyan', 'faizabad', 'panjshir', 'logar', 'sar_e_sang']);
const TIER_W = [4, 3, 2, 1];
const PORT_GOLD = [0, 3.5, 7, 11, 15, 19]; // rendement décroissant : les grands ports ne dominent pas toute l'économie
const WALL_TECH = [0, 2, 6, 12];

export const economy = {
  inIndia(s) {
    return true; // v2 : toute la carte compte (de Suez au Japon)
  },
  weight(s) { return s.kind === 'pont' ? 1 : TIER_W[clamp(s.tier, 1, 4) - 1]; },
  /** Points de domination : lieux de l'Inde (tous les lieux si `all`), la moitié pour les protectorats. */
  points(polity, all = false) {
    // totaux de tous les royaumes gardés tant que ni les propriétaires ni les protectorats ne changent
    this.lordOf(polity);
    const C = this._pts;
    if (C && C.v === this._ov && C.lc === this._lc) return C.m.get(polity) || 0;
    const m = new Map();
    for (const s of this.sites) {
      if (!s.owner) continue;
      const w = this.weight(s), l = this.lordOf(s.owner);
      m.set(s.owner, (m.get(s.owner) || 0) + w);
      if (l && l !== s.owner) m.set(l, (m.get(l) || 0) + w / 2);
    }
    this._pts = { v: this._ov, lc: this._lc, m };
    return m.get(polity) || 0;
  },
  totalPoints() { if (this._tot && this._tot.s === this.sites) return this._tot.n; let n = 0; for (const s of this.sites) if (this.inIndia(s)) n += this.weight(s); this._tot = { s: this.sites, n }; return n; },

  // ---------- avantages nationaux ----------
  refreshNat() {
    this.nat = {};
    for (const id of Object.keys(this.polities)) {
      const have = new Set();
      for (const s of this.sites) if (s.owner === id && s.res && s.lv.res > 0) have.add(s.res);
      for (const pr of this.pairs.values()) for (const d of pr.trade) if (d.imp === id) have.add(d.res);
      const out = {};
      for (const r of have) for (const [k, v] of Object.entries(RESOURCES[r].nat)) out[k] = Math.min(NAT_CAP[k] ?? 999, (out[k] || 0) + v);
      const cn = this.courtNat(id); if (cn) for (const k in cn) out[k] = (out[k] || 0) + cn[k];   // priorité de la cour
      { const pn = this.palaceNat(id); for (const k in pn) out[k] = (out[k] || 0) + pn[k]; }
      { const mt = this.metroNat(id); if (mt) out.techPts = (out.techPts || 0) + mt; }
      out._have = have;
      this.nat[id] = out;
    }
  },
  nv(polity, key) { return (this.nat && this.nat[polity] && this.nat[polity][key]) || 0; },

  govBonus(polity, region, key) {
    const gv = this.polities[polity] && this.polities[polity].gov[region];
    const v = gv && gv.gov ? this.gov.get(gv.gov) : null;
    return v ? v[key] : 0;
  },

  // ---------- technologie du royaume ----------
  /** Niveau technique du royaume : moyenne de ses lieux les plus avancés (le cinquième supérieur). */
  natTech(pid) {
    if (!this._nt || this._nt.t !== this.t || this._nt.v === undefined) this._nt = { t: this.t, v: {} };
    if (this._nt.v[pid] !== undefined) return this._nt.v[pid];
    const ts = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont').map((s) => s.tech).sort((a, b) => b - a);
    const k = Math.max(1, Math.ceil(ts.length * 0.2));
    const v = ts.length ? Math.floor(ts.slice(0, k).reduce((a, x) => a + x, 0) / k) : 1;
    return (this._nt.v[pid] = v);
  },
  /** Technologie utilisable sur un lieu : le royaume apporte son savoir aux terres conquises (à 2 niveaux près). */
  effTech(s) { return s.owner ? Math.max(s.tech, this.natTech(s.owner) - 2) : s.tech; },

  // ---------- rapport économique du royaume ----------
  siteParts(s) {
    const P = { taxCity: 0, taxRural: 0, port: 0, resGold: 0, resBase: 0, comptoir: 0, relCost: 0, up: 0, farm: 0, base: 0, need: 0, relFood: 0, ransom: 0 };
    if (s.kind === 'pont') { P.up = DEF_UP[s.lv.def] + WALL_UP[s.wall]; return P; }
    const owner = s.owner, pol = this.polities[owner];
    const cult = this.cultOf(owner);
    const taxF = [0.8, 1, 1.25][pol.tax], cf = s.content < 40 ? 0.75 : s.content > 70 ? 1.1 : 1;
    const nat = (k) => this.nv(owner, k);
    const adm = 1 + 0.02 * this.govBonus(owner, s.region, 'admin');
    P.need = s.pop / 130;
    P.base = 0.85 * s.pop / 100;
    if (s.lv.urb > 0) P.taxCity = 1.1 * (s.pop / 100) * taxF * cf * (1 + nat('cityGold') / 100) * (cult === 'eu' ? 1.1 : 1) * adm; else P.taxRural = (s.pop / 100) * 0.1 * taxF;
    if (s.lv.port > 0) P.port = PORT_GOLD[s.lv.port] * (1 + (nat('portGold') + nat('trade')) / 100) * (cult === 'eu' ? 1.15 : 1) * adm;
    if (s.lv.res > 0 && s.res) {
      const r = RESOURCES[s.res];
      if (r.food) P.farm = FOOD_PROD[s.lv.res] * cf * this.harvestMul(s); else P.resGold = GOLD_MULT[r.cat] * s.lv.res * cf * adm;
      P.resBase = s.lv.res * (1 + 0.05 * Math.max(0, s.tech - 1)) * cf * adm;
    }
    if (s.lv.rel > 0) { P.relCost = s.lv.rel * 2; P.relFood = s.lv.rel * Math.min(1, s.pop / 1500); }
    if (s.comptoir) P.comptoir = 6 + 2 * s.lv.port;
    P.up = DEF_UP[s.lv.def] + WALL_UP[s.wall] + s.lv.port + (s.colony ? COLONY_UP : 0); P.ransom = this.ransomGold(s);
    return P;
  },
  ecoReport(pid) {
    const p = this.polities[pid];
    const R = { taxCity: 0, taxRural: 0, port: 0, resGold: 0, resBase: 0, comptoir: 0, relCost: 0, up: 0, farm: 0, base: 0, need: 0, relFood: 0, ransom: 0 };
    let pop = 0, grow = 0, famine = 0, starving = 0, unhappy = 0, capped = 0, n = 0, men = 0;
    const bad = [], sitesGold = [], perRes = {}, regions = {};
    for (const s of this.sites) {
      if (s.owner !== pid) continue;
      if (s.kind === 'pont') { R.up += this.siteParts(s).up; continue; } // entretien des ponts
      n++; const P = this.siteParts(s);
      for (const k in R) R[k] += P[k];
      const g = P.taxCity + P.taxRural + P.port + P.resGold + P.resBase + P.comptoir + P.ransom - P.relCost - P.up;
      sitesGold.push({ i: s.index, name: s.name, g, food: P.farm + P.base - P.need - P.relFood });
      if (s.res && s.lv.res > 0) { const r = (perRes[s.res] ||= { name: RESOURCES[s.res].name, food: !!RESOURCES[s.res].food, n: 0, gold: 0, farm: 0 }); r.n++; r.gold += P.resGold + P.resBase; r.farm += P.farm; }
      const rg = (regions[s.region] ||= { id: s.region, n: 0, pop: 0, d: 0, gold: 0 }); rg.n++; rg.pop += s.pop; rg.d += s.popD || 0; rg.gold += g;
      pop += s.pop; const d = s.popD || 0;
      if (d > 0) grow += d; else famine += d;
      let why = '';
      if (s.food < 0 || (s.foodNet < 0 && d < 0)) { starving++; why = 'famine'; } else if (s.content < 40) { unhappy++; why = 'mécontentement'; } else if (s.popCap) { capped++; why = 'plafond'; }
      if (why === 'famine' || (why === 'mécontentement' && d <= 0) || d < -2) bad.push({ i: s.index, name: s.name, pop: s.pop, d, why: why || 'levées / pertes', food: s.foodNet });
    }
    bad.sort((a, b) => a.d - b.d); sitesGold.sort((a, b) => b.g - a.g);
    const byCls = {}; let units = 0;
    for (const u of this.units.values()) if (u.owner === pid) { const c = (byCls[u.cls] ||= { n: 0, men: 0, up: 0, merc: 0 }); const up = this.unitUpkeep(u); c.n++; c.men += u.men; c.up += up; if (u.merc) c.merc++; units += up; men += u.men; }
    let gens = 0, ng = 0; for (const g of this.gen.values()) if (g.owner === pid && g.status !== 'dead') { gens += this.salaryOf(g); ng++; }
    let tribIn = 0, tribOut = 0;
    for (const pr of this.pairs.values()) if (pr.lord && this.polities[pr.vassal]) { const tr = Math.max(0, this.polities[pr.vassal].income) * 0.1; if (pr.lord === pid) tribIn += tr; if (pr.vassal === pid) tribOut += tr; }
    const grant = n <= 8 ? 8 * n : 0;
    const listed = R.taxCity + R.taxRural + R.port + R.resGold + R.resBase + R.comptoir + R.ransom - R.relCost - R.up + grant;
    const trade = (p.trade || 0) - tribIn;
    return {
      sites: n, natTech: this.natTech(pid), men,
      gold: { ...R, trade, tribIn, tribOut, admin: p.admin || 0, units, gens, ng, grant, income: p.income, upkeep: p.upkeep, court: p.court || 0, metro: p.metroC || 0, dipIn: p.dipIn || 0, dipOut: p.dipOut || 0, emb: p.embC || 0, other: p.income - listed, net: p.income - p.upkeep - (p.court || 0) - (p.metroC || 0) + (p.trade || 0) + (p.dipIn || 0) - (p.dipOut || 0) - (p.embC || 0) },
      byCls, perRes: Object.values(perRes).sort((a, b) => b.gold + b.farm - a.gold - a.farm),
      top: sitesGold.slice(0, 5), worst: sitesGold.slice(-3).reverse(), regions: Object.values(regions).sort((a, b) => b.pop - a.pop),
      food: { farm: R.farm, base: R.base, need: R.need, relFood: R.relFood, net: p.foodNet, granary: p.granary || 0, cap: 150 + 40 * n },
      pop: { total: pop, delta: [...this.sites].filter((s) => s.owner === pid && s.kind !== 'pont').reduce((a, s) => a + (s.popD || 0), 0), grow, famine, starving, unhappy, capped },
      bad: bad.slice(0, 10),
    };
  },
  /** récoltes et vendanges : vivres abondants au mois de récolte de la région, plus maigres entre deux (moyenne annuelle ≈ 1) */
  harvestMul(s) { const h = weatherOfSite(s, this.month).harvest; return h >= 1 ? 1.7 : h > 0 ? 1.15 : 0.85; },
  // ---------- économie d'un lieu ----------
  siteEco(s) {
    const out = { gold: 0, food: 0, up: 0, tech: 0 };
    if (s.kind === 'pont') { out.up = DEF_UP[s.lv.def] + WALL_UP[s.wall]; return out; }
    const owner = s.owner;
    const pol = owner ? this.polities[owner] : null;
    const ownerCult = owner ? this.cultOf(owner) : s.culture;
    const taxF = pol ? [0.8, 1, 1.25][pol.tax] : 1;
    const cf = s.content < 40 ? 0.75 : s.content > 70 ? 1.1 : 1;
    const nat = (k) => (owner ? this.nv(owner, k) : 0);
    const adm = owner ? 1 + 0.02 * this.govBonus(owner, s.region, 'admin') : 1;
    const need = s.pop / 130;
    out.food -= need;
    out.food += 0.85 * s.pop / 100; // l'arrière-pays nourrit la ville : sans siège ni pillage, la population se maintient
    if (s.lv.urb > 0) out.gold += 1.1 * (s.pop / 100) * taxF * cf * (1 + nat('cityGold') / 100) * (ownerCult === 'eu' ? 1.1 : 1) * adm;
    else out.gold += (s.pop / 100) * 0.1 * taxF;
    if (s.lv.port > 0) out.gold += PORT_GOLD[s.lv.port] * (1 + (nat('portGold') + nat('trade')) / 100) * (ownerCult === 'eu' ? 1.15 : 1) * adm;
    if (s.lv.res > 0 && s.res) {
      const r = RESOURCES[s.res];
      if (r.food) out.food += FOOD_PROD[s.lv.res] * cf * this.harvestMul(s); else out.gold += GOLD_MULT[r.cat] * s.lv.res * cf * adm;
      out.gold += s.lv.res * (1 + 0.05 * Math.max(0, s.tech - 1)) * cf * adm; // revenu de base de toute exploitation
    }
    if (s.lv.rel > 0) {
      out.gold -= s.lv.rel * 2; out.food -= s.lv.rel * Math.min(1, s.pop / 1500);
      out.tech += s.lv.rel * (0.25 + s.pop / 25000) * (1 + nat('techPts') / 100);
    }
    if (s.comptoir) out.gold += 6 + 2 * s.lv.port;
    out.up += DEF_UP[s.lv.def] + WALL_UP[s.wall] + s.lv.port + (s.colony ? COLONY_UP : 0); if (owner) out.gold += this.ransomGold(s);
    if (s.lv.urb > 0 || s.lv.rel > 0) out.tech += 0.25;
    return out;
  },

  /** Variation mensuelle d'un emplacement entre deux niveaux (or, vivres, technologie, entretien). */
  effectBetween(s, cat, from, to) {
    const get = () => (cat === 'wall' ? s.wall : s.lv[cat]);
    const set = (v) => { if (cat === 'wall') s.wall = v; else s.lv[cat] = v; };
    const keep = get();
    set(from); const a = this.siteEco(s); set(to); const b = this.siteEco(s); set(keep);
    return { gold: b.gold - a.gold, food: b.food - a.food, tech: b.tech - a.tech, up: b.up - a.up };
  },
  /** Texte court : ce que rapporte le passage d'un niveau à un autre. */
  effectText(s, cat, from, to) {
    const e = this.effectBetween(s, cat, from, to);
    const f = (v) => (v > 0 ? '+' : '−') + Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0).replace('.', ',');
    const out = [];
    if (Math.abs(e.gold) >= 0.05) out.push(`${f(e.gold)} or`);
    if (Math.abs(e.food) >= 0.05) out.push(`${f(e.food)} vivres`);
    if (Math.abs(e.tech) >= 0.005) out.push(`${f(e.tech * 12)} tech/an`);
    if (e.up >= 0.05) out.push(`${f(-e.up)} entretien`);
    if (cat === 'urb') out.push(`pop. max ${POP_MAX[to]} (plus d'impôts et de recrues)`);
    if (cat === 'def') out.push(`défense +${Math.round(100 * (DEF_BONUS[to] - DEF_BONUS[from]))} %`, `garnison ${Math.max(2, 2 * to)}`, `siège +${to - from} mois`);
    if (cat === 'wall') out.push(`défense +${Math.round(100 * (WALL_BONUS[to] - WALL_BONUS[from]))} %`, `siège +${to - from} mois`);
    if (cat === 'port' && from === 0) out.push('flottes et commerce maritime');
    if (cat === 'rel') out.push('ordre et culture locale');
    return out.join(' · ') || 'effet indirect';
  },

  unitUpkeep(u) {
    const base = 1.0 * CLASSES[u.cls].up * (u.men / CLASSES[u.cls].men);
    const nat = this.nv(u.owner, 'upkeep');
    return base * (u.force ? 1 : u.site != null && this.sites[u.site].colony ? 0.2 : 0.5) * (1 + nat / 100) * (u.merc ? 1.0 : 1);
  },

  salaryOf(g) { return g.lvl * 1.5 * (g.k === g.owner ? 1 : 2); },

  /** Revenus, dépenses, solde des royaumes (sans modifier l'état). */
  economyPreview() {
    this.refreshNat();
    for (const p of Object.values(this.polities)) { p.income = 0; p.foodNet = 0; p.upkeep = 0; p.trade = 0; }
    for (const s of this.sites) {
      const e = this.siteEco(s);
      s.gold = e.gold; s.foodNet = e.food; s.techGain = e.tech;
      if (s.owner && this.polities[s.owner]) {
        const p = this.polities[s.owner];
        p.income += e.gold - e.up; p.foodNet += e.food;
      }
    }
    for (const p of Object.values(this.polities)) { p.nsites = 0; p.admin = 0; }
    const cnt = {}; for (const s of this.sites) if (s.owner && s.kind !== 'pont') cnt[s.owner] = (cnt[s.owner] || 0) + 1;
    for (const [id, n] of Object.entries(cnt)) if (this.polities[id]) { this.polities[id].nsites = n; this.polities[id].admin = n > 12 ? (n <= 60 ? 0.0125 * n * n : 45 + 2.5 * (n - 60)) : 0; this.polities[id].upkeep += this.polities[id].admin; }
    for (const [id, n] of Object.entries(cnt)) if (this.polities[id] && n <= 8) this.polities[id].income += 8 * n; // dons, tributs et petit commerce : un petit royaume ne s'effondre pas
    for (const u of this.units.values()) if (this.polities[u.owner]) this.polities[u.owner].upkeep += this.unitUpkeep(u);
    for (const g of this.gen.values()) if (g.owner && g.status !== 'dead' && this.polities[g.owner]) this.polities[g.owner].upkeep += this.salaryOf(g);
    for (const pr of this.pairs.values()) for (const d of pr.trade) {
      const amt = [0, 5, 10, 20][RESOURCES[d.res].cat];
      if (this.polities[d.exp]) this.polities[d.exp].trade += amt;
    }
    for (const pr of this.pairs.values()) if (pr.lord && this.polities[pr.vassal]) {
      const tribute = Math.max(0, this.polities[pr.vassal].income) * 0.1;
      this.polities[pr.vassal].upkeep += tribute; this.polities[pr.lord].trade += tribute;
    }
    this.pactFlows(); this.embFlows(); this.envFlows();
    for (const p of Object.values(this.polities)) { p.court = p.alive ? this.courtCost(p.id) : 0; p.metroC = p.alive ? this.metroCost(p.id) : 0; p.net = p.income + p.trade + p.dipIn - p.dipOut - p.upkeep - p.court - p.metroC - p.embC; }
  },
  incomeOf(polity) { const p = this.polities[polity]; return p ? Math.round(p.net || 0) : 0; },

  // ---------- construction ----------
  buildCostOf(polity, cat, lv, site) {
    const base = cat === 'wall' ? WALL_COST[lv] : cat === 'port' ? PORT_COST[lv] : cat === 'def' ? DEF_COST[lv] : COST[lv];
    const bonus = this.nv(polity, 'buildCost') - this.govBonus(polity, site.region, 'build') * 2;
    return Math.max(10, Math.round(base * (1 + bonus / 100)));
  },
  /** Retourne { ok, reason, cost, months } pour construire ou améliorer. */
  canBuild(i, cat, lv, polity = this.player) {
    const s = this.sites[i];
    const no = (reason) => ({ ok: false, reason });
    if (!s || s.owner !== polity) return no('Ce lieu n’est pas à vous');
    if (cat === 'wall') {
      if (s.lv.def < 1) return no('Il faut un bâtiment de défense');
      if (lv !== s.wall + 1 || lv > 3) return no('Niveau invalide');
      if (this.effTech(s) < WALL_TECH[lv]) return no(`Technologie ${WALL_TECH[lv]} requise`);
    } else {
      const cur = s.lv[cat];
      if (lv !== cur + 1 || lv > 5) return no('Niveau invalide');
      if (s.kind === 'pont' && cat !== 'def') return no('Un pont ne reçoit que des défenses');
      if (cat === 'res' && !s.res) return no('Pas de ressource ici');
      if (cat === 'port' && !s.coastal) return no('Lieu non côtier');
      if (cat === 'rel' && cur === 0 && this.cultOf(polity) !== s.culture) return no('Un maître étranger ne peut pas bâtir un édifice religieux local');
      const enCours = s.queue.filter((q) => q.kind === 'build' && q.cat !== 'port' && q.cat !== 'wall' && s.lv[q.cat] === 0).length;   // les chantiers en cours réservent leur emplacement
      if (cur === 0 && cat !== 'port' && this.freeSlots(s) - enCours <= 0) return no('Aucun emplacement libre');
      if (this.effTech(s) < TECH_REQ[lv]) return no(`Technologie ${TECH_REQ[lv]} requise`);
      if (cat === 'urb' && lv >= 2 && s.pop < 0.6 * POP_MAX[lv - 1]) return no('Population insuffisante');
    }
    if (s.queue.some((q) => q.kind === 'build' && q.cat === cat)) return no('Chantier en cours');
    if (cat !== 'wall' && cat !== 'res' && cat !== 'urb' && cat !== 'rel' && cat !== 'def' && cat !== 'port') return no('Catégorie inconnue');
    const cost = this.buildCostOf(polity, cat, lv, s);
    return { ok: true, cost, months: BUILD_MONTHS[lv] };
  },
  build(i, cat, polity = this.player) {
    const s = this.sites[i];
    if (!s) return false;
    const lv = (cat === 'wall' ? s.wall : s.lv[cat]) + 1;
    const c = this.canBuild(i, cat, lv, polity);
    if (!c.ok || this.polities[polity].gold < c.cost) return false;
    this.polities[polity].gold -= c.cost;
    s.queue.push({ kind: 'build', cat, lv, left: c.months, cost: c.cost });
    this.recompute(); this.emit(false);
    return true;
  },
  /** Rase un emplacement (sans remboursement) : le bâtiment disparaît et l'emplacement redevient libre. */
  demolish(i, cat, polity = this.player) {
    const s = this.sites[i];
    if (!s || s.owner !== polity) return false;
    if (cat === 'wall') { if (!s.wall) return false; s.wall = 0; }
    else {
      if (!s.lv[cat]) return false;
      s.lv[cat] = 0;
      if (cat === 'def') s.wall = 0;
    }
    s.queue = s.queue.filter((q) => !(q.kind === 'build' && (q.cat === cat || (cat === 'def' && q.cat === 'wall'))));
    s.building = displayBuilding(s);
    this.recompute(); this.emit(false);
    return true;
  },
  cancelQueue(i, k) {
    const s = this.sites[i]; const q = s.queue[k];
    if (!q || s.owner !== this.player) return;
    this.polities[this.player].gold += Math.round(q.cost * 0.5);
    if (q.kind === 'recruit') { s.reserve += q.men; s.pop += q.men; }
    s.queue.splice(k, 1); this.emit(false);
  },

  slotLabel(s, cat) {
    const lv = cat === 'wall' ? s.wall : s.lv[cat];
    if (cat === 'wall') return wallName(lv);
    const owner = s.owner ? this.cultOf(s.owner) : 'hi';
    return slotName(cat, lv, { culture: s.culture, owner, res: s.res });
  },

  // ---------- troupes ----------
  unitName(u) {
    if (u.cls === 'art') return ART_NAMES[tierOf(u.tech)];
    if (u.cls === 'ship') return SHIP_NAMES[tierOf(u.tech)];
    if (u.cls === 'spe') return TROOP_NAMES[u.cult].spe;
    return TROOP_NAMES[u.cult][u.cls][tierOf(u.tech)];
  },
  recruitCost(polity, cls, site, merc = false) {
    let c = CLASSES[cls].cost;
    const key = { cav: 'cavCost', art: 'artCost', ship: 'shipCost' }[cls];
    if (key) c *= 1 + this.nv(polity, key) / 100;
    if (merc) c *= 2 * (1 + this.nv(polity, 'mercCost') / 100 * 0.5);
    return Math.round(c);
  },
  recruitReq(i, cls, polity = this.player, forced = false) {
    const s = this.sites[i];
    if (!s || s.owner !== polity) return 'Ce lieu n’est pas à vous';
    if (s.kind === 'pont') return 'Impossible sur un pont';
    const L = s.lv;
    const ok = {
      inf: L.urb >= 1 || L.def >= 1,
      cav: L.urb >= 3 || (s.res === 'chevaux' && L.res >= 1),
      art: L.def >= 2 && this.effTech(s) >= TECH_ART_MIN,
      ship: L.port >= 2,
      spe: ({ hi: this.nv(polity, 'elephants') > 0 && (L.urb >= 1 || L.def >= 1), mu: L.urb >= 3, bu: L.rel >= 2, sk: L.rel >= 2, tr: L.urb >= 1 || L.def >= 1, eu: L.port >= 1 })[s.culture],
    }[cls];
    if (!ok) return {
      inf: 'Il faut un bâtiment urbain ou de défense', cav: 'Urbain de niveau 3 ou haras requis', art: `Défense 2 et technologie ${TECH_ART_MIN} requises`,
      ship: 'Port de niveau 2 requis', spe: 'Bâtiment de la spécialité requis',
    }[cls];
    const men = CLASSES[cls].men;
    const cap = forced ? 2 : 1;
    if (s.reserve * cap < men) return 'Réserve d’hommes insuffisante';
    if (s.content < 40 && !forced) return 'Contentement trop bas';
    const cnt = s.queue.filter((q) => q.kind === 'recruit').length;
    if (cnt >= Math.max(2, Math.ceil(Math.max(L.urb, L.def, L.port) / 2))) return 'Capacité de recrutement atteinte ce mois-ci';
    if (this.polities[polity].gold < this.recruitCost(polity, cls, s)) return 'Or insuffisant';
    return null;
  },
  recruit(i, cls, polity = this.player, forced = false) {
    if (!this.sites[i]) return false;
    if (this.recruitReq(i, cls, polity, forced)) return false;
    const s = this.sites[i]; const c = CLASSES[cls];
    const cost = this.recruitCost(polity, cls, s);
    this.polities[polity].gold -= cost;
    s.reserve = Math.max(0, s.reserve - c.men); s.pop = Math.max(0, s.pop - c.men);
    if (forced) { s.content -= 10; }
    s.queue.push({ kind: 'recruit', cls, left: c.months, men: c.men, cost });
    this.recompute(); this.emit(false);
    return true;
  },
  /** Mercenaires pour le joueur : deux fois plus chers, sur place tout de suite, sans puiser dans la réserve ; l'armée ne dépasse pas ce que le pays peut porter (30 % des habitants). */
  mercReq(i, cls, pid = this.player) {
    const s = this.sites[i]; if (!s || s.owner !== pid || s.kind === 'pont') return 'Impossible ici'; const L = s.lv;
    if (!(cls === 'inf' ? L.urb >= 1 || L.def >= 1 : cls === 'cav' ? L.urb >= 3 : cls === 'art' ? L.def >= 2 && this.effTech(s) >= TECH_ART_MIN : cls === 'ship' ? L.port >= 1 : false)) return 'Bâtiment insuffisant';
    if (s.siege) return 'Lieu assiégé'; let men = 0, pop = 0; for (const u of this.units.values()) if (u.owner === pid && u.cls !== 'ship') men += u.men; for (const x of this.sites) if (x.owner === pid) pop += x.pop;
    if (cls !== 'ship' && men + CLASSES[cls].men > this.menCap(pop, true)) return 'Votre pays ne peut pas porter plus de soldats'; if (this.polities[pid].gold < this.recruitCost(pid, cls, s, true)) return 'Or insuffisant'; return null;
  },
  hireMerc(i, cls, pid = this.player) { if (this.mercReq(i, cls, pid)) return false; const s = this.sites[i]; this.polities[pid].gold -= this.recruitCost(pid, cls, s, true); this.makeUnit(pid, cls, s, { merc: true }); this.recompute(); this.emit(false); return true; },
  makeUnit(owner, cls, site, opts = {}) {
    const c = CLASSES[cls];
    const eu = opts.cult === 'eu';
    const id = this.newId('u');
    const u = {
      id, owner, cls, cult: opts.cult || site.culture, tech: opts.tech || site.tech, men: c.men, max: c.men,
      origin: site ? site.index : null, vet: opts.vet || 0, site: site ? site.index : null, force: null, merc: !!opts.merc,
    };
    if (eu && !opts.tech) u.tech = site.tech;
    this.units.set(id, u);
    if (site) site.garrison.push(id);
    return u;
  },
  garrisonCap(s) { return Math.max(2, 2 * s.lv.def); },
  garrisonUnits(s) { return s.garrison.map((id) => this.units.get(id)).filter(Boolean); },
  disband(uid) {
    const u = this.units.get(uid);
    if (!u) return;
    const home = u.origin != null ? this.sites[u.origin] : null;
    if (home && home.owner === u.owner) { home.pop += Math.round(u.men * 0.5); home.reserve = Math.min(home.reserve + Math.round(u.men * 0.5), Math.max(home.reserve, Math.round(home.pop * 0.1 + 400))); }
    this.removeUnit(uid);
    this.recompute(); this.emit(true);
  },
  removeUnit(uid) {
    const u = this.units.get(uid);
    if (!u) return;
    if (u.site != null) { const s = this.sites[u.site]; s.garrison = s.garrison.filter((x) => x !== uid); }
    if (u.force) { const f = this.forces.get(u.force); if (f) { f.units = f.units.filter((x) => x !== uid); if (!f.units.length) this.removeForce(f.id); } }
    this.units.delete(uid);
  },

  // ---------- généraux et gouverneurs ----------
  hireCost(person, polity) {
    const own = person.k === polity;
    return Math.round(person.lvl * 40 * (own ? 1 : 2 * (1 + this.nv(polity, 'mercCost') / 200)));
  },
  hireGeneral(gid, polity = this.player) {
    const g = this.gen.get(gid); const p = this.polities[polity];
    if (!g || g.status !== 'free') return false;
    const c = this.hireCost(g, polity);
    if (p.gold < c) return false;
    p.gold -= c; g.owner = polity; g.status = 'hired';
    this.recompute(); this.emit(false);
    return true;
  },
  hireGovernor(vid, polity = this.player) {
    const v = this.gov.get(vid); const p = this.polities[polity];
    if (!v || v.status !== 'free') return false;
    const c = this.hireCost(v, polity);
    if (p.gold < c) return false;
    p.gold -= c; v.owner = polity; v.status = 'hired';
    this.emit(false);
    return true;
  },
  freeGenerals(polity) { return [...this.gen.values()].filter((g) => g.status === 'free' || (g.status === 'hired' && g.owner === polity && !g.force)); },
  generalsOf(polity) { return [...this.gen.values()].filter((g) => g.owner === polity && g.status === 'hired'); },
  governorsOf(polity) { return [...this.gov.values()].filter((v) => v.owner === polity && v.status === 'hired'); },
  setGovernor(polity, region, vid) {
    const p = this.polities[polity];
    const cfg = p.gov[region] || (p.gov[region] = { gov: null, pct: 0, prio: 'bal', locks: [], carry: 0, auto: false });
    if (cfg.gov) { const o = this.gov.get(cfg.gov); if (o) o.region = null; }
    cfg.gov = vid;
    if (vid) this.gov.get(vid).region = region;
    this.emit(false);
  },
  regionCfg(polity, region) {
    const p = this.polities[polity];
    return p.gov[region] || (p.gov[region] = { gov: null, pct: 0, prio: 'bal', locks: [], carry: 0, auto: false });
  },

  // ---------- traitement mensuel de l'économie ----------
  monthEconomy(notes) {
    const month = this.month;
    this.refreshNat(); this.countMonuments(); this._dw = new Set(); for (const p of this.pairs.values()) if (p.diwani) for (const d of p.diwani) this._dw.add((d.by === p.a ? p.b : p.a) + '|' + d.region);
    // grenier national : l'État stocke une part de l'excédent de vivres, qui ravitaille les armées en campagne
    for (const p of Object.values(this.polities)) {
      if (!p.alive) continue;
      const cap = 150 + 40 * this.countOwned(p.id);
      let gr = (p.granary || 0) * 0.99 + (p.foodNet > 0 ? p.foodNet * 0.7 : p.foodNet * 0.3);
      p.granary = Math.max(0, Math.min(cap, gr));
    }
    for (const s of this.sites) {
      if (s.kind === 'pont' && !s.owner) continue;
      const owner = s.owner;
      const e = this.siteEco(s);
      s.gold = e.gold; s.foodNet = e.food;
      // chantiers
      for (let k = s.queue.length - 1; k >= 0; k--) {
        const q = s.queue[k];
        if (--q.left > 0) continue;
        s.queue.splice(k, 1);
        if (q.kind === 'build') {
          if (q.cat === 'wall') s.wall = q.lv; else s.lv[q.cat] = q.lv;
          s.building = displayBuilding(s);
          if (owner === this.player) notes.push({ type: 'build', site: s.index, text: `${s.name} : ${this.slotLabel(s, q.cat)} terminé` });
        } else if (q.kind === 'monument') { this.finishMonument(s, notes);
        } else if (q.kind === 'recruit') {
          const vet = s.vets >= q.men ? 1 : 0; if (vet) s.vets -= q.men;
          const u = this.makeUnit(owner, q.cls, s, { vet });
          if (owner === this.player) notes.push({ type: 'recruit', site: s.index, text: `${s.name} : ${this.unitName(u)} prête` });
        }
        this.dirty = true;
      }
      if (!owner) { this.growSite(s, e); continue; }
      const pol = this.polities[owner];
      // technologie
      const diffusion = this.techDiffusion(s);
      // courbe historique : les lieux en retard rattrapent plus vite, ceux en avance sur leur siècle ralentissent
      const curve = 1 + ((this.year - 1498) * 49) / 409;
      const pace = s.tech >= curve + 6 ? 0.15 : s.tech < curve - 4 ? 1.3 : 1;
      s.techPts += (e.tech + diffusion) * pace;
      if (s.tech < this.natTech(owner) - 2) s.techPts += 6; // les terres conquises rattrapent le royaume
      const techCost = 25 + 1.6 * s.tech;
      if (s.tech < 50 && s.techPts >= techCost) { s.techPts -= techCost; s.tech++; if (owner === this.player && s.lv.rel) notes.push({ type: 'tech', site: s.index, text: `${s.name} : technologie niveau ${s.tech}` }); }
      // nourriture
      s.food += e.food;
      this.growSite(s, e);
      if (s.region !== undefined && this._dw?.has(owner + '|' + s.region)) s.content = Math.max(0, s.content - 0.4);   // des percepteurs étrangers
      // contentement
      const ownerCult = this.cultOf(owner);
      let target = 50 + (s.food >= 0 ? 8 : -20) + (ownerCult !== s.culture ? -15 : 5);
      if (s.lv.rel > 0) target += 4 + 2 * s.lv.rel;
      target += this.nv(owner, 'content') + [10, 0, -12][pol.tax] + this.govBonus(owner, s.region, 'order') * 1.5;
      target -= Math.min(26, Math.max(0, ((pol.nsites || 0) - 40) / 9)); // surextension : un empire trop vaste se délite
      target += this.monumentJoy(s); if (s.colony) target += 10;
      if (this.ransomed(s)) { target -= 18; s.pop = Math.round(s.pop * 0.994); }   // région rançonnée : elle se vide et gronde
      if (s.colony) this.colonyMonth(s, pol, notes);
      if (s.conquered > 0) target -= Math.min(25, s.conquered);
      if (s.pillaged > 0) { target -= 15; s.pillaged--; }
      s.content = clamp(s.content + clamp(target - s.content, -3, 2), 0, 100);
      if (s.conquered > 0) s.conquered--;
      // ordre et révolte
      s.order = this.orderPts(s);
      const need = (s.pop / 1000) * 3 + (ownerCult !== s.culture ? 6 : 0) - this.govBonus(owner, s.region, 'order') * 0.5;
      if (s.content < 20 && s.order < need && (pol.nsites || 0) > 2 && this.rand() < 0.04) this.revolt(s, notes); // un dernier bastion ne se soulève pas
      // vétérans et réserve
      s.reserve = Math.min(Math.round(s.pop * 0.1), s.reserve + Math.round(s.pop * 0.02));
    }
    this.flowFood(notes);
  },
  growSite(s, e) {
    if (s.kind === 'pont') return;
    const pop0 = s.pop; s.popCap = false;
    const nat = s.owner ? this.nv(s.owner, 'popGrowth') : 0;
    const popMax = s.kind === 'ville' ? Math.max(POP_MAX[s.lv.urb], [3200, 1500, 600, 250][clamp(s.tier, 1, 4) - 1]) : 150 + 150 * s.lv.res;
    if (s.food < 0) { s.pop = Math.round(s.pop * 0.985); s.content = Math.max(0, s.content - 1.5); s.food = Math.max(s.food, -s.pop / 20); }
    else if (s.pop > popMax) s.popCap = true; // plafond atteint : elle ne grandit plus mais ne se vide pas
    else if (s.content >= 40) { s.pop = Math.round(s.pop * (1 + 0.0009 * (1 + nat / 100) * (s.content > 70 ? 1.5 : 1))); if (s.pop < popMax * 0.5) s.pop += Math.max(2, Math.round(s.pop * 0.003)); } // un lieu vidé se repeuple
    s.food = Math.min(s.food, s.pop / 100 * 12 + 20);
    s.popD = s.pop - pop0;
  },
  techDiffusion(s) {
    let best = s.tech;
    for (const e of this.adj[s.index]) {
      const n = this.sites[e.to];
      if (n.kind === 'pont' || !n.owner) continue;
      const same = n.owner === s.owner || (this.partner(s.owner, n.owner));
      if (!same) continue;
      if (e.kind === 'sea' && !(s.lv.port && n.lv.port)) continue;
      if (n.tech > best) best = n.tech;
    }
    return Math.min(6, best - s.tech) * 0.25;
  },
  orderPts(s) {
    let pts = 0;
    for (const u of this.garrisonUnits(s)) pts += (u.men / 500) * 6 * (u.cult !== s.culture ? 1.5 : 1) * (u.cls === 'ship' ? 0 : 1);
    return pts;
  },
  revolt(s, notes) {
    const was = s.owner;
    for (const id of [...s.garrison]) this.removeUnit(id);
    s.owner = null; this._ov++; s.content = 45; s.conquered = 0; s.queue = [];
    notes.push({ type: 'revolt', site: s.index, text: `${s.name} s’est révolté contre ${this.polityName(was)}` });
    this.dirty = true;
  },
  /** Transferts de nourriture entre lieux voisins d'un même royaume : un lieu en pénurie puise chez ses voisins (jusqu'à 3 routes). */
  flowFood(notes) {
    for (const s of this.sites) {
      if (s.food >= 0 || !s.owner) continue;
      const seen = new Set([s.index]); let frontier = [s.index];
      for (let d = 0; d < 3 && s.food < 0; d++) {
        const next = [];
        for (const u of frontier) for (const e of this.adj[u]) {
          if (e.kind !== 'land' || seen.has(e.to)) continue;
          seen.add(e.to);
          const n = this.sites[e.to];
          if (n.owner !== s.owner) continue;
          next.push(e.to);
          const give = Math.min(n.food - Math.max(0, n.pop / 100), -s.food);
          if (give > 0) { n.food -= give; s.food += give; }
        }
        frontier = next;
      }
    }
  },
  tradeMonth(notes) {
    for (const [key, pr] of this.pairs) {
      for (let k = pr.trade.length - 1; k >= 0; k--) {
        const d = pr.trade[k];
        const exp = this.nat[d.exp] && this.nat[d.exp]._have;
        const still = this.sites.some((s) => s.owner === d.exp && s.res === d.res && s.lv.res > 0);
        if (!still || pr.war || !this.polities[d.exp] || !this.polities[d.imp]) {
          pr.trade.splice(k, 1);
          if (d.exp === this.player || d.imp === this.player) notes.push({ type: 'diplo', text: `Accord commercial rompu (${RESOURCES[d.res].name})` });
        }
      }
    }
  },
};
