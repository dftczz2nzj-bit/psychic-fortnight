// Ambassadeurs. En poste, chacun agit selon son style et mène, au choix, des missions de trois mois : ouvertes (rapprocher) ou secrètes (voler, brouiller, provoquer une guerre…).
import { POLITIES } from '../data/polities.js';
import { fictional } from '../data/people.js';
import { mulberry, clamp } from './util.js';

export const AMB = {
  charmeur: { name: 'Charmeur', good: ['amitie'], text: (n) => `relation +${(0.12 * n).toFixed(1).replace('.', ',')} par mois` },
  negociant: { name: 'Négociant', good: [], text: (n) => `routes marchandes avec ce pays +${4 * n} %` },
  legiste: { name: 'Légiste', good: ['incident'], text: (n) => `traités acceptés avec ${3 * n} points de relation de moins` },
  observateur: { name: 'Observateur', good: ['or', 'savoir'], text: () => 'révèle son trésor, ses armées et leurs projets' },
  intrigant: { name: 'Intrigant', good: ['brouille', 'poison', 'guerre'], text: (n) => `missions secrètes +${3 * n} % de réussite, mais relation −0,1 par mois` },
  aventurier: { name: 'Aventurier', good: ['sabotage', 'emeute'], text: () => 'se fait rarement prendre' },
  fastueux: { name: 'Fastueux', good: ['amitie'], pay: 2, text: (n) => `cadeaux +${8 * n} % d’effet et réputation +${(0.03 * n).toFixed(2).replace('.', ',')} par mois ; coûte le double` },
};
/** Missions. open : à visage découvert, sans risque. */
export const MISSIONS = {
  amitie: { name: 'Améliorer les relations', cost: 40, p: 0.25, open: true, text: 'relation +8 ou plus, sans risque' },
  incident: { name: 'Provoquer un incident', cost: 60, p: 0.05, text: 'vous donne un motif de guerre' },
  guerre: { name: 'Le pousser à la guerre', cost: 200, p: -0.15, text: 'il attaque son pire ennemi' },
  brouille: { name: 'Le brouiller avec un ami', cost: 100, p: 0, text: 'relation −20 entre lui et son meilleur ami' },
  or: { name: 'Voler le trésor', cost: 60, p: 0.05, text: 'jusqu’à 5 % de son trésor' },
  savoir: { name: 'Voler un savoir', cost: 80, p: 0, text: 'technologie pour votre capitale' },
  sabotage: { name: 'Saboter une place forte', cost: 90, p: -0.05, text: 'un niveau de muraille ou de défense en moins' },
  emeute: { name: 'Soulever une province', cost: 90, p: 0, text: 'contentement −15 dans une région' },
  poison: { name: 'Empoisonner un général', cost: 150, p: -0.15, text: 'il perd un niveau, et parfois la vie' },
};
export const MISSION_MONTHS = 3, BAN = 12;
const AK = Object.keys(AMB);

