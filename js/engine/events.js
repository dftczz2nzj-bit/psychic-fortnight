// Événements historiques : naissance de puissances, guerres décisives. Chacun ne se produit qu'une fois.
import { GENERALS, GOVERNORS } from '../data/people.js';
import { clamp } from './util.js';

// [id, ère, année, mois (0 = janvier), fonction]
const EVENTS = [
  ['moghols', 1, 1526, 3, (g, notes) => {
    // Babur bat Ibrahim Lodi à Panipat : les terres du nord de l'Inde passent aux Moghols, le Bihar reste afghan.
    if (g.polities.mu && g.polities.mu.alive) return false;
    const src = g.sites.filter((s) => s.owner === 'su' && s.kind !== 'pont' && s.lon < 81);
    if (src.length < 3) return false;
    g.spawnPolity('mu', src.map((s) => s.index), 'Babur fonde l’Empire moghol après la bataille de Panipat');
    if (g.polities.su && g.polities.su.alive) g.declareWar('mu', 'su');
    return true;
  }],
  ['mandchous', 2, 1616, 0, (g) => {
    // Nurhaci proclame les Jin postérieurs : les Mandchous se détachent en Mandchourie.
    if (g.polities.mc && g.polities.mc.alive) return false;
    const src = g.sites.filter((s) => s.kind !== 'pont' && s.lat >= 41 && s.lon >= 122 && (s.owner === 'mg' || !s.owner));
    if (src.length < 6 || g.player === 'mc') return false;
    g.spawnPolity('mc', src.map((s) => s.index), 'Nurhaci fonde les Jin postérieurs : naissance de la puissance mandchoue');
    if (g.polities.mg && g.polities.mg.alive) g.declareWar('mc', 'mg');
    return true;
  }],
  ['pekin_1644', 2, 1644, 5, (g) => {
    // Chute de Pékin : les Mandchous prennent le nord de la Chine, les Ming survivent au sud.
    if (!g.polities.mc || !g.polities.mc.alive || !g.polities.mg || !g.polities.mg.alive || g.player === 'mg') return false;
    const idx = g.sites.filter((s) => s.owner === 'mg' && s.lat >= 34.5).map((s) => s.index);
    g.transferSites('mc', idx, 'Pékin tombe : les Mandchous prennent le nord de la Chine');
    return true;
  }],
  ['ottomans_egypte', 1, 1516, 7, (g) => {
    // Marj Dabiq : les Ottomans attaquent le sultanat mamelouk.
    const o = g.polities.ot, m = g.polities.mk;
    if (!o || !m || !o.alive || !m.alive) return false;
    if (!g.atWar('ot', 'mk')) g.declareWar('ot', 'mk');
    return true;
  }],
  ['ottomans_syrie', 1, 1517, 0, (g, notes) => {
    // Conquête ottomane de la Syrie, puis de l'Égypte (mai 1517), sauf si le joueur dirige les Mamelouks.
    if (g.player === 'mk' || !g.polities.ot?.alive || !g.polities.mk?.alive) return false;
    const idx = g.sites.filter((s) => s.owner === 'mk' && s.kind !== 'pont' && s.lat >= 31).map((s) => s.index);
    g.transferSites('ot', idx, 'Les Ottomans conquièrent la Syrie mamelouke');
    return true;
  }],
  ['ottomans_egypte2', 1, 1517, 4, (g, notes) => {
    if (g.player === 'mk' || !g.polities.ot?.alive || !g.polities.mk?.alive) return false;
    const idx = g.sites.filter((s) => s.owner === 'mk').map((s) => s.index);
    g.transferSites('ot', idx, 'Le Caire tombe : fin du sultanat mamelouk');
    return true;
  }],
];

export const events = {
  transferSites(id, siteIdx, text) {
    for (const i of siteIdx) {
      const s = this.sites[i];
      for (const u of [...s.garrison]) this.removeUnit(u);
      s.owner = id; this._ov++; s.siege = null; s.conquered = 12; s.queue = []; s.content = Math.min(s.content, 50);
    }
    this.dirty = true;
    this.pendingNotes && this.pendingNotes.push({ type: 'diplo', text });
    for (const q of Object.keys(this.polities)) this.checkAlive(q, this.pendingNotes || []);
  },
  spawnPolity(id, siteIdx, text) {
    const first = !this.polities[id];
    this.polities[id] = this.polities[id] || { id, gold: 0, alive: true, tax: 1, rep: 70, weary: 0, unpaid: 0, ai: id !== this.player, income: 0, foodNet: 0, upkeep: 0, gov: {}, prio: {} };
    const p = this.polities[id]; p.alive = true;
    for (const i of siteIdx) {
      const s = this.sites[i];
      for (const u of [...s.garrison]) this.removeUnit(u);
      s.owner = id; this._ov++; s.siege = null; s.conquered = 12; s.queue = []; s.content = Math.min(s.content, 55);
    }
    p.gold = Math.round(300 + 9 * this.points(id, true));
    for (const g of GENERALS) if (g.k === id && !this.gen.has(g.id)) this.gen.set(g.id, { ...g, xp: 0, owner: null, force: null, status: 'free', wounds: 0 });
    for (const v of GOVERNORS) if (v.k === id && !this.gov.has(v.id)) this.gov.set(v.id, { ...v, xp: 0, owner: null, region: null, status: 'free' });
    const gs = [...this.gen.values()].filter((x) => x.k === id).sort((a, b) => b.lvl - a.lvl);
    if (gs[0]) { gs[0].owner = id; gs[0].status = 'hired'; }
    const vs = [...this.gov.values()].filter((x) => x.k === id).sort((a, b) => b.lvl - a.lvl);
    if (vs[0]) { vs[0].owner = id; vs[0].status = 'hired'; }
    this.initArmiesFor(id);
    this.dirty = true;
    this.pendingNotes && this.pendingNotes.push({ type: 'diplo', text });
    return first;
  },
  histEvents(notes) {
    this.evDone = this.evDone || new Set();
    const d = this.date;
    for (const [id, era, y, m, fn] of EVENTS) {
      if (this.evDone.has(id) || era !== this.era) continue;
      if (d.year < y || (d.year === y && d.month < m)) continue;
      this.evDone.add(id);
      try { fn(this, notes); } catch (e) { /* un événement raté ne doit pas bloquer la partie */ }
    }
  },
};
