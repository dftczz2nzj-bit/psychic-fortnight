// Le palais de la capitale (bâtiments spéciaux, dont certains propres à une culture), déplacement de la capitale, changement de culture et drapeau.
import { POLITIES } from '../data/polities.js';
import { CULTURES } from '../data/cultures.js';
import { clamp } from './util.js';

/** Bâtiments du palais. nat : avantages par niveau (mêmes clés que les ressources) ; cult : cultures qui peuvent le bâtir ; euro : demande une puissance européenne amicale. */
export const PALACE = {
  academie: { name: 'Académie militaire', text: (n) => `généraux sans armée : +${1.5 * n} exp. par mois · combats : +${25 * n} % d’expérience` },
  cartes: { name: 'Atelier de cartes marines', port: true, text: (n) => `flottes +${10 * n} % de vitesse · commerce par mer +${10 * n} %${n > 2 ? ' · haute mer ouverte' : ' · niveau 3 : haute mer'}` },
  gouverneurs: { name: 'École des gouverneurs', text: (n) => `gouverneurs en poste : +${n} exp. par mois` },
  monnaie: { name: 'Hôtel des monnaies', nat: { cityGold: 4 }, text: (n) => `impôts des villes +${4 * n} %` },
  arsenal: { name: 'Arsenal royal', nat: { artCost: -8, upkeep: -2 }, text: (n) => `artillerie −${8 * n} % · entretien −${2 * n} %` },
  bourse: { name: 'Bourse de commerce', cult: ['eu'], nat: { trade: 8, portGold: 4 }, text: (n) => `commerce +${8 * n} % · ports mieux taxés` },
  sciences: { name: 'Académie des sciences', cult: ['eu'], nat: { techPts: 10 }, text: (n) => `technologie +${10 * n} %` },
  jesuites: { name: 'Mission jésuite', cult: ['zh'], euro: true, nat: { techPts: 15 }, text: (n) => `technologie +${15 * n} %` },
  examens: { name: 'Bureau des examens', cult: ['zh', 'ko'], nat: { content: 2, buildCost: -4 }, text: (n) => `contentement +${2 * n} · chantiers −${4 * n} %` },
  rangaku: { name: 'École des études hollandaises', cult: ['ja'], euro: true, nat: { techPts: 15 }, text: (n) => `technologie +${15 * n} %` },
  daimyos: { name: 'Résidences des daimyōs', cult: ['ja'], nat: { content: 2, upkeep: -3 }, text: (n) => `contentement +${2 * n} · entretien −${3 * n} %` },
  janissaires: { name: 'Caserne des janissaires', cult: ['ar'], nat: { upkeep: -4, artCost: -5 }, text: (n) => `entretien −${4 * n} % · artillerie −${5 * n} %` },
  caravanserail: { name: 'Grand caravansérail', cult: ['ar', 'pe', 'af'], nat: { trade: 8 }, text: (n) => `commerce +${8 * n} %` },
  karkhana: { name: 'Ateliers impériaux', cult: ['pe'], nat: { cityGold: 4, techPts: 5 }, text: (n) => `impôts des villes +${4 * n} % · technologie +${5 * n} %` },
  temple: { name: 'Temple royal', cult: ['hi', 'sk'], nat: { content: 2, popGrowth: 8 }, text: (n) => `contentement +${2 * n} · croissance +${8 * n} %` },
  monastere: { name: 'Monastère royal', cult: ['bu', 'no'], nat: { content: 2, techPts: 8 }, text: (n) => `contentement +${2 * n} · technologie +${8 * n} %` },
  haras: { name: 'Haras royaux', cult: ['no', 'pe', 'hi'], nat: { cavCost: -8, provisions: -5 }, text: (n) => `cavalerie −${8 * n} % · armées ${5 * n} % plus sobres` },
  khalsa: { name: 'Assemblée du Khalsa', cult: ['sk'], nat: { mercCost: -10, upkeep: -4 }, text: (n) => `mercenaires moins chers · entretien −${4 * n} %` },
  syahbandar: { name: 'Maître du port', cult: ['ma', 'af'], nat: { portGold: 7, trade: 4 }, text: (n) => `ports mieux taxés · commerce +${4 * n} %` },
};
export const MOVE_MONTHS = 6, MOVE_WAIT = 60, ACC_MONTHS = 24, ACC_COST = 3000;
const EMB = { eu: 'star', ar: 'crescent', pe: 'sun', hi: 'lotus', sk: 'disc', bu: 'wheel', zh: 'dragon', ja: 'disc', ko: 'yinyang', no: 'mountain', ma: 'crescent', af: 'star' };
const HUE = { eu: ['#21468b', '#ffffff'], ar: ['#1b6e3a', '#ffffff'], pe: ['#1f6f8a', '#f4c542'], hi: ['#e8751a', '#f4c542'], sk: ['#1d4ed8', '#f4c542'], bu: ['#8c1c1c', '#f4c542'], zh: ['#f2c200', '#c8102e'], ja: ['#ffffff', '#c8102e'], ko: ['#ffffff', '#1d4ed8'], no: ['#38b6e0', '#f4c542'], ma: ['#c8102e', '#ffffff'], af: ['#2f6b1e', '#f4c542'] };

