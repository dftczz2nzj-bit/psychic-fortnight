// Devoir d'alliance : un allié appelé en guerre doit combattre l'ennemi, ou l'aider s'il est hors de portée ; sinon il risque l'exclusion.
import { clamp } from './util.js';
export const PACT_GRACE = 12, PACT_REP = 15;

export const pact = {
  /** q rejoint la guerre de son allié contre l'ennemi : le devoir court à partir de maintenant. */
  callToArms(q, ally, enemy) { const p = this.pair(q, enemy); (p.calls ||= {})[q] = { ally, t: this.t, done: 0 }; },
  pactCalls(q) { const out = []; for (const p of this.pairs.values()) if (p.war && p.calls && p.calls[q]) out.push({ enemy: p.a === q ? p.b : p.a, c: p.calls[q], p }); return out; },
  /** Dernier mois où q a pris part à la guerre : bataille, prise, siège en cours, ou aide envoyée. */
  pactLast(q, enemy, p, c) {
    for (const f of this.forces.values()) if (f.owner === q && f.mode === 'siege' && f.at != null && this.sites[f.at].owner === enemy) { c.act = this.t; break; }
    if ((p.act ?? -1) > c.t) c.act = Math.max(c.act || 0, p.act);
    return Math.max(c.act || 0, c.aid || 0);
  },
  /** Mois restants avant que l'allié perde patience (négatif : exclusion possible). */
  pactLeft(q, enemy, p, c) { return PACT_GRACE - (this.t - Math.max(c.t, this.pactLast(q, enemy, p, c))); },
  /** L'ennemi peut-il être atteint, par terre ou par mer ? Vérifié une fois par an. */
  pactReach(q, enemy, c) {
    if (c.reachT === undefined || this.t - c.reachT >= 12) { c.reachT = this.t; c.reach = !!this.campaignPlan(q, this.sites.filter((s) => s.owner === q), 0, false, enemy); }
    return c.reach;
  },
  aidCost(q) { return Math.max(150, Math.round(0.75 * Math.max(0, this.polities[q].income || 0))); },
  /** Envoie de l'or à l'allié : vaut participation pour un an, mais seulement si l'ennemi est hors de portée. */
  sendAid(q, enemy) {
    const p = this.pair(q, enemy), c = p.calls && p.calls[q], P = this.polities[q], g = this.aidCost(q);
    if (!p.war || !c) return 'Aucun devoir d’alliance'; if (this.pactReach(q, enemy, c)) return 'Vous pouvez atteindre l’ennemi : il faut combattre'; if (P.gold < g) return `Or insuffisant (${g})`;
    P.gold -= g; this.polities[c.ally].gold += g; c.aid = this.t; const r = this.pair(q, c.ally); r.rel = clamp(r.rel + 3, -100, 100);
    this.recompute(); this.emit(false); return null;
  },
  /** Fin honteuse d'une alliance : réputation et relations en souffrent. */
  leaveAlliance(q, ally, rep = PACT_REP) {
    const r = this.pair(q, ally); if (!r.alliance) return; r.alliance = false; r.rel = clamp(r.rel - 25, -100, 100);
    this.polities[q].rep = clamp(this.polities[q].rep - rep, 0, 100); this.pactOut = (this.pactOut || 0) + 1;
  },
  pactMonth(notes) {
    for (const p of this.pairs.values()) {
      if (!p.calls) continue;
      if (!p.war) { delete p.calls; continue; }
      for (const q of Object.keys(p.calls)) {
        const c = p.calls[q], enemy = p.a === q ? p.b : p.a, me = q === this.player, ally = c.ally;
        const live = this.polities[ally]?.alive && this.atWar(ally, enemy), fought = this.pactLast(q, enemy, p, c) > 0;
        if (!live) {   // l'allié a fait la paix (ou a disparu) : le devoir est rempli
          delete p.calls[q];
          if (fought) { this.polities[q].rep = clamp(this.polities[q].rep + 3, 0, 100); if (this.polities[ally]?.alive) { const r = this.pair(q, ally); r.rel = clamp(r.rel + 5, -100, 100); } }
          if (!me && enemy !== this.player && !this.inCampaign(q, enemy)) this.makePeace(q, enemy, 0, notes);
          continue;
        }
        if (!this.pair(q, ally).alliance) { delete p.calls[q]; continue; }
        const left = PACT_GRACE - (this.t - Math.max(c.t, c.act || 0, c.aid || 0));
        if (me && left === 3) notes.push({ type: 'diplo', p: [q], text: `${this.polityName(ally)} attend votre aide contre ${this.polityName(enemy)} : plus que 3 mois` });
        if (left > 0 || this.rand() > 0.25) continue;
        delete p.calls[q]; this.leaveAlliance(q, ally);
        notes.push({ type: 'diplo', p: [q, ally], text: `${this.polityName(ally)} exclut ${this.polityName(q)} de son alliance : aucun secours contre ${this.polityName(enemy)}` });
        if (!me && enemy !== this.player) this.makePeace(q, enemy, 0, notes);
      }
    }
  },
  /** L'IA honore ses alliances : elle marche sur l'ennemi si elle le peut, sinon elle paie. */
  aiPact(pid, owned, notes) {
    const p = this.polities[pid];
    for (const { enemy, c, p: pr } of this.pactCalls(pid)) {
      const left = this.pactLeft(pid, enemy, pr, c); if (left > PACT_GRACE - 1 && this.t !== c.t) continue;
      if (p.camp) { if (!p.camp.foes.includes(enemy) && this.pactReach(pid, enemy, c)) p.camp.foes.push(enemy); }
      else if (p.gold > 150 && (c.tryT === undefined || this.t - c.tryT >= 6)) {
        c.tryT = this.t; const plan = this.campaignPlan(pid, owned, 0, false, enemy); c.reachT = this.t; c.reach = !!plan;
        if (plan) { p.camp = { to: enemy, foes: [enemy], goal: plan.goal, base: plan.base, sea: plan.sea, t0: this.t, until: this.t + 48, pact: true }; p.mobil = this.t + 36; continue; }
      }
      if (left <= 4 && !c.reach && p.gold > this.aidCost(pid) + 100) this.sendAid(pid, enemy);
    }
  },
};
