// Vie des cours : chef régional, personnages étrangers visibles, ambassadeurs reçus chez soi, marchands de passage, débauchage, rivalités de factions, héritage des grands et chronique du règne.
import { POLITIES } from '../data/polities.js';
import { FACT, BY, facCult } from '../data/factions.js';
import { clamp } from './util.js';

/** Paires de factions qui se détestent, par archétype. */
export const RIVALS = [['eunuque', 'lettres'], ['noblesse', 'bourgeois'], ['religieux', 'courtisane'], ['militaire', 'aventurier'], ['marchand', 'marin']];
export const AUDIENCE = 30, WATCH = 2, FAVOR = 36, POACH_WAIT = 12;
/** Ce que laisse un grand personnage, selon le métier de sa vie. */
const LEGACY = {
  general: ['Son art de la guerre fait école', { infPower: 2, siegeDef: 2 }], amiral: ['Ses chantiers et ses cartes servent encore', { shipCost: -4, escort: 6 }],
  gouverneur: ['Ses canaux et ses greniers lui survivent', { cityGold: 2.5, content: 0.6 }], ambassadeur: ['Ses amitiés ouvrent encore des portes', { trade: 4, secret: 1.5 }], cour: ['Ses écrits instruisent la cour', { techPts: 3, learn: 2 }],
};

