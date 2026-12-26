// Ambassadeurs et espions. Un ambassadeur s'installe dans une ambassade et y agit selon son style ; un espion mène des missions de trois mois.
import { POLITIES } from '../data/polities.js';
import { fictional } from '../data/people.js';
import { mulberry, clamp } from './util.js';

export const AMB = {
  charmeur: { name: 'Charmeur', text: (n) => `relation +${(0.12 * n).toFixed(1).replace('.', ',')} par mois` },
  negociant: { name: 'Négociant', text: (n) => `routes marchandes avec ce pays +${4 * n} %` },
  legiste: { name: 'Légiste', text: (n) => `traités acceptés avec ${3 * n} points de relation de moins` },
  observateur: { name: 'Observateur', text: () => 'révèle son trésor, ses armées et leurs projets' },
  intrigant: { name: 'Intrigant', text: (n) => `vos espions sur place : +${3 * n} % de réussite, mais relation −0,1 par mois` },
  fastueux: { name: 'Fastueux', pay: 2, text: (n) => `cadeaux +${8 * n} % d’effet et réputation +${(0.03 * n).toFixed(2).replace('.', ',')} par mois ; coûte le double` },
};
export const SPY = { ombre: { name: 'Ombre', text: 'rarement pris', good: [] }, voleur: { name: 'Voleur', text: 'or et savoirs', good: ['or', 'savoir'] }, saboteur: { name: 'Saboteur', text: 'sabotage et émeutes', good: ['sabotage', 'emeute'] }, courtisan: { name: 'Courtisan', text: 'intrigues et poison', good: ['brouille', 'poison'] } };
export const MISSIONS = {
  or: { name: 'Voler le trésor', cost: 60, p: 0.05, text: 'jusqu’à 5 % de son trésor' },
  savoir: { name: 'Voler un savoir', cost: 80, p: 0, text: 'technologie pour votre capitale' },
  sabotage: { name: 'Saboter une place forte', cost: 90, p: -0.05, text: 'un niveau de muraille ou de défense en moins' },
  emeute: { name: 'Soulever une province', cost: 90, p: 0, text: 'contentement −15 dans une région' },
  brouille: { name: 'Le brouiller avec un ami', cost: 100, p: 0, text: 'relation −20 entre lui et son meilleur ami' },
  poison: { name: 'Empoisonner un général', cost: 150, p: -0.15, text: 'il perd un niveau, et parfois la vie' },
};
export const MISSION_MONTHS = 3, SPY_MAX = 5;
const AK = Object.keys(AMB), SK = Object.keys(SPY);

