import { Heap } from './campaign.js';
import { displayBuilding, DEF_BONUS, WALL_BONUS } from '../data/slots.js';
import { POLITIES } from '../data/polities.js';
import { CLASSES, BEATS, TECH_ART_MIN } from '../data/troops.js';
import { weatherOfSite, edgeClosed } from '../climat.js';
import { clamp, KM, isMonsoon, isHarvest, MONTHS } from './util.js';

const BEATEN_BY = { cav: 'inf', art: 'cav', inf: 'art' };
const COUNTER = { att: 'def', def: 'man', man: 'att' };
const ROUGH = (s) => (s.lat > 31.2 && s.lon > 72) || s.lat > 34 || s.culture === 'tr';

export const war = {
  // ---------- armées de départ ----------
  initArmies() { for (const pid of Object.keys(this.polities)) this.initArmiesFor(pid); },
  initArmiesFor(pid) {
    {
      const owned = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont');
      if (!owned.length) return;
      for (const s of owned) if ((s.tier <= 2 || s.lv.def >= 2) && (s.lv.urb >= 1 || s.lv.def >= 1)) this.makeUnit(pid, 'inf', s, { vet: 0 });
      const ranked = [...owned].sort((a, b) => this.weight(b) * 10 + b.lv.urb + b.lv.def - (this.weight(a) * 10 + a.lv.urb + a.lv.def));
      const pts = this.points(pid, true);
      const S = clamp(Math.round(Math.sqrt(pts) / 1.1), 3, 14);
      const armies = pts > 120 ? 2 : 1;
      for (let k = 0; k < armies; k++) {
        const s = ranked[k * 3] || ranked[0];
        const ids = [];
        for (let i = 0; i < Math.ceil(S * 0.5); i++) ids.push(this.makeUnit(pid, 'inf', s).id);
        for (let i = 0; i < Math.ceil(S * 0.3); i++) ids.push(this.makeUnit(pid, 'cav', s).id);
        if (s.tech >= TECH_ART_MIN) for (let i = 0; i < Math.ceil(S * 0.15); i++) ids.push(this.makeUnit(pid, 'art', s).id);
        if (this.recruitReq(s.index, 'spe', pid, true) !== 'Bâtiment de la spécialité requis' && POLITIES[pid].culture !== 'eu') ids.push(this.makeUnit(pid, 'spe', s).id);
        const gens = this.generalsOf(pid).filter((g) => !g.force);
        const gen = gens[0] || this.newGeneral(pid);
        this.createForce(pid, ids, s.index, gen.id);
      }
      const port = ranked.find((s) => s.lv.port >= 1 && s.coastal) || (POLITIES[pid].culture === 'eu' ? ranked.find((s) => s.coastal) : null);
      if (port) {
        const n = POLITIES[pid].culture === 'eu' ? 3 : 1;
        const ids = []; for (let i = 0; i < n; i++) ids.push(this.makeUnit(pid, 'ship', port).id);
        this.createForce(pid, ids, port.index, null);
      }
    }
  },

  // ---------- forces ----------
  createForce(owner, uids, siteIdx, gid) {
    const id = this.newId('f');
    const f = { id, owner, units: [...uids], general: gid || null, at: siteIdx, route: [], edge: null, provisions: 3, morale: 70, away: 0, stance: 'ask', mode: 'hold', siegeMode: 'auto', pillage: false, name: '' };
    for (const uid of uids) {
      const u = this.units.get(uid);
      if (u.site != null) { const s = this.sites[u.site]; s.garrison = s.garrison.filter((x) => x !== uid); u.site = null; }
      u.force = id;
    }
    if (gid) { const g = this.gen.get(gid); g.force = id; }
    f.name = `Armée de ${this.sites[siteIdx].name}`;
    this.forces.set(id, f);
    return f;
  },
  removeForce(fid) {
    const f = this.forces.get(fid);
    if (!f) return;
    if (f.general) { const g = this.gen.get(f.general); if (g) g.force = null; }
    this.forces.delete(fid);
  },
  forceUnits(f) { return f.units.map((id) => this.units.get(id)).filter(Boolean); },
  forceMen(f) { return this.forceUnits(f).reduce((a, u) => a + u.men, 0); },
  isFleet(f) { return this.forceUnits(f).some((u) => u.cls === 'ship'); },
  forceSite(f) {
    if (f.at != null) return this.sites[f.at];
    return this.sites[f.edge.done < f.edge.km / 2 ? f.edge.from : f.edge.to];
  },
  forceSpeed(f) {
    const us = this.forceUnits(f);
    const fleet = us.some((u) => u.cls === 'ship');
    let v = Math.min(...us.filter((u) => (fleet ? u.cls === 'ship' : true)).map((u) => CLASSES[u.cls].speed));
    const g = f.general ? this.gen.get(f.general) : null;
    v *= 1 + 0.05 * (g ? g.march : 0);
    { const ws = weatherOfSite(this.forceSite(f), this.month); v *= fleet ? ws.sea : ws.speed; } // météo de la région : neige, boue, pluies, crues, chaleur, tempêtes
    if (fleet) v *= 1 + 0.1 * this.palaceLv(f.owner, 'cartes');
    if (!g) v *= 0.85;
    return v;
  },
  generalOf(f) { return f.general ? this.gen.get(f.general) : null; },
  /** Confiance d'une force : tempérament du général (stable) + élan des victoires récentes. 0,6 prudent … 1,4 audacieux. */
  confidence(f) {
    const g = f ? this.generalOf(f) : null;
    if (!g) return 1;
    if (g.bold == null) { let h = 0; for (const ch of g.id) h = (h * 31 + ch.charCodeAt(0)) % 997; g.bold = 0.75 + (h % 51) / 100; }
    return clamp(g.bold + (g.conf || 0), 0.6, 1.5);
  },
  addToForce(uid, fid) {
    const u = this.units.get(uid); const f = this.forces.get(fid);
    if (!u || !f || u.site == null || f.at !== u.site || u.owner !== f.owner) return false;
    const s = this.sites[u.site]; s.garrison = s.garrison.filter((x) => x !== uid);
    u.site = null; u.force = fid; f.units.push(uid);
    this.emit(false); return true;
  },
  splitForce(fid, uids) {
    const f = this.forces.get(fid);
    if (!f || f.at == null || !uids.length || uids.length >= f.units.length) return null;
    f.units = f.units.filter((x) => !uids.includes(x));
    if (this.sites[f.at].kind === 'mer') { const nav = (l) => l.some((id) => this.units.get(id)?.cls === 'ship'); if (!nav(uids) || !nav(f.units)) return null; }   // au large, pas de troupes sans navire
    const nf = { ...f, id: this.newId('f'), units: [...uids], general: null, route: [], edge: null, mode: 'hold' };
    nf.name = `Détachement de ${this.sites[nf.at].name}`;
    for (const uid of uids) this.units.get(uid).force = nf.id;
    this.forces.set(nf.id, nf); this.emit(false);
    return nf;
  },
  /** Débarque les troupes terrestres d'une flotte dans le même lieu. */
  disembark(fid) {
    const f = this.forces.get(fid);
    if (!f || f.at == null) return null;
    const land = this.forceUnits(f).filter((u) => u.cls !== 'ship').map((u) => u.id);
    if (!land.length || land.length === f.units.length) return null;
    return this.splitForce(fid, land);
  },
  /** Embarque une force terrestre sur une flotte amie présente dans le même port. */
  embark(landFid, fleetFid) {
    const L = this.forces.get(landFid); const F = this.forces.get(fleetFid);
    if (!L || !F || L.at == null || L.at !== F.at || L.owner !== F.owner || this.isFleet(L) || !this.isFleet(F)) return false;
    for (const uid of L.units) { this.units.get(uid).force = F.id; F.units.push(uid); }
    if (L.general && !F.general) { F.general = L.general; this.gen.get(L.general).force = F.id; L.general = null; }
    L.units = []; this.removeForce(L.id); this.emit(false); return true;
  },
  mergeForces(a, b) {
    const fa = this.forces.get(a); const fb = this.forces.get(b);
    if (!fa || !fb || fa.at == null || fa.at !== fb.at || fa.owner !== fb.owner) return false;
    for (const uid of fb.units) { const u = this.units.get(uid); if (!u) continue; u.force = a; fa.units.push(uid); }
    fb.units = []; this.removeForce(b); this.emit(false); return true;
  },
  garrisonForce(fid) {
    const f = this.forces.get(fid);
    if (!f || f.at == null) return false;
    const s = this.sites[f.at];
    if (s.owner !== f.owner) return false;
    for (const uid of [...f.units]) {
      const u = this.units.get(uid);
      if (this.garrisonUnits(s).length >= this.garrisonCap(s)) break;
      u.force = null; u.site = s.index; s.garrison.push(uid);
      f.units = f.units.filter((x) => x !== uid);
    }
    if (!f.units.length) this.removeForce(fid);
    this.emit(false); return true;
  },
  assignGeneral(fid, gid) {
    const f = this.forces.get(fid); const g = this.gen.get(gid);
    if (!f || !g || g.owner !== f.owner || (g.force && g.force !== fid) || f.at == null) return false;
    if (f.general) this.gen.get(f.general).force = null;
    f.general = gid; g.force = fid; this.emit(false); return true;
  },

  // ---------- puissance ----------
  unitPower(u) {
    let p = (u.men / 100) * CLASSES[u.cls].k * (1 + 0.03 * u.tech) * (1 + 0.1 * u.vet);
    if (u.cls === 'inf') p *= 1 + this.nv(u.owner, 'infPower') / 100;
    if (u.cult === 'eu') p *= 1.1; // discipline, feu roulant et artillerie des Européens
    return p;
  },
  forcePower(f) { return this.forceUnits(f).reduce((a, u) => a + this.unitPower(u), 0); },
  unitsPower(us) { return us.reduce((a, u) => a + this.unitPower(u), 0); },

  // ---------- itinéraires ----------
  edgeKm(from, to, e) { const a = this.sites[from]; const b = this.sites[to]; return e.kind === 'sea' ? e.km : e.km * (ROUGH(a) || ROUGH(b) ? 1.5 : 1); },
  /** Plus court chemin (en km) : { path, km } ou null. */
  // ---------- réseau maritime : cabotage ouvert à tous, grandes traversées réservées aux grandes puissances ----------
  coastIdx() { return this._coast || (this._coast = this.sites.filter((s) => s.coastal && s.kind !== 'pont' && s.kind !== 'mer').map((s) => s.index)); },
  /** Peut-on franchir les liaisons « ocean » (haute mer) ? Européens, ou grande puissance (110 points ou plus) ayant au moins trois lieux côtiers. */
  oceanCapable(pid) {
    if (!pid) return true;
    if (this._ocT !== this.t) { this._ocT = this.t; this._oc = new Map(); }
    if (this._oc.has(pid)) return this._oc.get(pid);
    const P = POLITIES;
    let ok = !!P[pid] && (P[pid].culture === 'eu' || this.palaceLv(pid, 'cartes') >= 3);
    if (!ok && P[pid]) { let coast = 0; for (const s of this.sites) if (s.owner === pid && s.coastal && s.kind !== 'pont') coast++; ok = coast >= 3 && this.points(pid, true) >= 110; }
    this._oc.set(pid, ok);
    return ok;
  },
  seaNet() {
    if (this._sn) return this._sn;
    const n = this.sites.length, adj = Array.from({ length: n }, () => []);
    for (const r of this.roads) if (r.kind === 'sea' || r.kind === 'ocean') { adj[r.a].push({ to: r.b, ocean: r.kind === 'ocean', km: r.km }); adj[r.b].push({ to: r.a, ocean: r.kind === 'ocean', km: r.km }); }
    // cabotage : deux ports distants de moins de ~450 km sont reliés le long de la côte, même sans liaison dessinée
    const co = this.coastIdx(), has = adj.map((l) => new Set(l.map((e) => e.to)));
    for (let a = 0; a < co.length; a++) for (let b = a + 1; b < co.length; b++) {
      const i = co[a], j = co[b];
      if (has[i].has(j)) continue;
      const d = Math.hypot(this.sites[i].x - this.sites[j].x, this.sites[i].y - this.sites[j].y);
      if (d <= 4) { const km = d * KM * 1.25; adj[i].push({ to: j, ocean: false, km }); adj[j].push({ to: i, ocean: false, km }); has[i].add(j); has[j].add(i); }
    }
    return (this._sn = adj);
  },
  /** Distances maritimes (km) depuis un port, selon que la haute mer est permise ou non. */
  seaDist(src, cap) {
    const key = src * 2 + (cap ? 1 : 0);
    const c = this._sd || (this._sd = new Map());
    if (c.has(key)) return c.get(key);
    const adj = this.seaNet(), n = this.sites.length, dist = new Float64Array(n).fill(Infinity), done = new Uint8Array(n);
    dist[src] = 0;
    for (;;) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = 1;
      for (const e of adj[u]) { if (e.ocean && !cap) continue; const d = dist[u] + e.km; if (d < dist[e.to]) dist[e.to] = d; }
    }
    c.set(key, dist);
    return dist;
  },
  seaKm(a, b, pol) { return this.seaDist(a, this.oceanCapable(pol))[b]; },
  seaEdges(u, pol) {
    if (!this.sites[u].coastal) return [];
    const d = this.seaDist(u, this.oceanCapable(pol));
    return this.coastIdx().filter((v) => v !== u && d[v] < Infinity).map((v) => ({ to: v, kind: 'sea', km: d[v] }));
  },
  route(from, to, polity, sea = false, allow = null) {
    const n = this.sites.length;
    const dist = new Array(n).fill(Infinity); const prev = new Array(n).fill(-1); const H = new Heap();
    dist[from] = 0; H.push(0, from);
    while (H.size) {
      const [du, u] = H.pop();
      if (du > dist[u]) continue;
      if (u === to) break;
      for (const e of sea ? this.seaEdges(u, polity) : this.adj[u]) {
        if (sea ? e.kind !== 'sea' : e.kind !== 'land') continue;
        if (!sea && edgeClosed(this.sites[u], this.sites[e.to], this.month)) continue; // col fermé par la neige
        const t = this.sites[e.to];
        if (!this.canEnter(polity, t.owner) && t.owner !== allow) continue;
        const d = dist[u] + this.edgeKm(u, e.to, e);
        if (d < dist[e.to]) { dist[e.to] = d; prev[e.to] = u; H.push(d, e.to); }
      }
    }
    if (dist[to] === Infinity) return null;
    const path = []; for (let v = to; v !== from; v = prev[v]) path.unshift(v);
    return { path, km: dist[to] };
  },
  orderMove(fid, to) {
    const f = this.forces.get(fid);
    if (!f || f.at == null) return null;
    const r = this.route(f.at, to, f.owner, this.isFleet(f));
    if (!r) return null;
    f.route = r.path; f.mode = 'move';
    f.eta = Math.ceil(r.km / this.forceSpeed(f));
    this.emit(false);
    return r;
  },
  stopForce(fid) { const f = this.forces.get(fid); if (f) { f.route = []; if (f.at != null) f.mode = 'hold'; this.emit(false); } },

  // ---------- mouvement mensuel ----------
  moveForces(notes) {
    for (const f of this.forces.values()) {
      f.arrived = false;
      if (f.mode === 'siege') continue;
      if (!f.route.length && !f.edge) continue;
      let budget = this.forceSpeed(f);
      const sea = this.isFleet(f);
      while (budget > 1e-6 && (f.route.length || f.edge)) {
        if (!f.edge) {
          const next = f.route[0];
          const e = sea ? { to: next, kind: 'sea', km: this.seaKm(f.at, next, f.owner) } : this.adj[f.at].find((x) => x.to === next && x.kind === 'land');
          if (e && !sea && edgeClosed(this.sites[f.at], this.sites[next], this.month)) {
            if (f.owner === this.player) notes.push({ type: 'move', text: `${f.name} : col fermé par la neige vers ${this.sites[next].name}` });
            break; // on attend la belle saison au pied du col
          }
          if (!e || !this.canEnter(f.owner, this.sites[next].owner)) {
            if (f.owner === this.player) notes.push({ type: 'move', text: `${f.name} : route fermée vers ${this.sites[next].name}` });
            f.route = []; f.mode = 'hold'; break;
          }
          const km = this.edgeKm(f.at, next, e);
          if (!Number.isFinite(km)) { f.route = []; f.mode = 'hold'; break; }   // plus de passage par mer
          f.edge = { from: f.at, to: next, km, done: 0 };
          f.at = null;
        }
        const step = Math.min(budget, f.edge.km - f.edge.done);
        if (sea) this.lanes.set(`${Math.min(f.edge.from, f.edge.to)}|${Math.max(f.edge.from, f.edge.to)}`, { a: f.edge.from, b: f.edge.to, t: this.t, owner: f.owner });
        f.edge.done += step; budget -= step;
        if (f.edge.done >= f.edge.km - 1e-6) {
          const to = f.edge.to;
          f.at = to; f.edge = null; f.route.shift(); f.arrived = true;
          if (this.arrive(f, this.sites[to], notes)) break;
        }
      }
      if (!f.route.length && !f.edge && f.mode === 'move') f.mode = 'hold';
    }
  },
  /** Retourne vrai si la marche s'arrête (siège ou combat). */
  arrive(f, site, notes) {
    if (site.owner && this.atWar(f.owner, site.owner)) {
      const hostileForce = [...this.forces.values()].some((o) => o !== f && o.at === site.index && this.atWar(f.owner, o.owner));
      if (hostileForce) { f.route = []; f.mode = 'hold'; return true; }
      const defended = this.garrisonUnits(site).length > 0 || site.lv.def > 0 || site.wall > 0;
      if (!defended && site.pop < 150) { this.capture(f, site, notes, false); f.route = []; f.mode = 'hold'; return true; }
      if (f.role === 'field') { f.route = []; f.mode = 'hold'; return true; }
      f.route = []; f.mode = 'siege';
      if (!site.siege) site.siege = { breach: 0, months: 0, starve: 0 };
      if (f.owner === this.player || site.owner === this.player) notes.push({ type: 'siege', site: site.index, text: `Siège de ${site.name} par ${this.polityName(f.owner)}` });
      return true;
    }
    return false;
  },

  // ---------- ravitaillement, moral ----------
  foodNeed(f) {
    let need = 0;
    for (const u of this.forceUnits(f)) need += (u.men / 100) * 0.5 * (u.cls === 'cav' || u.cls === 'art' ? 2 : 1);
    return need * (1 + this.nv(f.owner, 'provisions') / 100);
  },
  supplyMonth(f, notes) {
    const us = this.forceUnits(f);
    if (!us.length) return;
    const site = this.forceSite(f);
    const need = this.foodNeed(f);
    const friendly = site.owner && this.friendly(f.owner, site.owner) && !(f.mode === 'siege');
    const fleet = this.isFleet(f);
    const g = this.generalOf(f);
    let got = 0;
    if (fleet && f.at != null && friendly && site.lv.port > 0) { got = need; f.provisions = 3; }
    else if (friendly && !fleet) got = need; // dépôts et réquisitions en territoire ami (coût inclus dans l'entretien)
    else if (friendly) got = need * 0.6;
    else if (!fleet) {
      const mult = isMonsoon(this.month) ? 0.5 : isHarvest(this.month) ? 1.5 : 1;
      const avail = this.isScorched(site) ? 0 : Math.max(0, site.food) * mult * (1 + 0.04 * (g ? g.march : 0));
      got = Math.min(avail, need); site.food -= got / mult;
      if (got > 0 && site.owner !== f.owner) site.content = Math.max(0, site.content - 2);
    }
    // convois depuis le grenier national : efficacité décroissante avec la distance au dernier lieu ami
    if (got < need && !friendly && (!fleet || f.at != null)) {   // les flottes aussi, quand elles assiègent un port
      const pol0 = this.polities[f.owner];
      if (pol0 && pol0.granary > 0) {
        let km = 1e9; for (const s of this.sites) if (s.owner === f.owner && s.kind !== 'pont') km = Math.min(km, Math.hypot(s.x - site.x, s.y - site.y) * 111);
        const eff = clamp(1 - km / 1500, 0.25, 0.9);
        const take = Math.min(need - got, pol0.granary * eff);
        pol0.granary -= take / eff; got += take;
      }
    }
    const short = need > 0 ? 1 - got / need : 0;
    let starving = false;
    if (short > 0.1) {
      f.provisions = Math.max(0, f.provisions - short);
      if (f.provisions <= 0) starving = true;
    } else if (friendly) f.provisions = Math.min(3, f.provisions + 3);
    else f.provisions = Math.min(3, f.provisions + 0.3);
    if (starving) {
      for (const u of us) u.men = Math.max(10, Math.round(u.men * 0.92));
      if (f.owner === this.player) notes.push({ type: 'supply', force: f.id, text: `${f.name} manque de vivres` });
      if (!friendly && f.mode !== 'siege' && !f.route.length && !f.edge) this.retreat(f);
    }
    // renforts : les unités blessées se remplissent depuis la réserve du lieu ami
    if (friendly && f.at != null && site.owner) {
      for (const u of us) {
        if (u.men >= u.max || site.reserve < 20) continue;
        const add = Math.min(u.max - u.men, Math.round(u.max * 0.12), site.reserve);
        u.men += add; site.reserve -= add; site.pop = Math.max(0, site.pop - add);
      }
    }
    // maladie en mousson pour les Européens hors des grandes villes
    if (isMonsoon(this.month) && !(friendly && site.lv.urb >= 3)) {
      for (const u of us) if (u.cult === 'eu') u.men = Math.max(10, Math.round(u.men * (1 - 0.015 * (1 - u.tech / 80))));
    }
    // moral
    const pol = this.polities[f.owner];
    let m = f.morale;
    if (!starving && short <= 0.1) m += clamp((55 + (g ? g.cha : 2) * 3 - m) * 0.15, -3, 3);
    if (f.at != null && friendly && !f.route.length && f.mode !== 'siege') m += 10;
    if (pol.unpaid > 0) m -= 10;
    if (starving) m -= 10;
    if (!friendly) f.away++; else f.away = 0;
    if (f.away > 6) m -= Math.min(3, f.away - 6);
    f.morale = clamp(Math.round(m), 0, 100);
    if (f.morale <= 0) {
      if (f.owner === this.player) notes.push({ type: 'supply', text: `${f.name} s’est dispersée faute de moral` });
      for (const id of [...f.units]) this.removeUnit(id);
      this.removeForce(f.id);
    }
  },

  // ---------- batailles ----------
  rival(a, b) { return a !== b && this.atWar(a, b); },
  /** Rencontres : mêmes lieux, ou croisement sur une route. */
  findBattles() {
    const list = [];
    const fs = [...this.forces.values()];
    const bySite = new Map();
    for (const f of fs) if (f.at != null) { const a = bySite.get(f.at) || []; a.push(f); bySite.set(f.at, a); }
    for (const [at, arr] of bySite) {
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
        if (this.atWar(arr[i].owner, arr[j].owner)) {
          const [a, d] = arr[i].arrived && !arr[j].arrived ? [arr[i], arr[j]] : arr[j].arrived && !arr[i].arrived ? [arr[j], arr[i]] : [arr[i], arr[j]];
          list.push({ att: a, def: d, site: this.sites[at], edge: null });
        }
      }
    }
    for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
      const a = fs[i], b = fs[j];
      if (!a.edge || !b.edge || !this.atWar(a.owner, b.owner)) continue;
      const same = a.edge.from === b.edge.to && a.edge.to === b.edge.from;
      if (!same) continue;
      if (a.edge.done + b.edge.done >= a.edge.km - 1e-6) list.push({ att: a, def: b, site: null, edge: a.edge });
    }
    return list;
  },
  chooseStance(f, enemyStance, force) {
    const g = this.generalOf(f);
    const tact = g ? g.tact : 2;
    if (f.stance && f.stance !== 'ask' && f.stance !== 'auto') return f.stance;
    const us = this.forceUnits(f);
    const tot = this.unitsPower(us) || 1;
    const share = (c) => this.unitsPower(us.filter((u) => u.cls === c)) / tot;
    let pick = share('cav') > 0.3 ? 'man' : share('art') > 0.3 ? 'def' : 'att';
    const r = this.rand();
    if (r < 0.25) pick = ['att', 'def', 'man'][Math.floor(this.rand() * 3)];
    if (enemyStance && this.rand() < 0.1 + 0.05 * tact) pick = COUNTER[enemyStance];
    return pick;
  },
  sidePower(us, enemyUs, stance, estance, ctx, defending) {
    const tot = this.unitsPower(enemyUs) || 1;
    const eshare = (c) => this.unitsPower(enemyUs.filter((u) => u.cls === c)) / tot;
    let P = 0;
    for (const u of us) {
      let p = this.unitPower(u);
      const c = u.cls;
      if (BEATS[c]) p *= 1 + 0.3 * eshare(BEATS[c]);
      if (BEATEN_BY[c]) p *= 1 - 0.3 * eshare(BEATEN_BY[c]);
      if (c === 'art' && isMonsoon(this.month)) p *= 0.8;
      if (c === 'art' && defending) p *= 1.25;
      P += p;
    }
    if (stance === 'att' && estance === 'man' || stance === 'def' && estance === 'att' || stance === 'man' && estance === 'def') P *= 1.25;
    else if (estance === 'att' && stance === 'man' || estance === 'def' && stance === 'att' || estance === 'man' && stance === 'def') P *= 0.8;
    return P;
  },
  /** Résout un combat entre deux groupes d'unités. Retourne le rapport. */
  fight(attF, defF, ctx = {}) {
    const attUs = attF ? this.forceUnits(attF) : ctx.attUnits;
    const defUs = [...(defF ? this.forceUnits(defF) : []), ...(ctx.garrison || [])];
    const sa = this.chooseStance(attF || { stance: 'auto', units: [] }, null);
    const sd = this.chooseStance(defF || { stance: 'auto', units: [] }, sa);
    const ga = attF ? this.generalOf(attF) : null; const gd = defF ? this.generalOf(defF) : null;
    const site = ctx.site;
    const attOwner = attF ? attF.owner : (ctx.attOwner || null);
    let defBonus = 1;
    if (site && !ctx.sortie) {
      // les murs ne protègent que la garnison : une armée campée dehors n'en profite pas ; les brèches les affaiblissent
      const gp = this.unitsPower(ctx.garrison || []), dp = defF ? this.forcePower(defF) : 0;
      defBonus += this.fortBonus(site) * (gp + dp > 0 ? gp / (gp + dp) : 1);
      if (ROUGH(site)) defBonus += 0.2;
      if (site.kind === 'pont') defBonus += 0.3;
    } else if (ctx.rough) defBonus += 0.15;
    const mA = attF ? 0.7 + 0.5 * attF.morale / 100 : 1; const mD = defF ? 0.7 + 0.5 * defF.morale / 100 : 1;
    let PA = this.sidePower(attUs, defUs, sa, sd, ctx, false) * (ctx.sortie ? 0.6 : 1) * (1 + 0.04 * (ga ? ga.tact : 0)) * mA * (0.9 + 0.2 * this.rand());
    let PD = this.sidePower(defUs, attUs, sd, sa, ctx, true) * (1 + 0.04 * (gd ? gd.tact : 0)) * mD * defBonus * (0.9 + 0.2 * this.rand());
    const attWins = PA > PD;
    const Pw = Math.max(PA, PD), Pl = Math.min(PA, PD) || 1;
    const r = Pw / Math.max(1, Pl);
    if (attF && defF) { const pp = this.pair(attF.owner, defF.owner); pp.act = this.t; }
    const winUs = attWins ? attUs : defUs, loseUs = attWins ? defUs : attUs;
    const winStance = attWins ? sa : sd;
    let Ll = clamp(0.12 + 0.18 * (1 - 1 / r), 0.12, 0.32) * (0.85 + 0.3 * this.rand());
    let Lw = clamp((0.05 / Math.pow(r, 0.8)) * (0.85 + 0.3 * this.rand()) * (winStance === 'att' ? 1.3 : 1), 0.015, 0.12);
    const cavShare = this.unitsPower(winUs.filter((u) => u.cls === 'cav')) / (this.unitsPower(winUs) || 1);
    if (cavShare > 0.2 && winStance !== 'def') Ll = Math.min(0.4, Ll * 1.3);
    const strength = (us) => { let m = 0, x = 0; for (const u of us) { m += u.men; x += u.max; } return x ? m / x : 0; };
    const casW = this.applyLosses(winUs, Lw);
    const casL = this.applyLosses(loseUs, Ll);
    const winF = attWins ? attF : defF, loseF = attWins ? defF : attF;
    const winG = winF ? this.generalOf(winF) : null, loseG = loseF ? this.generalOf(loseF) : null;
    if (winF) winF.morale = clamp(winF.morale + 15, 0, 100);
    if (loseF) loseF.morale = clamp(loseF.morale - 25, 0, 100);
    if (winG) { this.gainXp(winG, 5 + 15 * Math.min(1.5, Pl / Pw)); winG.conf = clamp((winG.conf || 0) + 0.08, -0.3, 0.3); }
    if (loseG) loseG.conf = clamp((loseG.conf || 0) - 0.12, -0.3, 0.3);
    if (loseG) {
      this.gainXp(loseG, 3);
      if (Ll > 0.26) {
        const x = this.rand();
        if (x < 0.1) { loseG.status = 'dead'; loseG.owner = null; loseF.general = null; loseG.force = null; }
        else if (x < 0.25 && winF) { loseG.status = 'captive'; loseG.owner = null; loseG.captured = this.t; loseF.general = null; loseG.force = null; }
      }
    }
    // artillerie prise
    if (winF && this.forces.has(winF.id)) for (const u of loseUs.filter((x) => x.cls === 'art' && x.men > 0)) {
      if (this.rand() < 0.5) { u.owner = winF.owner; u.lentBy = null; if (u.force) { const lf = this.forces.get(u.force); if (lf) lf.units = lf.units.filter((x) => x !== u.id); } u.force = winF.id; if (u.site != null) { const s = this.sites[u.site]; s.garrison = s.garrison.filter((x) => x !== u.id); u.site = null; } winF.units.push(u.id); }
    }
    { const wo = attWins ? attOwner : (defF ? defF.owner : (site ? site.owner : null)); const lo = attWins ? (defF ? defF.owner : (site ? site.owner : null)) : attOwner; if (wo && lo) {
      const broken = loseF && (strength(loseUs) < 0.45 || !loseUs.some((u) => u.men > 0));
      this.addScore(wo, lo, 3 + Math.round(16 * Ll) + (broken ? 8 : 0));
      if (broken && loseF) { loseF.morale = Math.min(loseF.morale, 10); }
      if (broken) this._broken = true;
    } }
    const rep = { broken: !!this._broken, turn: this.t, site: site ? site.index : null, att: attOwner, def: defF ? defF.owner : (site ? site.owner : null), attName: attF ? attF.name : '', defName: defF ? defF.name : 'Garnison', winner: attWins ? 'att' : 'def', sa, sd, casA: attWins ? casW : casL, casD: attWins ? casL : casW, assault: !!ctx.assault };
    this._broken = false;
    return { rep, attWins, loseF, winF, Ll };
  },
  /** Cède au vainqueur jusqu'à n lieux du vaincu, en commençant par ceux qui touchent son territoire. */
  cedeSites(winner, loser, n, notes) {
    let done = 0;
    n = Math.min(n, this.countOwned(loser) - 3); // un traité n'efface pas un royaume : il garde au moins 3 lieux
    for (let k = 0; k < n; k++) {
      let best = null, bs = -1;
      for (const s of this.sites) {
        if (s.owner !== loser || s.kind === 'pont') continue;
        const touch = this.adj[s.index].some((e) => this.sites[e.to].owner === winner);
        if (!touch) continue;
        const sc = this.weight(s) + this.rand();
        if (sc > bs) { bs = sc; best = s; }
      }
      if (!best) break;
      for (const id of [...best.garrison]) this.removeUnit(id);
      best.owner = winner; this._ov++; best.conquered = 18; best.content = Math.min(best.content, 45); best.queue = []; best.siege = null; done++;
    }
    if (done) { notes.push({ type: 'capture', text: `${this.polityName(loser)} cède ${done} lieux à ${this.polityName(winner)}` }); this.dirty = true; this.checkAlive(loser, notes); }
    return done;
  },
  addScore(winner, loser, pts) {
    const pr = this.pair(winner, loser);
    pr.sc = pr.sc || {}; pr.sc[winner] = (pr.sc[winner] || 0) + pts;
  },
  warGap(a, b) { const pr = this.pair(a, b); return ((pr.sc && pr.sc[a]) || 0) - ((pr.sc && pr.sc[b]) || 0); },
  applyLosses(us, rate) {
    let total = 0;
    for (const u of us) {
      const loss = Math.max(1, Math.round(u.men * rate));
      u.men -= loss; total += loss;
      const wounded = Math.round(loss * 0.4);
      const home = u.origin != null ? this.sites[u.origin] : null;
      if (home && home.owner === u.owner && wounded) { home.reserve = Math.min(home.reserve + wounded, Math.max(home.reserve, Math.round(home.pop * 0.1 + 400))); home.vets += wounded; }
      if (u.men < u.max * 0.15) { u.men = 0; }
    }
    for (const u of us) if (u.men <= 0) this.removeUnit(u.id);
    return total;
  },
  gainXp(g, xp, school = false) {
    g.xp += school || !g.owner ? xp : xp * (1 + 0.25 * this.palaceLv(g.owner, 'academie'));
    while (g.lvl < 10 && g.xp >= 20 * g.lvl) {
      g.xp -= 20 * g.lvl; g.lvl++; g.points = (g.points || 0) + 1;
      if (!this.isPlayerPerson(g)) this.autoSpend(g);
    }
  },
  isPlayerPerson(p) { return p.owner === this.player; },
  autoSpend(g) {
    while (g.points > 0) { const k = ['tact', 'siege', 'march', 'cha'][Math.floor(this.rand() * 4)]; g[k] = Math.min(10, g[k] + 1); g.points--; }
  },
  spendPoint(gid, key) {
    const g = this.gen.get(gid);
    if (!g || !g.points || g.owner !== this.player || !['tact', 'siege', 'march', 'cha'].includes(key) || g[key] >= 10) return false;
    g[key]++; g.points--; this.emit(false); return true;
  },
  retreat(f) {
    if (!f || !this.forces.has(f.id)) return;
    const start = f.at != null ? f.at : (f.edge.done < f.edge.km / 2 ? f.edge.from : f.edge.to);
    f.edge = null; f.at = start; f.route = []; f.mode = 'hold';
    if (this.isFleet(f)) {
      const ports = this.coastIdx().filter((i) => this.sites[i].owner && this.friendly(f.owner, this.sites[i].owner) && i !== start).sort((a, b) => this.seaKm(start, a, f.owner) - this.seaKm(start, b, f.owner));
      if (ports.length) { const r = this.route(start, ports[0], f.owner, true); if (r) { f.route = r.path; f.mode = 'move'; return; } }
      return;
    }
    // lieu ami le plus proche (en 5 routes)
    const seen = new Set([start]); let frontier = [[start, null]];
    const sea = this.isFleet(f);
    for (let d = 0; d < 5; d++) {
      const next = [];
      for (const [u, first] of frontier) for (const e of this.adj[u]) {
        if ((sea ? e.kind !== 'sea' : e.kind !== 'land') || seen.has(e.to)) continue;
        seen.add(e.to);
        const n = this.sites[e.to];
        const fr = first == null ? e.to : first;
        const enemyThere = [...this.forces.values()].some((o) => o.at === e.to && this.atWar(o.owner, f.owner));
        if (n.owner && this.friendly(f.owner, n.owner) && !enemyThere) { f.route = d === 0 ? [e.to] : this.route(start, e.to, f.owner, sea)?.path || [e.to]; f.mode = 'move'; return; }
        next.push([e.to, fr]);
      }
      frontier = next;
    }
    for (const id of [...f.units]) this.removeUnit(id);
    this.removeForce(f.id);
  },

  /** Résout toutes les batailles du mois ; `ask(info)` renvoie l'ordre du joueur (promesse). */
  async resolveBattles(notes, ask) {
    const list = this.findBattles();
    for (const b of list) {
      if (!this.forces.has(b.att.id) || !this.forces.has(b.def.id)) continue;
      const involved = [b.att, b.def].find((f) => f.owner === this.player);
      if (involved && involved.stance === 'ask' && ask) {
        const enemy = involved === b.att ? b.def : b.att;
        const s = await ask({ force: involved, enemy, site: b.site, attacking: involved === b.att });
        if (s) involved.stance = s === 'ask' ? 'ask' : s;
        const keep = involved.stance;
        b._restore = involved.stance === 'ask' ? null : keep;
      }
      const garrison = b.site && b.def.owner === b.site.owner ? this.garrisonUnits(b.site) : [];
      const res = this.fight(b.att, b.def, { site: b.site, garrison, rough: !b.site });
      this.finishBattle(res, b, notes);
      if (involved && !(b._restore)) involved.stance = 'ask';
    }
  },
  finishBattle(res, b, notes) {
    const { rep, attWins, loseF, winF } = res;
    this.reports.unshift(rep); this.reports.length = Math.min(this.reports.length, 40);
    if (b.site) this.hot.set(b.site.index, this.t);
    const name = b.site ? b.site.name : 'en route';
    const text = `Bataille ${b.site ? 'à ' + name : name} : ${this.polityName(rep.att)} ${attWins ? 'l’emporte sur' : 'est battu par'} ${this.polityName(rep.def)} (pertes ${rep.casA} / ${rep.casD})${rep.broken ? ' — armée brisée !' : ''}`;
    if (rep.att === this.player || rep.def === this.player) notes.push({ type: 'battle', site: b.site ? b.site.index : null, text });
    if (loseF && this.forces.has(loseF.id)) {
      if (b.site && b.site.siege && loseF.owner !== b.site.owner) b.site.siege = null;
      this.retreat(loseF);
    }
    if (winF && b.site && winF.owner !== b.site.owner && this.atWar(winF.owner, b.site.owner)) {
      const g = this.garrisonUnits(b.site);
      if (!g.length && !(b.site.lv.def > 0 || b.site.wall > 0)) this.capture(winF, b.site, notes, false);
      else { winF.mode = 'siege'; if (!b.site.siege) b.site.siege = { breach: 0, months: 0, starve: 0 }; }
    }
  },

  // ---------- sièges ----------
  /** Avantage donné par les fortifications (0 à +2, soit +200 %), réduit jusqu'aux trois quarts par les brèches de l'artillerie. */
  fortBonus(s) { return (DEF_BONUS[s.lv.def] + WALL_BONUS[s.wall]) * (1 - 0.75 * Math.min(1, (s.siege ? s.siege.breach : 0) / this.siegeNeed(s))); },
  siegeNeed(s) { return 12 * (1 + s.lv.def + s.wall); },
  siegeMonth(notes) {
    for (const f of [...this.forces.values()]) {
      if (f.mode !== 'siege' || f.at == null || !this.forces.has(f.id)) continue;
      const s = this.sites[f.at];
      if (!s.owner || !this.atWar(f.owner, s.owner)) { f.mode = 'hold'; s.siege = null; continue; }
      if (!s.siege) s.siege = { breach: 0, months: 0, starve: 0 };
      const sg = s.siege; sg.months++;
      // sortie de la garnison : chaque siège donne lieu à une bataille pour le briser
      if (sg.months === 2 && !sg.sortied) {
        sg.sortied = true;
        const gu = this.garrisonUnits(s).filter((u) => u.men > 0);
        if (gu.length && this.unitsPower(gu) >= this.forcePower(f) * 0.9) {
          const res = this.fight(null, f, { attUnits: gu, attOwner: s.owner, site: s, sortie: true });
          res.rep.attName = 'Garnison de ' + s.name;
          this.finishBattle(res, { site: s }, notes);
          if (!this.forces.has(f.id) || f.mode !== 'siege') continue;
        }
      }
      const us = this.forceUnits(f);
      const arts = us.filter((u) => u.cls === 'art');
      const g = this.generalOf(f);
      const need = this.siegeNeed(s);
      const mode = f.siegeMode === 'auto' ? (sg.breach >= need ? 'assault' : arts.length ? 'bombard' : 'blockade') : f.siegeMode;
      const pol = this.polities[f.owner];
      if (mode === 'bombard' && arts.length) {
        const cost = 4 * arts.length;
        if (pol.gold >= cost) { pol.gold -= cost; sg.breach += arts.reduce((a, u) => a + (u.men / 150) * (1 + 0.03 * u.tech), 0) * (1 + 0.1 * (g ? g.siege : 0)) * 4; }
      }
      // blocus : la place consomme deux fois plus
      s.food -= s.pop / 100 + this.garrisonUnits(s).reduce((a, u) => a + u.men, 0) / 200;
      if (sg.breach > 0) for (const u of this.garrisonUnits(s)) u.men = Math.max(10, Math.round(u.men * 0.98));
      if (s.food <= 0) { sg.starve++; for (const u of this.garrisonUnits(s)) u.men = Math.max(10, Math.round(u.men * 0.95)); }
      const garrison = this.garrisonUnits(s);
      const gp = this.unitsPower(garrison); const ap = this.forcePower(f);
      const wantAssault = mode === 'assault' || (f.siegeMode === 'auto' && ap > gp * 2.2 && sg.months > 1);
      const holdOut = 1 + s.lv.def + s.wall + (s.tier <= 2 ? 1 : 0);
      if (sg.starve >= 2 || (!garrison.length && sg.months >= holdOut)) { this.capture(f, s, notes, false); continue; }
      if (!garrison.length) continue;
      if (wantAssault) {
        const res = this.fight(f, null, { site: s, garrison, assault: true });
        const r = res.rep; this.reports.unshift(r); this.reports.length = Math.min(this.reports.length, 40);
        const left = this.garrisonUnits(s);
        if (res.attWins && !left.length) this.capture(f, s, notes, true);
        else if (res.attWins) { for (const u of left) u.men = Math.max(10, Math.round(u.men * 0.5)); }
        else this.retreatSiege(f, s);
        if (f.owner === this.player || s.owner === this.player) notes.push({ type: 'battle', site: s.index, text: `Assaut de ${s.name} : ${res.attWins ? 'les assiégeants percent' : 'repoussé'}` });
      }
    }
    // une place sans assiégeant n'est plus assiégée
    for (const s of this.sites) if (s.siege && ![...this.forces.values()].some((f) => f.at === s.index && f.mode === 'siege')) s.siege = null;
  },
  retreatSiege(f, s) { s.siege = null; if (this.forces.has(f.id)) { f.mode = 'hold'; f.morale = clamp(f.morale - 10, 0, 100); } },
  negotiate(fid) {
    const f = this.forces.get(fid);
    if (!f || f.at == null || f.mode !== 'siege') return false;
    const s = this.sites[f.at];
    const sg = s.siege || { breach: 0 };
    const ratio = this.forcePower(f) / Math.max(1, this.unitsPower(this.garrisonUnits(s)));
    if ((sg.breach >= this.siegeNeed(s) * 0.7 && ratio > 1.5) || s.food <= 0 || ratio > 5) { const notes = []; this.capture(f, s, notes, false); this.pendingNotes.push(...notes); this.emit(true); return true; }
    return false;
  },
  /** Prise d'un lieu par une force. */
  capture(f, s, notes, assault) {
    this.lastCapT = this.t;
    const was = s.owner;
    if (was) { this.pair(f.owner, was).act = this.t; this.addScore(f.owner, was, 3 * this.weight(s) + (assault ? 2 : 0)); }
    for (const id of [...s.garrison]) this.removeUnit(id);
    s.owner = f.owner; this._ov++; s.siege = null; s.conquered = 24; s.queue = []; s.content = Math.min(s.content, 45);
    s.comptoir = s.comptoir === f.owner ? null : s.comptoir;
    if (assault && s.lv.def > 1 && this.rand() < 0.5) s.lv.def--;
    if (assault && s.lv.urb > 1 && this.rand() < 0.3) s.lv.urb--;
    if (f.pillage) {
      this.polities[f.owner].gold += Math.round(s.pop / 50 + 20);
      s.pop = Math.round(s.pop * 0.9); s.food = 0; s.content = Math.max(0, s.content - 20); s.pillaged = 12;
      this.polities[f.owner].rep = clamp(this.polities[f.owner].rep - 5, 0, 100);
      if (was) this.addScore(f.owner, was, 3);
    }
    s.building = displayBuilding(s);
    f.mode = 'hold';
    if (this.forces.has(f.id)) f.morale = clamp(f.morale + 10, 0, 100);
    const g = this.generalOf(f); if (g) this.gainXp(g, 8);
    if (was) { this.polities[f.owner].weary = Math.max(0, this.polities[f.owner].weary - 1); if (this.polities[was]) this.polities[was].weary = Math.min(150, this.polities[was].weary + 3); }
    if (f.owner === this.player || was === this.player) notes.push({ type: 'capture', site: s.index, text: `${s.name} prise par ${this.polityName(f.owner)}` });
    this.dirty = true;
    if (was) { this.sackTreasury(f.owner, was, s, notes); this.capitalOf(was); this.checkAlive(was, notes); }
  },
  checkAlive(pid, notes) {
    const p = this.polities[pid];
    if (!p || !p.alive) return;
    if (!this.sites.some((s) => s.owner === pid && s.kind !== 'pont')) {   // des ponts seuls ne font pas un royaume
      p.alive = false; for (const s of this.sites) if (s.owner === pid) { s.owner = null; s.siege = null; s.queue = []; this._ov++; }
      // un royaume disparu ne laisse ni armées, ni guerres, ni traités ; ses généraux et gouverneurs redeviennent libres
      for (const u of [...this.units.values()]) if (u.owner === pid) this.removeUnit(u.id);
      for (const f of [...this.forces.values()]) if (f.owner === pid) this.removeForce(f.id);
      for (const g of this.gen.values()) if (g.owner === pid && g.status !== 'dead') { g.owner = null; g.force = null; g.status = 'free'; }
      for (const v of this.gov.values()) if (v.owner === pid) { v.owner = null; v.region = null; v.status = 'free'; }
      for (const pr of this.pairs.values()) if (pr.a === pid || pr.b === pid) Object.assign(pr, { war: false, truce: 0, coop: false, passage: false, alliance: false, marriage: false, lord: null, vassal: null, trade: [], chauth: null, secret: null, diwani: null, hire: null });
      for (const u of this.units.values()) if (u.lentBy === pid) u.lentBy = null;
      for (const s of this.sites) if (s.comptoir === pid) s.comptoir = null;
      this._lc = null;
      notes.push({ type: 'diplo', p: [pid], text: `${this.polityName(pid)} a disparu` });
    }
  },

  /** Revendiquer un lieu libre (une force ou un lieu voisin à vous). */
  claim(index) {
    const s = this.sites[index];
    if (!s || s.owner || s.kind === 'mer') return false;
    const near = this.adj[index].some((e) => this.sites[e.to].owner === this.player) || [...this.forces.values()].some((f) => f.owner === this.player && f.at === index);
    if (!near || this.polities[this.player].gold < 60) return false;
    this.polities[this.player].gold -= 60; s.owner = this.player; this._ov++; s.conquered = 12; s.content = 45;
    this.dirty = true; this.recompute(); this.emit(true);
    return true;
  },
};