export const society = {
  // ---------- chef régional ----------
  /** Une armée sans général suit les ordres du meilleur général du royaume présent dans la même région ; il lui apporte la moitié de son talent. */
  chiefOf(f) {
    if (!f || f.general || !f.units.length || this.isFleet(f)) return null; const r = this.forceSite(f).region; let b = null;
    for (const o of this.forces.values()) { if (o === f || !o.general || o.owner !== f.owner || this.isFleet(o) || this.forceSite(o).region !== r) continue; const g = this.gen.get(o.general); if (g && (!b || g.tact > b.tact)) b = g; } return b;
  },

  // ---------- qui voit-on ----------
  /** Une personne étrangère se voit si son armée est en vue, si l'on a une ambassade chez son maître (gouverneurs), si elle est en poste chez nous, ou si elle commerce dans nos ports. */
  knowsPerson(x, me = this.player) {
    if (!x || x.owner === me || x.status === 'free' || !x.owner) return !!x; if (x.at === me) return true; const f = x.force && this.forces.get(x.force); if (f) return this.forceVisible(f);
    return this.hasEmb(me, x.owner) && (x.region != null || this.seesInto(me, x.owner));
  },
  guestsOf(pid) { const L = []; for (const x of this.gen.values()) if (x.at === pid && x.owner && x.owner !== pid) L.push(x); return L; },
  knownOf(q, me = this.player) { return this.courtOf(q).filter((x) => this.knowsPerson(x, me)).sort((a, b) => b.lvl - a.lvl); },

  // ---------- ambassadeurs reçus ----------
  canAudience(x, me = this.player) { if (!x || x.at !== me) return 'Il n’est pas chez vous'; const l = 12 - (this.t - (x.aud ?? -99)); if (l > 0) return `Déjà reçu : encore ${l} mois`; return this.polities[me].gold < AUDIENCE ? `Or insuffisant (${AUDIENCE})` : null; },
  audience(id, me = this.player) { const x = this.gen.get(id), w = this.canAudience(x, me); if (w) return { ok: false, reason: w }; this.polities[me].gold -= AUDIENCE; x.aud = this.t; const p = this.pair(me, x.owner), g = 2 + Math.round(x.dip / 3); p.rel = clamp(p.rel + g, -100, 100); this.emit(false); return { ok: true, gain: g }; },
  /** Surveiller un ambassadeur : 2 or par mois, ses missions secrètes réussissent moins et finissent par se savoir. */
  watch(id, on, me = this.player) { const x = this.gen.get(id); if (!x || x.at !== me) return false; x.watch = on ? me : null; if (!on) x.known = null; this.emit(false); return true; },
  expel(id, me = this.player) {
    const x = this.gen.get(id); if (!x || x.at !== me) return false; const q = x.owner, p = this.pair(me, q), g = x.known === me ? 3 : 12; this.vacate(x, 2); x.watch = x.known = null; (x.ban ||= {})[me] = this.t; p.rel = clamp(p.rel - g, -100, 100); this.recompute(); this.emit(false); return g;
  },
  watchMonth(notes) {
    for (const x of this.gen.values()) if (x.watch) {
      const me = x.watch, p = this.polities[me]; if (x.at !== me || !p?.alive || p.gold < WATCH) { x.watch = null; x.known = null; continue; } p.gold -= WATCH;
      if (x.job && !['amitie'].includes(x.job.m) && x.known !== me && this.rand() < 0.35) { x.known = me; const r = this.pair(me, x.owner); r.spy = { by: x.owner, t: this.t }; if (me === this.player) notes.push({ type: 'diplo', person: x.id, p: [me, x.owner], text: `Vos hommes surprennent ${x.name}, ambassadeur de ${this.polityName(x.owner)}, en plein complot : l’expulser ne vous coûtera presque rien` }); }
    }
  },

  // ---------- marchands étrangers ----------
  /** Chaque route étrangère qui finit dans une de nos places y amène un marchand, que l'on peut voir et engager. */
  merchantMonth() {
    const me = this.player, seen = new Set(); if (!this.polities[me]?.alive) return;
    for (const p of Object.values(this.polities)) { if (!p.alive || p.id === me) continue; for (const r of p.routes || []) {
      const s = this.sites[r.b], ok = s && s.owner === me && !r.stop; let x = r.m ? this.gen.get(r.m) : null; if (x && (x.status !== 'free' || !ok)) { if (x.shop) x.shop = null; r.m = null; x = null; } if (!ok) continue;
      if (!x) { const c = facCult(POLITIES[p.id].culture), F = BY[c].map((k) => FACT[k]), L = F.filter((f) => f.a === 'marchand'), f = (L.length ? L : F.filter((y) => y.a === 'bourgeois' || y.a === 'marin'))[0]; if (!f) continue; x = this.mkPerson(p.id, 'v', f.s === 'f' || (f.s === 'x' && this.rand() < 0.5), null, f.id); r.m = x.id; }
      { const H = this.netsAt(s.index).filter(([k]) => this.netIn(k, p.id)).sort((a, b) => b[1] - a[1])[0]; x.shop = { at: s.index, res: r.res, from: p.id, net: H ? H[0] : null }; } seen.add(x.id);
    } }
    for (const x of this.gen.values()) if (x.shop && !seen.has(x.id)) x.shop = null;
  },
  merchantsAt(i) { const L = []; for (const x of this.gen.values()) if (x.shop && x.shop.at === i && x.status === 'free') L.push(x); return L; },

  // ---------- débaucher ----------
  poachCost(x, pid) { return Math.round(2.5 * this.hireCost(x, pid)); },
  poachOdds(x) { return clamp(0.08 + (55 - x.loy) * 0.016 + (x.amb - 2) * 0.05 + (x.k !== x.owner ? 0.1 : 0), 0.02, 0.85); },
  canPoach(x, pid = this.player) {
    if (!x || !x.owner || x.owner === pid || x.status !== 'hired') return 'Impossible'; if (pid === this.player && !this.knowsPerson(x, pid)) return 'Vous ne le connaissez pas'; if (!x.fictional && FACT[x.fam].a === 'royale') return 'On n’achète pas un prince'; if (!this.hasEmb(pid, x.owner) && x.at !== pid) return 'Il faut une ambassade chez son maître';
    if (this.courtRoom(pid) <= 0) return 'Votre cour est complète'; const l = POACH_WAIT - (this.t - (x.poach ?? -99)); if (l > 0) return `Il se méfie : encore ${l} mois`; const c = this.poachCost(x, pid); return this.polities[pid].gold < c ? `Or insuffisant (${c})` : null;
  },
  /** L'or n'est versé en entier que s'il accepte ; un refus s'ébruite. */
  poach(id, pid = this.player, notes = this.pendingNotes) {
    const x = this.gen.get(id), w = this.canPoach(x, pid); if (w) return { ok: false, reason: w }; const q = x.owner, c = this.poachCost(x, pid), p = this.pair(pid, q), win = this.rand() < this.poachOdds(x); x.poach = this.t;
    this.polities[pid].gold -= win ? c : Math.round(c * 0.2); p.rel = clamp(p.rel - (win ? 12 : 5), -100, 100);
    if (win) { this.vacate(x, 2); x.watch = x.known = null; x.owner = pid; x.loy = 58; x.seen = this.t; this.poachN = (this.poachN || 0) + 1; }
    if (notes && q === this.player) notes.push({ type: 'gov', person: x.id, p: [pid, q], text: win ? `${x.name} vous quitte pour la cour de ${this.polityName(pid)}` : `${this.polityName(pid)} a tenté d’acheter ${x.name}, qui a refusé` });
    this.recompute(); this.emit(false); return { ok: true, win };
  },
  aiPoach(pid) {
    const p = this.polities[pid]; if (p.gold < 900 || p.net < 20 || this.rand() > 0.03 || this.courtRoom(pid) <= 1) return; let b = null;
    for (const e of this.embList(pid)) if (!this.friendly(pid, e.q) && !(e.q === this.player && this.t < 24)) for (const x of this.courtOf(e.q)) if (x.loy < 45 && !this.canPoach(x, pid) && p.gold > 4 * this.poachCost(x, pid) && (!b || x.lvl > b.lvl)) b = x; if (b) this.poach(b.id, pid);
  },

  // ---------- rivalités ----------
  /** Factions rivales présentes ensemble à la cour, avec l'influence de chacune. */
  feuds(pid, W = this.facPower(pid)) {
    const L = Object.keys(W), out = []; for (const [a, b] of RIVALS) { const A = L.filter((f) => FACT[f].a === a).sort((x, y) => W[y] - W[x])[0], B = L.filter((f) => FACT[f].a === b).sort((x, y) => W[y] - W[x])[0]; if (A && B && Math.min(W[A], W[B]) >= 0.25) out.push([A, B]); } return out;
  },
  /** Effet sur la loyauté visée d'un membre de la faction : la force du rival pèse, la faveur du souverain aussi. */
  feudAim(pid, fam, W, F) { let v = 0; for (const [a, b] of F) if (fam === a || fam === b) v -= 7 * W[fam === a ? b : a]; const c = this.polities[pid].favor; if (c && this.t - c.t < FAVOR) v += fam === c.f ? 10 : fam === c.v ? -14 : 0; return v; },
  /** Le souverain tranche en faveur de l'une, pour trois ans. */
  favor(f, v, pid = this.player) { const p = this.polities[pid]; if (p.favor && this.t - p.favor.t < 12) return { ok: false, reason: `Vous venez de trancher : encore ${12 - this.t + p.favor.t} mois` }; p.favor = { f, v, t: this.t }; for (const x of this.courtOf(pid)) x.loy = clamp(x.loy + (x.fam === f ? 6 : x.fam === v ? -8 : 0), 0, 100); this.emit(false); return { ok: true }; },

  // ---------- grands personnages ----------
  /** Métier où il a passé le plus de temps. */
  mainPost(x) { const Y = x.yrs || {}, k = Object.keys(Y).filter((q) => q !== 'voyage').sort((a, b) => Y[b] - Y[a])[0]; return k && Y[k] ? k : 'cour'; },
  glory(x) { const y = Object.entries(x.yrs || {}).reduce((a, [k, n]) => a + (k === 'cour' || k === 'voyage' ? 0.2 : 1) * n, 0) / 12; return Math.round(3 * x.lvl + 1.5 * (x.vt || 0) + 2 * (x.ms || 0) + 0.6 * y); },
  /** Exceptionnel : niveau 9 au moins et cinq ans de poste. */
  isGreat(x) { return x.lvl >= 9 && Object.entries(x.yrs || {}).reduce((a, [k, n]) => a + (k === 'cour' || k === 'voyage' ? 0 : n), 0) >= 60; },
  /** À appeler juste avant qu'une personne en service disparaisse : chronique du règne, et bonus durable si elle était exceptionnelle. */
  farewell(x, why, notes = this.pendingNotes) {
    const pid = x.owner, p = this.polities[pid]; if (!p) return; const post = this.mainPost(x);
    if (pid === this.player) { (this.chron ||= []).push({ id: x.id, name: x.name, fam: x.fam, female: !!x.female, k: x.k, pk: x.pk, fictional: !!x.fictional, gv: x.gv, lvl: x.lvl, post, vt: x.vt || 0, ms: x.ms || 0, g: this.glory(x), age: this.ageOf(x), y: this.date.year, why }); this.chron.sort((a, b) => b.g - a.g); this.chron.length = Math.min(this.chron.length, 30); }
    if (why === 'traître' || !this.isGreat(x)) return; const [txt, b] = LEGACY[post] || LEGACY.cour, n = (p.legs ||= []).filter((l) => l.post === post).length, k = (1 + (x.lvl - 9) * 0.5) / (1 + n), B = {}; for (const q in b) B[q] = Math.round(b[q] * k * 10) / 10;
    p.legs.push({ name: x.name, post, txt, b: B, y: this.date.year, lvl: x.lvl }); this.legN = (this.legN || 0) + 1; if (pid === this.player && notes) notes.push({ type: 'gov', person: x.id, text: `${x.name} laisse un héritage durable. ${txt}` });
  },
  /** Bonus nationaux laissés par les grands personnages disparus. */
  legacyBonus(pid) { const o = {}; for (const l of this.polities[pid]?.legs || []) for (const k in l.b) o[k] = (o[k] || 0) + l.b[k]; return o; },
  /** Les plus grands du règne, morts ou en service. */
  hallOf(n = 8) { return [...(this.chron || []), ...this.courtOf(this.player).map((x) => ({ id: x.id, name: x.name, fam: x.fam, female: !!x.female, k: x.k, pk: x.pk, fictional: !!x.fictional, gv: x.gv, lvl: x.lvl, post: this.mainPost(x), vt: x.vt || 0, ms: x.ms || 0, g: this.glory(x), age: this.ageOf(x), y: null }))].sort((a, b) => b.g - a.g).slice(0, n); },
};
