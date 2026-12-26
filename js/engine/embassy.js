// Ambassades : sans elles, on ne peut que déclarer la guerre, demander la paix ou envoyer un émissaire en ouvrir une.
// Chacun entretient les siennes ; il faut un accès par terre (pays qui laissent passer) ou de port à port.
import { clamp } from './util.js';
export const EMB_GRACE = 3;
/** Partenaires historiques qui ont déjà une ambassade l'un chez l'autre au départ (s'ils existent et peuvent se joindre). */
const OLD = [['pt', 'ke'], ['pt', 'vi'], ['pt', 'mg'], ['ot', 'gu'], ['ot', 'uz'], ['ot', 'ac'], ['ot', 'fr'], ['gb', 'mu'], ['gb', 'sa'], ['gb', 'ot'], ['nl', 'ty'], ['nl', 'sy'], ['nl', 'bt'], ['nl', 'jv'], ['fr', 'sy'], ['fr', 'ot'], ['fr', 'mu'], ['es', 'mg'], ['es', 'mc'], ['ru', 'mc'], ['ru', 'sa'], ['mu', 'sa'], ['mu', 'uz'], ['jo', 'mg'], ['jo', 'mc'], ['ry', 'mg'], ['ry', 'mc'], ['ry', 'sm'], ['sy', 'mg'], ['sy', 'mc'], ['ml', 'mg'], ['ml', 'gu'], ['om', 'sw'], ['ti', 'mg'], ['ti', 'mc'], ['ty', 'jo']];

