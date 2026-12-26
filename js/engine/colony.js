// Colonies militaires (terres hostiles), rançon des régions conquises, lien des Européens avec leur métropole.
import { POLITIES } from '../data/polities.js';
import { weatherOfSite } from '../climat.js';
import { TECH_ART_MIN } from '../data/troops.js';
import { clamp } from './util.js';

export const COLONY_UP = 15;
/** Contribution à la métropole (% du revenu) et soutien correspondant. */
export const METRO = [
  { name: 'Autonomie', pct: 0, text: 'aucun soutien' },
  { name: 'Allégeance', pct: 5, text: 'renforts et subsides aux petits comptoirs' },
  { name: 'Compagnie protégée', pct: 12, text: '10 colons par mois, technologie +10 %, officiers corrects' },
  { name: 'Colonie royale', pct: 20, text: '25 colons par mois, technologie +20 %, généraux et gouverneurs habiles' },
  { name: 'Joyau de la couronne', pct: 30, text: '50 colons par mois, technologie +35 %, généraux et gouverneurs d’exception' },
];
const TECH = [0, 0, 10, 20, 35], SETTLERS = [0, 0, 10, 25, 50], GIFT = [0, 1, 1.25, 1.5, 1.75], EVERY = [0, 0, 48, 36, 24], LVL = [0, 0, 3, 5, 7];

