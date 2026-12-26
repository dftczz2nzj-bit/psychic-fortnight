// Intrigues galantes (mode DEV, joueur seulement) : règles, chances et effets. Les textes sont dans data/intrigues.js.
import { POLITIES } from '../data/polities.js';
import { LURES, LURE_NAMES, LURE_KIND, JOBS, lureOf, isInde } from '../data/intrigues.js';
import { FACT } from '../data/factions.js';
import { clamp } from './util.js';
export const LURE_MONTHS = 3, LURE_WAIT = 18;
const mix = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; return (h ^ (h >>> 13)) >>> 0; };

export const intrigues = {
  lureKind(pid = this.player) { return lureOf(pid, POLITIES[pid].culture); },
  /** Trois femmes de notre pays, engagées pour partir chez q ; la liste change tous les six mois. */
  lureList(q) {
    const me = this.player, c = POLITIES[me].culture, L = LURES[this.lureKind(me)], N = LURE_NAMES[isInde(me) ? 'in' : c] || LURE_NAMES.eu, w = Math.floor(this.t / 6), h = mix(`${this.seed}|${q}|${w}`), at = (a, i) => a[0] + (mix(`${h}|${i}`) % (a[1] - a[0] + 1));
    return LURE_KIND.map(([kind, k, A, B], i) => ({ id: `lure_${q}_${w}_${i}`, name: N[(h + i) % N.length], k: me, art: `i_${isInde(me) ? 'in' : c}_${i + 1}`, female: true, pk: 'v', fictional: true, kind, job: JOBS[c] || L.job, age: 24 + i * 6 + (mix(`${h}|a${i}`) % 5), charm: at(A, i), calm: at(B, 9 + i), cost: Math.round((L.cost * k) / 10) * 10 }));
  },
  lureJob(q, pid = this.player) { return (this.polities[pid].lures || []).find((x) => x.q === q && x.left > 0); },
  /** La personne visée chez q, ou null s'il n'y a personne à piéger. */
  lureMark(q, m = this.lureKind()) {
    const best = (L, d) => L.sort((a, b) => this.talent(b, d) - this.talent(a, d))[0] || null, C = this.courtOf(q).filter((x) => !x.female && FACT[x.fam]?.a !== 'royale');   // jamais le souverain ni sa famille
    if (m === 'vizir') return best(C.filter((x) => !x.at), 'gov'); if (m === 'oiran' || m === 'banquet') return this.generalsOf(q).find((x) => C.includes(x)) || null; if (m === 'gouverneur') return best(C.filter((x) => x.region != null), 'gov') || best(C.filter((x) => !x.at), 'gov');
    if (m === 'souper') { const E = this.envoysOf(q).filter((x) => !x.female); return E.find((x) => x.at === this.player) || E[0] || null; } return m === 'beaute' ? this.courtOf(q)[0] || null : { id: 'cour' };
  },
  lureOdds(q, w, pid = this.player) { return clamp(0.3 + 0.05 * w.charm + LURES[this.lureKind(pid)].p + this.nv(pid, 'secret') / 100 - 0.6 * this.courtGuard(q) - this.nv(q, 'guard') / 100, 0.08, 0.9); },
  canLure(q, w, pid = this.player) {
    const P = this.polities, m = this.lureKind(); if (!P[q]?.alive || q === pid) return 'Impossible'; if (this.lureJob(q, pid)) return 'Une intrigue est déjà en cours chez eux'; const l = LURE_WAIT - (this.t - (this.pair(pid, q).lureT ?? -99)); if (l > 0) return `Ils sont sur leurs gardes : encore ${l} mois`;
    if (!this.lureMark(q, m)) return { souper: 'Il n’a aucun ambassadeur en poste', gouverneur: 'Personne à séduire', oiran: 'Aucun général à ruiner', banquet: 'Aucun général à attirer' }[m] || 'Personne à piéger pour l’instant'; if (m === 'gouverneur' && this.courtRoom(pid) <= 0) return 'Votre cour est complète'; return P[pid].gold < w.cost ? `Or insuffisant (${w.cost})` : null;
  },
  startLure(q, i, pid = this.player) {
    const w = this.lureList(q)[i], why = w ? this.canLure(q, w, pid) : 'Elle est partie'; if (why) return { ok: false, reason: why }; const p = this.polities[pid]; p.gold -= w.cost; (p.lures ||= []).push({ q, m: this.lureKind(pid), w, left: LURE_MONTHS, odds: this.lureOdds(q, w, pid) }); this.pair(pid, q).lureT = this.t; this.emit(false); return { ok: true };
  },
  lureMonth(notes) {
    const me = this.player, p = this.polities[me]; if (!p?.lures?.length) return; const done = []; p.lures = p.lures.filter((x) => { if (!this.polities[x.q]?.alive) return false; if (--x.left > 0) return true; done.push(x); return false; }); for (const x of done) this.runLure(x, notes);
  },
  runLure(x, notes) {
    const me = this.player, { q, m, w } = x, P = this.polities, pr = this.pair(me, q), N = this.polityName(q), mark = this.lureMark(q, m), cu = (isInde(me) ? 'in' : POLITIES[me].culture), say = (text, ev) => notes.push({ type: 'diplo', p: [me, q], text, ...(ev ? { ev } : {}) }), rel = (d) => { pr.rel = clamp(pr.rel + d, -100, 100); };
    if (!mark || (m === 'gouverneur' && this.courtRoom(me) <= 0)) { P[me].gold += Math.round(w.cost / 2); say(`${w.name} revient de chez ${N} : plus personne à piéger. Elle rend la moitié de sa paie`); return; }
    if (this.rand() < x.odds) {
      this.lureN = (this.lureN || 0) + 1;
      if (m === 'vizir') { this.vacate(mark, 12); mark.loy = Math.max(0, mark.loy - 25); say(`${mark.name} est surpris avec ${w.name} : disgracié, il perd son poste chez ${N}`, `g_${cu}`); }
      else if (m === 'poesie') { pr.eyes = { by: me, end: this.t + 18 }; say(`Au matin, ${w.name} sait tout : trésor et armées de ${N} vous sont connus pendant 18 mois`, `g_${cu}`); }
      else if (m === 'decret') { rel(10); pr.edict = { by: me, end: this.t + 36 }; say(`${w.name} obtient un décret de ${N} : vos routes y rapportent 15 % de plus pendant trois ans`, `g_${cu}`); }
      else if (m === 'troupe') { rel(20); pr.eyes = { by: me, end: this.t + 9 }; say(`La soirée de ${w.name} enchante ${N} : relation +20, et elle vous écrit pendant 9 mois`, `g_${cu}`); }
      else if (m === 'beaute') { for (const y of this.courtOf(q)) y.loy = Math.max(0, y.loy - 12); const c = this.sites[this.capitalOf(q)]; if (c) c.content = Math.max(0, c.content - 12); say(`Le souverain de ${N} ne quitte plus ${w.name} : sa cour gronde et sa capitale aussi`, `g_${cu}`); }
      else if (m === 'oiran') { mark.loy = Math.max(0, mark.loy - 30); mark.known = this.t; say(`${mark.name}, général de ${N}, se ruine pour ${w.name} : sa loyauté s’effondre`, `g_${cu}`); }
      else if (m === 'banquet') { this.farewell(mark, 'entraîné dans la rivière', notes); this.vacate(mark); mark.owner = null; mark.status = 'dead'; say(`${w.name} entraîne ${mark.name}, général de ${N}, du haut de la falaise. On chante déjà leur histoire`, `g_${cu}`); }
      else if (m === 'gouverneur') { this.vacate(mark, 2); mark.owner = me; mark.loy = 55; mark.watch = mark.known = null; mark.seen = this.t; say(`${mark.name} quitte ${N} pour suivre ${w.name} : il rejoint votre cour`, `g_${cu}`); }
      else { const h = mark.at; pr.eyes = { by: me, end: this.t + 18 }; mark.job = null; if (h && h !== me) { const r = this.pair(q, h); r.rel = clamp(r.rel - 15, -100, 100); } say(`${mark.name}, ambassadeur de ${N}, a trop parlé à ${w.name} : ses secrets sont à vous pendant 18 mois${h && h !== me ? `, et ${this.polityName(h)} s’en offusque` : ''}`, `g_${cu}`); }
      if (m !== 'banquet' && this.rand() < 0.1) say(`${w.name} ne reviendra pas : elle a trouvé mieux que votre or`); this.recompute(); return;
    }
    const r = this.rand();
    if (r < 0.2 + 0.07 * w.calm) { say(`${w.name} échoue chez ${N}, et repart sans éveiller les soupçons`); return; }
    if (this.rand() < 0.35) { const g = Math.min(Math.max(0, Math.floor(P[me].gold)), Math.round(w.cost * 1.5)); P[me].gold -= g; say(`${w.name} échoue chez ${N} et menace de tout raconter : son silence vous coûte ${g} or`, 'g_chantage'); return; }
    if (!pr.war) { rel(-15); pr.spy = { by: me, t: this.t }; } P[me].rep = clamp(P[me].rep - 4, 0, 100); say(`Scandale chez ${N} : ${w.name} avoue pour qui elle travaille. Relation −15, réputation −4`, 'g_scandale');
  },
};
