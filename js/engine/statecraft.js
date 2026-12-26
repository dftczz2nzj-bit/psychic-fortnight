// Stratégies historiques : terre brûlée, chauth, double tribut, péage maritime (cartaz), perception d'impôts (diwani).
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';

/** Penchant historique de chaque royaume. */
export const LEAN = { ma: 'chauth', dz: 'chauth', ti: 'chauth', af: 'chauth', kz: 'chauth', la: 'scorch', as: 'scorch', ne: 'scorch', dv: 'scorch', et: 'scorch', ru: 'scorch',
  ry: 'submit', kh: 'submit', jo: 'submit', lx: 'submit', ka: 'submit', sy: 'submit', tv: 'submit', pt: 'cartaz', om: 'cartaz', ac: 'cartaz', nl: 'cartaz', gb: 'diwani', fr: 'diwani' };
export const CHAUTH = 0.15, SECRET = 0.06, DIWANI = 0.5, DIWANI_COST = 1500;
export const PACTS = new Set(['chauth', 'submit', 'secret', 'diwani', 'lend', 'hireFrom']);
const lean = (pid, k) => (LEAN[pid] === k ? 3 : LEAN[pid] ? 0.5 : 1);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const statecraft = {
  // ---------- traités particuliers ----------
  evalPact(type, from, to, opts = {}) {
    const no = (reason) => ({ ok: false, reason }), p = this.pair(from, to), A = this.polities[from], B = this.polities[to];
    if (!B?.alive || !A?.alive) return no('Ce royaume n’existe plus');
    const ratio = this.power(from) / Math.max(1, this.power(to)), near = this.adjacentPolities(from, to);
    if (!p.war && !this.hasEmb(from, to)) return no('Il faut d’abord une ambassade chez eux');
    if (type === 'chauth') {
      if (p.chauth) return no(p.chauth.by === from ? 'Il paie déjà' : 'Vous lui payez déjà le chauth'); if (p.lord || p.alliance) return no('Lié par un traité');
      if (!near && !p.war) return no('Il faut une frontière commune'); if ((p.refus?.[from] ?? -99) > this.t - 12) return no('Il a déjà refusé cette année');
      if (p.truce > 0) return no('Trêve en cours');
      return ratio >= (p.war ? 1.1 : 1.5) || (p.war && this.warGap(from, to) >= 12) ? { ok: true } : { ok: false, reason: 'Il se croit assez fort pour refuser', refuse: true };
    }
    if (type === 'submit') {
      if (p.war) return no('En guerre'); if (this.lordOf(from)) return no('Vous avez déjà un protecteur'); if (this.lordOf(to)) return no('Il dépend lui-même d’un autre'); if (this.vassalsOf(from).length) return no('Libérez d’abord vos protégés');
      if (ratio > 0.5) return no('Il n’est pas assez puissant pour vous protéger'); return p.rel >= -25 ? { ok: true } : no('Relations trop mauvaises (−25 requis)');
    }
    if (type === 'secret') {
      const L = this.lordOf(from); if (!L) return no('Il faut déjà un premier protecteur'); if (L === to) return no('C’est déjà votre protecteur'); if (p.war) return no('En guerre'); if (this.secretOf(from)) return no('Vous payez déjà un tribut secret');
      if (ratio > 0.6) return no('Il n’est pas assez puissant'); return p.rel >= -30 ? { ok: true } : no('Relations trop mauvaises (−30 requis)');
    }
    if (type === 'diwani') {
      const rg = +opts.region; if (POLITIES[from].culture !== 'eu') return no('Réservé aux Européens'); if (POLITIES[to].culture === 'eu') return no('Impossible avec un Européen'); if (p.war) return no('En guerre');
      if (this.diwaniAt(to, rg)) return no('Région déjà concédée'); if (!this.sites.some((s) => s.owner === from && s.region === rg)) return no('Il vous faut un comptoir dans la région');
      if (A.gold < DIWANI_COST) return no(`Or insuffisant (${DIWANI_COST})`); return ratio >= 1.1 || B.gold < 250 ? { ok: true } : no('Trop riche et trop fort pour céder ses impôts');
    }
    if (type === 'lend') return this.evalHire(from, to); if (type === 'hireFrom') return this.evalHire(to, from);
    return no('Proposition inconnue');
  },
  /** Le royaume visé est le tien : la demande attend ta réponse. */
  proposePact(type, from, to, opts = {}) {
    const ev = this.evalPact(type, from, to, opts), p = this.pair(from, to);
    if (to === this.player && (ev.ok || ev.refuse) && ['chauth', 'diwani'].includes(type)) {
      this.demands ||= []; if (!this.demands.some((d) => d.from === from && d.type === type)) { this.demands.push({ type, from, opts, t: this.t }); (this.pendingNotes || []).push({ type: 'diplo', p: [from, to], text: type === 'chauth' ? `${this.polityName(from)} exige le chauth : ${Math.round(CHAUTH * 100)} % de vos revenus contre la paix` : `${this.polityName(from)} offre ${DIWANI_COST} or pour percevoir les impôts de ${this.regions[opts.region].name}` }); }
      return { ok: false, reason: 'Réponse attendue' };
    }
    if (!ev.ok) { if (ev.refuse) this.refusePact(type, from, to); return ev; }
    this.signPact(type, from, to, opts); return ev;
  },
  refusePact(type, from, to) { const p = this.pair(from, to); if (type === 'chauth') { (p.refus ||= {})[from] = this.t; p.rel = clamp(p.rel - 12, -100, 100); } },
  signPact(type, from, to, opts = {}) {
    const p = this.pair(from, to), notes = this.pendingNotes || [], N = (x) => this.polityName(x);
    if (type === 'chauth') { if (p.war) this.makePeace(from, to, 0, notes); p.chauth = { by: from, t: this.t }; notes.push({ type: 'diplo', p: [from, to], text: `${N(to)} paie le chauth à ${N(from)}` }); }
    else if (type === 'submit') { p.lord = to; p.vassal = from; p.passage = true; p.chauth = null; p.rel = clamp(p.rel + 15, -100, 100); this._lc = null; notes.push({ type: 'diplo', p: [from, to], text: `${N(from)} se place sous la protection de ${N(to)}` }); }
    else if (type === 'secret') { p.secret = { by: from, to, t: this.t }; p.chauth = null; p.rel = clamp(p.rel + 15, -100, 100); if (from === this.player || to === this.player) notes.push({ type: 'diplo', text: `${N(from)} verse un tribut secret à ${N(to)}` }); }
    else if (type === 'lend') this.signHire(from, to); else if (type === 'hireFrom') this.signHire(to, from);
    else if (type === 'diwani') { this.polities[from].gold -= DIWANI_COST; this.polities[to].gold += DIWANI_COST; (p.diwani ||= []).push({ by: from, region: +opts.region, t: this.t }); notes.push({ type: 'diplo', p: [from, to], text: `${N(from)} perçoit désormais les impôts de ${N(to)} dans la région ${this.regions[opts.region].name}` }); }
    this.recompute(); this.emit(true);
  },
  answerDemand(k, yes) {
    const d = (this.demands || [])[k]; if (!d) return; this.demands.splice(k, 1);
    const p = this.pair(d.from, this.player), still = !p.lord && !p.alliance && !p.chauth && this.polities[d.from]?.alive && (d.type !== 'diwani' || (!p.war && !this.diwaniAt(this.player, d.opts.region) && this.polities[d.from].gold >= DIWANI_COST));
    if (yes && still) this.signPact(d.type, d.from, this.player, d.opts); else this.refusePact(d.type, d.from, this.player);
    this.recompute(); this.emit(false);
  },
  endPact(type, a, b, region) {
    const p = this.pair(a, b);
    if (type === 'hire') { this.endHire(p); }
    else if (type === 'chauth') { p.chauth = null; (p.refus ||= {})[b] = this.t; p.rel -= 15; }
    else if (type === 'secret') { p.secret = null; p.rel -= 15; }
    else if (type === 'diwani') { p.diwani = (p.diwani || []).filter((d) => d.region !== +region); p.rel -= 20; (p.refus ||= {})[b] = this.t; }
    p.rel = clamp(p.rel, -100, 100); this.polities[a].rep = clamp(this.polities[a].rep - 3, 0, 100); this.recompute(); this.emit(false);
  },
  secretOf(v) { for (const p of this.pairs.values()) if (p.secret && p.secret.by === v) return p.secret.to; return null; },
  diwaniAt(owner, region) { for (const p of this.pairs.values()) if (p.diwani && (p.a === owner || p.b === owner)) for (const d of p.diwani) if (d.region === region && d.by !== owner) return d.by; return null; },
  /** Le bénéficiaire d'un tribut n'attaque pas celui qui le paie. */
  pactBlocksWar(a, b) { const p = this.pair(a, b); return p.chauth?.by === a ? 'Il vous paie le chauth' : p.secret && p.secret.to === a ? 'Il vous verse un tribut secret' : p.hire ? 'Un contrat de régiments vous lie' : null; },
  clearPacts(p) { this.endHire(p); p.chauth = null; p.secret = null; p.diwani = null; },

  /** Flux d'or mensuels de tous ces arrangements : ajoute p.dipIn / p.dipOut. */
  pactFlows() {
    const P = this.polities; for (const p of Object.values(P)) { p.dipIn = (p.cartazIn || 0) + (p.seaIn || 0); p.dipOut = (p.cartazOut || 0) + (p.seaOut || 0); }
    const mv = (from, to, g) => { if (g > 0 && P[from] && P[to]) { P[from].dipOut += g; P[to].dipIn += g; } };
    let R = null; const inc = (x) => Math.max(0, P[x]?.income || 0);
    const lent = {}; for (const u of this.units.values()) if (u.lentBy) { const k = u.lentBy + '|' + u.owner; lent[k] = (lent[k] || 0) + 1; }
    for (const p of this.pairs.values()) {
      if (p.hire) mv(p.hire.to, p.hire.from, 12 * (lent[p.hire.from + '|' + p.hire.to] || 0));
      if (p.chauth) { const v = p.chauth.by === p.a ? p.b : p.a; mv(v, p.chauth.by, inc(v) * CHAUTH); }
      if (p.secret) mv(p.secret.by, p.secret.to, inc(p.secret.by) * SECRET);
      if (p.diwani) for (const d of p.diwani) { if (!R) { R = new Map(); for (const s of this.sites) if (s.owner) { const k = s.owner + '|' + s.region; R.set(k, (R.get(k) || 0) + Math.max(0, s.gold)); } } const v = d.by === p.a ? p.b : p.a; mv(v, d.by, (R.get(v + '|' + d.region) || 0) * DIWANI); }
    }
  },

  // ---------- péage maritime ----------
  cartazPorts(pid) { return this.sites.filter((s) => s.owner === pid && s.lv.port >= 3 && s.lv.def >= 2 && this.shipsAt(pid, s) > 0 && !s.course); },
  shipsAt(pid, s) { let n = this.garrisonUnits(s).filter((u) => u.cls === 'ship').length; for (const f of this._fleetAt?.get(s.index) || []) if (f.owner === pid) n += this.forceUnits(f).filter((u) => u.cls === 'ship').length; return n; },
  setCartaz(pid, on) { this.polities[pid].cartaz = !!on; this.cartazMonth(); this.recompute(); this.emit(false); },
  /** Chaque port étranger voisin d'une place navale armée paie ; un navire surveille quatre ports, le plus fort l'emporte. */
  cartazMonth(mood = false) {
    this._fleetAt = new Map(); for (const f of this.forces.values()) if (f.at != null && this.isFleet(f)) { const a = this._fleetAt.get(f.at) || []; a.push(f); this._fleetAt.set(f.at, a); }
    const P = this.polities, best = new Map(); this.tolls = [];
    for (const p of Object.values(P)) { p.cartazIn = 0; p.cartazOut = 0; }
    const pay = this.coastIdx().map((i) => this.sites[i]).filter((s) => s.owner && s.lv.port > 0);
    for (const p of Object.values(P)) {
      if (!p.alive || !p.cartaz) continue;
      for (const c of this.cartazPorts(p.id)) { const n = this.shipsAt(p.id, c); pay.filter((s) => s.owner !== p.id && !this.friendly(p.id, s.owner) && !this.atWar(p.id, s.owner) && dist(s, c) < 5).sort((a, b) => dist(a, c) - dist(b, c)).slice(0, n * 4).forEach((s) => { const o = best.get(s.index); if (!o || n > o.n) best.set(s.index, { by: p.id, n, s }); }); }
    }
    for (const { by, s } of best.values()) {
      const g = 3 + 2 * s.lv.port; P[by].cartazIn += g; P[s.owner].cartazOut += g; this.tolls.push([by, s.owner, s.index]);
      if (mood) { const r = this.pair(by, s.owner); r.toll = this.t; r.rel = clamp(r.rel - 0.12, -100, 100); }
    }
  },

  // ---------- terre brûlée ----------
  threatAt(s) { for (const f of this.forces.values()) { if (!this.atWar(f.owner, s.owner)) continue; if (f.at === s.index || (f.at != null && this.adj[s.index].some((e) => e.to === f.at)) || f.edge?.to === s.index || f.route[f.route.length - 1] === s.index) return f; } return null; },
  canScorch(i, pid = this.player) {
    const s = this.sites[i], no = (reason) => ({ ok: false, reason });
    if (!s || s.owner !== pid || s.kind === 'pont') return no('Impossible ici'); if (this.isScorched(s)) return no('Déjà brûlé'); if (!s.siege && !this.threatAt(s)) return no('Aucun ennemi à proximité');
    if (!this.refuge(s)) return no('Aucun refuge'); return { ok: true };
  },
  isScorched(s) { return !!s.scorch && s.scorch.until > this.t; },
  refuge(s) { let b = null; for (const x of this.sites) if (x.owner === s.owner && x !== s && x.kind !== 'pont' && !x.siege && !this.isScorched(x) && (!b || dist(x, s) < dist(b, s))) b = x; return b; },
  /** Habitants, garnison et cour se replient ; l'envahisseur ne trouve ni vivres ni butin, et la fièvre l'use. */
  scorch(i, pid = this.player) {
    if (!this.canScorch(i, pid).ok) return false; const s = this.sites[i], r = this.refuge(s), p = this.polities[pid], n = Math.round(s.pop * 0.6);
    s.pop -= n; r.pop += Math.round(n * 0.85); s.food = 0; for (const k of ['urb', 'res']) if (s.lv[k] > 1) s.lv[k]--;
    for (const u of this.garrisonUnits(s)) if (u.cls !== 'ship') { s.garrison = s.garrison.filter((x) => x !== u.id); u.site = r.index; r.garrison.push(u.id); }
    s.content = Math.max(0, s.content - 15); s.scorch = { by: pid, until: this.t + 18 }; if (p.capital === s.index) p.capital = r.index;
    this.scorchN = (this.scorchN || 0) + 1; (this.pendingNotes || []).push({ type: 'siege', site: s.index, p: [pid], text: `${this.polityName(pid)} abandonne et brûle ${s.name}, puis se replie sur ${r.name}` });
    this.recompute(); this.emit(true); return true;
  },
  scorchMonth() {
    for (const s of this.sites) {
      if (!s.scorch) continue; if (s.scorch.until <= this.t) { s.scorch = null; continue; }
      const by = s.scorch.by, bite = (u) => { if (u.cls !== 'ship') u.men = Math.max(10, Math.round(u.men * 0.95)); };
      for (const f of this.forces.values()) if (f.at === s.index && f.owner !== by && this.atWar(f.owner, by)) { this.forceUnits(f).forEach(bite); f.morale = clamp(f.morale - 4, 0, 100); }
      if (s.owner && s.owner !== by && this.atWar(s.owner, by)) this.garrisonUnits(s).forEach(bite);
    }
  },

  // ---------- vie de ces arrangements ----------
  statecraftMonth(notes) {
    this.cartazMonth(true); this.scorchMonth(); this.navalMonth(notes); const N = (x) => this.polityName(x);
    for (const p of this.pairs.values()) {
      if (p.war || !this.polities[p.a]?.alive || !this.polities[p.b]?.alive) { if (p.chauth || p.secret || p.diwani || p.hire) this.clearPacts(p); continue; }
      if (p.chauth) {
        const by = p.chauth.by, v = by === p.a ? p.b : p.a; p.rel = clamp(p.rel - 0.1, -100, 100);
        if (v !== this.player && this.t - p.chauth.t > 24 && this.power(v) > this.power(by) * 1.1 && this.rand() < 0.08) { p.chauth = null; (p.refus ||= {})[by] = this.t; p.rel = clamp(p.rel - 15, -100, 100); notes.push({ type: 'diplo', p: [by, v], text: `${N(v)} refuse désormais le chauth à ${N(by)}` }); }
      }
      if (p.secret) {
        const v = p.secret.by, L = this.lordOf(v); if (!L) { p.secret = null; continue; }
        if (this.rand() < (this.pair(L, p.secret.to).rel < 0 ? 0.02 : 0.008)) {
          const q = this.pair(v, L); p.secret = null; q.rel = clamp(q.rel - 35, -100, 100); q.duplicity = this.t; this.polities[v].rep = clamp(this.polities[v].rep - 10, 0, 100); let out = '';
          if (this.rand() < 0.5) { q.lord = null; q.vassal = null; this._lc = null; out = ' et lui retire sa protection'; }
          notes.push({ type: 'diplo', p: [v, L], text: `${N(L)} découvre le tribut secret de ${N(v)}${out}` });
        }
      }
      if (p.diwani) p.diwani = p.diwani.filter((d) => { const v = d.by === p.a ? p.b : p.a; if (!this.sites.some((s) => s.owner === v && s.region === d.region)) return false; if (v !== this.player && this.t - d.t > 60 && this.power(v) > this.power(d.by) * 1.5 && this.rand() < 0.03) { p.rel = clamp(p.rel - 15, -100, 100); (p.refus ||= {})[d.by] = this.t; notes.push({ type: 'diplo', p: [d.by, v], text: `${N(v)} reprend les impôts concédés à ${N(d.by)}` }); return false; } return true; });
    }
    if (this.demands) { for (let k = this.demands.length - 1; k >= 0; k--) { const d = this.demands[k]; if (!this.polities[d.from]?.alive) this.demands.splice(k, 1); else if (this.t - d.t >= 3) this.answerDemand(k, false); } }
  },
  aiStatecraft(pid, owned) {
    const p = this.polities[pid], t = this.t; if (t < 6) return;
    // péage : dès qu'une place navale est armée
    if (t % 6 === 0) { const euro = POLITIES[pid].culture === 'eu' || POLITIES[pid].profile === 'marchand'; p.cartaz = euro || LEAN[pid] === 'cartaz'; if (LEAN[pid] === 'cartaz' && p.gold > 900) { const c = owned.find((s) => s.lv.port >= 3 && s.lv.def >= 2 && !this.shipsAt(pid, s)); if (c) { p.gold -= 300; this.makeUnit(pid, 'ship', c, { merc: true }); } } }
    // terre brûlée : un faible assiégé par un fort
    for (const s of owned) if (s.siege && !this.isScorched(s) && s.siege.months <= 2) { const f = this.threatAt(s); if (f && this.power(f.owner) > this.power(pid) * 1.6 && this.unitsPower(this.garrisonUnits(s)) * (1 + this.fortBonus(s)) < this.forcePower(f) * 0.8 && this.rand() < 0.12 * lean(pid, 'scorch') * (p.capital === s.index ? 2 : 1)) { this.scorch(s.index, pid); break; } }
    if (this.rand() < 0.5) return; const near = this.neighborsOf(pid);
    // protection : un petit menacé se cherche un protecteur, puis un second en secret
    if (POLITIES[pid].culture !== 'eu' && !this.vassalsOf(pid).length && this.rand() < 0.05 * lean(pid, 'submit')) {
      const thr = this.threatOf(pid), L = this.lordOf(pid), type = L ? 'secret' : 'submit';
      if (L ? !this.secretOf(pid) : thr) { const c = [...new Set([...near, ...Object.keys(this.polities).filter((q) => this.polities[q].alive && this.pair(pid, q).rel > 10)])].filter((q) => q !== pid && q !== L && !this.atWar(pid, q) && this.pair(pid, q).rel > -30 && this.aiEmb(pid, q) && this.evalPact(type, pid, q).ok).sort((a, b) => (b === thr) - (a === thr) || this.power(b) - this.power(a))[0]; if (c) { this.proposePact(type, pid, c); return; } }
    }
    // chauth : exiger, et faire payer le refus par la guerre
    if (this.rand() < 0.05 * lean(pid, 'chauth') * (this.raider(pid) ? 1.5 : 1) && !this.lordOf(pid)) {
      const c = near.filter((q) => !this.friendly(pid, q) && this.countOwned(q) > 2 && !(q === this.player && t < 12)).map((q) => [q, this.power(pid) / Math.max(1, this.power(q))]).filter((x) => x[1] > 1.2).sort((a, b) => this.polities[b[0]].income - this.polities[a[0]].income)[0];
      if (c && !this.pair(pid, c[0]).chauth && !this.lordOf(c[0]) && (this.atWar(pid, c[0]) || this.aiEmb(pid, c[0]))) this.proposePact('chauth', pid, c[0]);
    }
    if (POLITIES[pid].culture === 'eu' && p.gold > DIWANI_COST + 800 && this.rand() < 0.06 * lean(pid, 'diwani')) {
      const L = []; for (const rg of new Set(owned.map((s) => s.region))) { const w = {}; for (const s of this.sites) if (s.region === rg && s.owner && s.owner !== pid) w[s.owner] = (w[s.owner] || 0) + Math.max(0, s.gold); for (const q in w) if (w[q] > 25 && this.evalPact('diwani', pid, q, { region: rg }).ok) L.push([w[q], q, rg]); }
      L.sort((a, b) => b[0] - a[0]); if (L[0]) this.proposePact('diwani', pid, L[0][1], { region: L[0][2] });
    }
  },
};