export const embassy = {
  /** from a-t-il son ambassade chez to ? Un lien de vassalité en tient lieu. */
  hasEmb(from, to) { if (from === to) return true; const p = this.pair(from, to); return !!(p.emb && p.emb[from]) || !!p.lord; },
  /** Une ambassade au moins, d'un côté ou de l'autre : de quoi laisser circuler marchands et accords. */
  linked(a, b) { return a === b || this.hasEmb(a, b) || this.hasEmb(b, a); },
  embList(pid) { const L = []; for (const p of this.pairs.values()) if (p.emb && p.emb[pid] && (p.a === pid || p.b === pid)) L.push({ q: p.a === pid ? p.b : p.a, e: p.emb[pid], p }); return L; },

  // ---------- accès ----------
  /** Royaumes joignables par la route en ne traversant que ses terres, les terres libres et les pays qui laissent passer. */
  landReach(pid) {
    const C = this._lr && this._lr.k === `${this.t}|${this._ov}|${this._pv || 0}` ? this._lr : (this._lr = { k: `${this.t}|${this._ov}|${this._pv || 0}`, m: new Map() });
    if (C.m.has(pid)) return C.m.get(pid);
    const S = this.sites, seen = new Uint8Array(S.length), out = new Set(), Q = []; for (const s of S) if (s.owner === pid) { seen[s.index] = 1; Q.push(s.index); }
    const open = new Map(), ok = (o) => { if (!o || o === pid) return true; if (!open.has(o)) { const p = this.pair(pid, o); open.set(o, !p.war && (p.passage || p.alliance || !!p.lord)); } return open.get(o); };
    while (Q.length) { const u = Q.pop(); for (const e of this.adj[u]) { if (e.kind !== 'land' || seen[e.to]) continue; const o = S[e.to].owner; if (o && o !== pid) out.add(o); if (!ok(o)) continue; seen[e.to] = 1; Q.push(e.to); } }
    C.m.set(pid, out); return out;
  },
  /** Bassins maritimes : deux ports du même bassin peuvent se joindre (avec ou sans la haute mer). */
  seaBasin(ocean) {
    const k = ocean ? '_bo' : '_bc'; if (this[k]) return this[k]; const adj = this.seaNet(), c = new Int32Array(adj.length).fill(-1); let n = 0;
    for (let i = 0; i < adj.length; i++) { if (c[i] >= 0 || !adj[i].length) continue; const Q = [i]; c[i] = n; while (Q.length) for (const e of adj[Q.pop()]) if ((ocean || !e.ocean) && c[e.to] < 0) { c[e.to] = n; Q.push(e.to); } n++; }
    return (this[k] = c);
  },
  seaReach(a, b) {
    const c = this.seaBasin(this.oceanCapable(a) || this.oceanCapable(b)), A = new Set();
    for (const i of this.coastIdx()) if (this.sites[i].owner === a && this.sites[i].lv.port > 0) A.add(c[i]);
    return A.size > 0 && this.coastIdx().some((i) => this.sites[i].owner === b && this.sites[i].lv.port > 0 && c[i] >= 0 && A.has(c[i]));
  },
  /** 'terre', 'mer' ou null. */
  embAccess(a, b) { return this.landReach(a).has(b) ? 'terre' : this.seaReach(a, b) ? 'mer' : null; },

  // ---------- coût ----------
  embCost(from, to) {
    const A = this.sites[this.capitalOf(from)], B = this.sites[this.capitalOf(to)], n = this.countOwned(to), d = A && B ? Math.hypot(A.x - B.x, A.y - B.y) : 40;
    return Math.round(30 + Math.min(65, 3.5 * Math.sqrt(n)) + Math.min(60, 0.9 * d));
  },
  embUpkeep(from, to) { return Math.max(2, Math.round(this.embCost(from, to) / 1.5) / 10); },
  canEmb(from, to) {
    const no = (reason) => ({ ok: false, reason }); if (from === to || !this.polities[to]?.alive || !this.polities[from]?.alive) return no('Impossible');
    const p = this.pair(from, to); if (p.war) return no('En guerre : négociez d’abord la paix'); if (this.hasEmb(from, to)) return no('Ambassade déjà ouverte'); if (p.rel < -60) return no('Ils renvoient votre émissaire (relation −60 requise)');
    const by = this.embAccess(from, to); if (!by) return no('Aucun accès : il faut une route qui ne traverse que des pays vous laissant passer, ou un port de chaque côté');
    const cost = this.embCost(from, to); return this.polities[from].gold < cost ? { ok: false, reason: `Or insuffisant (${cost})`, cost, by } : { ok: true, cost, by };
  },
  openEmb(from, to) {
    const c = this.canEmb(from, to); if (!c.ok) return c; const p = this.pair(from, to); this.polities[from].gold -= c.cost; (p.emb ||= {})[from] = { t: this.t, by: c.by, up: this.embUpkeep(from, to) }; p.rel = clamp(p.rel + 3, -100, 100); this._pv = (this._pv || 0) + 1;
    if (to === this.player) (this.pendingNotes || []).push({ type: 'diplo', p: [from, to], text: `${this.polityName(from)} ouvre une ambassade chez vous` });
    this.recompute(); this.emit(false); return c;
  },
  closeEmb(from, to, why, notes) {
    const p = this.pair(from, to); if (!p.emb || !p.emb[from]) return; delete p.emb[from]; if (!Object.keys(p.emb).length) p.emb = null;
    if (!p.emb && !p.lord) p.coop = false; this._pv = (this._pv || 0) + 1;
    if (notes && (from === this.player || to === this.player)) notes.push({ type: 'diplo', p: [from, to], text: from === this.player ? `Votre ambassade chez ${this.polityName(to)} ferme : ${why}` : `${this.polityName(from)} ferme son ambassade chez vous : ${why}` });
    if (!notes) { p.rel = clamp(p.rel - 3, -100, 100); this.recompute(); this.emit(false); }
  },
  /** Ambassades du départ, et d'une ancienne sauvegarde : voisins en bons termes, traités en cours, partenaires historiques. */
  initEmbassies() {
    this.embV = 1; const put = (a, b) => { const p = this.pair(a, b), by = this.embAccess(a, b); if (!p.war && by) (p.emb ||= {})[a] = { t: this.t, by, up: this.embUpkeep(a, b) }; };
    for (const p of [...this.pairs.values()]) if (this.polities[p.a]?.alive && this.polities[p.b]?.alive && (p.alliance || p.coop || p.passage || p.marriage || p.hire)) { put(p.a, p.b); put(p.b, p.a); }
    for (const a of Object.keys(this.polities)) if (this.polities[a].alive) for (const b of this.neighborsOf(a).sort((x, y) => this.countOwned(y) - this.countOwned(x)).slice(0, 3)) if (this.pair(a, b).rel > -15) put(a, b);
    for (const [a, b] of OLD) if (this.polities[a]?.alive && this.polities[b]?.alive) { put(a, b); put(b, a); }
    this._pv = (this._pv || 0) + 1;
  },

  // ---------- mois ----------
  embFlows() { for (const p of Object.values(this.polities)) p.embC = 0; for (const p of this.pairs.values()) if (p.emb) for (const k in p.emb) if (this.polities[k]?.alive && !p.lord) this.polities[k].embC += p.emb[k].up; },
  embassyMonth(notes) {
    for (const p of this.pairs.values()) {
      if (!p.emb) continue; const live = this.polities[p.a]?.alive && this.polities[p.b]?.alive;
      if (!live || p.war) { p.emb = null; this._pv = (this._pv || 0) + 1; continue; }
      for (const k of Object.keys(p.emb)) {
        const q = k === p.a ? p.b : p.a, e = p.emb[k]; e.up = this.embUpkeep(k, q); const by = p.lord ? e.by : this.embAccess(k, q);
        if (by) { e.by = by; delete e.cut; } else { e.cut = (e.cut || 0) + 1; if (e.cut >= EMB_GRACE) this.closeEmb(k, q, 'plus aucun accès par terre ni par mer', notes); }
      }
    }
    for (const [id, x] of Object.entries(this.polities)) if (x.alive && x.unpaid > 0 && x.gold <= 0) { const L = this.embList(id).filter((y) => !y.p.lord).sort((a, b) => b.e.up - a.e.up)[0]; if (L) this.closeEmb(id, L.q, 'elle n’est plus payée', notes); }
  },
  /** L'IA ouvre l'ambassade dont elle a besoin si elle peut se l'offrir ; renvoie vrai si le lien existe. */
  aiEmb(pid, q) {
    if (this.hasEmb(pid, q)) return true; const p = this.polities[pid], c = this.canEmb(pid, q); if (!c.ok || p.gold < c.cost * 2.5) return false;
    const spare = 6 + 0.05 * Math.max(0, p.income || 0); if ((p.embC || 0) + this.embUpkeep(pid, q) > spare) return false;
    return this.openEmb(pid, q).ok;
  },
  /** Chaque mois, parfois : un voisin sans ambassade, ou un riche marché lointain ; et l'on ferme ce qu'on ne peut plus payer. */
  aiEmbassies(pid) {
    const p = this.polities[pid]; if (p.net < 0 && p.gold < 60) { const L = this.embList(pid).filter((y) => !y.p.lord && !y.p.alliance).sort((a, b) => b.e.up - a.e.up)[0]; if (L) this.closeEmb(pid, L.q, 'économies', this.pendingNotes || []); return; }
    if (this.rand() > 0.12) return; const near = new Set(this.neighborsOf(pid));
    const L = Object.keys(this.polities).filter((q) => q !== pid && this.polities[q].alive && !this.hasEmb(pid, q) && !this.atWar(pid, q)).map((q) => [q, (near.has(q) ? 30 : 0) + Math.sqrt(Math.max(0, this.polities[q].income)) + this.pair(pid, q).rel * 0.3 - this.embCost(pid, q) * 0.15]).sort((a, b) => b[1] - a[1]);
    for (const [q] of L.slice(0, 4)) if (this.embAccess(pid, q) && this.aiEmb(pid, q)) return;
  },
};