export const palace = {
  /** Culture de la cour : celle d'origine, ou celle qu'elle a adoptée. */
  cultOf(pid) { return this.polities?.[pid]?.cult || POLITIES[pid].culture; },
  palaceLv(pid, k) { const p = this.polities?.[pid]; return !p || p.move ? 0 : p.palace?.[k] || 0; },
  palaceNat(pid) { const p = this.polities[pid], o = {}; if (!p.palace || p.move) return o; for (const k in p.palace) for (const n in PALACE[k]?.nat || {}) o[n] = (o[n] || 0) + PALACE[k].nat[n] * p.palace[k]; return o; },
  palaceSlots(pid) { const c = this.capitalOf(pid); return 4 + (c != null && this.sites[c].monument ? 1 : 0); },
  palaceChoices(pid) { const c = this.cultOf(pid), own = this.polities[pid].palace || {}; return Object.keys(PALACE).filter((k) => own[k] || !PALACE[k].cult || PALACE[k].cult.includes(c)); },
  canPalace(k, pid = this.player) {
    const no = (reason) => ({ ok: false, reason }), D = PALACE[k], p = this.polities[pid], L = p.palace || {}, lv = (L[k] || 0) + 1, c = this.capitalOf(pid);
    if (!D || c == null) return no('Pas de capitale'); if (p.move) return no('La cour déménage'); if (p.palaceQ) return no('Un chantier est en cours'); if (lv > 3) return no('Niveau maximal');
    if (D.cult && !D.cult.includes(this.cultOf(pid))) return no('Réservé à une autre culture'); if (lv === 1 && Object.keys(L).length >= this.palaceSlots(pid)) return no('Plus de place au palais');
    if (this.sites[c].siege) return no('Capitale assiégée'); if (D.port && !this.sites.some((s) => s.owner === pid && s.lv.port > 0)) return no('Il faut un port');
    if (D.euro && !Object.keys(this.polities).some((q) => q !== pid && this.polities[q].alive && POLITIES[q].culture === 'eu' && !this.atWar(pid, q) && this.pair(pid, q).rel >= 0)) return no('Il faut de bonnes relations avec des Européens');
    return { ok: true, lv, cost: Math.round(1500 * lv * (1 + 0.25 * Math.max(0, Object.keys(L).length - (lv > 1 ? 1 : 0)))), months: 4 + 4 * lv };
  },
  buildPalace(k, pid = this.player) { const c = this.canPalace(k, pid), p = this.polities[pid]; if (!c.ok || p.gold < c.cost) return false; p.gold -= c.cost; p.palaceQ = { k, left: c.months }; this.recompute(); this.emit(false); return true; },
  /** Raser un bâtiment du palais pour libérer sa place. */
  razePalace(k, pid = this.player) { const p = this.polities[pid]; if (!p.palace?.[k] || p.palaceQ?.k === k) return false; delete p.palace[k]; this.recompute(); this.emit(false); return true; },
  /** La capitale tombe : chaque bâtiment du palais perd un niveau. */
  sackPalace(pid) { const p = this.polities[pid]; p.palaceQ = null; p.move = null; for (const k in p.palace || {}) if (--p.palace[k] < 1) delete p.palace[k]; },

  // ---------- capitale ----------
  canMove(i, pid = this.player) {
    const no = (reason) => ({ ok: false, reason }), s = this.sites[i], p = this.polities[pid], c = this.capitalOf(pid); if (!s || s.owner !== pid || c === i) return no('Impossible');
    if (s.kind !== 'ville' || s.lv.urb < 2) return no('Il faut une ville de niveau 2'); if (p.move) return no('La cour déménage déjà'); if (p.palaceQ) return no('Finissez le chantier du palais'); if (s.siege) return no('Ville assiégée');
    if (p.moveT != null && this.t - p.moveT < MOVE_WAIT) return no(`Possible dans ${MOVE_WAIT - (this.t - p.moveT)} mois`); return { ok: true, cost: Math.round(1000 + 15 * (p.nsites || 0)) };
  },
  moveCapital(i, pid = this.player) { const c = this.canMove(i, pid), p = this.polities[pid]; if (!c.ok || p.gold < c.cost) return false; p.gold -= c.cost; p.move = { to: i, left: MOVE_MONTHS }; p.moveT = this.t; this.recompute(); this.emit(false); return true; },

  // ---------- culture ----------
  cultureShare(pid) { const n = {}; let t = 0; for (const s of this.sites) if (s.owner === pid && s.kind !== 'pont') { n[s.culture] = (n[s.culture] || 0) + s.pop; t += s.pop; } for (const k in n) n[k] /= t || 1; return n; },
  canAdopt(pid = this.player) {
    const no = (reason) => ({ ok: false, reason }), p = this.polities[pid], c = this.capitalOf(pid); if (c == null) return no('Pas de capitale'); const cult = this.sites[c].culture;
    if (p.acc) return no('Conversion en cours'); if (cult === this.cultOf(pid)) return no('Votre cour partage déjà la culture de sa capitale'); if (p.move) return no('La cour déménage');
    if ((this.cultureShare(pid)[cult] || 0) < 0.25) return no('Un quart de votre population doit être de cette culture'); return { ok: true, cult, cost: ACC_COST };
  },
  adoptCulture(pid = this.player) { const c = this.canAdopt(pid), p = this.polities[pid]; if (!c.ok || p.gold < c.cost) return false; p.gold -= c.cost; p.acc = { cult: c.cult, left: ACC_MONTHS }; this.emit(false); return true; },
  /** Trois drapeaux mêlant les couleurs du royaume et l'emblème d'une culture. */
  flagIdeas(pid, cult = this.cultOf(pid)) {
    const cols = (POLITIES[pid].flag || 'solid:#7a3b1d').split('|')[0].split(':')[1].split(','), [h1, h2] = HUE[cult] || HUE.eu, e = EMB[cult] || 'star', a = cols.find((c) => c !== '#ffffff' && c !== h1) || '#7a3b1d', ink = a === h2 ? '#ffffff' : h2;
    return [`solid:${a}|${e}:${ink}`, `bord:${h1},${a}|${e}:${h2}`, `h3:${a},${h1},${a}|${e}:${h2}`];
  },
  setFlag(spec, pid = this.player) { const p = this.polities[pid]; if (spec && !/^[a-z0-9]+:#[0-9a-f]{6}(,#[0-9a-f]{6}){0,2}(\|[a-z]+:#[0-9a-f]{6}(,#[0-9a-f]{6})?)?$/.test(spec)) return false; p.flag = spec || null; this.emit(true); return true; },

  // ---------- chaque mois ----------
  palaceMonth(notes) {
    for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.alive) continue; const N = this.polityName(pid), me = pid === this.player; p.courtI = p.courtI == null ? p.income : p.courtI * 0.75 + p.income * 0.25;   // la cour suit les revenus avec un peu de retard

      if (p.palaceQ && --p.palaceQ.left <= 0) { const k = p.palaceQ.k; p.palaceQ = null; (p.palace ||= {})[k] = (p.palace[k] || 0) + 1; this.dirty = true; if (me) notes.push({ type: 'build', text: `Palais : ${PALACE[k].name}, niveau ${p.palace[k]}` }); }
      if (p.move) {
        const to = this.sites[p.move.to]; if (to.owner !== pid) { p.move = null; if (me) notes.push({ type: 'gov', text: `${to.name} est perdue : la cour ne déménage plus` }); }
        else if (--p.move.left <= 0) { const o = this.sites[p.capital]; if (o && o.owner === pid) o.content = Math.max(0, o.content - 15); to.content = Math.min(100, to.content + 10); p.capital = to.index; p.move = null; this.dirty = true; this.moveN = (this.moveN || 0) + 1; notes.push({ type: 'gov', site: to.index, p: [pid], text: `${to.name} devient la capitale de ${N}` }); }
      }
      if (p.acc && --p.acc.left <= 0) {
        const old = this.cultOf(pid), c = p.acc.cult; p.acc = null; p.cult = c === POLITIES[pid].culture ? null : c; this.dirty = true; this.accN = (this.accN || 0) + 1;
        for (const q of Object.keys(this.polities)) if (q !== pid && this.polities[q].alive) { const r = this.pair(pid, q), d = this.cultOf(q) === c ? 15 : this.cultOf(q) === old ? -10 : 0; if (d && !r.war) r.rel = clamp(r.rel + d, -100, 100); }
        if (p.cult && POLITIES[pid].culture === 'eu') { p.metro = 0; p.metroS = 0; } if (!me) p.flag = p.cult ? this.flagIdeas(pid, c)[0] : null;
        notes.push({ type: 'gov', p: [pid], text: `${N} adopte la culture ${(CULTURES[c]?.name || c).toLowerCase()}${me ? ' : choisissez votre drapeau au palais' : ''}` });
      }
    }
    for (const g of this.gen.values()) if (g.owner && g.status === 'hired' && !g.force && g.lvl < 10) { const n = this.palaceLv(g.owner, 'academie'); if (n) this.gainXp(g, 1.5 * n, true); }
    for (const v of this.gov.values()) {
      if (!v.owner || v.status !== 'hired' || v.region == null || v.lvl >= 10) continue; v.xp = (v.xp || 0) + 0.5 + this.palaceLv(v.owner, 'gouverneurs');
      if (v.xp >= 12 * v.lvl) { v.xp -= 12 * v.lvl; v.lvl++; const k = ['admin', 'build', 'order'].sort((a, b) => v[a] - v[b])[0]; v[k] = Math.min(10, v[k] + 1); if (v.owner === this.player) notes.push({ type: 'gov', text: `${v.name} passe au niveau ${v.lvl}` }); }
    }
  },

  // ---------- IA ----------
  aiPalace(pid, owned) {
    const p = this.polities[pid], C = this.capitalOf(pid); if (C == null || this.t < 12) return;
    if (this.t % 12 === 0) {   // chaque gouverneur libre reçoit la plus grande région sans gouverneur
      const R = {}; for (const s of owned) if (s.kind !== 'pont') R[s.region] = (R[s.region] || 0) + s.pop;
      for (const [r, c] of Object.entries(p.gov)) if (c.gov && !R[r]) this.setGovernor(pid, r, null);
      const free = this.governorsOf(pid).filter((v) => v.region == null).sort((a, b) => b.lvl - a.lvl), L = Object.keys(R).filter((r) => !p.gov[r]?.gov).sort((a, b) => R[b] - R[a]);
      for (const v of free) { const r = L.shift(); if (r == null) break; this.setGovernor(pid, +r, v.id); }
    }
    if (p.camp || p.gold < 4500 || this.rand() > 0.12) return;
    const own = p.palace || {}, sea = owned.filter((s) => s.lv.port > 0).length, w = (k) => (PALACE[k].cult ? 3 : k === 'cartes' ? (sea > 3 ? 3 : 0.5) : k === 'academie' ? 2.5 : 2) - (own[k] || 0) * 0.4 + this.rand();
    const k = this.palaceChoices(pid).map((x) => [x, w(x), this.canPalace(x, pid)]).filter((x) => x[2].ok && p.gold > x[2].cost * 2.5).sort((a, b) => b[1] - a[1])[0]; if (k) { this.buildPalace(k[0], pid); return; }
    if (POLITIES[pid].culture !== 'no' || p.gold < 8000 || p.acc) return;   // conquérants des steppes : ils s'installent chez les vaincus et en prennent la culture
    const sh = this.cultureShare(pid), top = Object.keys(sh).sort((a, b) => sh[b] - sh[a])[0]; if (top === this.cultOf(pid) || sh[top] < 0.5) return;
    if (this.sites[C].culture === top) { this.adoptCulture(pid); return; }
    const to = owned.filter((s) => s.culture === top && this.canMove(s.index, pid).ok).sort((a, b) => b.pop - a.pop)[0]; if (to) this.moveCapital(to.index, pid);
  },
};
