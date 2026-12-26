// Ambassadeurs : des membres de la cour en poste à l'étranger. Chacun agit selon le style de sa famille et mène, au choix, des missions de trois mois : ouvertes (rapprocher) ou secrètes (voler, brouiller, provoquer une guerre…).
import { POLITIES } from '../data/polities.js';
import { REST } from './court.js';
import { FACT } from '../data/factions.js';
import { clamp } from './util.js';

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

export const envoys = {
  envoysOf(pid) { return this.courtOf(pid).filter((x) => x.at); },
  envoy(id) { return this.gen.get(id); },
  /** L'ambassadeur de from chez to, ou null. */
  ambassador(from, to) {
    if (!this._amb) { this._amb = new Map(); for (const x of this.gen.values()) if (x.at && x.owner) this._amb.set(x.owner + '|' + x.at, x); }
    const x = this._amb.get(from + '|' + to); return x && x.owner === from && x.at === to ? x : null;
  },
  styleOf(x) { return FACT[x.fam].style; },
  /** Force, de 1 à 5, de son action ouverte (diplomatie) ou secrète (intrigue). */
  envLv(x, secret = false) { return Math.max(1, Math.ceil((secret ? x.intr : x.dip) / 2)); },
  /** Force de l'ambassadeur de ce style en poste, 0 sinon. */
  ambLv(from, to, style) { const a = this.ambassador(from, to); return a && this.styleOf(a) === style ? this.envLv(a, style === 'intrigant') : 0; },
  /** Les esprits retors restés à la cour déjouent les intrigues : 3 % par point du plus fin, 30 % au plus. */
  courtGuard(pid) { return 0.03 * this.idleOf(pid).reduce((a, x) => Math.max(a, x.intr), 0); },
  canPost(x, q) {
    const no = (reason) => ({ ok: false, reason }); if (!x || !this.polities[q]?.alive) return no('Impossible'); if (x.at === q) return no('Déjà sur place'); if (q === x.owner) return no('Impossible'); if ((x.rest || 0) > this.t) return no(`En voyage : encore ${x.rest - this.t} mois`); if (!this.isIdle(x)) return no('Il occupe déjà un poste');
    if ((x.ban?.[q] ?? -99) > this.t - BAN) return no(`Expulsé : encore ${x.ban[q] + BAN - this.t} mois avant de pouvoir y retourner`);
    return this.hasEmb(x.owner, q) && !this.atWar(x.owner, q) ? { ok: true } : no('Il faut d’abord une ambassade chez eux');
  },
  /** Envoie un membre de la cour en ambassade ; celui qu'il remplace rentre au pays. */
  postEnvoy(id, q) {
    const x = this.envoy(id), c = this.canPost(x, q); if (!c.ok) return c; const o = this.ambassador(x.owner, q); if (o) this.vacate(o, REST);
    x.at = q; x.job = null; x.since = this.t; this._amb = null; this.recompute(); this.emit(false); return c;
  },
  // ---------- missions ----------
  missionOdds(x, m) {
    const q = x.at, M = MISSIONS[m];
    return clamp(0.4 + 0.045 * (M.open ? x.dip : x.intr) + M.p + (AMB[this.styleOf(x)].good.includes(m) ? 0.13 : 0) + (M.open ? 0 : 0.03 * (this.styleOf(x) === 'intrigant' ? this.envLv(x, true) : 0) + this.nv(x.owner, 'secret') / 100 - this.courtGuard(q) - this.nv(q, 'guard') / 100 - (x.watch === q ? 0.2 : 0)), 0.08, 0.95);
  },
  canMission(x, m, paid = false) {
    const no = (reason) => ({ ok: false, reason }), M = MISSIONS[m]; if (!x || !M || !x.at || !this.polities[x.at]?.alive) return no('Envoyez-le d’abord en poste'); if (x.job) return no('Déjà en mission');
    if (m === 'savoir' && this.natTech(x.at) <= this.natTech(x.owner)) return no('Ils n’ont rien à vous apprendre'); if (m === 'guerre' && !this.worstFoe(x.at, x.owner)) return no('Aucun ennemi à sa portée'); if (m === 'incident' && this.warMotive(x.owner, x.at)) return no('Vous avez déjà un motif de guerre'); if (m === 'amitie' && this.pair(x.owner, x.at).rel >= 90) return no('Relations déjà excellentes'); if (m === 'poison' && !this.generalsOf(x.at).length) return no('Aucun général'); if (m === 'brouille' && !this.bestFriend(x.at, x.owner)) return no('Il n’a pas d’ami'); if (m === 'sabotage' && !this.sabotSite(x.at)) return no('Aucune place forte');
    return !paid && this.polities[x.owner].gold < M.cost ? no(`Or insuffisant (${M.cost})`) : { ok: true };
  },
  startMission(id, m) { const x = this.envoy(id), c = this.canMission(x, m); if (!c.ok) return c; this.polities[x.owner].gold -= MISSIONS[m].cost; x.job = { m, left: MISSION_MONTHS }; this.recompute(); this.emit(false); return c; },
  bestFriend(q, not) { let b = null, v = 5; for (const o of Object.keys(this.polities)) { if (o === q || o === not || !this.polities[o].alive || !this.pairs.has(o < q ? `${o}|${q}` : `${q}|${o}`)) continue; const p = this.pair(q, o); if (p.war || p.lord) continue; if (p.rel + (p.alliance ? 30 : 0) > v) { v = p.rel + (p.alliance ? 30 : 0); b = o; } } return b; },
  /** Le voisin que q déteste le plus et qu'il peut attaquer ; jamais nous, ni un ami à nous. */
  worstFoe(q, not) { let b = null, v = 0; for (const o of this.neighborsOf(q)) { if (o === not || this.friendly(not, o) || this.canDeclare(q, o)) continue; const p = this.pair(q, o); if (p.rel < v && p.truce <= 0) { v = p.rel; b = o; } } return b; },
  sabotSite(q) { return this.sites.filter((s) => s.owner === q && (s.wall > 0 || s.lv.def > 1)).sort((a, b) => b.wall + b.lv.def - a.wall - a.lv.def || this.weight(b) - this.weight(a))[0]; },
  runMission(x, notes) {
    const q = x.at, me = x.owner, lv = this.envLv(x, !MISSIONS[x.job.m].open), P = this.polities, N = (i) => this.polityName(i), pr = this.pair(me, q), m = x.job.m; x.job = null; const win = this.canMission(x, m, true).ok && this.rand() < this.missionOdds(x, m), say = (t, l) => { if (l.includes(this.player)) notes.push({ type: 'diplo', p: l, text: t }); };
    this.spyN = (this.spyN || 0) + 1;
    if (win) {
      x.ms = (x.ms || 0) + 1; let t = '';
      if (m === 'amitie') { const g = 6 + 2 * lv; pr.rel = clamp(pr.rel + g, -100, 100); t = `gagne des amis : relation +${g}`; }
      else if (m === 'incident') { pr.incident = { by: me, t: this.t }; pr.rel = clamp(pr.rel - 8, -100, 100); t = 'provoque un incident : vous avez un motif de guerre pendant un an'; }
      else if (m === 'guerre') { const o = this.worstFoe(q, me), r = this.pair(q, o); if (q === this.player) { r.rel = clamp(r.rel - 25, -100, 100); t = `envenime la querelle avec ${N(o)}`; } else { r.rel = Math.min(r.rel, -40); this.declareWar(q, o, notes); t = `pousse ${N(q)} à attaquer ${N(o)}`; } }
      else if (m === 'or') { const g = Math.floor(Math.min(P[q].gold * 0.05, 150 + 150 * lv)); P[q].gold -= g; P[me].gold += g; t = `vole ${g} or`; }
      else if (m === 'savoir') { const c = this.sites[this.capitalOf(me)]; if (c) c.techPts += 25 + 25 * lv; t = 'rapporte des plans et des livres'; }
      else if (m === 'sabotage') { const s = this.sabotSite(q); if (s.wall > 0) s.wall--; else s.lv.def--; t = `sabote les défenses de ${s.name}`; }
      else if (m === 'emeute') { const L = {}; for (const s of this.sites) if (s.owner === q && s.kind !== 'pont') (L[s.region] ||= []).push(s); const R = Object.values(L).sort((a, b) => b.length - a.length).slice(0, 4), S = R[Math.floor(this.rand() * R.length)] || []; for (const s of S) s.content = Math.max(0, s.content - 15); t = S[0] ? `agite la région ${this.regions[S[0].region].name}` : 'ne trouve personne à soulever'; }
      else if (m === 'brouille') { const o = this.bestFriend(q, me), r = this.pair(q, o); r.rel = clamp(r.rel - 20, -100, 100); t = `brouille ${N(q)} et ${N(o)}`; }
      else if (m === 'poison') { const g = this.generalsOf(q).sort((a, b) => b.lvl - a.lvl)[0]; if (g.lvl <= 1 || this.rand() < 0.25) { this.farewell(g, 'empoisonné', notes); this.vacate(g); g.owner = null; g.status = 'dead'; t = `empoisonne ${g.name}, qui en meurt`; } else { g.lvl--; g.tact = Math.max(0, g.tact - 1); t = `empoisonne ${g.name}, affaibli`; } }
      this.learn(x, MISSIONS[m].open ? 'dip' : 'intr', 1.5, notes);
      say(`${x.name}, chez ${N(q)}, ${t}`, [me]); if (q === this.player && !['savoir', 'amitie', 'incident'].includes(m)) say(`Un agent inconnu ${t}`, [q]);
      return;
    }
    this.learn(x, MISSIONS[m].open ? 'dip' : 'intr', 0.5, notes);
    if (MISSIONS[m].open) { say(`${x.name} n’arrive à rien chez ${N(q)}`, [me]); return; }
    if (this.rand() < (this.styleOf(x) === 'aventurier' ? 0.75 : 0.5)) { say(`${x.name} échoue chez ${N(q)}, sans être soupçonné`, [me]); return; }
    // pris : l'affaire devient publique
    if (!pr.war) { pr.rel = clamp(pr.rel - 15, -100, 100); pr.spy = { by: me, t: this.t }; P[me].rep = clamp(P[me].rep - 3, 0, 100); }
    // il est expulsé ; une fois sur quatre, il ne rentre jamais
    this.vacate(x, REST); (x.ban ||= {})[q] = this.t; const dead = this.rand() < 0.25; if (dead) { this.farewell(x, 'exécuté en mission', notes); x.owner = null; x.status = 'dead'; } this.spyKo = (this.spyKo || 0) + 1;
    say(me === this.player ? `${x.name} est démasqué chez ${N(q)} et ${dead ? 'exécuté' : 'expulsé'} : relation −15` : `Vous démasquez l’ambassadeur de ${N(me)}, qui intriguait contre vous : vous avez un motif de guerre`, [me, q]);
  },
  // ---------- mois ----------
  /** Guerre ou ambassade fermée : l'ambassadeur rentre. */
  envCheck() { for (const x of this.gen.values()) if (x.at && (!x.owner || !this.polities[x.at]?.alive || this.atWar(x.owner, x.at) || !this.hasEmb(x.owner, x.at))) this.vacate(x, x.owner ? REST : 0); },
  envoysMonth(notes) {
    this.envCheck(); this.watchMonth(notes); this.lureMonth(notes); this.merchantMonth(); const P = this.polities;
    for (const x of [...this.gen.values()]) {
      if (!x.at || !x.owner) continue; const p = this.pair(x.owner, x.at), st = this.styleOf(x), n = this.envLv(x);
      if (st === 'charmeur') p.rel = clamp(p.rel + 0.12 * n, -100, 100); else if (st === 'intrigant') p.rel = clamp(p.rel - 0.1, -100, 100); else if (st === 'fastueux') P[x.owner].rep = clamp(P[x.owner].rep + 0.03 * n, 0, 100);
      if (x.job && --x.job.left <= 0) this.runMission(x, notes);
    }
  },
  /** Ce que nos gens voient sur place : trésor, armées. */
  seesInto(pid, q) { const e = this.pair(pid, q).eyes; return !!this.ambLv(pid, q, 'observateur') || (!!e && e.by === pid && e.end > this.t); },

  // ---------- IA ----------
  /** Un trésor qui dort sert : un royaume très riche subventionne ses alliés, ses protégés et les voisins pauvres qu'il veut garder amis. */
  aiGifts(pid) {
    const p = this.polities[pid]; if (this.t % 6 !== 2 || p.gold < 6000 || p.gold < 20 * Math.max(100, p.income)) return; const idle = p.gold - 12 * Math.max(100, p.income);
    const L = this.embList(pid).map((e) => e.q).filter((q) => q !== this.player && this.polities[q]?.alive && !this.atWar(pid, q) && this.polities[q].gold < p.gold / 6).map((q) => [q, (this.friendly(pid, q) ? 60 : 0) + (this.pair(pid, q).lord === pid ? 30 : 0) + (this.polities[q].gold < 400 ? 30 : 0) + this.pair(pid, q).rel / 2]).filter(([, v]) => v > 20).sort((a, b) => b[1] - a[1]).slice(0, 4);
    for (const [q] of L) { const g = Math.round(Math.min(idle * 0.08, 4000, 24 * Math.max(60, this.polities[q].income)) / 10) * 10; if (this.canGift(pid, q, g).ok) this.giveGold(pid, q, g); }
  },
  aiEnvoys(pid) {
    const p = this.polities[pid], A = this.envoysOf(pid);
    for (const x of A) if (!x.job && p.gold > 250 && this.rand() < 0.16) {
      const q = x.at, r = this.pair(pid, q).rel, foe = !this.friendly(pid, q) && (r < -5 || this.rand() < 0.08) && !(q === this.player && this.t < 18);
      const M = (foe ? ['or', 'savoir', 'sabotage', 'emeute', 'brouille', 'poison', 'guerre'] : r < 60 ? ['amitie'] : []).filter((m) => this.canMission(x, m).ok && this.missionOdds(x, m) > (m === 'poison' || m === 'guerre' ? 0.33 : 0.4)); if (M.length) this.startMission(x.id, M[Math.floor(this.rand() * M.length)]);   // toutes les intrigues jouables ont leur chance
    }
    if (this.rand() > 0.5 || A.length >= 4 + this.courtMax(pid) / 4) return; const E = this.embList(pid).filter((e) => !this.ambassador(pid, e.q)).sort((a, b) => this.power(b.q) - this.power(a.q)); if (!E.length) return;
    const c = this.idleOf(pid).filter((x) => !(FACT[x.fam].a === 'royale' && !x.fictional) && Math.max(x.dip, x.intr) >= 3 && x.loy > 30).sort((a, b) => b.dip + b.intr - a.dip - a.intr)[0], e = c && E.find((y) => this.canPost(c, y.q).ok); if (e) this.postEnvoy(c.id, e.q);
  },
};
