// La mer rapporte : convois marchands, corsaires, péages des détroits, expéditions de prestige ; et régiments loués.
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';
import { Heap } from './campaign.js';

export const STRAITS = { 'Détroit de Malacca': 'Malacca', 'Bab el-Mandeb': 'Bab el-Mandeb', 'Golfe Persique': 'le golfe Persique', 'Détroit de la Sonde': 'la Sonde', 'Détroit de Makassar': 'Makassar', 'Détroit de Taïwan': 'Taïwan', 'Détroit de Corée': 'la Corée' };
export const CONVOY_COST = 250, EXPED_COST = 2500, EXPED_MONTHS = 12, EXPED_WAIT = 60, HIRE_PAY = 12, HIRE_MONTHS = 24, STRAIT_FIX = 15, STRAIT_TAX = 0.25;
const CORSAIRS = new Set(['ac', 'om', 'ma', 'bg']);
const segDist = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };

export const naval = {
  // ---------- routes ----------
  /** Trajet maritime entre deux ports (liste de lieux) et longueur en km ; indépendant du propriétaire, gardé en mémoire. */
  seaRoute(a, b) {
    const C = this._sr || (this._sr = new Map()), k = a < b ? a + '|' + b : b + '|' + a; if (C.has(k)) return C.get(k);
    const adj = this.seaNet(), D = new Map([[a, 0]]), P = new Map(), H = new Heap(); H.push(0, a); let r = null;
    while (H.size) { const [d, u] = H.pop(); if (d > D.get(u)) continue; if (u === b) { const path = [b]; while (path[0] !== a) path.unshift(P.get(path[0])); r = { path, km: d }; break; } if (d > 9000) break; for (const e of adj[u]) { const n = d + e.km; if (n < (D.get(e.to) ?? Infinity)) { D.set(e.to, n); P.set(e.to, u); H.push(n, e.to); } } }
    if (r) r.straits = this.straitList().filter((s) => r.path.some((x, i) => i && segDist(s, this.sites[r.path[i - 1]], this.sites[x]) < 1.6)).map((s) => s.index);
    C.set(k, r); return r;
  },
  straitList() { return this._st || (this._st = this.sites.filter((s) => s.kind === 'mer' && STRAITS[s.name])); },
  /** Maître d'un détroit : la plus forte place portuaire à proximité (port 2 au moins). */
  straitHolder(st) {
    let best = null, v = 0; for (const i of this.coastIdx()) { const s = this.sites[i]; if (!s.owner || s.lv.port < 2 || Math.hypot(s.x - st.x, s.y - st.y) > 5) continue; const n = s.lv.port * 2 + s.lv.def + s.wall + 2 * this.shipsAt(s.owner, s); if (n > v) { v = n; best = s; } }
    return best;
  },

  // ---------- convois ----------
  convoyValue(a, b) { const r = this.seaRoute(a, b); if (!r) return 0; const A = this.sites[a], B = this.sites[b]; return Math.round((3 + 1.5 * (A.lv.port + B.lv.port) + Math.min(12, r.km / 350) + (A.res && B.res && A.res !== B.res ? 4 : 0)) * (1 + 0.1 * (A.owner ? this.palaceLv(A.owner, 'cartes') : 0))); },
  convoyMax(pid) { return Math.min(8, this.sites.filter((s) => s.owner === pid && s.lv.port >= 2).length); },
  canConvoy(a, b, pid = this.player) {
    const A = this.sites[a], B = this.sites[b], p = this.polities[pid], no = (reason) => ({ ok: false, reason }), L = p.convoys || [];
    if (!A || !B || a === b || A.owner !== pid || A.lv.port < 2) return no('Il faut un port de niveau 2'); if (!B.owner || B.lv.port < 1) return no('Pas de port à l’arrivée');
    if (L.some((c) => c.a === a)) return no('Ce port arme déjà un convoi'); if (L.length >= this.convoyMax(pid)) return no('Un convoi par grand port, huit au plus');
    if (B.owner !== pid && (this.atWar(pid, B.owner) || this.pair(pid, B.owner).rel < -30)) return no('Port hostile'); if (!this.seaRoute(a, b)) return no('Aucune route'); return { ok: true };
  },
  openConvoy(a, b, pid = this.player) { const p = this.polities[pid]; if (!this.canConvoy(a, b, pid).ok || p.gold < CONVOY_COST) return false; p.gold -= CONVOY_COST; (p.convoys ||= []).push({ a, b, t: this.t }); this.recompute(); this.emit(false); return true; },
  closeConvoy(k, pid = this.player) { (this.polities[pid].convoys || []).splice(k, 1); this.recompute(); this.emit(false); },
  /** Meilleures destinations encore libres. */
  convoyIdeas(pid, n = 5) {
    const L = [], used = new Set((this.polities[pid].convoys || []).map((c) => c.a)), to = this.coastIdx().filter((i) => this.sites[i].owner && this.sites[i].lv.port > 0);
    for (const s of this.sites) { if (s.owner !== pid || s.lv.port < 2 || used.has(s.index)) continue; let b = null; for (const i of to) { const x = this.sites[i]; if (i === s.index || (x.owner !== pid && (this.atWar(pid, x.owner) || this.pair(pid, x.owner).rel < -30))) continue; const v = this.convoyValue(s.index, i); if (!b || v > b.v) b = { a: s.index, b: i, v }; } if (b) L.push(b); }
    return L.sort((x, y) => y.v - x.v).slice(0, n);
  },

  // ---------- mois en mer ----------
  corsairPorts() { return this.sites.filter((s) => s.course && s.owner && s.lv.port > 0 && this.shipsAt(s.owner, s) > 0); },
  setCourse(i, on, pid = this.player) { const s = this.sites[i]; if (s.owner !== pid || !s.lv.port) return false; s.course = !!on; this.cartazMonth(); this.recompute(); this.emit(false); return true; },
  navalMonth(notes) {
    const P = this.polities, N = (x) => this.polityName(x), hold = new Map(), lairs = this.corsairPorts(); this.straitHold = {};
    for (const p of Object.values(P)) { p.seaIn = 0; p.seaOut = 0; }
    for (const st of this.straitList()) { const h = this.straitHolder(st); if (h) { hold.set(st.index, h.owner); this.straitHold[st.index] = h.owner; P[h.owner].seaIn += STRAIT_FIX; } }
    for (const p of Object.values(P)) {
      if (!p.convoys) continue; if (!p.alive) { p.convoys = []; continue; }
      p.convoys = p.convoys.filter((c) => { const A = this.sites[c.a], B = this.sites[c.b]; if (A.owner === p.id && A.lv.port >= 2 && B.owner && B.lv.port > 0 && (B.owner === p.id || !this.atWar(p.id, B.owner))) return true; if (p.id === this.player) notes.push({ type: 'gold', site: c.a, text: `Convoi ${A.name} – ${B.name} interrompu` }); return false; });
      for (const c of p.convoys) {
        const r = this.seaRoute(c.a, c.b), B = this.sites[c.b]; let v = this.convoyValue(c.a, c.b); c.stop = 0; if (!r) continue;
        for (const s of r.straits) { const h = hold.get(s); if (!h || h === p.id || this.friendly(h, p.id)) continue; if (this.atWar(h, p.id)) { c.stop = 1; break; } const g = v * STRAIT_TAX; v -= g; P[h].seaIn += g; }
        if (c.stop) { c.v = 0; continue; }
        if (B.owner !== p.id) { P[B.owner].seaIn += v * 0.3; const q = this.pair(p.id, B.owner); q.rel = clamp(q.rel + 0.1, -100, 100); }
        p.seaIn += v; c.v = Math.round(v); if (p.id === this.player) this.lanes.set(`c${c.a}|${c.b}`, { a: c.a, b: c.b, t: this.t, owner: p.id });
        const esc = this.sites[c.a].course ? 0 : this.shipsAt(p.id, this.sites[c.a]);
        for (const L of lairs) {
          const o = L.owner; if (o === p.id || this.friendly(o, p.id) || this.pactBlocksWar(o, p.id)) continue;
          if (!r.path.some((x, i) => i && segDist(L, this.sites[r.path[i - 1]], this.sites[x]) < 6)) continue;
          const n = this.shipsAt(o, L); if (this.rand() > Math.min(0.06, 0.013 * n) / (1 + 0.7 * esc)) continue;
          const q = this.pair(o, p.id);
          if (esc > 0 && this.rand() < 0.12 * esc) { const u = this.garrisonUnits(L).find((x) => x.cls === 'ship'); if (u) { this.removeUnit(u.id); notes.push({ type: 'battle', p: [o, p.id], text: `L’escorte de ${N(p.id)} coule un corsaire de ${N(o)}` }); } continue; }
          const loot = Math.max(0, Math.floor(Math.min(P[p.id].gold, v * 3))); P[p.id].gold -= loot; P[o].gold += loot + 10; this.raidN = (this.raidN || 0) + 1;
          if (!this.atWar(o, p.id)) { q.rel = clamp(q.rel - 6, -100, 100); q.pirate = { by: o, t: this.t }; P[o].rep = clamp(P[o].rep - 0.5, 0, 100); }
          notes.push({ type: 'gold', p: [o, p.id], text: `Des corsaires de ${N(o)} prennent le convoi ${this.sites[c.a].name} – ${B.name} (${loot} or)` }); break;
        }
      }
    }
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
    if (p.gold > 600 && (p.convoys || []).length < this.convoyMax(pid) && this.rand() < 0.2) { const c = this.convoyIdeas(pid, 1)[0]; if (c && c.v >= 10) this.openConvoy(c.a, c.b, pid); }
    if (p.gold > 7000 && !p.camp && this.rand() < 0.06) { const c = this.canExped(pid); if (c.ok) this.launchExped(pid); else { const b = owned.filter((s) => s.lv.port >= 3).sort((a, b) => b.lv.port - a.lv.port)[0]; if (b && !p.exped && (p.expedT == null || t - p.expedT >= EXPED_WAIT)) { p.gold -= 600; for (let i = 0; i < 2; i++) this.makeUnit(pid, 'ship', b, { merc: true }); } } }
    if (this.warsOf(pid).length && p.gold > 1200 && this.rand() < 0.25) { const c = Object.keys(this.polities).filter((q) => q !== pid && q !== this.player && this.polities[q].alive && !this.warsOf(q).length && this.polities[q].gold < 5000 && this.evalHire(q, pid).ok).sort((a, b) => this.polities[a].gold - this.polities[b].gold)[0]; if (c) this.signHire(c, pid); }
  },
};