export const envoys = {
  envoysOf(pid, kind) { return (this.envoys || []).filter((x) => x.owner === pid && (!kind || x.kind === kind)); },
  envoy(id) { return (this.envoys || []).find((x) => x.id === id); },
  ambassador(from, to) { return (this.envoys || []).find((x) => x.kind === 'amb' && x.owner === from && x.at === to) || null; },
  /** Niveau de l'ambassadeur de ce style en poste, 0 sinon. */
  ambLv(from, to, style) { const a = this.ambassador(from, to); return a && a.style === style ? a.lvl : 0; },
  spiesAt(from, to) { return this.envoysOf(from, 'spy').filter((x) => x.at === to); },
  envPay(x) { return Math.round(10 * (x.kind === 'amb' ? 1 + x.lvl * (AMB[x.style].pay || 1) : 2 + 1.5 * x.lvl)) / 10; },
  hireEnvCost(x) { return (x.kind === 'amb' ? 40 : 60) + 45 * x.lvl; },
  /** Candidats du moment : les mêmes toute l'année, différents l'année suivante. */
  envOffers(pid, kind) {
    const y = Math.floor(this.t / 12), out = [], c = this.cultOf(pid); let h = 0; for (const ch of pid) h = h * 31 + ch.charCodeAt(0);
    for (let j = 0; j < 4; j++) {
      const id = `${kind}${pid}${y}_${j}`; if (this.envoy(id) || (this.envGone || []).includes(id)) continue;
      const seed = (h + y * 53 + j * 17 + (kind === 'spy' ? 4001 : 0) + this.seed * 7) >>> 0, r = mulberry(seed), fem = r() < 0.5, base = Math.floor(r() * 900), f = fictional('governor', c, fem ? 4 * base + 4 : 4 * base + 1), S = kind === 'amb' ? AK : SK;
      out.push({ id, kind, name: f.name, k: pid, female: fem, fictional: true, style: S[(y + j + Math.floor(r() * 2)) % S.length], lvl: 1 + Math.floor(r() * r() * 4 + r() * 1.2), xp: 0, owner: null, at: null });
    }
    return out;
  },
  hireEnvoy(pid, id) {
    const x = [...this.envOffers(pid, 'amb'), ...this.envOffers(pid, 'spy')].find((y) => y.id === id), p = this.polities[pid]; if (!x || p.gold < this.hireEnvCost(x)) return null;
    if (x.kind === 'spy' && this.envoysOf(pid, 'spy').length >= SPY_MAX) return null;
    p.gold -= this.hireEnvCost(x); x.owner = pid; (this.envoys ||= []).push(x); this.recompute(); this.emit(false); return x;
  },
  fireEnvoy(id) { const x = this.envoy(id); if (!x) return; this.dropEnvoy(x); this.recompute(); this.emit(false); },
  dropEnvoy(x) { this.envoys = this.envoys.filter((y) => y !== x); (this.envGone ||= []).push(x.id); if (this.envGone.length > 400) this.envGone.splice(0, 200); },
  canPost(x, q) {
    const no = (reason) => ({ ok: false, reason }); if (!x || !this.polities[q]?.alive || (q === x.owner && x.kind === 'amb')) return no('Impossible'); if (x.at === q) return no('Déjà sur place'); if (x.job) return no('En mission'); if (q === x.owner) return { ok: true };
    if (x.kind === 'amb') return this.hasEmb(x.owner, q) && !this.atWar(x.owner, q) ? { ok: true } : no('Il faut d’abord une ambassade chez eux');
    return this.linked(x.owner, q) || this.adjacentPolities(x.owner, q) ? { ok: true } : no('Il faut une ambassade ou une frontière commune');
  },
  /** Nomme quelqu'un à un poste ; l'ambassadeur remplacé rentre au pays. q = son propre pays : contre-espionnage. */
  postEnvoy(id, q) {
    const x = this.envoy(id), c = q == null ? { ok: !!x } : this.canPost(x, q); if (!c.ok) return c;
    if (x.kind === 'amb' && q) { const o = this.ambassador(x.owner, q); if (o) o.at = null; } x.at = q || null; x.job = null; this.recompute(); this.emit(false); return c;
  },
  // ---------- missions ----------
  missionOdds(x, m) {
    const q = x.at, guard = this.spiesAt(q, q).reduce((a, y) => a + 0.05 * y.lvl, 0);
    return clamp(0.42 + 0.07 * x.lvl + MISSIONS[m].p + (SPY[x.style].good.includes(m) ? 0.13 : 0) + 0.03 * this.ambLv(x.owner, q, 'intrigant') - Math.min(0.3, guard), 0.08, 0.9);
  },
  canMission(x, m, paid = false) {
    const no = (reason) => ({ ok: false, reason }), M = MISSIONS[m]; if (!x || x.kind !== 'spy' || !M || !x.at || x.at === x.owner || !this.polities[x.at]?.alive) return no('Placez d’abord cet espion à l’étranger'); if (x.job) return no('Déjà en mission');
    if (m === 'savoir' && this.natTech(x.at) <= this.natTech(x.owner)) return no('Ils n’ont rien à vous apprendre'); if (m === 'poison' && !this.generalsOf(x.at).length) return no('Aucun général'); if (m === 'brouille' && !this.bestFriend(x.at, x.owner)) return no('Il n’a pas d’ami'); if (m === 'sabotage' && !this.sabotSite(x.at)) return no('Aucune place forte');
    return !paid && this.polities[x.owner].gold < M.cost ? no(`Or insuffisant (${M.cost})`) : { ok: true };
  },
  startMission(id, m) { const x = this.envoy(id), c = this.canMission(x, m); if (!c.ok) return c; this.polities[x.owner].gold -= MISSIONS[m].cost; x.job = { m, left: MISSION_MONTHS }; this.recompute(); this.emit(false); return c; },
  bestFriend(q, not) { let b = null, v = 5; for (const o of Object.keys(this.polities)) { if (o === q || o === not || !this.polities[o].alive || !this.pairs.has(o < q ? `${o}|${q}` : `${q}|${o}`)) continue; const p = this.pair(q, o); if (p.war || p.lord) continue; if (p.rel + (p.alliance ? 30 : 0) > v) { v = p.rel + (p.alliance ? 30 : 0); b = o; } } return b; },
  sabotSite(q) { return this.sites.filter((s) => s.owner === q && (s.wall > 0 || s.lv.def > 1)).sort((a, b) => b.wall + b.lv.def - a.wall - a.lv.def || this.weight(b) - this.weight(a))[0]; },
  runMission(x, notes) {
    const q = x.at, me = x.owner, P = this.polities, N = (i) => this.polityName(i), pr = this.pair(me, q), m = x.job.m; x.job = null; const win = this.canMission(x, m, true).ok && this.rand() < this.missionOdds(x, m), say = (t, l) => { if (l.includes(this.player)) notes.push({ type: 'diplo', p: l, text: t }); };
    this.spyN = (this.spyN || 0) + 1;
    if (win) {
      let t = '';
      if (m === 'or') { const g = Math.floor(Math.min(P[q].gold * 0.05, 150 + 150 * x.lvl)); P[q].gold -= g; P[me].gold += g; t = `vole ${g} or`; }
      else if (m === 'savoir') { const c = this.sites[this.capitalOf(me)]; if (c) c.techPts += 25 + 25 * x.lvl; t = 'rapporte des plans et des livres'; }
      else if (m === 'sabotage') { const s = this.sabotSite(q); if (s.wall > 0) s.wall--; else s.lv.def--; t = `sabote les défenses de ${s.name}`; }
      else if (m === 'emeute') { const L = {}; for (const s of this.sites) if (s.owner === q && s.kind !== 'pont') (L[s.region] ||= []).push(s); const R = Object.values(L).sort((a, b) => b.length - a.length).slice(0, 4), S = R[Math.floor(this.rand() * R.length)] || []; for (const s of S) s.content = Math.max(0, s.content - 15); t = S[0] ? `agite la région ${this.regions[S[0].region].name}` : 'ne trouve personne à soulever'; }
      else if (m === 'brouille') { const o = this.bestFriend(q, me), r = this.pair(q, o); r.rel = clamp(r.rel - 20, -100, 100); t = `brouille ${N(q)} et ${N(o)}`; }
      else if (m === 'poison') { const g = this.generalsOf(q).sort((a, b) => b.lvl - a.lvl)[0]; if (g.lvl <= 1 || this.rand() < 0.25) { if (g.force) { const f = this.forces.get(g.force); if (f) f.general = null; } g.force = null; g.owner = null; g.status = 'dead'; t = `empoisonne ${g.name}, qui en meurt`; } else { g.lvl--; g.tact = Math.max(0, g.tact - 1); t = `empoisonne ${g.name}, affaibli`; } }
      x.xp++; if (x.lvl < 5 && x.xp >= 2 * x.lvl) { x.xp = 0; x.lvl++; }
      say(`${x.name}, chez ${N(q)}, ${t}`, [me]); if (q === this.player && m !== 'savoir') say(`Un agent inconnu ${t}`, [q]);
      return;
    }
    if (this.rand() < (x.style === 'ombre' ? 0.25 : 0.5)) { say(`${x.name} échoue chez ${N(q)} mais s’échappe`, [me]); return; }
    // pris : l'affaire devient publique
    if (!pr.war) { pr.rel = clamp(pr.rel - 15, -100, 100); pr.spy = { by: me, t: this.t }; P[me].rep = clamp(P[me].rep - 3, 0, 100); }
    let out = ''; const a = this.ambassador(me, q); if (a && this.rand() < 0.35) { a.at = null; out = `, et votre ambassadeur ${a.name} est renvoyé`; }
    this.dropEnvoy(x); this.spyKo = (this.spyKo || 0) + 1;
    say(me === this.player ? `${x.name} est démasqué chez ${N(q)}${out} : relation −15` : `Vous démasquez un espion de ${N(me)} : vous avez un motif de guerre`, [me, q]);
  },
  // ---------- mois ----------
  envFlows() { for (const x of this.envoys || []) { if (x.kind === 'amb' && x.at && (this.atWar(x.owner, x.at) || !this.hasEmb(x.owner, x.at))) x.at = null; const p = this.polities[x.owner]; if (p) p.embC += this.envPay(x); } },
  envoysMonth(notes) {
    if (!this.envoys) return; const P = this.polities;
    for (const x of [...this.envoys]) {
      if (!P[x.owner]?.alive) { this.dropEnvoy(x); continue; }
      if (x.at && x.at !== x.owner && !P[x.at]?.alive) { x.at = null; x.job = null; }
      if (P[x.owner].unpaid >= 2) { this.dropEnvoy(x); if (x.owner === this.player) notes.push({ type: 'gold', text: `${x.name} quitte votre service (solde impayée)` }); continue; }
      if (!x.at) continue;
      if (x.kind === 'amb') {
        if (this.atWar(x.owner, x.at) || !this.hasEmb(x.owner, x.at)) { x.at = null; continue; }
        const p = this.pair(x.owner, x.at); if (x.style === 'charmeur') p.rel = clamp(p.rel + 0.12 * x.lvl, -100, 100); else if (x.style === 'intrigant') p.rel = clamp(p.rel - 0.1, -100, 100); else if (x.style === 'fastueux') P[x.owner].rep = clamp(P[x.owner].rep + 0.03 * x.lvl, 0, 100);
        x.xp += 1 / 36; if (x.xp >= x.lvl && x.lvl < 5) { x.xp = 0; x.lvl++; if (x.owner === this.player) notes.push({ type: 'diplo', text: `${x.name} passe ambassadeur de niveau ${x.lvl}` }); }
      } else if (x.job && --x.job.left <= 0) this.runMission(x, notes);
    }
  },
  /** Ce que nos gens voient sur place : trésor, armées. */
  seesInto(pid, q) { return !!this.ambLv(pid, q, 'observateur') || this.spiesAt(pid, q).length > 0; },

  // ---------- IA ----------
  aiEnvoys(pid) {
    const p = this.polities[pid]; if (p.gold < 500 || p.net < 15 || this.rand() > 0.15) return; const A = this.envoysOf(pid, 'amb'), S = this.envoysOf(pid, 'spy');
    const room = 0.03 * Math.max(0, p.income) - [...A, ...S].reduce((a, x) => a + this.envPay(x), 0);
    const E = this.embList(pid).filter((e) => !this.ambassador(pid, e.q)).sort((a, b) => this.power(b.q) - this.power(a.q)), idle = A.find((x) => !x.at);
    if (E.length && idle) { this.postEnvoy(idle.id, E[0].q); return; }
    if (E.length && A.length < 6 && room > 4 && this.rand() < 0.5) { const o = this.envOffers(pid, 'amb').filter((x) => p.gold > 3 * this.hireEnvCost(x))[0]; if (o && this.hireEnvoy(pid, o.id)) this.postEnvoy(o.id, E[0].q); return; }
    if (!S.length) { if (room > 6 && this.rand() < 0.25) { const o = this.envOffers(pid, 'spy').filter((x) => p.gold > 4 * this.hireEnvCost(x))[0]; if (o) this.hireEnvoy(pid, o.id); } return; }
    for (const x of S) {
      if (x.job) continue; const foes = Object.keys(this.polities).filter((q) => q !== pid && this.polities[q].alive && !this.friendly(pid, q) && (this.pair(pid, q).rel < 0 || this.atWar(pid, q)) && !(q === this.player && this.t < 18) && (x.at === q || this.canPost(x, q).ok));
      if (!foes.length) { if (x.at !== pid) this.postEnvoy(x.id, pid); continue; }
      const q = foes.includes(x.at) ? x.at : foes[Math.floor(this.rand() * foes.length)]; if (x.at !== q) { this.postEnvoy(x.id, q); continue; }
      if (this.rand() < 0.35) { const M = Object.keys(MISSIONS).filter((m) => this.canMission(x, m).ok && this.missionOdds(x, m) > 0.4).sort((a, b) => this.missionOdds(x, b) - this.missionOdds(x, a)); if (M.length) this.startMission(x.id, M[Math.floor(this.rand() * Math.min(3, M.length))]); }
    }
  },
};
