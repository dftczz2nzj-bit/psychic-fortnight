import { POLITIES } from '../data/polities.js';
import { CLASSES, TECH_ART_MIN } from '../data/troops.js';
import { clamp, MONTHS } from './util.js';
import { GAME_MONTHS_CONST } from './consts.js';
import { displayBuilding } from '../data/slots.js';

const PRIOS = {
  food: { res: 3, urb: 1, def: 0.5, rel: 1.5, port: 0.5 },
  gold: { res: 2, urb: 3, def: 0.5, rel: 2, port: 2 },
  def: { res: 1, urb: 1, def: 4, rel: 2, port: 0.5 },
  tech: { res: 1, urb: 1, def: 0.5, rel: 6, port: 0.5 },
  bal: { res: 2, urb: 2, def: 1.5, rel: 3.5, port: 1 },
};
const PROFILE_PRIO = { expansionniste: 'def', marchand: 'gold', defensif: 'def', opportuniste: 'bal', religieux: 'tech' };

export const ai = {
  // ---------- gouverneurs ----------
  bestBuild(polity, s, prioKey, budget) {
    const w = PRIOS[prioKey] || PRIOS.bal;
    let best = null, bs = 0;
    const cats = s.kind === 'pont' ? ['def'] : ['res', 'urb', 'def', 'rel', 'port', 'wall'];
    for (const cat of cats) {
      const lv = (cat === 'wall' ? s.wall : s.lv[cat]) + 1;
      const c = this.canBuild(s.index, cat, lv, polity);
      if (!c.ok || c.cost > budget) continue;
      if (polity !== this.player && !s.fort && ((cat === 'def' && lv > 2) || (cat === 'wall' && lv > 1))) continue;   // grandes fortifications : réservées aux points stratégiques (aiFortify)
      let sc = (cat === 'wall' ? 0.8 : w[cat]) / (1 + lv * 0.4) / Math.sqrt(c.cost);
      if (cat === 'urb' && s.food < 0) sc *= 0.3;
      if (cat === 'port' && s.coastal && POLITIES[polity].culture === 'eu') sc *= s.lv.port === 0 ? 5 : 2; // les Européens vivent de la mer
      if (cat === 'res' && s.res && this.nat[polity] && !this.nat[polity]._have.has(s.res)) sc *= 1.4;
      if (cat === 'def' && this.neighborsAtWar(polity, s)) sc *= 2.5;
      if (s.lv[cat] === 0 && cat !== 'wall') sc *= 1.2;
      if (sc > bs) { bs = sc; best = { cat, cost: c.cost }; }
    }
    return best;
  },
  neighborsAtWar(polity, s) {
    for (const e of this.adj[s.index]) { const o = this.sites[e.to].owner; if (o && o !== polity && this.atWar(polity, o)) return true; }
    return false;
  },
  governorsMonth(polity, notes) {
    const p = this.polities[polity];
    for (const [rg, cfg] of Object.entries(p.gov)) {
      if (!cfg.gov || !cfg.pct) continue;
      const sites = this.sites.filter((s) => s.owner === polity && String(s.region) === String(rg) && !cfg.locks.includes(s.index));
      const rev = sites.reduce((a, s) => a + Math.max(0, s.gold), 0);
      cfg.carry = Math.min(cfg.carry + rev * cfg.pct / 100, rev * 6 * cfg.pct / 100 + 1);
      const gv = this.gov.get(cfg.gov);
      let guard = 6;
      while (guard-- > 0) {
        const budget = Math.min(cfg.carry, p.gold - 50);
        if (budget < 20) break;
        let best = null, bs = 0, bsite = null;
        for (const s of sites) {
          if (s.queue.length >= 2) continue;
          const b = this.bestBuild(polity, s, cfg.prio, budget);
          if (b) { const sc = 1 / b.cost + (s.tier === 1 ? 0.002 : 0); if (sc > bs) { bs = sc; best = b; bsite = s; } }
        }
        if (!best) break;
        if (!this.build(bsite.index, best.cat, polity)) break;
        cfg.carry -= best.cost;
        if (polity === this.player) notes.push({ type: 'gov', site: bsite.index, text: `${gv ? gv.name : 'Gouverneur'} lance ${this.slotLabel(bsite, best.cat)} à ${bsite.name}` });
      }
    }
  },

  // ---------- IA des royaumes ----------
  aiMonth(pid, notes) {
    const p = this.polities[pid];
    if (!p.alive) return;
    const prof = POLITIES[pid].profile || 'opportuniste';
    let owned = this.sites.filter((s) => s.owner === pid);
    if (!owned.length) return;
    // impôts
    p.tax = p.net < 0 && p.gold < 150 ? 2 : p.gold > 800 ? 0 : 1;
    if (p.gold < 40 && p.net < 0) {
      // caisses vides : on licencie d'autant plus que le déficit est grand
      const L = owned.flatMap((s) => this.garrisonUnits(s)).sort((a, b) => this.unitUpkeep(b) - this.unitUpkeep(a)); let gap = -p.net * 0.15;
      for (let i = 0; i < Math.min(40, L.length) && (i === 0 || gap > 0); i++) { gap -= this.unitUpkeep(L[i]); this.removeUnit(L[i].id); }
    }
    this.aiEmbassies(pid); this.aiCourtiers(pid, owned); this.aiEnvoys(pid); this.aiGifts(pid);
    this.aiDiplomacy(pid, prof, notes);
    owned = this.sites.filter((s) => s.owner === pid); if (!owned.length) return;
    this.aiPact(pid, owned, notes);
    this.aiStatecraft(pid, owned);
    this.aiNaval(pid, owned);
    this.aiPalace(pid, owned);
    owned = this.sites.filter((s) => s.owner === pid); if (!owned.length) return;
    this.campaignMonth(pid, prof, owned, notes);
    owned = this.sites.filter((s) => s.owner === pid); if (!owned.length) return;   // un traité a pu céder des lieux
    this.aiClaim(pid, owned);
    this.aiFortify(pid, owned);
    this.aiRansom(pid, owned);
    this.aiBuild(pid, prof, owned.filter((s) => !this.ransomed(s)));   // l'argent des rançons sert à bâtir au pays
    this.aiColony(pid, owned);
    this.aiMonument(pid, owned);
    this.aiCourt(pid, prof);
    this.aiRecruit(pid, prof, owned);
    this.aiArmies(pid, prof, owned, notes);
  },
  aiBuild(pid, prof, owned) {
    const p = this.polities[pid];
    const reserve = Math.max(100, p.upkeep * 4);
    let budget = p.gold - reserve;
    if (p.net < 6 && p.gold < (POLITIES[pid].culture === 'eu' ? 250 : 700)) return;
    const prio = PROFILE_PRIO[prof] || 'bal';
    let tries = 0;
    const rich = Math.min(14, Math.floor(budget / 2500)); // les royaumes fortunés investissent davantage au lieu de thésauriser
    const order = [...owned].sort(() => this.rand() - 0.5).slice(0, 16 + rich * 2);
    for (const s of order) {
      if (budget < 40 || tries++ > 5 + rich) break;
      if (s.queue.length >= 2) continue;
      const pk = s.food < 0 ? 'food' : this.neighborsAtWar(pid, s) ? 'def' : prio;
      const b = this.bestBuild(pid, s, pk, budget);
      if (b && this.build(s.index, b.cat, pid)) budget -= b.cost;
    }
  },
  /** Reprend les lieux libres voisins (révoltés ou jamais conquis). */
  aiClaim(pid, owned) {
    const p = this.polities[pid];
    if (p.gold < (owned.length <= 8 ? 120 : 250)) return;
    for (const s of owned) for (const e of this.adj[s.index]) {
      const n = this.sites[e.to];
      if (n.owner || n.kind === 'pont' || n.kind === 'mer' || this.rand() > (owned.length <= 8 ? 0.4 : 0.15)) continue;
      p.gold -= 60; n.owner = pid; this._ov++; n.conquered = 12; n.content = 45; this.dirty = true; return;
    }
  },
  aiTarget(pid, prof) {
    const mul = { expansionniste: 1.6, opportuniste: 1.3, religieux: 1, marchand: 0.8, defensif: 0.7 }[prof] || 1;
    return Math.round(clamp(Math.sqrt(this.points(pid, true)) * 1.6 * mul, 4, 70));
  },
  aiRecruit(pid, prof, owned) {
    const p = this.polities[pid];
    const units = [...this.units.values()].filter((u) => u.owner === pid && u.cls !== 'ship');
    const atWar = this.warsOf(pid).length > 0;
    const mob = (p.mobil || 0) > this.t || atWar;
    const target = this.aiTarget(pid, prof) * (mob ? 2.6 : 0.8) * (p.gold > 3000 ? 1.6 : 1);
    // une armée pré-moderne ne dépasse guère 7 % de la population (11 % en mobilisation)
    const popTot = owned.reduce((a, s) => a + s.pop, 0);
    const menTot = units.reduce((a, u) => a + u.men, 0);
    // les riches louent des mercenaires quand leurs hommes sont épuisés ou leur armée trop mince
    const cap = this.menCap(popTot, mob); // les mercenaires comptent aussi : jamais plus de soldats que le pays ne peut en porter
    if (p.camp) { this.campaignLevy(pid, menTot, cap); return; }
    if (menTot < cap && p.gold > 1200 + p.upkeep * 10 && units.length < target * (p.gold > 3000 + p.upkeep * 12 ? 2.2 : 1.2) + (p.gold > 1500 ? Math.min(90, p.gold / 300) : 0) && this.t % 2 === 0) {
      let hired = 0;
      for (const s of [...owned].sort(() => this.rand() - 0.5).slice(0, 12)) {
        if (hired >= (mob ? 3 : 2) + Math.floor(Math.min(p.gold, 12000) / 4000)) break;
        if (!(s.lv.urb >= 1 || s.lv.def >= 1) || s.kind === 'pont') continue;
        const cls = s.lv.urb >= 3 && this.rand() < 0.3 ? 'cav' : 'inf';
        const cost = this.recruitCost(pid, cls, s, true);
        if (p.gold < cost + 400 || menTot + (hired + 1) * 500 > cap) continue;
        p.gold -= cost; this.makeUnit(pid, cls, s, { merc: true }); hired++;
      }
      if (hired) { this.recompute(); return; }
    }
    if (menTot > popTot * (mob ? 0.2 : 0.12)) return;
    if (units.length >= target || p.gold < 80 + p.upkeep || (p.net < 4 && !mob)) return;
    const order = [...owned].sort(() => this.rand() - 0.5).slice(0, 30);
    let done = 0;
    for (const s of order) {
      if (done >= (mob ? 5 : p.gold > 600 ? 4 : 2)) break;
      if (s.pop < 250) continue;
      const r = this.rand();
      const cls = r < 0.55 ? 'inf' : r < 0.8 ? 'cav' : r < 0.92 && s.tech >= TECH_ART_MIN ? 'art' : 'spe';
      if (this.recruitReq(s.index, cls, pid, mob) === null) { this.recruit(s.index, cls, pid, mob); done++; }
      else if (cls !== 'inf' && this.recruitReq(s.index, 'inf', pid, mob) === null) { this.recruit(s.index, 'inf', pid, mob); done++; }
    }
  },
  /** Une armée du royaume peut-elle atteindre un lieu de l'ennemi par la route ? */
  canReach(pid, q) {
    const armies = [...this.forces.values()].filter((f) => f.owner === pid && !this.isFleet(f) && f.at != null);
    if (!armies.length) return false;
    const enemy = this.sites.filter((s) => s.owner === q && s.kind !== 'pont');
    for (const f of armies.sort((a, b) => this.forcePower(b) - this.forcePower(a)).slice(0, 3)) {
      const here = this.sites[f.at];
      const targets = enemy.sort((a, b) => Math.hypot(a.x - here.x, a.y - here.y) - Math.hypot(b.x - here.x, b.y - here.y)).slice(0, 3);
      for (const s of targets) { if (Math.hypot(s.x - here.x, s.y - here.y) > 12) continue; const r = this.route(f.at, s.index, pid, false, q); if (r && r.km < 1300) return true; }
    }
    return false;
  },
  warsOf(pid) { return Object.keys(this.polities).filter((q) => q !== pid && this.polities[q].alive && this.atWar(pid, q)); },

  aiDiplomacy(pid, prof, notes) {
    const p = this.polities[pid];
    const wars = this.warsOf(pid);
    // paix : selon le score de guerre
    for (const q of wars) {
      const pr0 = this.pair(pid, q);
      const age = this.t - (pr0.since ?? 0);
      if ((this.inCampaign(pid, q) && this.warGap(pid, q) > -20 && p.weary < 30) || this.inCampaign(q, pid)) continue; // une grande campagne va jusqu'au bout, même jusqu'à effacer un royaume
      if (this.countOwned(q) <= 3 && age >= 3 && q !== this.player && pid !== this.player) { this.makePeace(pid, q, 0, notes); continue; } // on n'achève pas un royaume réduit à presque rien
      if (age < 36) continue;
      const gap = this.warGap(pid, q);
      if (this.t - Math.max(pr0.since ?? 0, pr0.act ?? 0) > 36 && this.rand() < 0.5) { this.makePeace(pid, q, 0, notes); continue; }
      if (gap >= 25 && this.rand() < 0.4) { this.makePeace(pid, q, Math.round(Math.min(this.polities[q].gold, gap * 12)), notes, Math.min(10, Math.floor(gap / 8))); continue; }
      if (gap <= -20 && this.rand() < 0.4) { const ev = this.evaluate('peace', pid, q); if (ev.ok) this.makePeace(q, pid, ev.tribute || 0, notes, ev.cede || 0); continue; }
      if (p.weary > 16 && this.rand() < 0.2) this.makePeace(pid, q, 0, notes);
    }
    // alliances de survie : les faibles s'unissent contre le géant qui les menace
    if (this.rand() < 0.5) {
      const thr = this.threatOf(pid);
      if (thr && this.alliesOf(pid).length < 3) {
        const cand = Object.keys(this.polities).filter((q) => q !== pid && q !== thr && this.polities[q].alive && !this.pair(pid, q).alliance && !this.atWar(pid, q) && this.power(q) > this.power(pid) * 0.4)
          .sort((a, b) => (this.neighborsOf(b).includes(thr) ? 1 : 0) - (this.neighborsOf(a).includes(thr) ? 1 : 0) || this.power(b) - this.power(a));
        for (const q of cand.slice(0, 3)) { if (this.pair(pid, q).rel < -10 || !this.aiEmb(pid, q)) continue; const ev = this.evaluate('alliance', pid, q); if (ev.ok && this.rand() < 0.7) { this.propose('alliance', pid, q); break; } }
      }
    }
    // les Européens achètent des concessions portuaires aux souverains locaux
    if (POLITIES[pid].culture === 'eu' && p.gold > 350 && this.t % 3 === 0 && this.rand() < 0.5 && this.countOwned(pid) < 30) {
      let best = null, bv = 0;
      for (const s of this.sites) {
        const cost = this.concessionCost(pid, s);
        if (cost === null || cost > p.gold - 150 || !this.hasEmb(pid, s.owner)) continue;
        const v = (this.weight(s) + 1) / cost;
        if (v > bv) { bv = v; best = s; }
      }
      if (best) this.concession(pid, best.index);
    }
    if (this.rand() > 0.5) return;
    const neigh = this.neighborsOf(pid);
    if (!neigh.length) return;
    const q = neigh[Math.floor(this.rand() * neigh.length)];
    if (q === this.player && this.t < 12) return;
    const pr = this.pair(pid, q);
    // amitiés
    if (!pr.war) {
      if (!pr.coop && this.evaluate('coop', pid, q).ok && prof !== 'expansionniste') this.propose('coop', pid, q);
      else if (!pr.passage && prof === 'marchand' && this.evaluate('passage', pid, q).ok) this.propose('passage', pid, q);
      else if (!pr.alliance && this.evaluate('alliance', pid, q).ok && this.rand() < 0.2) this.propose('alliance', pid, q);
    }
    // guerre : l'agresseur choisit sa meilleure cible parmi tous ses voisins (la plus faible, à portée)
    const euro = POLITIES[pid].culture === 'eu';
    const aggr = euro ? 0.75 : { expansionniste: 1, opportuniste: 1, religieux: 0.8, marchand: 0.35, defensif: 0.3 }[prof] || 0.1;
    const stag = clamp((this.t - (this.lastCapT || 0)) / 24 - 1, 0, 3); // le monde s'endort : l'appétit des conquérants grandit
    // coalition : un voisin dépasse 16 % de la carte ; les autres, seuls ou alliés, osent le défier
    if (wars.length < 2 && this.t >= 12 && this.rand() < 0.06) {
      const total = this.totalPoints();
      const giant = neigh.find((q) => q !== pid && this.points(q) / Math.max(1, total) > (this.TUNE_COAL || 0.22));
      if (giant && !this.pair(pid, giant).war && !(this.pair(pid, giant).truce > 0) && !this.canDeclare(pid, giant) && !(giant === this.player && this.t < 12)) {
        const bloc = this.power(pid) + this.alliesOf(pid).filter((q) => !this.pair(q, giant).alliance).reduce((a, q) => a + this.power(q), 0);
        if (bloc > this.power(giant) * 0.35 && this.canReach(pid, giant)) {
          if (this.declareWar(pid, giant, notes)) { this.polities[pid].mobil = this.t + 36; this.polities[giant].mobil = this.t + 36; return; }
        }
      }
    }
    if (wars.length >= (prof === 'expansionniste' ? 3 : 2) || this.t < 6 || this.rand() > 0.3 * aggr * (1 + stag)) return;
    const myArmy = [...this.forces.values()].filter((f) => f.owner === pid && !this.isFleet(f)).reduce((a, f) => a + this.forcePower(f), 0);
    if (myArmy < 20) return;
    const need = (euro ? 1.0 : prof === 'expansionniste' ? 1.0 : prof === 'opportuniste' ? 1.05 : 1.25) * (1 - 0.1 * stag);
    const myPow = this.power(pid);
    const cands = neigh.filter((o) => { const pr2 = this.pair(pid, o); return !pr2.war && !(pr2.truce > 0) && !this.canDeclare(pid, o) && !(o === this.player && this.t < 12) && this.countOwned(o) > 3; })
      .map((o) => ({ o, ratio: myPow / Math.max(1, this.power(o)) })).filter((c) => c.ratio > need).sort((x, y) => y.ratio - x.ratio);
    for (const c of cands.slice(0, 9)) {
      const religious = prof === 'religieux' && this.cultOf(c.o) !== this.cultOf(pid);
      if (!(this.warMotive(pid, c.o) || religious || prof === 'expansionniste') || !this.canReach(pid, c.o)) continue;
      if (this.declareWar(pid, c.o, notes)) { this.polities[pid].mobil = this.t + 24; this.polities[c.o].mobil = this.t + 24; }
      break;
    }
  },

  // ---------- armées de l'IA ----------
  aiArmies(pid, prof, owned, notes) {
    const wars = this.warsOf(pid);
    const busy = this.campaignArmies(pid, owned);   // grandes campagnes d'abord
    const mine = [...this.forces.values()].filter((f) => f.owner === pid && !this.isFleet(f) && !busy.has(f.id));
    const idleAt = (f) => f.at != null && f.mode === 'hold' && !f.route.length;
    // rôles : une armée de manœuvre (cherche et détruit l'ennemi), les autres assiègent et tiennent
    if (!wars.length) for (const f of mine) f.role = null;
    else if (!mine.some((f) => f.role === 'field')) {
      const c = mine.filter((f) => f.mode !== 'siege' && f.at != null).sort((a, b) => this.forcePower(b) - this.forcePower(a))[0];
      if (c && this.forcePower(c) > 4) c.role = 'field';
    }
    if (wars.length) {
      // concentration : forces au repos dans le même lieu fusionnent ; les garnisons en surplus renforcent
      for (const f of mine) {
        if (!this.forces.has(f.id) || !idleAt(f)) continue;
        for (const o of mine) if (o !== f && this.forces.has(o.id) && idleAt(o) && o.at === f.at && !!o.role === !!f.role) this.mergeForces(f.id, o.id);
        const s = this.sites[f.at];
        if (s.owner === pid) { const need = Math.max(1, Math.ceil((s.lv.def + s.wall) / 3)); const extra = this.garrisonUnits(s).filter((u) => u.cls !== 'ship').slice(need); for (const u of extra) this.addToForce(u.id, f.id); }
      }
      // secours : les places assiégées appellent l'armée la plus proche
      for (const s of owned) {
        if (!s.siege) continue;
        const besieger = [...this.forces.values()].filter((o) => o.at === s.index && o.mode === 'siege' && wars.includes(o.owner));
        const bp = besieger.reduce((a, o) => a + this.forcePower(o), 0);
        let best = null, bd = 1e9;
        for (const f of mine) { if (!this.forces.has(f.id) || !idleAt(f) || f.at === s.index) continue; const d = Math.hypot(this.sites[f.at].x - s.x, this.sites[f.at].y - s.y); if (d < 10 && d < bd && this.forcePower(f) >= bp * 0.7) { bd = d; best = f; } }
        if (best) this.aiOrder(best, s.index);
      }
    }
    // formation d'une force avec les garnisons excédentaires
    if (wars.length && mine.length < this.maxForces(pid, owned)) {
      for (const s of owned) {
        const need = Math.max(1, Math.ceil((s.lv.def + s.wall) / 3));
        const units = this.garrisonUnits(s).filter((u) => u.cls !== 'ship');
        if (units.length >= need + 1) {
          const take = units.slice(need).map((u) => u.id);
          const g = this.generalsOf(pid).find((x) => !x.force) || (this.generalsOf(pid).length < 4 && this.courtRoom(pid) > 0 ? this.newGeneral(pid) : null);
          this.createForce(pid, take, s.index, g ? g.id : null);
          break;
        }
      }
    }
    for (const f of mine) {
      if (f.at == null || f.mode === 'siege' || f.route.length) continue;
      const here = this.sites[f.at];
      const power = this.forcePower(f);
      if (wars.length && f.role === 'field') { this.aiField(f, pid, wars, owned); continue; }
      if (wars.length) {
        if (here.owner && wars.includes(here.owner) && f.mode !== 'siege') continue;
        const ownFrontier = this.enemyThreat(pid, f.at, wars);
        // cible : lieu ennemi le plus proche et plausible
        const cands = [];
        for (const s of this.sites) {
          if (!s.owner || !wars.includes(s.owner) || s.kind === 'pont') continue;
          const d = Math.hypot(s.x - here.x, s.y - here.y);
          if (d > 14) continue;
          const def = this.unitsPower(this.garrisonUnits(s)) * (1 + this.fortBonus(s));
          cands.push({ s, sc: this.weight(s) * 3 - d * 1.2 - def / Math.max(1, power) * 4 });
        }
        for (const ef of this.forces.values()) {
          if (!wars.includes(ef.owner) || ef.at == null || this.isFleet(ef)) continue;
          const es = this.sites[ef.at]; const d = Math.hypot(es.x - here.x, es.y - here.y);
          if (d > 14 || ef.at === f.at) continue;
          const ratio = power / Math.max(1, this.forcePower(ef));
          const home = es.owner === pid || this.friendly(pid, es.owner);
          const cf = this.confidence(f); if (ratio * cf > (home ? 0.7 : 0.9)) cands.push({ s: es, sc: 14 + (home ? 6 : 0) + ratio * 2 + (cf - 1) * 6 - d * 0.8 });
        }
        cands.sort((a, b) => b.sc - a.sc);
        if (power > 2 && f.morale >= 40 && !(f.provisions < 1.5 && here.owner === pid)) {
          let ok = false;
          for (const c of cands.slice(0, 4)) if (this.aiOrder(f, c.s.index)) { ok = true; break; }
          if (!ok && here.owner === pid && this.forceMen(f) < 600) this.garrisonForce(f.id);
        }
      } else if (here.owner !== pid) {
        const home = owned.reduce((a, s) => (!a || Math.hypot(s.x - here.x, s.y - here.y) < Math.hypot(a.x - here.x, a.y - here.y) ? s : a), null);
        if (home) this.aiOrder(f, home.index);
      } else if (f.units.length < 2 && this.garrisonUnits(here).length < this.garrisonCap(here)) this.garrisonForce(f.id);
    }
    // force réduite → rejoindre la garnison
    for (const f of mine) if (f.at != null && f.mode !== 'siege' && !f.route.length && this.sites[f.at].owner === pid && this.forceMen(f) < 250) this.garrisonForce(f.id);
  },
  /** Armée de manœuvre : traque les armées ennemies, couvre les sièges amis, attire l'ennemi au combat. */
  aiField(f, pid, wars, owned) {
    const here = this.sites[f.at]; const power = this.forcePower(f); const cf = this.confidence(f);
    if (f.morale < 35 || (f.provisions < 1.2 && here.owner !== pid && !this.friendly(pid, here.owner))) {
      const home = owned.reduce((a, s) => (!a || Math.hypot(s.x - here.x, s.y - here.y) < Math.hypot(a.x - here.x, a.y - here.y) ? s : a), null);
      if (home && home.index !== f.at) this.aiOrder(f, home.index);
      return;
    }
    let best = null, bs = -1e9;
    for (const ef of this.forces.values()) {
      if (!wars.includes(ef.owner) || ef.at == null || ef.at === f.at || this.isFleet(ef)) continue;
      const es = this.sites[ef.at]; const d = Math.hypot(es.x - here.x, es.y - here.y);
      if (d > 30) continue;
      const ratio = power / Math.max(1, this.forcePower(ef));
      if (ratio * cf < 0.85) continue;
      const sc = 10 + ratio * 2 - d * 0.5 + (es.owner === pid || this.friendly(pid, es.owner) ? 5 : 0) + (ef.mode === 'siege' ? 6 : 0);
      if (sc > bs) { bs = sc; best = es; }
    }
    if (best) { if (this.aiOrder(f, best.index)) return; }
    // couvrir un de nos sièges, sinon aller provoquer l'ennemi
    let cover = null, cd = 1e9;
    for (const o of this.forces.values()) {
      if (o.owner !== pid || o.mode !== 'siege' || o.at == null || o.at === f.at) continue;
      const s = this.sites[o.at]; const d = Math.hypot(s.x - here.x, s.y - here.y);
      if (d < cd) { cd = d; cover = s; }
    }
    if (cover && cd < 25) { this.aiOrder(f, cover.index); return; }
    if (here.owner && wars.includes(here.owner)) return; // reste en pays ennemi : l'ennemi doit réagir
    let tgt = null, td = 1e9;
    for (const s of this.sites) {
      if (!s.owner || !wars.includes(s.owner) || s.kind === 'pont') continue;
      const d = Math.hypot(s.x - here.x, s.y - here.y) - this.weight(s);
      if (d < td) { td = d; tgt = s; }
    }
    if (tgt) this.aiOrder(f, tgt.index);
  },
  aiOrder(f, to) {
    const r = this.route(f.at, to, f.owner, false);
    if (!r) return false;
    f.route = r.path; f.mode = 'move'; f.pillage = false;
    return true;
  },
  enemyThreat(pid, at, wars) { return false; },

  // ---------- alertes du joueur ----------
  buildAlerts() {
    const me = this.player; const p = this.polities[me];
    if (!p) return;
    const A = [];
    const add = (a) => A.push(a);
    if (p.net < 0) add({ id: 'gold', type: 'gold', prio: 3, text: `Trésor en déficit : ${Math.round(p.net)} or par mois`, view: 'royaume' });
    if (p.unpaid > 0) add({ id: 'pay', type: 'gold', prio: 1, text: `Soldes impayées depuis ${p.unpaid} mois`, view: 'royaume' });
    for (const x of this.courtOf(me)) if (x.loy < 30) add({ id: 'loy' + x.id, type: 'gov', prio: 2, person: x.id, text: `${x.name} perd patience (loyauté ${Math.round(x.loy)})` });
    for (const s of this.sites) {
      if (s.owner !== me || s.kind === 'pont') continue;
      if (s.siege) add({ id: 'siege' + s.index, type: 'siege', prio: 1, site: s.index, text: `${s.name} est assiégée` });
      else if (s.content < 25) add({ id: 'unrest' + s.index, type: 'unrest', prio: 2, site: s.index, text: `${s.name} : mécontentement (${Math.round(s.content)})` });
      if (s.foodNet < 0 && s.food < Math.abs(s.foodNet) * 3 && s.pop > 200) add({ id: 'food' + s.index, type: 'food', prio: 2, site: s.index, text: `${s.name} : famine proche` });
    }
    (this.demands || []).forEach((d, k) => add({ id: 'demand' + k, type: 'diplo', prio: 1, text: `${this.polityName(d.from)} ${d.type === 'chauth' ? 'exige le chauth' : 'veut percevoir vos impôts'} : répondez sous ${3 - (this.t - d.t)} mois`, view: 'diplo' }));
    for (const { enemy, c, p: pr } of this.pactCalls(me)) { const l = this.pactLeft(me, enemy, pr, c); if (l <= 6) add({ id: 'pact' + enemy, type: 'diplo', prio: l <= 2 ? 1 : 2, text: `${this.polityName(c.ally)} attend votre aide contre ${this.polityName(enemy)} (${l > 0 ? l + ' mois' : 'exclusion imminente'})`, view: 'diplo' }); }
    for (const f of this.forces.values()) {
      if (f.owner !== me) continue;
      if (f.provisions < 1 && f.mode !== 'hold') add({ id: 'prov' + f.id, type: 'supply', prio: 2, force: f.id, text: `${f.name} : vivres presque épuisés` });
    }
    const myPts = this.sites.filter((s) => s.owner === me && s.kind !== 'pont');
    for (const f of this.visibleForces()) {
      if (f.owner === me || !this.atWar(me, f.owner)) continue;
      const pos = this.forcePos(f);
      const near = myPts.find((s) => Math.hypot(s.x - pos[0], s.y - pos[1]) < 1.6);
      if (near) add({ id: 'enemy' + f.id, type: 'enemy', prio: 1, site: near.index, text: `${this.polityName(f.owner)} approche de ${near.name} (~${Math.round(this.forceMen(f) / 100) * 100} h)` });
    }
    const idle = this.sites.filter((s) => s.owner === me && s.kind !== 'pont' && s.queue.length === 0 && this.freeSlots(s) > 0 && s.tier <= 2);
    if (p.gold > 400 && idle.length) add({ id: 'idle', type: 'build', prio: 4, text: `${idle.length} lieux importants ont un emplacement libre`, view: 'chantiers' });
    A.sort((a, b) => a.prio - b.prio);
    this.alerts = A;
  },

  // ---------- fin de tour ----------
  async endTurn(ask) {
    if (this.over || this.busy) return null;
    this.busy = true;
    const notes = []; this.pendingNotes = notes;
    const before = Math.round(this.polities[this.player].gold);
    const sitesBefore = this.countOwned(this.player);
    this.spawnPool();
    for (const [pid, p] of Object.entries(this.polities)) if (p.alive && pid !== this.player) this.aiMonth(pid, notes);
    for (const [pid, p] of Object.entries(this.polities)) if (p.alive) this.governorsMonth(pid, notes);
    this.moveForces(notes);
    await this.resolveBattles(notes, ask);
    this.siegeMonth(notes);
    for (const f of [...this.forces.values()]) { if (!f.units.length) this.removeForce(f.id); else this.supplyMonth(f, notes); }
    this.economyPreview();
    this.monthEconomy(notes);
    this.metropoleMonth(notes);
    this.palaceMonth(notes);
    this.tradeMonth(notes); this.netMonth(notes);
    this.payMonth(notes);
    this.diploMonth(notes);
    // des troupes sans navire au large sont perdues
    for (const f of [...this.forces.values()]) if (f.at != null && this.sites[f.at].kind === 'mer' && !this.isFleet(f)) {
      if (f.owner === this.player) notes.push({ type: 'battle', text: `${f.name} a perdu ses navires et disparaît en mer` });
      for (const id of [...f.units]) this.removeUnit(id); this.removeForce(f.id);
    }
    this.t++;
    this.histEvents(notes);
    // états dérivés remis d'aplomb : sièges sans assiégeant, apparence des lieux
    { const S = new Set(); for (const f of this.forces.values()) if (f.mode === 'siege' && f.at != null) S.add(f.at); for (const s of this.sites) { if (s.siege && !S.has(s.index)) s.siege = null; s.building = displayBuilding(s); } }
    for (const [pid, p] of Object.entries(this.polities)) if (p.alive) { if (p.capital != null && this.sites[p.capital].owner !== pid) this.sackPalace(pid); this.capitalOf(pid); }   // capitale cédée ou révoltée
    for (const g of this.gen.values()) if (g.status === 'captive' && this.t - (g.captured || 0) > 12) { g.status = 'free'; g.captured = 0; }
    for (const u of [...this.units.values()]) if (u.force && !this.forces.has(u.force)) { u.force = null; if (u.site == null) this.removeUnit(u.id); }
    for (const [pid, p] of Object.entries(this.polities)) if (p.alive) this.capitalOf(pid);   // capitale cédée ou révoltée : la cour se replie
    this.checkEnd(notes);
    this.economyPreview(); this.refreshFog(); this.buildAlerts();
    // le joueur ne voit que les événements qui le concernent : lui, ses alliés, ses voisins
    { const me = this.player; const rel = new Set([me, ...this.allies(me), ...this.neighborsOf(me)]);
      for (let i = notes.length - 1; i >= 0; i--) { const n = notes[i]; if (n.p && !n.p.some((q) => rel.has(q))) notes.splice(i, 1); } }
    const d = this.date;
    this.summary = { turn: this.t, year: d.year, month: MONTHS[d.month], notes, gold: Math.round(this.polities[this.player].gold), delta: Math.round(this.polities[this.player].gold) - before, sites: this.countOwned(this.player) - sitesBefore };
    this.history.push({ t: this.t, pts: Math.round(this.points(this.player) / Math.max(1, this.totalPoints()) * 100) });
    this.busy = false;
    this.save();
    this.emit(true);
    return this.summary;
  },
  payMonth(notes) {
    for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.alive) continue;
      p.gold += p.net || 0;
      if (p.gold < 0) {
        p.gold = 0; p.unpaid++;
        for (const g of this.courtOf(pid)) if (g.k !== pid && p.unpaid >= 2) {
          this.vacate(g); g.owner = null; g.status = 'free';
          if (pid === this.player) notes.push({ type: 'gold', text: `${g.name} quitte votre service (solde impayée)` });
        }
        if (p.unpaid >= 3) {
          for (const f of [...this.forces.values()]) if (f.owner === pid && this.rand() < 0.35) {
            for (const id of [...f.units]) this.removeUnit(id);
            this.removeForce(f.id);
            if (pid === this.player) notes.push({ type: 'gold', text: `${f.name} s’est mutinée et dispersée` });
          }
        }
      } else p.unpaid = 0;
    }
  },
  checkEnd(notes) {
    const me = this.player;
    for (const [pid, p] of Object.entries(this.polities)) if (p.alive && pid !== me) this.checkAlive(pid, notes);
    const total = this.totalPoints();
    const pts = this.points(me);
    const pct = pts / total;
    const mine = this.countOwned(me);
    const rank = pct >= 0.4 ? 'Empereur' : pct >= 0.2 ? 'Grande puissance' : pct >= 0.08 ? 'Puissance régionale' : 'Royaume local';
    if (pct >= 0.4 && !this.endless) { this.over = { win: true, title: 'Maître de l’Orient', pct, rank, t: this.t }; return; }
    const hasCore = this.sites.some((s) => s.owner === me && s.tier <= 2 && s.kind !== 'pont');
    this.noCore = hasCore || !this.hadCore ? 0 : (this.noCore || 0) + 1;
    if (!mine || this.noCore >= 12) { this.over = { win: false, title: 'Défaite', pct, rank: 'Royaume effacé', t: this.t }; this.polities[me].alive = false; return; }
    if (this.t >= GAME_MONTHS_CONST && !this.endless) this.over = { win: pct >= 0.2, title: 'Fin du règne', pct, rank, t: this.t };
  },

  // ---------- sauvegarde ----------
  saveData() {
    const SF = ['owner', 'lv', 'wall', 'pop', 'content', 'food', 'reserve', 'vets', 'tech', 'techPts', 'queue', 'garrison', 'conquered', 'comptoir', 'siege', 'building', 'pillaged', 'monument', 'fort', 'slots', 'colony', 'scorch', 'course'];
    return {
      v: 2, era: this.era, player: this.player, seed: this.seed, t: this.t, nextId: this.nextId, noCore: this.noCore || 0, endless: !!this.endless, hadCore: this.hadCore, evDone: [...(this.evDone || [])], knownReg: [...(this.knownReg || [])],
      sites: this.sites.map((s) => { const o = {}; for (const k of SF) o[k] = s[k]; return o; }),
      demands: this.demands || [], polities: this.polities, units: [...this.units.values()], forces: [...this.forces.values()],
      gen: [...this.gen.values()], pairs: [...this.pairs.values()],
      vis: this.vis ? [...this.vis] : null, known: this.known, history: this.history, reports: this.reports.slice(0, 10), chron: this.chron || [], nets: this.nets, netHold: this.netHold, netInv: this.netInv, quarts: this.quarts, over: this.over, embV: this.embV || 0, straitHold: this.straitHold || {},
    };
  },
  save() { try { if (typeof localStorage !== 'undefined') localStorage.setItem('inde2_save', JSON.stringify(this.saveData())); } catch (e) { /* plein */ } },
  loadData(d) {
    if ((d.v || 1) < 2 && d.sites.length === 1505) d = migrate1(d);
    this.start(d.era, d.player, d.seed);
    d.sites.forEach((o, i) => Object.assign(this.sites[i], o)); this._ov++; this._lc = null;
    this.demands = d.demands || []; this.polities = d.polities; this.nextId = d.nextId; this.noCore = d.noCore; this.endless = !!d.endless; this.hadCore = d.hadCore; this.t = d.t; this.evDone = new Set(d.evDone || []); this.knownReg = new Set(d.knownReg || []); this.fogVer = (this.fogVer || 0) + 1;
    this.units = new Map(d.units.map((u) => [u.id, u])); this.forces = new Map(d.forces.map((f) => [f.id, f]));
    this.loadPeople(d);
    this._lc = null; this._pw = null;
    this.pairs = new Map(d.pairs.map((p) => [p.a < p.b ? `${p.a}|${p.b}` : `${p.b}|${p.a}`, p]));
    this.vis = Uint8Array.from(d.vis); this.known = d.known; this.history = d.history; this.reports = d.reports; this.chron = d.chron || []; if (d.nets) { this.nets = d.nets; this.netHold = d.netHold || {}; this.netInv = d.netInv || []; this.quarts = d.quarts || {}; } this._np = null; this.over = d.over;
    this.rng = ((s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(d.seed * 31 + d.t);
    for (const s of this.sites) s.building = displayBuilding(s);
    for (const p of Object.values(this.polities)) delete p.convoys; for (const p of this.pairs.values()) delete p.trade; this.straitHold = d.straitHold || {};
    this.refreshNat(); if (d.embV) this.embV = d.embV; else this.initEmbassies();   // sauvegarde d'avant les ambassades
    this.recompute(); this.emit(true);
  },
};

/** Sauvegardes d'avant la fusion des villes en double (1505 lieux) : les numéros de lieux sont recalés. */
function migrate1(d) {
  const M = { 216: 388, 390: 246, 443: 612 }, map = []; let k = 0;
  for (let i = 0; i < 1505; i++) map[i] = i in M ? -1 : k++;
  for (const i in M) map[i] = map[M[i]];
  const old = d.sites, m = (i) => (i == null ? i : map[i]);
  d = { ...d, v: 2, sites: old.filter((s, i) => !(i in M)).map((s) => ({ ...s, garrison: [...(s.garrison || [])] })) };
  const units = new Map(d.units.map((u) => [u.id, u]));
  for (const i in M) for (const id of old[i].garrison || []) { const to = d.sites[map[i]], u = units.get(id); if (!u) continue; if (old[i].owner === to.owner) to.garrison.push(id); else units.delete(id); }
  d.units = [...units.values()].map((u) => ({ ...u, origin: m(u.origin), site: m(u.site) }));
  d.forces = d.forces.map((f) => { const g = { ...f, at: m(f.at), route: [], edge: null, mode: f.mode === 'move' ? 'hold' : f.mode }; if (f.at == null) g.at = m(f.edge ? f.edge.from : 0); return g; });
  const arr = (a) => (a ? Object.assign([], Object.fromEntries(Object.entries(a).filter(([i, v]) => v != null && !(i in M)).map(([i, v]) => [map[i], v]))) : a);
  d.vis = d.vis ? d.vis.filter((v, i) => !(i in M)) : d.vis;
  d.known = Array.isArray(d.known) ? arr(d.known) : Object.fromEntries(Object.entries(d.known || {}).filter(([i]) => !(i in M)).map(([i, v]) => [map[i], v]));
  d.reports = (d.reports || []).map((r) => ({ ...r, site: m(r.site) }));
  for (const p of Object.values(d.polities)) for (const c of Object.values(p.gov || {})) c.locks = (c.locks || []).map(m);
  return d;
}