export const envoys = {
  envoysOf(pid) { return (this.envoys || []).filter((x) => x.owner === pid); },
  envoy(id) { return (this.envoys || []).find((x) => x.id === id); },
  ambassador(from, to) { return (this.envoys || []).find((x) => x.owner === from && x.at === to) || null; },
  /** Niveau de l'ambassadeur de ce style en poste, 0 sinon. */
  ambLv(from, to, style) { const a = this.ambassador(from, to); return a && a.style === style ? a.lvl : 0; },
  /** Conseillers restés à la cour pour déjouer les intrigues étrangères : 5 % par niveau, 30 % au plus. */
  courtGuard(pid) { return Math.min(0.3, this.envoysOf(pid).filter((x) => x.at === pid).reduce((a, y) => a + 0.05 * y.lvl, 0)); },
  envPay(x) { return Math.round(10 * (1 + 1.2 * x.lvl * (AMB[x.style].pay || 1))) / 10; },
  hireEnvCost(x) { return 50 + 45 * x.lvl; },
  /** Candidats du moment : les mêmes toute l'année, différents l'année suivante. */
  envOffers(pid) {
    const y = Math.floor(this.t / 12), out = [], c = this.cultOf(pid); let h = 0; for (const ch of pid) h = h * 31 + ch.charCodeAt(0);
    for (let j = 0; j < 6; j++) {
      const id = `amb${pid}${y}_${j}`; if (this.envoy(id) || (this.envGone || []).includes(id)) continue;
      const seed = (h + y * 53 + j * 17 + this.seed * 7) >>> 0, r = mulberry(seed), fem = r() < 0.5, base = Math.floor(r() * 900), f = fictional('governor', c, fem ? 4 * base + 4 : 4 * base + 1);
      out.push({ id, name: f.name, k: pid, female: fem, fictional: true, style: AK[(y * 3 + j) % AK.length], lvl: 1 + Math.floor(r() * r() * 4 + r() * 1.2), xp: 0, owner: null, at: null });
    }
    return out;
  },
  hireEnvoy(pid, id) {
    const x = this.envOffers(pid).find((y) => y.id === id), p = this.polities[pid]; if (!x || p.gold < this.hireEnvCost(x)) return null;
    p.gold -= this.hireEnvCost(x); x.owner = pid; (this.envoys ||= []).push(x); this.recompute(); this.emit(false); return x;
  },
  fireEnvoy(id) { const x = this.envoy(id); if (!x) return; this.dropEnvoy(x); this.recompute(); this.emit(false); },
  dropEnvoy(x) { this.envoys = this.envoys.filter((y) => y !== x); (this.envGone ||= []).push(x.id); if (this.envGone.length > 400) this.envGone.splice(0, 200); },
  canPost(x, q) {
    const no = (reason) => ({ ok: false, reason }); if (!x || !this.polities[q]?.alive) return no('Impossible'); if (x.at === q) return no('Déjà sur place'); if (x.job) return no('En mission'); if (q === x.owner) return { ok: true };
    if ((x.ban?.[q] ?? -99) > this.t - BAN) return no(`Expulsé : encore ${x.ban[q] + BAN - this.t} mois avant de pouvoir y retourner`);
    return this.hasEmb(x.owner, q) && !this.atWar(x.owner, q) ? { ok: true } : no('Il faut d’abord une ambassade chez eux');
  },
  /** Nomme quelqu'un à un poste ; l'ambassadeur remplacé rentre au pays. q = son propre pays : il veille sur la cour. */
  postEnvoy(id, q) {
    const x = this.envoy(id), c = q == null ? { ok: !!x } : this.canPost(x, q); if (!c.ok) return c;
    if (q && q !== x.owner) { const o = this.ambassador(x.owner, q); if (o) { o.at = null; o.job = null; } } x.at = q || null; x.job = null; this.recompute(); this.emit(false); return c;
  },
  // ---------- missions ----------
  missionOdds(x, m) {
    const q = x.at, M = MISSIONS[m];
    return clamp(0.42 + 0.07 * x.lvl + M.p + (AMB[x.style].good.includes(m) ? 0.13 : 0) + (M.open ? 0 : 0.03 * (x.style === 'intrigant' ? x.lvl : 0) - this.courtGuard(q)), 0.08, 0.95);
  },
  canMission(x, m, paid = false) {
    const no = (reason) => ({ ok: false, reason }), M = MISSIONS[m]; if (!x || !M || !x.at || x.at === x.owner || !this.polities[x.at]?.alive) return no('Envoyez-le d’abord en poste'); if (x.job) return no('Déjà en mission');
    if (m === 'savoir' && this.natTech(x.at) <= this.natTech(x.owner)) return no('Ils n’ont rien à vous apprendre'); if (m === 'guerre' && !this.worstFoe(x.at, x.owner)) return no('Aucun ennemi à sa portée'); if (m === 'incident' && this.warMotive(x.owner, x.at)) return no('Vous avez déjà un motif de guerre'); if (m === 'amitie' && this.pair(x.owner, x.at).rel >= 90) return no('Relations déjà excellentes'); if (m === 'poison' && !this.generalsOf(x.at).length) return no('Aucun général'); if (m === 'brouille' && !this.bestFriend(x.at, x.owner)) return no('Il n’a pas d’ami'); if (m === 'sabotage' && !this.sabotSite(x.at)) return no('Aucune place forte');
    return !paid && this.polities[x.owner].gold < M.cost ? no(`Or insuffisant (${M.cost})`) : { ok: true };
  },
  startMission(id, m) { const x = this.envoy(id), c = this.canMission(x, m); if (!c.ok) return c; this.polities[x.owner].gold -= MISSIONS[m].cost; x.job = { m, left: MISSION_MONTHS }; this.recompute(); this.emit(false); return c; },
  bestFriend(q, not) { let b = null, v = 5; for (const o of Object.keys(this.polities)) { if (o === q || o === not || !this.polities[o].alive || !this.pairs.has(o < q ? `${o}|${q}` : `${q}|${o}`)) continue; const p = this.pair(q, o); if (p.war || p.lord) continue; if (p.rel + (p.alliance ? 30 : 0) > v) { v = p.rel + (p.alliance ? 30 : 0); b = o; } } return b; },
  /** Le voisin que q déteste le plus et qu'il peut attaquer ; jamais nous, ni un ami à nous. */
  worstFoe(q, not) { let b = null, v = 0; for (const o of this.neighborsOf(q)) { if (o === not || this.friendly(not, o) || this.canDeclare(q, o)) continue; const p = this.pair(q, o); if (p.rel < v && p.truce <= 0) { v = p.rel; b = o; } } return b; },
  sabotSite(q) { return this.sites.filter((s) => s.owner === q && (s.wall > 0 || s.lv.def > 1)).sort((a, b) => b.wall + b.lv.def - a.wall - a.lv.def || this.weight(b) - this.weight(a))[0]; },
  runMission(x, notes) {
    const q = x.at, me = x.owner, P = this.polities, N = (i) => this.polityName(i), pr = this.pair(me, q), m = x.job.m; x.job = null; const win = this.canMission(x, m, true).ok && this.rand() < this.missionOdds(x, m), say = (t, l) => { if (l.includes(this.player)) notes.push({ type: 'diplo', p: l, text: t }); };
    this.spyN = (this.spyN || 0) + 1;
    if (win) {
      let t = '';
      if (m === 'amitie') { const g = 6 + 2 * x.lvl; pr.rel = clamp(pr.rel + g, -100, 100); t = `gagne des amis : relation +${g}`; }
      else if (m === 'incident') { pr.incident = { by: me, t: this.t }; pr.rel = clamp(pr.rel - 8, -100, 100); t = 'provoque un incident : vous avez un motif de guerre pendant un an'; }
      else if (m === 'guerre') { const o = this.worstFoe(q, me), r = this.pair(q, o); if (q === this.player) { r.rel = clamp(r.rel - 25, -100, 100); t = `envenime la querelle avec ${N(o)}`; } else { r.rel = Math.min(r.rel, -40); this.declareWar(q, o, notes); t = `pousse ${N(q)} à attaquer ${N(o)}`; } }
      else if (m === 'or') { const g = Math.floor(Math.min(P[q].gold * 0.05, 150 + 150 * x.lvl)); P[q].gold -= g; P[me].gold += g; t = `vole ${g} or`; }
      else if (m === 'savoir') { const c = this.sites[this.capitalOf(me)]; if (c) c.techPts += 25 + 25 * x.lvl; t = 'rapporte des plans et des livres'; }
      else if (m === 'sabotage') { const s = this.sabotSite(q); if (s.wall > 0) s.wall--; else s.lv.def--; t = `sabote les défenses de ${s.name}`; }
      else if (m === 'emeute') { const L = {}; for (const s of this.sites) if (s.owner === q && s.kind !== 'pont') (L[s.region] ||= []).push(s); const R = Object.values(L).sort((a, b) => b.length - a.length).slice(0, 4), S = R[Math.floor(this.rand() * R.length)] || []; for (const s of S) s.content = Math.max(0, s.content - 15); t = S[0] ? `agite la région ${this.regions[S[0].region].name}` : 'ne trouve personne à soulever'; }
      else if (m === 'brouille') { const o = this.bestFriend(q, me), r = this.pair(q, o); r.rel = clamp(r.rel - 20, -100, 100); t = `brouille ${N(q)} et ${N(o)}`; }
      else if (m === 'poison') { const g = this.generalsOf(q).sort((a, b) => b.lvl - a.lvl)[0]; if (g.lvl <= 1 || this.rand() < 0.25) { if (g.force) { const f = this.forces.get(g.force); if (f) f.general = null; } g.force = null; g.owner = null; g.status = 'dead'; t = `empoisonne ${g.name}, qui en meurt`; } else { g.lvl--; g.tact = Math.max(0, g.tact - 1); t = `empoisonne ${g.name}, affaibli`; } }
      x.xp++; if (x.lvl < 5 && x.xp >= 2 * x.lvl) { x.xp = 0; x.lvl++; }
      say(`${x.name}, chez ${N(q)}, ${t}`, [me]); if (q === this.player && !['savoir', 'amitie', 'incident'].includes(m)) say(`Un agent inconnu ${t}`, [q]);
      return;
    }
    if (MISSIONS[m].open) { say(`${x.name} n’arrive à rien chez ${N(q)}`, [me]); return; }
    if (this.rand() < (x.style === 'aventurier' ? 0.75 : 0.5)) { say(`${x.name} échoue chez ${N(q)}, sans être soupçonné`, [me]); return; }
    // pris : l'affaire devient publique
    if (!pr.war) { pr.rel = clamp(pr.rel - 15, -100, 100); pr.spy = { by: me, t: this.t }; P[me].rep = clamp(P[me].rep - 3, 0, 100); }
    // il est expulsé ; une fois sur quatre, il ne rentre jamais
    x.at = null; (x.ban ||= {})[q] = this.t; const dead = this.rand() < 0.25; if (dead) this.dropEnvoy(x); this.spyKo = (this.spyKo || 0) + 1;
    say(me === this.player ? `${x.name} est démasqué chez ${N(q)} et ${dead ? 'exécuté' : 'expulsé'} : relation −15` : `Vous démasquez l’ambassadeur de ${N(me)}, qui intriguait contre vous : vous avez un motif de guerre`, [me, q]);
  },
  // ---------- mois ----------
  envFlows() { for (const x of this.envoys || []) { if (x.at && x.at !== x.owner && (this.atWar(x.owner, x.at) || !this.hasEmb(x.owner, x.at))) { x.at = null; x.job = null; } const p = this.polities[x.owner]; if (p) p.embC += this.envPay(x); } },
  envoysMonth(notes) {
    if (!this.envoys) return; const P = this.polities;
    for (const x of [...this.envoys]) {
      if (!P[x.owner]?.alive) { this.dropEnvoy(x); continue; }
      if (x.at && x.at !== x.owner && !P[x.at]?.alive) { x.at = null; x.job = null; }
      if (P[x.owner].unpaid >= 2) { this.dropEnvoy(x); if (x.owner === this.player) notes.push({ type: 'gold', text: `${x.name} quitte votre service (solde impayée)` }); continue; }
      if (!x.at || x.at === x.owner) continue;
      {
        if (this.atWar(x.owner, x.at) || !this.hasEmb(x.owner, x.at)) { x.at = null; x.job = null; continue; }
        const p = this.pair(x.owner, x.at); if (x.style === 'charmeur') p.rel = clamp(p.rel + 0.12 * x.lvl, -100, 100); else if (x.style === 'intrigant') p.rel = clamp(p.rel - 0.1, -100, 100); else if (x.style === 'fastueux') P[x.owner].rep = clamp(P[x.owner].rep + 0.03 * x.lvl, 0, 100);
        x.xp += 1 / 36; if (x.xp >= x.lvl && x.lvl < 5) { x.xp = 0; x.lvl++; if (x.owner === this.player) notes.push({ type: 'diplo', text: `${x.name} passe ambassadeur de niveau ${x.lvl}` }); }
        if (x.job && --x.job.left <= 0) this.runMission(x, notes);
      }
    }
  },
  /** Ce que nos gens voient sur place : trésor, armées. */
  seesInto(pid, q) { return !!this.ambLv(pid, q, 'observateur'); },

  /** Sauvegardes d'avant la fusion : les espions deviennent ambassadeurs, à la cour. */
  mergeSpies() { const M = { ombre: 'aventurier', saboteur: 'aventurier', voleur: 'observateur', courtisan: 'intrigant' }; for (const x of this.envoys) { if (x.kind === 'spy') { x.at = x.at === x.owner ? x.owner : null; x.job = null; } if (M[x.style]) x.style = M[x.style]; delete x.kind; } },

  // ---------- IA ----------
  aiEnvoys(pid) {
    const p = this.polities[pid], A = this.envoysOf(pid);
    for (const x of A) if (x.at && x.at !== pid && !x.job && p.gold > 300 && this.rand() < 0.08) {
      const q = x.at, r = this.pair(pid, q).rel, foe = !this.friendly(pid, q) && (r < -5 || this.rand() < 0.08) && !(q === this.player && this.t < 18);
      const M = (foe ? ['or', 'savoir', 'sabotage', 'emeute', 'brouille', 'poison', 'guerre'] : r < 60 ? ['amitie'] : []).filter((m) => this.canMission(x, m).ok && this.missionOdds(x, m) > 0.4).sort((a, b) => this.missionOdds(x, b) - this.missionOdds(x, a)); if (M.length) this.startMission(x.id, M[Math.floor(this.rand() * Math.min(3, M.length))]);
    }
    if (p.gold < 500 || p.net < 15 || this.rand() > 0.15) return;
    const room = 0.03 * Math.max(0, p.income) - A.reduce((a, x) => a + this.envPay(x), 0), E = this.embList(pid).filter((e) => !this.ambassador(pid, e.q)).sort((a, b) => this.power(b.q) - this.power(a.q)), idle = A.find((x) => !x.at);
    if (idle) { const e = E.find((y) => this.canPost(idle, y.q).ok); this.postEnvoy(idle.id, e ? e.q : pid); return; }
    if (E.length && A.length < 7 && room > 4 && this.rand() < 0.5) { const o = this.envOffers(pid).filter((x) => p.gold > 3 * this.hireEnvCost(x))[0]; if (o && this.hireEnvoy(pid, o.id)) this.postEnvoy(o.id, E[0].q); }
  },
};