export const colony = {
  // ---------- terres hostiles ----------
  /** Terre hostile : haute montagne, désert ou grand froid. */
  harsh(s) { if (s._harsh === undefined) { const w = weatherOfSite(s, 0); s._harsh = s.kind !== 'mer' && s.kind !== 'pont' && (w.alt >= 10 || w.ar >= 0.7 || w.T < -8); } return s._harsh; },
  coloniesOf(pid) { let n = 0; for (const s of this.sites) if (s.owner === pid && s.colony) n++; return n; },
  canColony(i, pid = this.player) {
    const s = this.sites[i], no = (reason) => ({ ok: false, reason });
    if (!s || s.owner !== pid) return no('Ce lieu n’est pas à vous');
    if (!this.harsh(s)) return no('Réservé aux terres hostiles');
    if (s.colony) return no('Déjà colonisé'); if (s.slots >= 4) return no('Lieu déjà bien développé');
    if (this.garrisonUnits(s).filter((u) => u.cls !== 'ship').length < 2) return no('Il faut 2 unités en garnison');
    return { ok: true, cost: Math.round(1200 * (1 + 0.2 * this.coloniesOf(pid))) };
  },
  /** Deux unités de la garnison deviennent des soldats-colons ; le lieu gagne un emplacement. */
  foundColony(i, pid = this.player) {
    const c = this.canColony(i, pid), p = this.polities[pid], s = this.sites[i]; if (!c.ok || p.gold < c.cost) return false;
    p.gold -= c.cost;
    for (const u of this.garrisonUnits(s).filter((u) => u.cls !== 'ship').sort((a, b) => a.men - b.men).slice(0, 2)) { s.pop += u.men; this.removeUnit(u.id); }
    s.slots++; s.colony = { t: this.t, late: 0 }; s.content = Math.max(s.content, 50);
    this.recompute(); this.emit(true); return true;
  },
  colonyMonth(s, pol, notes) {
    const c = s.colony; s.food += 5;   // les soldats-colons cultivent leurs champs
    if (!(pol.unpaid > 0)) { c.late = 0; return; }
    s.content = Math.max(0, s.content - 6); if (++c.late < 6) return;
    s.colony = null; s.slots--; s.queue = s.queue.filter((q) => q.kind !== 'build' || s.lv[q.cat] > 0 || q.cat === 'port');
    if (this.usedSlots(s) > s.slots) { const k = ['rel', 'urb', 'res', 'def'].filter((k) => s.lv[k] > 0).sort((a, b) => s.lv[a] - s.lv[b])[0]; s.lv[k] = 0; if (k === 'def') s.wall = 0; }
    s.pop = Math.round(s.pop * 0.7);
    if (s.owner === this.player) notes.push({ type: 'revolt', site: s.index, text: `Colonie de ${s.name} abandonnée : la solde n’est plus payée` });
  },
  aiColony(pid, owned) {
    const p = this.polities[pid]; if (p.camp || p.net < 60 || p.gold < 3200 || this.rand() > 0.12) return;
    const b = owned.filter((s) => !s.colony && s.slots < 4 && this.harsh(s)).map((s) => [this.fortValue(pid, s) + (5 - s.tier) * 0.4 + this.rand(), s]).sort((a, b) => b[0] - a[0])[0]; if (!b) return;
    const s = b[1]; for (let n = this.garrisonUnits(s).filter((u) => u.cls !== 'ship').length; n < 3 && (s.lv.urb || s.lv.def || s.lv.res); n++) { const c = this.recruitCost(pid, 'inf', s, true); if (p.gold < c + 2000) return; p.gold -= c; this.makeUnit(pid, 'inf', s, { merc: true }); }
    const c = this.canColony(s.index, pid); if (c.ok && p.gold > c.cost + 1200) this.foundColony(s.index, pid);
  },

  // ---------- rançon ----------
  ransomed(s) { const p = s.owner && this.polities[s.owner]; return !!p && !!p.gov[s.region]?.ransom && s.kind !== 'pont' && this.cultOf(s.owner) !== s.culture; },
  ransomGold(s) { return this.ransomed(s) ? s.pop / 100 * 0.9 + 3 * s.lv.res + 2 * s.lv.port : 0; },
  setRansom(pid, region, on) { const c = this.regionCfg(pid, region); c.ransom = !!on; c.ransomT = this.t; this.recompute(); this.emit(false); },
  /** Royaume pillard : capitale en terre hostile et tempérament conquérant (Tibet, Dzoungars, Afghans…). */
  raider(pid) { const c = this.capitalOf(pid); return c != null && this.harsh(this.sites[c]) && POLITIES[pid].culture !== 'eu' && !['defensif', 'marchand'].includes(POLITIES[pid].profile); },
  aiRansom(pid, owned) {
    if (this.t % 3 || !this.raider(pid)) return;
    const R = new Map(); for (const s of owned) if (s.kind !== 'pont' && s.culture !== this.cultOf(pid) && !this.harsh(s)) { const r = R.get(s.region) || { n: 0, c: 0 }; r.n++; r.c += s.content; R.set(s.region, r); }
    for (const [rg, r] of R) {
      const cfg = this.regionCfg(pid, rg), m = r.c / r.n, age = this.t - (cfg.ransomT ?? -99);
      if (cfg.ransom) { if (m < 24 || age > 60) { cfg.ransom = false; cfg.ransomT = this.t; } } else if (m > 38 && age > 36) { cfg.ransom = true; cfg.ransomT = this.t; }
    }
  },

  // ---------- métropole ----------
  metroLevel(pid) { return this.cultOf(pid) === 'eu' && POLITIES[pid].culture === 'eu' ? this.polities[pid].metro ?? 1 : 0; },
  metroSupport(pid) { return this.cultOf(pid) === 'eu' && POLITIES[pid].culture === 'eu' ? this.polities[pid].metroS ?? 1 : 0; },
  metroCost(pid) { return METRO[this.metroLevel(pid)].pct / 100 * Math.max(0, this.polities[pid].income || 0); },
  metroNat(pid) { return TECH[this.metroSupport(pid)]; },
  setMetro(pid, lv) { if (POLITIES[pid].culture !== 'eu' || this.cultOf(pid) !== 'eu' || !METRO[lv]) return false; const p = this.polities[pid]; p.metro = lv; p.metroS = p.metroS ?? 1; this.recompute(); this.emit(false); return true; },
  metropoleMonth(notes) {
    for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.alive || POLITIES[pid].culture !== 'eu' || this.cultOf(pid) !== 'eu') continue;
      const mine = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont'), me = pid === this.player;
      if (!me && this.t % 6 === 0) p.metro = p.gold < 250 ? 1 : p.gold > 15000 ? 4 : p.gold > 6000 ? 3 : p.gold > 2000 ? 2 : Math.min(2, p.metro ?? 1);
      // la confiance suit la contribution, d'un cran tous les quatre mois
      p.metro = p.metro ?? 1; p.metroS = p.metroS ?? 1;
      if (this.t % 4 === 0 && p.metroS !== p.metro) { p.metroS += Math.sign(p.metro - p.metroS); if (me) notes.push({ type: 'gold', text: `Métropole : le soutien passe à « ${METRO[p.metroS].name} »` }); }
      const S = p.metroS; if (!S) continue;
      const ports = mine.filter((s) => s.lv.port > 0 || (s.coastal && s.lv.urb > 0)); if (!ports.length) continue;
      const harbours = mine.filter((s) => s.lv.port > 0).length, rank = [...ports].sort((a, b) => (b.lv.port * 3 + b.lv.urb + b.lv.def) - (a.lv.port * 3 + a.lv.urb + a.lv.def)), hub = rank[0];
      if (mine.length <= 18) {   // subsides : seulement les petits comptoirs, pas les empires installés
        let upk = 0; for (const u of this.units.values()) if (u.owner === pid) upk += this.unitUpkeep(u);
        if (p.gold < 15000) p.gold += (10 + 5 * harbours + Math.min(30, mine.length) + 0.5 * upk + 1.5 * this.natTech(pid) + (mine.length <= 3 ? 15 : 0)) * GIFT[S];
      }
      if (mine.length <= 18 || S >= 2) {
        const land = [...this.units.values()].filter((u) => u.owner === pid && u.cls !== 'ship').length;
        if (this.t % 6 === 0 && land < 4 + 2 * Math.min(mine.length, 14 + 4 * S)) {
          const n = (harbours >= 2 ? 3 : 2) + (S >= 4 ? 2 : S >= 3 ? 1 : 0), tech = Math.min(50, Math.max(hub.tech, this.natTech(pid)) + (S >= 3 ? 2 : 0));
          for (let i = 0; i < n; i++) this.makeUnit(pid, i === 2 && hub.tech >= TECH_ART_MIN ? 'art' : 'inf', hub, { cult: 'eu', tech });
          if (me) notes.push({ type: 'recruit', site: hub.index, text: `Renforts de la métropole à ${hub.name} (${n} unités)` });
        }
        if (this.t % 12 === 0 && harbours >= 1 && [...this.units.values()].filter((u) => u.owner === pid && u.cls === 'ship').length < 1 + Math.min(harbours, 8) + S) {
          const dock = mine.find((s) => s.lv.port > 0) || hub; this.makeUnit(pid, 'ship', dock, { cult: 'eu', tech: Math.max(dock.tech, this.natTech(pid)) });
          if (me) notes.push({ type: 'recruit', site: dock.index, text: `Un navire arrive de la métropole à ${dock.name}` });
        }
      }
      if (S < 2) continue;
      // colons répartis dans les trois premiers ports
      rank.slice(0, 3).forEach((s, i, a) => { const n = Math.round(SETTLERS[S] / a.length); s.pop += n; s.reserve += Math.round(n * 0.3); });
      if (this.t % EVERY[S] === 0 && this.generalsOf(pid).length < 2 + 2 * S && this.courtRoom(pid) > 0) { const g = this.newGeneral(pid); g.lvl = Math.max(g.lvl, LVL[S]); for (const k of ['tact', 'siege', 'march', 'cha']) g[k] = Math.max(g[k], LVL[S] - 1 + Math.floor(this.rand() * 3)); g.trait = 'Envoyé de la métropole'; if (me) notes.push({ type: 'gov', text: `${g.name}, général de niveau ${g.lvl}, arrive de la métropole` }); }
      if ((this.t + EVERY[S] / 2) % EVERY[S] === 0 && this.governorsOf(pid).length < 1 + 2 * S && this.courtRoom(pid) > 0) { const v = this.newGovernor(pid); v.lvl = Math.max(v.lvl, LVL[S]); for (const k of ['admin', 'build', 'order']) v[k] = Math.max(v[k], LVL[S] - 1 + Math.floor(this.rand() * 3)); v.trait = 'Envoyé de la métropole'; if (me) notes.push({ type: 'gov', text: `${v.name}, gouverneur de niveau ${v.lvl}, arrive de la métropole` }); }
    }
  },
};
