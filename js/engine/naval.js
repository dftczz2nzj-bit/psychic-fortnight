// La mer : corsaires, maîtres des détroits, expéditions de prestige ; et régiments loués.
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';

export const STRAITS = { 'Détroit de Malacca': 'Malacca', 'Bab el-Mandeb': 'Bab el-Mandeb', 'Golfe Persique': 'le golfe Persique', 'Détroit de la Sonde': 'la Sonde', 'Détroit de Makassar': 'Makassar', 'Détroit de Taïwan': 'Taïwan', 'Détroit de Corée': 'la Corée' };
export const EXPED_COST = 2500, EXPED_MONTHS = 12, EXPED_WAIT = 60, HIRE_PAY = 12, HIRE_MONTHS = 24, STRAIT_FIX = 15;
const CORSAIRS = new Set(['ac', 'om', 'ma', 'bg']);

export const naval = {
  // ---------- routes ----------
  straitList() { return this._st || (this._st = this.sites.filter((s) => s.kind === 'mer' && STRAITS[s.name])); },
  /** Maître d'un détroit : la plus forte place portuaire à proximité (port 2 au moins). */
  straitHolder(st) {
    let best = null, v = 0; for (const i of this.coastIdx()) { const s = this.sites[i]; if (!s.owner || s.lv.port < 2 || Math.hypot(s.x - st.x, s.y - st.y) > 5) continue; const n = s.lv.port * 2 + s.lv.def + s.wall + 2 * this.shipsAt(s.owner, s); if (n > v) { v = n; best = s; } }
    return best;
  },

  // ---------- mois en mer ----------
  corsairPorts() { return this.sites.filter((s) => s.course && s.owner && s.lv.port > 0 && this.shipsAt(s.owner, s) > 0); },
  setCourse(i, on, pid = this.player) { const s = this.sites[i]; if (s.owner !== pid || !s.lv.port) return false; s.course = !!on; this.cartazMonth(); this.recompute(); this.emit(false); return true; },
  navalMonth(notes) {
    const P = this.polities; this.straitHold = {};
    for (const p of Object.values(P)) { p.seaIn = 0; p.seaOut = 0; }
    for (const st of this.straitList()) { const h = this.straitHolder(st); if (h) { this.straitHold[st.index] = h.owner; P[h.owner].seaIn += STRAIT_FIX; } }
    this.expedMonth(notes); this.hireMonth(notes);
  },

  // ---------- expédition de prestige ----------
  canExped(pid = this.player) {
    const p = this.polities[pid], no = (reason) => ({ ok: false, reason }); if (p.exped) return no('Une flotte est déjà en route'); if (p.expedT != null && this.t - p.expedT < EXPED_WAIT) return no(`Prochaine dans ${EXPED_WAIT - (this.t - p.expedT)} mois`);
    const b = this.sites.filter((s) => s.owner === pid && s.lv.port >= 3 && this.shipsAt(pid, s) >= 3).sort((x, y) => this.shipsAt(pid, y) - this.shipsAt(pid, x))[0]; if (!b) return no('Il faut un port de niveau 3 et 3 navires sur place'); return { ok: true, base: b.index };
  },
  launchExped(pid = this.player) { const c = this.canExped(pid), p = this.polities[pid]; if (!c.ok || p.gold < EXPED_COST) return false; p.gold -= EXPED_COST; p.exped = { t: this.t, base: c.base }; p.expedT = this.t; this.expedN = (this.expedN || 0) + 1; (this.pendingNotes || []).push({ type: 'diplo', p: [pid], text: `${this.polityName(pid)} envoie une grande flotte de prestige` }); this.recompute(); this.emit(false); return true; },
  expedMonth(notes) {
    for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.exped || this.t - p.exped.t < EXPED_MONTHS) continue; const e = p.exped; p.exped = null; if (!p.alive) continue;
      const near = new Map(); for (const i of this.coastIdx()) { const s = this.sites[i]; if (!s.owner || s.owner === pid) continue; const r = Math.hypot(s.x - this.sites[e.base].x, s.y - this.sites[e.base].y); if (r < (near.get(s.owner) ?? 45)) near.set(s.owner, r); }
      const won = []; let gifts = 0, seen = 0; const my = this.power(pid);
      for (const [q] of [...near].sort((a, b) => a[1] - b[1])) {
        if (seen >= 8 || this.atWar(pid, q)) continue; seen++; const r = this.pair(pid, q); r.rel = clamp(r.rel + 18, -100, 100);
        const g = Math.round(this.polities[q].gold * 0.05); this.polities[q].gold -= g; gifts += g;
        if (q !== this.player && POLITIES[q].culture !== 'eu' && !this.lordOf(q) && !this.lordOf(pid) && !this.vassalsOf(q).length && !r.alliance && this.power(q) < my * 0.4 && r.rel > 0 && this.rand() < 0.45) { r.lord = pid; r.vassal = q; r.passage = true; r.chauth = null; this._lc = null; won.push(this.polityName(q)); }
      }
      p.gold += gifts; p.rep = clamp(p.rep + 8, 0, 100); this.dirty = true;
      notes.push({ type: 'diplo', p: [pid], text: `La flotte de ${this.polityName(pid)} revient : ${seen} royaumes visités, ${gifts} or de présents${won.length ? `, nouveaux tributaires : ${won.join(', ')}` : ''}` });
    }
  },

  // ---------- régiments loués ----------
  /** Garnisons en surplus qu'un royaume peut louer. */
  spareUnits(pid) { const L = []; for (const s of this.sites) { if (s.owner !== pid || s.siege) continue; const u = this.garrisonUnits(s).filter((x) => x.cls !== 'ship' && !x.lentBy); L.push(...u.slice(Math.max(1, Math.ceil((s.lv.def + s.wall) / 3)))); } return L; },
  evalHire(lender, client) {
    const no = (reason) => ({ ok: false, reason }), p = this.pair(lender, client); if (p.war) return no('En guerre'); if (!this.linked(lender, client)) return no('Il faut d’abord une ambassade'); if (p.hire) return no('Contrat déjà en cours');
    if (this.spareUnits(lender).length < 3) return no('Pas assez de régiments en réserve'); if (this.polities[client].gold < HIRE_PAY * 3 * 6) return no('Trésor trop maigre'); if (p.rel < -20) return no('Relations trop mauvaises (−20 requis)'); return { ok: true };
  },
  signHire(lender, client) {
    const p = this.pair(lender, client), cap = this.sites[this.capitalOf(client)], L = this.spareUnits(lender).slice(0, 5); if (!cap || !L.length) return;
    for (const u of L) { const s = this.sites[u.site]; s.garrison = s.garrison.filter((x) => x !== u.id); u.owner = client; u.site = cap.index; u.lentBy = lender; cap.garrison.push(u.id); }
    p.hire = { from: lender, to: client, t: this.t, n: L.length }; p.rel = clamp(p.rel + 5, -100, 100); this.hireN = (this.hireN || 0) + 1;
    (this.pendingNotes || []).push({ type: 'diplo', p: [lender, client], text: `${this.polityName(lender)} loue ${L.length} régiments à ${this.polityName(client)}` });
  },
  /** Fin de contrat : les survivants rentrent chez eux. */
  endHire(p) {
    const h = p.hire; if (!h) return; p.hire = null; const home = this.polities[h.from]?.alive ? this.sites[this.capitalOf(h.from)] : null;
    for (const u of [...this.units.values()]) if (u.lentBy === h.from && u.owner === h.to) { const o = { men: u.men, tech: u.tech, vet: u.vet, cult: u.cult, cls: u.cls }; this.removeUnit(u.id); if (home) { const x = this.makeUnit(h.from, o.cls, home, { tech: o.tech, vet: o.vet, cult: o.cult }); x.men = Math.min(x.max, o.men); } }
  },
  hireMonth() {
    for (const p of this.pairs.values()) {
      const h = p.hire; if (!h) continue; const left = [...this.units.values()].filter((u) => u.lentBy === h.from && u.owner === h.to).length;
      if (left < h.n && this.polities[h.from]?.alive) { const g = Math.min(this.polities[h.to].gold, 40 * (h.n - left)); this.polities[h.to].gold -= g; this.polities[h.from].gold += g; h.n = left; }   // prix du sang
      if (!left || this.t - h.t >= HIRE_MONTHS || !this.polities[h.from]?.alive || !this.polities[h.to]?.alive || this.polities[h.to].gold < 20) this.endHire(p);
    }
  },

  // ---------- IA ----------
  aiNaval(pid, owned) {
    const p = this.polities[pid], t = this.t; if (t < 6) return; const cors = CORSAIRS.has(pid);
    if (t % 4 === 0) for (const s of owned) if (s.lv.port > 0) { const big = s.lv.port >= 3 && s.lv.def >= 2 && p.cartaz; s.course = !big && (cors || (this.warsOf(pid).length > 0 && POLITIES[pid].culture !== 'eu' && p.gold < 1500)); if (cors && !big && p.gold > 700 && this.shipsAt(pid, s) < 2 && this.rand() < 0.15) { p.gold -= 300; this.makeUnit(pid, 'ship', s, { merc: true }); } }
    if (p.gold > 7000 && !p.camp && this.rand() < 0.06) { const c = this.canExped(pid); if (c.ok) this.launchExped(pid); else { const b = owned.filter((s) => s.lv.port >= 3).sort((a, b) => b.lv.port - a.lv.port)[0]; if (b && !p.exped && (p.expedT == null || t - p.expedT >= EXPED_WAIT)) { p.gold -= 600; for (let i = 0; i < 2; i++) this.makeUnit(pid, 'ship', b, { merc: true }); } } }
    if (this.warsOf(pid).length && p.gold > 1200 && this.rand() < 0.25) { const c = Object.keys(this.polities).filter((q) => q !== pid && q !== this.player && this.polities[q].alive && !this.warsOf(q).length && this.polities[q].gold < 5000 && this.evalHire(q, pid).ok).sort((a, b) => this.polities[a].gold - this.polities[b].gold)[0]; if (c) this.signHire(c, pid); }
  },
};
