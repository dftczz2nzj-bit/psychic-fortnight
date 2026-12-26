// Commerce : une route relie une exploitation à une ville qui manque de son produit, par les vraies routes et voies maritimes.
// Le trajet est choisi par les marchands : ils évitent les pays ennemis, les détroits fermés et les péages trop lourds.
import { RESOURCES } from '../data/resources.js';
import { FACT } from '../data/factions.js';
import { POLITIES } from '../data/polities.js';
import { edgeClosed } from '../climat.js';
import { Heap } from './campaign.js';
import { clamp } from './util.js';

export const TOLLS = [['Légers', 0.04], ['Moyens', 0.09], ['Lourds', 0.18]], OWN = 0.55, ROUTES_MAX = 14;
const PRICE = [5, 9, 15, 25], FAR = 9000;   // vivres, catégories 1 à 3
const price = (r) => PRICE[RESOURCES[r].food ? 0 : RESOURCES[r].cat];
const seg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };

export const trade = {
  routesOf(pid) { return this.polities[pid]?.routes || []; },
  tollRate(o, pid) { if (!o || o === pid) return 0; const p = this.pair(o, pid); if (p.lord) return 0; const r = TOLLS[this.polities[o]?.toll ?? 1][1]; return p.alliance ? r / 2 : r; },
  /** Les marchands de pid peuvent-ils traverser les terres de o ? */
  canTrade(pid, o) { if (!o || o === pid) return true; const p = this.pair(pid, o); return !p.war && p.rel > -45; },
  /** Voies de mer, avec les détroits que chacune franchit. */
  tradeSea() {
    const net = this.seaNet(); if (this._ts) return net; this._ts = true; const st = this.straitList(), S = this.sites;
    net.forEach((l, u) => { for (const e of l) { const x = st.filter((s) => seg(s, S[u], S[e.to]) < 1.6).map((s) => s.index); if (x.length) e.st = x; } }); return net;
  },
  /** Meilleurs trajets depuis un lieu : tableaux indexés par lieu (à terre) puis par lieu + n (en mer). */
  tradeMap(src, pid) {
    const S = this.sites, n = S.length, sea = this.tradeSea(), cap = this.oceanCapable(pid), D = new Float64Array(2 * n).fill(Infinity), km = new Float64Array(2 * n), keep = new Float64Array(2 * n).fill(1), wet = new Uint8Array(2 * n), prev = new Int32Array(2 * n).fill(-1), H = new Heap();
    const ok = new Map(), info = (o) => { let v = ok.get(o); if (!v) ok.set(o, v = { ok: this.canTrade(pid, o), r: this.tollRate(o, pid) }); return v; }, hold = new Map(this.straitList().map((s) => [s.index, (this.straitHold || {})[s.index] || null]));
    const go = (u, v, d, k, f, w) => { if (d < D[v]) { D[v] = d; km[v] = km[u] + k; keep[v] = keep[u] * f; wet[v] = w; prev[v] = u; H.push(d, v); } };
    D[src] = 0; H.push(0, src);
    while (H.size) {
      const [d, u] = H.pop(); if (d > D[u]) continue; if (d > FAR) break; const at = u % n, s = S[at];
      if (u < n) {
        for (const e of this.adj[at]) { if (e.kind !== 'land') continue; const t = S[e.to], x = info(t.owner); if (!x.ok) continue; const k = this.edgeKm(at, e.to, e), f = t.owner && t.owner !== s.owner && t.owner !== pid ? 1 - x.r : 1; go(u, e.to, d + k * (1 + 4 * x.r) + (f < 1 ? 900 * x.r : 0), e.km, f, wet[u]); }
        if (s.lv.port > 0) go(u, u + n, d + 180, 0, 1, 1);
      } else {
        for (const e of sea[at]) { if (e.ocean && !cap) continue; let c = e.km * 0.6, f = 1, shut = false; for (const x of e.st || []) { const h = hold.get(x); if (!h || h === pid) continue; if (this.atWar(h, pid)) { shut = true; break; } const r = this.tollRate(h, pid); f *= 1 - r; c += 900 * r; } if (!shut) go(u, e.to + n, d + c, e.km, f, 1); }
        if (s.lv.port > 0 && info(s.owner).ok) { const x = info(s.owner), f = s.owner && s.owner !== pid ? 1 - x.r : 1; go(u, at, d + 180 + 900 * (1 - f), 0, f, 1); }
      }
    }
    return { D, km, keep, wet, prev, n };
  },
  tradePath(M, b) { const p = []; for (let v = b; v >= 0; v = M.prev[v]) p.unshift(v); return p; },

  // ---------- valeur ----------
  /** Exploitations de chaque produit par région, et routes qui y arrivent déjà. */
  tradeMarket() {
    const make = new Map(), come = new Map(), add = (m, k) => m.set(k, (m.get(k) || 0) + 1);
    for (const s of this.sites) if (s.owner && s.res && s.lv.res > 0) add(make, s.res + '|' + s.region);
    for (const p of Object.values(this.polities)) for (const r of p.routes || []) add(come, r.res + '|' + this.sites[r.b].region);
    return { make, come };
  },
  /** Valeur mensuelle avant péages. mine : la route est déjà comptée parmi les arrivages. */
  tradeGross(pid, a, b, km, wet, K, mine = false) {
    const A = this.sites[a], B = this.sites[b], k = A.res + '|' + B.region, sup = K.make.get(k) || 0, riv = Math.max(0, (K.come.get(k) || 0) - (mine ? 1 : 0));
    const vol = 0.6 + 0.2 * A.lv.res, far = clamp(0.35 + Math.sqrt(km / 1900), 0.35, 1.8), city = clamp(0.5 + Math.sqrt(B.pop / 5000), 0.5, 2), rare = 1 / (1 + 0.6 * sup) / (1 + 0.35 * riv);
    const bon = 1 + this.nv(pid, 'trade') / 100 + (wet ? 0.1 * this.palaceLv(pid, 'cartes') : 0) + (FACT[this.govOf(pid, A.region)?.fam]?.a === 'marchand' ? 0.15 : 0) + (B.owner !== pid ? 0.04 * this.ambLv(pid, B.owner, 'negociant') + (((e) => e && e.by === pid && e.end > this.t)(this.pair(pid, B.owner).edict) ? 0.15 : 0) : 0);
    return price(A.res) * vol * far * city * rare * (wet ? 1.05 : 1.3) * bon * (B.owner === pid ? OWN : 1);
  },
  /** Droits d'entrée du pays d'arrivée ; un comptoir sur place en dispense. */
  duty(pid, B) { return !B.owner || B.owner === pid || B.comptoir === pid ? 0 : this.tollRate(B.owner, pid) * 0.7; },
  isMarket(pid, B) { return B.owner && B.lv.urb >= 2 && !B.siege && (B.owner === pid || (this.canTrade(pid, B.owner) && this.linked(pid, B.owner))); },
  tradeMax(pid) { let c = 0, w = 0; for (const s of this.sites) if (s.owner === pid) { if (s.lv.urb >= 3) c++; w += s.lv.port; } return Math.min(ROUTES_MAX, 2 + Math.round(0.8 * Math.sqrt(c) + 0.7 * Math.sqrt(w))); },
  tradeCost(v) { return Math.round(40 + 3 * v); },
  /** Meilleurs débouchés d'une exploitation. */
  tradeFrom(pid, a, n = 4, K = this.tradeMarket()) {
    const A = this.sites[a]; if (A.owner !== pid || !A.res || A.lv.res < 1 || this.routesOf(pid).some((r) => r.a === a)) return []; const M = this.tradeMap(a, pid), L = [], seen = {};
    for (const B of this.sites) { const b = B.index; if (b === a || B.region === A.region || M.D[b] > FAR || !this.isMarket(pid, B) || (B.res === A.res && B.lv.res > 0)) continue; const g = this.tradeGross(pid, a, b, M.km[b], M.wet[b], K), v = g * M.keep[b] * (1 - this.duty(pid, B)); if (v >= 2) L.push({ a, b, res: A.res, g, v, km: Math.round(M.km[b]), sea: M.wet[b], cost: this.tradeCost(v) }); }
    L.sort((x, y) => y.v - x.v); const out = L.filter((x) => { const k = this.sites[x.b].region; return seen[k] ? false : (seen[k] = 1); }).slice(0, n); for (const x of out) x.path = this.tradePath(M, x.b); return out;
  },
  /** Idées de routes du royaume : les produits les plus précieux d'abord. */
  tradeIdeas(pid, n = 5, tries = 10) {
    const used = new Set(this.routesOf(pid).map((r) => r.a)), seen = {}, src = this.sites.filter((s) => s.owner === pid && s.res && s.lv.res > 0 && !used.has(s.index) && !s.siege).sort((x, y) => price(y.res) * (0.6 + 0.2 * y.lv.res) - price(x.res) * (0.6 + 0.2 * x.lv.res) || x.index - y.index).filter((s) => (seen[s.res] = (seen[s.res] || 0) + 1) <= 2).slice(0, tries), K = this.tradeMarket(), L = [];
    for (const s of src) { const x = this.tradeFrom(pid, s.index, 1, K)[0]; if (x) L.push(x); } return L.sort((x, y) => y.v - x.v).slice(0, n);
  },
  openRoute(x, pid = this.player) {
    const p = this.polities[pid]; if (!x || p.gold < x.cost || this.routesOf(pid).length >= this.tradeMax(pid) || this.routesOf(pid).some((r) => r.a === x.a) || this.sites[x.a].owner !== pid || !this.isMarket(pid, this.sites[x.b])) return false;
    p.gold -= x.cost; (p.routes ||= []).push({ a: x.a, b: x.b, res: x.res, path: x.path, km: x.km, sea: x.sea ? 1 : 0, t: this.t }); this.recompute(); this.emit(false); return true;
  },
  closeRoute(k, pid = this.player) { this.routesOf(pid).splice(k, 1); this.recompute(); this.emit(false); },
  setToll(pid, v) { this.polities[pid].toll = clamp(v, 0, 2); this.recompute(); this.emit(false); },

  /** Ce que rapporte une route aujourd'hui : péages versés, et raison d'un arrêt éventuel. */
  tradeRun(pid, r, K) {
    const S = this.sites, n = S.length, B = S[r.b], out = { g: 0, v: 0, pay: [], stop: '' }; if (!this.isMarket(pid, B)) { out.stop = !B.owner ? 'ville sans maître' : B.siege ? 'ville assiégée' : this.atWar(pid, B.owner) ? 'guerre' : 'plus d’ambassade'; return out; }
    let v = out.g = this.tradeGross(pid, r.a, r.b, r.km, r.sea, K, true), last = pid; const cut = (o, f) => { if (f > 0) { out.pay.push([o, v * f]); v *= 1 - f; } };
    for (let i = 0; i < r.path.length; i++) {
      const u = r.path[i], at = u % n, s = S[at], w = i ? r.path[i - 1] : -1;
      if (u < n) {
        if (!this.canTrade(pid, s.owner)) { out.stop = `passage refusé par ${this.polityName(s.owner)}`; return out; }
        if (w >= 0 && w < n && edgeClosed(S[w], s, this.month)) { out.stop = 'col fermé par la neige'; out.snow = 1; return out; }
        if (s.owner && s.owner !== last && s.owner !== pid && (i < r.path.length - 1 || s.owner !== B.owner)) cut(s.owner, this.tollRate(s.owner, pid)); if (s.owner) last = s.owner;
      } else if (w >= n) for (const x of this.tradeSea()[w % n].find((e) => e.to === at)?.st || []) { const h = (this.straitHold || {})[x]; if (!h || h === pid) continue; if (this.atWar(h, pid)) { out.stop = `détroit fermé par ${this.polityName(h)}`; return out; } cut(h, this.tollRate(h, pid)); }
    }
    cut(B.owner, this.duty(pid, B)); out.v = v * Math.max(0.3, 1 + (out.net = this.netRoute(pid, B.owner) + this.holdRoute(pid, r.a, r.b))); return out;
  },
  /** Or du commerce de tous les royaumes : p.tradeR (ses routes), p.tollIn (péages et droits reçus). */
  tradeFlows() {
    this.netSizes(); const P = this.polities, K = this.tradeMarket(), n = this.sites.length; this.traffic = new Map(); for (const p of Object.values(P)) { p.tradeR = 0; p.tollIn = 0; }
    for (const p of Object.values(P)) {
      if (!p.alive || !p.routes) continue;
      for (const r of p.routes) { const x = this.tradeRun(p.id, r, K); r.v = Math.round(x.v * 10) / 10; r.g = Math.round(x.g * 10) / 10; r.stop = x.stop; if (x.stop) { r.v = 0; continue; } p.tradeR += r.v; for (const [o, g] of x.pay) if (P[o]) P[o].tollIn += g; for (const u of r.path) if (u < n) this.traffic.set(u, (this.traffic.get(u) || 0) + x.g); }
    }
    for (const p of Object.values(P)) { p.netG = p.alive ? this.netGold(p.id) : 0; p.trade += p.tradeR + p.netG; p.dipIn += p.tollIn; }
  },

  // ---------- mois ----------
  tradeMonth(notes) {
    const P = this.polities, S = this.sites, n = S.length, N = (x) => this.polityName(x), K = this.tradeMarket(); let calc = 12;
    for (const p of Object.values(P)) {
      if (!p.routes?.length) continue; if (!p.alive) { p.routes = []; continue; } const me = p.id === this.player;
      p.routes = p.routes.filter((r, k) => {
        const A = S[r.a], B = S[r.b], lost = (why) => { if (me) notes.push({ type: 'gold', site: r.a, text: `Route ${A.name} – ${B.name} perdue : ${why}` }); return false; };
        if (A.owner !== p.id || A.res !== r.res || A.lv.res < 1) return lost('plus rien à vendre'); const x = this.tradeRun(p.id, r, K);
        // une route coupée cherche un détour ; les autres revoient leur trajet une fois l'an
        if (this.isMarket(p.id, B) && calc > 0 && ((x.stop && !x.snow && (this.t + k) % 3 === 0) || (this.t + r.a) % 12 === 0)) { calc--; const M = this.tradeMap(r.a, p.id); if (M.D[r.b] < FAR) { r.path = this.tradePath(M, r.b); r.km = Math.round(M.km[r.b]); r.sea = M.wet[r.b]; } }
        if (x.stop && !x.snow) { r.off = (r.off || 0) + 1; if (me && r.off === 1) notes.push({ type: 'gold', site: r.a, text: `Route ${A.name} – ${B.name} coupée : ${x.stop}` }); if (r.off >= 12) return lost(x.stop); } else r.off = 0;
        if (!me && !x.stop && x.v < 2.5 && this.rand() < 0.1) return false; if (!x.stop && B.owner !== p.id) { const q = this.pair(p.id, B.owner); q.rel = clamp(q.rel + 0.08, -100, 100); }
        return true;
      });
    }
    this.tradeRaids(notes);
    for (const [pid, p] of Object.entries(P)) if (p.alive && (p.ai || p.autoTrade)) this.aiTrade(pid);
  },
  /** Les corsaires guettent les navires marchands ; l'escorte part du port d'embarquement. */
  tradeRaids(notes) {
    const lairs = this.corsairPorts(), S = this.sites, n = S.length, P = this.polities, N = (x) => this.polityName(x); if (!lairs.length) return;
    for (const p of Object.values(P)) for (const r of p.routes || []) {
      if (!r.sea || r.stop) continue; const i0 = r.path.findIndex((u) => u >= n), port = S[r.path[i0] % n], esc = port.owner === p.id && !port.course ? this.shipsAt(p.id, port) : 0;
      for (const L of lairs) {
        const o = L.owner; if (o === p.id || this.friendly(o, p.id) || this.pactBlocksWar(o, p.id) || !r.path.some((u, i) => i && u >= n && r.path[i - 1] >= n && seg(L, S[r.path[i - 1] % n], S[u % n]) < 6)) continue;
        const m = this.shipsAt(o, L); if (this.rand() > Math.min(0.06, 0.013 * m) / (1 + 0.7 * esc) * (1 - Math.min(0.6, this.nv(p.id, 'escort') / 100))) continue; const q = this.pair(o, p.id);
        if (esc > 0 && this.rand() < 0.12 * esc) { const u = this.garrisonUnits(L).find((x) => x.cls === 'ship'); if (u) { this.removeUnit(u.id); notes.push({ type: 'battle', p: [o, p.id], text: `L’escorte de ${N(p.id)} coule un corsaire de ${N(o)}` }); } continue; }
        const loot = Math.max(0, Math.floor(Math.min(p.gold, (r.v || 0) * 3))); p.gold -= loot; P[o].gold += loot + 10; this.raidN = (this.raidN || 0) + 1;
        if (!this.atWar(o, p.id)) { q.rel = clamp(q.rel - 6, -100, 100); q.pirate = { by: o, t: this.t }; P[o].rep = clamp(P[o].rep - 0.5, 0, 100); }
        notes.push({ type: 'gold', p: [o, p.id], text: `Des corsaires de ${N(o)} prennent les marchandises de ${S[r.a].name} pour ${S[r.b].name} (${loot} or)` }); break;
      }
    }
  },
  aiTrade(pid) {
    const p = this.polities[pid], prof = POLITIES[pid].profile; if (p.ai && this.t % 12 === 0) p.toll = p.gold < 200 && p.net < 10 ? 2 : prof === 'marchand' ? 0 : prof === 'expansionniste' || prof === 'opportuniste' ? 1 : prof === 'defensif' ? 2 : 1;
    if (p.gold < 160 || this.routesOf(pid).length >= this.tradeMax(pid) || this.rand() > (prof === 'marchand' || p.autoTrade ? 0.6 : 0.3)) return;
    const used = new Set(this.routesOf(pid).map((r) => r.a)), L = this.sites.filter((s) => s.owner === pid && s.res && s.lv.res > 0 && !used.has(s.index) && !s.siege); if (!L.length) return;
    // quelques exploitations tirées au sort, les plus précieuses plus souvent
    const T = []; for (let i = 0; i < 2; i++) { let b = null; for (let j = 0; j < 6; j++) { const s = L[Math.floor(this.rand() * L.length)]; if (!b || price(s.res) * s.lv.res > price(b.res) * b.lv.res) b = s; } if (!T.includes(b)) T.push(b); }
    const K = this.tradeMarket(), x = T.map((s) => this.tradeFrom(pid, s.index, 1, K)[0]).filter(Boolean).sort((a, b) => b.v - a.v)[0]; if (x && x.v >= 6 && p.gold > x.cost * 1.8) this.openRoute(x, pid);
  },
};
