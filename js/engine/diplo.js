import { PACTS } from './statecraft.js';
import { PACT_REP } from './pact.js';
import { RESOURCES } from '../data/resources.js';
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';

const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export const diplo = {
  pair(a, b) {
    const k = key(a, b);
    let p = this.pairs.get(k);
    if (!p) {
      let rel = (POLITIES[a].culture === POLITIES[b].culture ? 10 : 0) + Math.round(this.rand() * 10) - 5;
      if (this.adjacentPolities(a, b)) rel -= 8;
      p = { a: a < b ? a : b, b: a < b ? b : a, rel: clamp(rel, -100, 100), war: false, truce: 0, coop: false, passage: false, alliance: false, lord: null, vassal: null, marriage: false, trade: [] };
      this.pairs.set(k, p);
    }
    return p;
  },
  adjacentPolities(a, b) {
    return this.borders().get(a)?.has(b) || false;
  },
  /** Royaumes qui se touchent par une route, pour tous à la fois ; recalculé seulement quand un lieu change de maître (this._ov). */
  borders() {
    if (this._bd && this._bd.v === this._ov) return this._bd.m;
    const m = new Map(), add = (x, y) => { let q = m.get(x); if (!q) m.set(x, q = new Set()); q.add(y); };
    for (const r of this.roads) { if (r.kind !== 'land') continue; const x = this.sites[r.a].owner, y = this.sites[r.b].owner; if (x && y && x !== y) { add(x, y); add(y, x); } }
    this._bd = { v: this._ov, m };
    return m;
  },
  relation(a, b) { return a === b ? 100 : this.pair(a, b).rel; },
  atWar(a, b) { return !!a && !!b && a !== b && this.pair(a, b).war; },
  lordOf(p) {
    if (!this._lc) { this._lc = new Map(); for (const pr of this.pairs.values()) if (pr.vassal) this._lc.set(pr.vassal, pr.lord); }
    return this._lc.get(p) || null;
  },
  vassalsOf(p) { const out = []; for (const pr of this.pairs.values()) if (pr.lord === p) out.push(pr.vassal); return out; },
  friendly(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    const p = this.pair(a, b);
    return p.alliance || p.lord === a || p.lord === b;
  },
  partner(a, b) { if (!a || !b || a === b) return a === b; const p = this.pair(a, b); return p.coop || p.alliance || !!p.lord; },
  canEnter(polity, owner) {
    if (!owner || owner === polity) return true;
    const p = this.pair(polity, owner);
    return p.war || p.alliance || p.passage || !!p.lord;
  },
  power(pid) {
    if (!this._pw || this._pw.t !== this.t) this._pw = { t: this.t, m: new Map() };
    let v = this._pw.m.get(pid);
    if (v === undefined) { v = this.power0(pid); this._pw.m.set(pid, v); }
    return v;
  },
  power0(pid) {
    let p = this.points(pid, true) * 4;
    for (const f of this.forces.values()) if (f.owner === pid) p += this.forcePower(f);
    for (const s of this.sites) if (s.owner === pid) for (const u of this.garrisonUnits(s)) p += this.unitPower(u) * 0.8;
    return p;
  },
  alliesOf(pid) { const out = []; for (const pr of this.pairs.values()) if (pr.alliance && (pr.a === pid || pr.b === pid) && this.polities[pr.a === pid ? pr.b : pr.a].alive) out.push(pr.a === pid ? pr.b : pr.a); return out; },
  /** Le plus fort voisin dangereux : puissance ≥ 1,6 fois la sienne. */
  threatOf(pid) {
    const mine = this.power(pid); let best = null, bp = 0;
    for (const q of this.neighborsOf(pid)) { if (this.friendly(pid, q)) continue; const pq = this.power(q); if (pq > mine * 1.6 && pq > bp) { bp = pq; best = q; } }
    return best;
  },
  /** Deux royaumes sont menacés par le même géant (ou l'un d'eux est le géant de l'autre : non). */
  commonThreat(a, b) {
    const total = this.totalPoints();
    for (const g of Object.keys(this.polities)) {
      if (g === a || g === b || !this.polities[g].alive) continue;
      const pg = this.power(g);
      const fear = (x) => pg > this.power(x) * 1.6 && (this.neighborsOf(x).includes(g) || this.atWar(x, g));
      if (fear(a) && fear(b)) return true;
      if (this.points(g) / Math.max(1, total) > 0.25 && pg > this.power(a) * 1.3 && pg > this.power(b) * 1.3) return true;
    }
    return false;
  },
  neighborsOf(pid) {
    return [...(this.borders().get(pid) || [])].filter((o) => this.polities[o] && this.polities[o].alive);
  },
  alive() { return Object.values(this.polities).filter((p) => p.alive); },

  // ---------- guerre et paix ----------
  warMotive(a, b) {
    const p = this.pair(a, b);
    if ((p.refus?.[a] ?? -99) > this.t - 18) return 'Tribut refusé';
    if ((p.duplicity ?? -99) > this.t - 24) return 'Double jeu découvert';
    if (p.pirate && p.pirate.by === b && p.pirate.t > this.t - 12) return 'Piraterie';
    if (p.spy && p.spy.by === b && p.spy.t > this.t - 12) return 'Espion démasqué';
    if (p.toll > this.t - 6 && this.polities[b].cartaz) return 'Péages maritimes';
    if (p.rel < -30) return 'Hostilité ancienne';
    if (this.adjacentPolities(a, b)) return 'Frontière contestée';
    if (this.vassalsOf(b).length) return 'Protection d’un vassal';
    return null;
  },
  canDeclare(a, b) {
    if (a === b || !this.polities[a] || !this.polities[b] || !this.polities[b].alive) return 'Impossible';
    const p = this.pair(a, b);
    if (p.war) return 'Déjà en guerre';
    if (p.lord === a || p.lord === b) return 'Lié par un protectorat';
    if (p.alliance) return 'Allié';
    return this.pactBlocksWar(a, b);
  },
  /** Met deux royaumes en guerre et annule tout ce qui est incompatible (trêve, traités, commerce). Renvoie false s'ils sont liés par un protectorat ou si l'un a disparu. */
  startWar(a, b, rel) {
    const p = this.pair(a, b);
    if (a === b || p.war || p.lord || !this.polities[a]?.alive || !this.polities[b]?.alive) return false;
    p.war = true; p.since = this.t; p.sc = {}; p.truce = 0; p.coop = false; p.passage = false; p.alliance = false; p.trade = []; p.emb = null; this._pv = (this._pv || 0) + 1; this.clearPacts(p); p.rel = Math.min(p.rel, rel);
    return true;
  },
  declareWar(a, b, notes = this.pendingNotes || []) {
    if (this.canDeclare(a, b)) return false;
    const p = this.pair(a, b);
    const motive = this.warMotive(a, b);
    if (!motive) this.polities[a].rep = clamp(this.polities[a].rep - 10, 0, 100);
    if (p.truce > 0) this.polities[a].rep = clamp(this.polities[a].rep - 15, 0, 100);
    this.startWar(a, b, -40);
    notes.push({ type: 'diplo', p: [a, b], text: `${this.polityName(a)} déclare la guerre à ${this.polityName(b)}${motive ? ' (' + motive + ')' : ''}` });
    // les alliés du pays attaqué le rejoignent
    for (const q of Object.keys(this.polities)) {
      if (q === a || q === b || !this.polities[q].alive) continue;
      const pb = this.pair(q, b);
      if (pb.alliance && !this.pair(q, a).alliance) { if (this.startWar(q, a, -30)) { this.callToArms(q, b, a); notes.push({ type: 'diplo', p: [q, a, b], text: `${this.polityName(q)} se joint à ${this.polityName(b)}` }); } }
    }
    // les alliés de l'agresseur le suivent le plus souvent
    for (const q of Object.keys(this.polities)) {
      if (q === a || q === b || !this.polities[q].alive || q === this.player) continue;
      if (this.pair(q, a).alliance && !this.pair(q, b).alliance && !this.pair(q, b).war && this.rand() < 0.6) { if (this.startWar(q, b, -30)) this.callToArms(q, a, b), notes.push({ type: 'diplo', p: [q, a, b], text: `${this.polityName(q)} se joint à ${this.polityName(a)}` }); }
    }
    for (const v of this.vassalsOf(a)) this.startWar(v, b, -30);
    // le protecteur vient au secours de son protégé ; celui qui reçoit un tribut secret, parfois
    for (const [L, k] of [[this.lordOf(b), 0.8], [this.secretOf(b), 0.35]]) {
      if (!L || L === a) continue;
      if (L === this.player) notes.push({ type: 'diplo', p: [L], text: `Votre protégé ${this.polityName(b)} est attaqué par ${this.polityName(a)}` });
      else if (this.rand() < k && this.startWar(L, a, -30)) notes.push({ type: 'diplo', p: [L, a, b], text: `${this.polityName(L)} défend son protégé ${this.polityName(b)}` });
    }
    this.emit(false);
    return true;
  },
  makePeace(a, b, tribute = 0, notes = this.pendingNotes || [], cede = 0) {
    const p = this.pair(a, b);
    if (!p.war) return false;
    // paix séparée : abandonner son allié en pleine guerre coûte cher
    if (p.calls) { const C = p.calls; p.calls = null; for (const q of Object.keys(C)) { const en = q === a ? b : a, al = C[q].ally; if (!this.polities[al]?.alive || !this.atWar(al, en) || !this.pair(q, al).alliance) continue; if (this.pactLast(q, en, p, C[q]) > 0) { const r = this.pair(q, al); r.rel = clamp(r.rel - 10, -100, 100); this.polities[q].rep = clamp(this.polities[q].rep - 3, 0, 100); } else { this.leaveAlliance(q, al); notes.push({ type: 'diplo', p: [q, al], text: `${this.polityName(q)} abandonne ${this.polityName(al)} : leur alliance est rompue` }); } } }
    if (cede > 0) this.cedeSites(a, b, cede, notes);
    p.war = false; p.truce = 24; p.rel = Math.max(p.rel, -15);
    if (tribute > 0) { const g = Math.min(tribute, this.polities[b].gold); this.polities[b].gold -= g; this.polities[a].gold += g; }
    this.polities[a].weary = 0; this.polities[b].weary = 0;
    for (const f of this.forces.values()) if ((f.owner === a || f.owner === b) && f.mode === 'siege') { f.mode = 'hold'; const s = this.sites[f.at]; if (s) s.siege = null; }
    notes.push({ type: 'diplo', p: [a, b], text: `Paix entre ${this.polityName(a)} et ${this.polityName(b)}` });
    this.emit(true);
    return true;
  },

  /** Évalue une proposition : { ok, reason }. */
  evaluate(type, from, to, opts = {}) {
    if (PACTS.has(type)) return this.evalPact(type, from, to, opts);
    const p = this.pair(from, to); const rel = p.rel;
    const no = (reason) => ({ ok: false, reason });
    if (!this.polities[to] || !this.polities[to].alive) return no('Ce royaume n’existe plus');
    if (p.war && type !== 'peace') return no('En guerre');
    if (type !== 'peace' && !this.hasEmb(from, to)) return no('Il faut d’abord une ambassade chez eux');
    if (this.lordOf(to) && type !== 'peace') { /* un vassal peut commercer */ }
    const rep = this.polities[from].rep;
    const bonus = (rep - 60) / 10 + 3 * this.ambLv(from, to, 'legiste');
    switch (type) {
      case 'trade': {
        if (!opts.res) return no('Choisissez une ressource');
        if (!this.sites.some((s) => s.owner === from && s.res === opts.res && s.lv.res > 0)) return no('Vous n’exploitez pas cette ressource');
        if (this.nv(to, 'x') !== 0) { /* noop */ }
        if (this.nat[to] && this.nat[to]._have.has(opts.res)) return no('Ils possèdent déjà cette ressource');
        if (p.trade.some((d) => d.res === opts.res && d.imp === to)) return no('Accord déjà conclu');
        return rel + bonus >= 0 ? { ok: true } : no('Relations trop froides');
      }
      case 'coop': return p.coop ? no('Déjà conclu') : rel + bonus >= 15 ? { ok: true } : no('Relations insuffisantes (15 requis)');
      case 'passage': return p.passage ? no('Déjà accordé') : rel + bonus >= 10 ? { ok: true } : no('Relations insuffisantes (10 requis)');
      case 'alliance': {
        if (p.alliance) return no('Déjà alliés');
        const need = this.commonThreat(from, to) ? 0 : 40;
        if (this.alliesOf(from).length >= 3 || this.alliesOf(to).length >= 3) return no('Trop d’alliances');
        return rel + bonus >= need ? { ok: true } : no(`Relations insuffisantes (${need} requis)`);
      }
      case 'marriage': return p.marriage ? no('Déjà conclu') : rel + bonus >= 20 && this.polities[from].gold >= 100 ? { ok: true } : no('Relations insuffisantes (20) ou 100 or manquants');
      case 'protectorate': {
        if (p.lord) return no('Déjà lié');
        const pw = this.power(from) / Math.max(1, this.power(to));
        return pw >= 2.2 && rel + bonus > -20 || this.polities[to].weary > 10 ? { ok: true } : no('Ils refusent de se soumettre');
      }
      case 'peace': {
        if (!p.war) return no('Pas en guerre');
        const gap = this.warGap(to, from); // avantage de celui qui reçoit la demande
        const pw = this.power(from) / Math.max(1, this.power(to));
        if (gap >= 25) return { ok: true, tribute: Math.round(Math.min(this.polities[from].gold, gap * 12)), cede: Math.min(10, Math.floor(gap / 8)) };
        if (gap >= 12) return { ok: true, tribute: Math.round(Math.min(this.polities[from].gold, gap * 12)), cede: 0 };
        if (this.polities[to].weary >= 10 || (gap <= -20 && this.polities[to].weary >= 5) || pw >= 2.2) return { ok: true, tribute: 0, cede: 0 };
        return no('Ils veulent continuer la guerre');
      }
      default: return no('Proposition inconnue');
    }
  },
  propose(type, from, to, opts = {}) {
    if (PACTS.has(type)) return this.proposePact(type, from, to, opts);
    const ev = this.evaluate(type, from, to, opts);
    if (!ev.ok) return ev;
    const p = this.pair(from, to);
    const notes = this.pendingNotes || [];
    if (type === 'trade') { p.trade.push({ exp: from, imp: to, res: opts.res }); p.rel = clamp(p.rel + 5, -100, 100); }
    else if (type === 'coop') { p.coop = true; p.rel += 5; }
    else if (type === 'passage') { p.passage = true; p.rel += 3; this._pv = (this._pv || 0) + 1; }
    else if (type === 'alliance') { p.alliance = true; p.rel += 5; }
    else if (type === 'marriage') { p.marriage = true; p.rel = clamp(p.rel + 25, -100, 100); this.polities[from].gold -= 100; }
    else if (type === 'protectorate') { p.lord = from; p.vassal = to; p.passage = true; this._lc = null; }
    else if (type === 'peace') this.makePeace(to, from, ev.tribute || opts.tribute || 0, notes, ev.cede || 0);
    this.polities[from].rep = clamp(this.polities[from].rep + 0.5, 0, 100);
    this.recompute(); this.emit(true);
    return ev;
  },
  cancelTreaty(type, a, b, res) {
    const p = this.pair(a, b);
    if (type === 'trade') p.trade = p.trade.filter((d) => d.res !== res);
    else if (type === 'coop') p.coop = false; else if (type === 'passage') p.passage = false;
    else if (type === 'alliance') { const w = this.pactCalls(a).some((x) => x.c.ally === b) || Object.keys(this.polities).some((q) => q !== a && q !== b && this.polities[q].alive && this.atWar(b, q)); this.leaveAlliance(a, b, w ? PACT_REP : 7); }   // pire encore si l'allié est en guerre
    else if (type === 'protectorate') { p.lord = null; p.vassal = null; this._lc = null; }
    if (type !== 'alliance') { p.rel -= 10; this.polities[a].rep = clamp(this.polities[a].rep - 3, 0, 100); }
    this.recompute(); this.emit(true);
  },
  /** Droit de comptoir pour une puissance européenne dans un port étranger. */
  buildComptoir(index) {
    const s = this.sites[index]; const me = this.player;
    if (!s || !s.owner || s.owner === me || POLITIES[me].culture !== 'eu' || !s.coastal || s.comptoir) return 'Impossible ici';
    const p = this.pair(me, s.owner);
    if (p.war) return 'En guerre';
    if (!this.hasEmb(me, s.owner)) return 'Il faut d’abord une ambassade chez eux';
    if (p.rel < 10) return 'Relations insuffisantes (10 requis)';
    if (this.polities[me].gold < 150) return 'Or insuffisant (150)';
    this.polities[me].gold -= 150; s.comptoir = me; p.rel += 2;
    this.recompute(); this.emit(true);
    return null;
  },

  /** Concession : une puissance européenne obtient d'un souverain local un port secondaire contre de l'or (Bombay, Madras, Calcutta…). */
  concessionCost(buyer, s) {
    if (!s || !s.owner || s.owner === buyer || s.kind === 'pont' || !s.coastal || !this.polities[buyer] || POLITIES[buyer].culture !== 'eu') return null;
    const seller = s.owner;
    if (POLITIES[seller].culture === 'eu' || this.atWar(buyer, seller) || s.siege) return null;
    if (this.countOwned(seller) <= 4 || s.tier < 2 || s.lv.urb > 3) return null;
    const p = this.pair(buyer, seller);
    if (p.rel + (this.polities[buyer].rep - 60) / 10 < -12) return null; // une relation froide se paie plus cher
    if (p.concT !== undefined && this.t - p.concT < 12) return null;
    const lvs = Object.values(s.lv).reduce((a, v) => a + v, 0);
    return Math.round((120 + s.pop * 0.25 + 60 * lvs) * (1 + Math.max(0, 20 - p.rel) / 25));
  },
  concession(buyer, index) {
    const s = this.sites[index]; const cost = this.concessionCost(buyer, s);
    if (cost === null) return 'Concession impossible ici';
    if (!this.hasEmb(buyer, s.owner)) return 'Il faut d’abord une ambassade chez eux';
    if (this.polities[buyer].gold < cost) return `Or insuffisant (${cost})`;
    const seller = s.owner, p = this.pair(buyer, seller);
    this.polities[buyer].gold -= cost; this.polities[seller].gold += cost;
    for (const id of [...s.garrison]) this.removeUnit(id);
    s.owner = buyer; this._ov++; s.queue = []; s.comptoir = null; s.conquered = 8; s.content = Math.max(s.content, 45);
    p.concT = this.t; p.rel = Math.max(-100, p.rel - 3);
    this.polities[buyer].rep = clamp(this.polities[buyer].rep + 0.5, 0, 100);
    (this.pendingNotes || []).push({ type: 'diplo', p: [buyer, seller], text: `${this.polityName(buyer)} obtient ${s.name} de ${this.polityName(seller)} (${cost} or)` });
    this.dirty = true; this.recompute(); this.emit(true);
    return null;
  },

  /** Effet d'un don d'or : dépend de la richesse de celui qui reçoit ; des dons rapprochés comptent de moins en moins. */
  giftGain(from, to, gold) {
    const p = this.pair(from, to), q = this.polities[to], ref = 300 + 1.2 * Math.max(0, q.income || 0);
    const worn = p.gift ? p.gift.v * Math.pow(0.92, this.t - p.gift.t) : 0;
    return Math.min(100 - p.rel, (30 * gold) / (gold + ref) / (1 + worn / 12) * (1 + 0.08 * this.ambLv(from, to, 'fastueux')));
  },
  canGift(from, to, gold) {
    const no = (reason) => ({ ok: false, reason });
    if (from === to || !this.polities[from]?.alive || !this.polities[to]?.alive) return no('Impossible');
    if (this.atWar(from, to)) return no('En guerre : négociez d’abord la paix');
    if (!this.hasEmb(from, to)) return no('Il faut d’abord une ambassade chez eux');
    if (this.polities[from].gold < gold) return no('Or insuffisant');
    return this.giftGain(from, to, gold) < 1 ? no('Un don de plus ne changerait rien pour l’instant') : { ok: true };
  },
  giveGold(from, to, gold) {
    if (!(gold > 0) || !this.canGift(from, to, gold).ok) return 0;
    const p = this.pair(from, to), v = this.giftGain(from, to, gold), worn = p.gift ? p.gift.v * Math.pow(0.92, this.t - p.gift.t) : 0;
    this.polities[from].gold -= gold; this.polities[to].gold += gold;
    p.rel = clamp(p.rel + v, -100, 100); p.gift = { v: worn + v, t: this.t };
    this.recompute(); this.emit(true); return v;
  },

  diploMonth(notes) {
    this.embassyMonth(notes); this.envoysMonth(notes);
    this.pactMonth(notes);
    this.statecraftMonth(notes);
    for (const pr of this.pairs.values()) {
      const A = this.polities[pr.a], B = this.polities[pr.b];
      if (!A || !B || !A.alive || !B.alive) continue;
      let d = 0;
      if (pr.war) d -= 0.5; else d += (0 - pr.rel) * 0.01;
      if (pr.trade.length) d += 0.2 * pr.trade.length;
      if (pr.coop) d += 0.2; if (pr.alliance) d += 0.3; if (pr.marriage) d += 0.1; if (pr.emb) d += 0.04 * Object.keys(pr.emb).length;
      pr.rel = clamp(pr.rel + d, -100, 100);
      if (pr.truce > 0) pr.truce--;
    }
    for (const p of Object.values(this.polities)) {
      if (!p.alive) continue;
      const atWar = Object.keys(this.polities).some((q) => q !== p.id && this.polities[q].alive && this.atWar(p.id, q));
      p.weary = clamp(p.weary + (atWar ? 0.3 : -0.3), 0, 150);
      p.rep = clamp(p.rep + 0.2, 0, 100);
    }
  },
};
