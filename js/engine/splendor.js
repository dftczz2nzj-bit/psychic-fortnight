// Où part l'or : train de vie de la cour, grands monuments, pillage du trésor quand une capitale tombe.
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';
const NAMES = { eu: 'Grande cathédrale', ar: 'Grande mosquée', pe: 'Place royale', mu: 'Grand mausolée', hi: 'Grand temple', sk: 'Temple d’or', bu: 'Grande pagode', zh: 'Palais impérial', ja: 'Grand château', ko: 'Grand palais', ma: 'Grande mosquée', no: 'Tente d’or', af: 'Grand palais', tr: 'Grande maison commune' };
export const MONUMENT_MONTHS = 24, LOOT = 0.5;

/** Priorités de la cour : avantages (mêmes clés que les ressources), payés 8 % du revenu chaque mois. */
export const COURTS = {
  savante: { name: 'Cour savante', nat: { techPts: 40, content: 2 }, text: 'technologie +40 %, contentement +2' },
  noblesse: { name: 'Noblesse rurale', nat: { popGrowth: 40, provisions: -20, content: 4 }, text: 'croissance +40 %, armées 20 % plus sobres, contentement +4' },
  bourgeoisie: { name: 'Bourgeoisie urbaine', nat: { cityGold: 12, portGold: 15, trade: 15, buildCost: -10 }, text: 'impôts des villes +12 %, ports +30 %, chantiers −10 %' },
  militaire: { name: 'Élite militaire', nat: { upkeep: -15, cavCost: -20, artCost: -20, mercCost: -30 }, text: 'entretien des troupes −15 %, cavalerie et artillerie −20 %, mercenaires −15 %' },
};
export const COURT_LOCK = 36;

export const splendor = {
  courtFee(pid) { const p = this.polities[pid]; return p.courtP ? Math.max(10, 0.08 * Math.max(0, p.income || 0)) : 0; },
  courtNat(pid) { return COURTS[this.polities[pid].courtP]?.nat || null; },
  /** Change la priorité de la cour (null = cour modeste) ; une nouvelle cour s'installe pour 3 ans. */
  setCourt(pid, key) {
    const p = this.polities[pid]; if ((p.courtP || null) === (key || null) || (key && !COURTS[key])) return false;
    if (key && p.courtT != null && this.t - p.courtT < COURT_LOCK) return false;
    p.courtP = key || null; if (key) p.courtT = this.t;
    this.recompute(); this.emit(false); return true;
  },
  aiCourt(pid, prof) {
    const p = this.polities[pid];
    if (p.courtP) { if (p.gold < 80 && p.net < 0) this.setCourt(pid, null); return; }
    if (this.t < 6 || p.gold < 1200 || p.net < 30) return;
    this.setCourt(pid, POLITIES[pid].culture === 'eu' ? 'bourgeoisie' : { expansionniste: 'militaire', opportuniste: 'militaire', marchand: 'bourgeoisie', defensif: 'noblesse', religieux: 'savante' }[prof] || 'noblesse');
  },

  /** Trésor au-delà duquel la cour et la noblesse réclament leur part : dépend de la taille du royaume, un petit pays n'est presque pas touché. */
  courtFree(pid) { return 2000 + 25 * this.points(pid, true); },
  /** Coût mensuel : priorité de la cour + 4 % de ce qui dépasse. */
  courtCost(pid) { return this.courtFee(pid) + Math.max(0, this.polities[pid].gold - this.courtFree(pid)) * 0.04; },

  monumentsOf(pid) { let n = 0; for (const s of this.sites) if (s.owner === pid && s.monument) n++; return n; },
  monumentName(s) { return NAMES[s.owner ? POLITIES[s.owner].culture : s.culture] || 'Grand monument'; },
  canMonument(i, pid = this.player) {
    const s = this.sites[i], no = (reason) => ({ ok: false, reason });
    if (!s || s.owner !== pid) return no('Ce lieu n’est pas à vous');
    if (s.monument) return no('Déjà bâti');
    if (s.kind !== 'ville' || s.lv.urb < 4) return no('Il faut une ville de niveau 4');
    if (this.sites.some((x) => x.owner === pid && x.queue.some((q) => q.kind === 'monument'))) return no('Un seul grand chantier à la fois');
    return { ok: true, cost: 6000 * (1 + this.monumentsOf(pid)), months: MONUMENT_MONTHS };
  },
  buildMonument(i, pid = this.player) {
    const c = this.canMonument(i, pid), p = this.polities[pid]; if (!c.ok || p.gold < c.cost) return false;
    p.gold -= c.cost; this.sites[i].queue.push({ kind: 'monument', left: c.months, cost: c.cost });
    this.recompute(); this.emit(false); return true;
  },
  finishMonument(s, notes) {
    s.monument = this.monumentName(s); const p = this.polities[s.owner]; if (!p) return;
    p.rep = clamp(p.rep + 10, 0, 100);
    for (const pr of this.pairs.values()) if ((pr.a === s.owner || pr.b === s.owner) && !pr.war) pr.rel = clamp(pr.rel + 5, -100, 100);
    notes.push({ type: 'build', site: s.index, p: [s.owner], text: `${s.monument} de ${s.name} : ${this.polityName(s.owner)} éblouit ses voisins` });
  },
  /** Contentement dans tout le royaume : +2 par monument, +10 au plus ; +15 dans la ville elle-même. */
  monumentJoy(s) { return (s.monument ? 15 : 0) + Math.min(10, 2 * (this._mon?.[s.owner] || 0)); },
  countMonuments() { this._mon = {}; for (const s of this.sites) if (s.monument && s.owner) this._mon[s.owner] = (this._mon[s.owner] || 0) + 1; },
  aiMonument(pid, owned) {
    const p = this.polities[pid]; if (p.camp || p.gold < 9000 || this.rand() > 0.1) return;
    const b = owned.filter((s) => s.kind === 'ville' && s.lv.urb >= 4 && !s.monument).sort((a, b) => (b.index === p.capital) - (a.index === p.capital) || b.pop - a.pop)[0]; if (!b) return;
    const c = this.canMonument(b.index, pid); if (c.ok && p.gold > c.cost + 3000) this.buildMonument(b.index, pid);
  },

  /** Capitale : la ville historique si le royaume la tient, sinon sa plus grande ville. */
  capitalOf(pid) {
    const p = this.polities[pid]; if (!p) return null;
    if (p.capital != null && this.sites[p.capital]?.owner === pid) return p.capital;
    let b = null; for (const s of this.sites) { if (s.owner !== pid || s.kind === 'pont') continue; if (s.name === POLITIES[pid].capital) { b = s; break; } if (!b || s.pop > b.pop) b = s; }
    return (p.capital = b ? b.index : null);
  },
  /** La capitale tombe : la moitié du trésor change de mains ; si c'était le dernier lieu, tout. */
  sackTreasury(winner, loser, s, notes) {
    const a = this.polities[winner], b = this.polities[loser]; if (!a || !b) return;
    const last = this.countOwned(loser) === 0, cap = b.capital === s.index; if (!last && !cap) return;
    const g = Math.floor(Math.max(0, b.gold) * (last ? 1 : LOOT)); b.gold -= g; a.gold += g; if (cap) b.capital = null;
    this.sackN = (this.sackN || 0) + 1; this.sackG = (this.sackG || 0) + g;
    notes.push({ type: 'capture', site: s.index, p: [winner, loser], text: `${s.name}, capitale de ${this.polityName(loser)}, tombe : ${this.polityName(winner)} emporte ${g.toLocaleString('fr-FR')} or` });
  },
};
