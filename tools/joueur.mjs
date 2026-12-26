// Un joueur automatique ambitieux, avec les seules actions offertes au joueur : node tools/joueur.mjs <ère> <royaume> <graine> <mois> [fichier de sauvegarde]
import fs from 'fs';
import { Game } from '../js/game.js';
import { POLITIES } from '../js/data/polities.js';
const [era, me, seed, months, out] = [+process.argv[2], process.argv[3], +process.argv[4], +process.argv[5], process.argv[6]];
const g = new Game({ era, player: me, seed });
g.checkEnd = function (n) { for (const [q, p] of Object.entries(this.polities)) if (p.alive) this.checkAlive(q, n); };   // partie sans fin
const P = () => g.polities[me], own = () => g.sites.filter((s) => s.owner === me), log = [];
const ratio = (q) => g.power(me) / Math.max(1, g.power(q) + g.alliesOf(q).filter((a) => !g.pair(a, me).alliance).reduce((s, a) => s + g.power(a) * 0.5, 0));
function diplomacy(notes) {
  const p = P(); while ((g.demands || []).length) { const d = g.demands[0]; g.answerDemand(0, d.type === 'submit' ? false : ratio(d.from) < 0.6); }
  // un protégé que l'on domine largement : on reprend sa liberté d'action, puis on l'annexe
  if (g.t % (g.power(me) > 25000 ? 4 : 12) === 0 && (p.rep > 45 || g.power(me) > 25000) && g.power(me) > 4000) { const v = g.vassalsOf(me).filter((q) => ratio(q) > 3).sort((a, b) => g.points(b, true) - g.points(a, true))[0]; if (v && g.warsOf(me).length < (g.power(me) > 60000 ? 7 : g.power(me) > 25000 ? 4 : 2)) g.cancelTreaty('protectorate', me, v); }
  const W = g.warsOf(me);
  for (const q of W) { const r = ratio(q), gap = g.warGap(me, q), camp = p.camp && p.camp.foes.includes(q), since = g.t - (g.pair(me, q).since ?? 0); if ((r < 0.8 && since > 6) || (!camp && since > 10 && r < 1.6) || (W.length > 3 && !camp && r < 3)) { const e = g.evaluate('peace', me, q); if (e.ok && (!e.cede || r < 0.8)) g.propose('peace', me, q); } }
  for (const q of g.neighborsOf(me)) {
    const r = g.pair(me, q); if (r.war) continue; const pw = g.power(q) / Math.max(1, g.power(me));
    if (pw > 0.75) { for (const ty of ['marriage', 'coop', 'passage', 'alliance']) if (g.evaluate(ty, me, q).ok && (ty !== 'alliance' || g.alliesOf(me).length < 2)) g.propose(ty, me, q); if (r.rel < 45 && p.gold > 4000 && g.t % 6 === 0) g.giveGold(me, q, p.gold > 20000 ? 3000 : 1000); }
    else if (r.alliance && pw < 0.4) g.cancelTreaty('alliance', me, q);
  }
}
function war(notes) {
  const p = P(), mine = g.power(me), W = g.warsOf(me); if (p.camp && g.t - p.camp.t0 > 15 && !p.camp.foes.some((q) => (g.pair(me, q).act || 0) > g.t - 15)) p.camp = null;
  const land = new Set(g.neighborsOf(me)); for (const q of W) if (!land.has(q) && g.t - (g.pair(me, q).since ?? 0) > 8) { const e = g.evaluate('peace', me, q); if (e.ok && !e.cede) g.propose('peace', me, q); }
  const L = W.filter((q) => land.has(q)), load = L.reduce((a, q) => a + g.power(q), 0), top = Math.max(1, ...g.alive().filter((q) => q.id !== me).map((q) => g.power(q.id)));
  if (g.t >= 6 && p.gold > 300 + p.upkeep * 2 && L.length < (mine > 4 * top ? 6 : mine > 1.5 * top ? 4 : 2)) {
    const c = [...land].filter((q) => !g.canDeclare(me, q) && !(g.pair(me, q).truce > 0 && p.rep < 60 && mine < 2 * top) && mine > (load + g.power(q) + g.alliesOf(q).reduce((a, x) => a + g.power(x) * 0.6, 0)) * 1.25).map((q) => [g.points(q, true) / (20 + g.power(q)) * (g.adjacentPolities(me, q) ? 1.5 : 1) * (g.points(q, true) + 5), q]).sort((a, b) => b[0] - a[0])[0];
    if (c && g.declareWar(me, c[1], notes)) log.push([g.t, c[1]]);
  }
  if (!p.camp && !g.warsOf(me).some((q) => land.has(q)) && g.t % 6 === 0 && p.gold > 3000) { const plan = g.campaignPlan(me, own(), 1.3); if (plan && plan.sea && g.declareWar(me, plan.to, notes)) p.camp = { to: plan.to, foes: [plan.to], goal: plan.goal, base: plan.base, sea: true, t0: g.t, until: g.t + 96 }; }
  // mercenaires : près du front, tant que l'or et le pays le permettent
  if (g.warsOf(me).length || p.gold > 6000) { const foes = g.sites.filter((s) => g.warsOf(me).includes(s.owner)), F = own().filter((s) => s.kind !== 'pont' && !s.siege && (s.lv.urb >= 1 || s.lv.def >= 1)).map((s) => [foes.reduce((a, t) => Math.min(a, dist(s, t)), 99), s]).sort((a, b) => a[0] - b[0]).slice(0, 8); let n = Math.min(24, Math.floor((p.gold - 400 - p.upkeep * 2) / 600));
    for (let i = 0; n > 0 && F.length && i < 24; i++, n--) { const s = F[i % F.length][1]; if (!g.hireMerc(s.index, i % 4 === 1 ? 'cav' : i % 4 === 3 ? 'art' : 'inf') && !g.hireMerc(s.index, 'inf')) break; } }
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Beaucoup d'armées moyennes plutôt qu'une énorme : chacune prend la place ennemie la plus proche qu'elle peut enlever. */
function armies(notes) {
  const p = P(), W = new Set(g.warsOf(me)), S = g.sites, busy = p.camp && p.camp.sea ? g.campaignArmies(me, own()) : new Set(); if (!W.size) { g.aiArmies(me, 'expansionniste', own(), notes); return; }
  const foe = S.filter((s) => W.has(s.owner) && s.kind !== 'mer').map((s) => [s, g.unitsPower(g.garrisonUnits(s)) * (1 + g.fortBonus(s))]), field = new Map();
  for (const f of g.forces.values()) if (W.has(f.owner) && f.at != null && !g.isFleet(f)) field.set(f.at, (field.get(f.at) || 0) + g.forcePower(f));
  if (!foe.length) return;
  const near = (s) => { let b = 1e9; for (const [t] of foe) { const d = dist(s, t); if (d < b) b = d; } return b; };
  let mine = [...g.forces.values()].filter((f) => f.owner === me && !g.isFleet(f) && !busy.has(f.id)), lim = 24 + own().length / 12;
  // les garnisons en trop partent en campagne, du front vers l'arrière
  const G = own().filter((s) => s.kind !== 'pont' && !s.siege).map((s) => [near(s), s, g.garrisonUnits(s).filter((u) => u.cls !== 'ship')]).filter(([, s, u]) => u.length > Math.max(1, Math.ceil((s.lv.def + s.wall) / 3)) + 1).sort((a, b) => a[0] - b[0]);
  for (const [, s, u] of G) { if (mine.length >= lim) break; const k = Math.max(1, Math.ceil((s.lv.def + s.wall) / 3)), x = g.generalsOf(me).find((v) => !v.force); mine.push(g.createForce(me, u.slice(k, k + 16).map((v) => v.id), s.index, x ? x.id : null)); }
  const taken = new Set(); for (const f of mine) if (f.route.length) taken.add(f.route[f.route.length - 1]?.to ?? f.route[f.route.length - 1]);
  const idle = (f) => g.forces.has(f.id) && f.at != null && f.mode !== 'siege' && !f.route.length;
  const max = Math.max(8, ...foe.map((x) => x[1])) * 1.8;
  for (const f of [...mine]) if (idle(f) && f.units.length > 10 && g.forcePower(f) > max * 2 && mine.length < lim * 1.6) { const n = Math.min(5, Math.floor(g.forcePower(f) / max)); for (let i = 1; i < n && f.units.length > 8; i++) { const nf = g.splitForce(f.id, f.units.slice(0, Math.floor(f.units.length / (n - i + 1)))); if (nf) mine.push(typeof nf === 'object' ? nf : g.forces.get(nf)); } }
  for (const f of mine) {
    if (!idle(f)) continue; const here = S[f.at], pw = g.forcePower(f); if ((f.morale < 38 || f.provisions < 1.3) && here.owner === me) continue;
    const L = []; for (const [s, d] of foe) { if (taken.has(s.index)) continue; const q = dist(here, s); if (q > 45) continue; const need = d + (field.get(s.index) || 0); if (need * 1.25 > pw) continue; L.push([q - (g.polities[s.owner].capital === s.index ? 3 : 0) - g.weight(s) * 0.4 + 3 * need / Math.max(1, pw) + (s.kind === 'pont' ? 2 : 0), s]); }
    L.sort((a, b) => a[0] - b[0]); let ok = false; for (const [, s] of L.slice(0, 4)) if (g.aiOrder(f, s.index)) { taken.add(s.index); ok = true; break; }
    if (!ok) { const h = mine.filter((o) => o !== f && g.forces.has(o.id) && o.at != null && idle(o)).sort((a, b) => dist(S[a.at], here) - dist(S[b.at], here))[0]; if (h) { if (h.at === f.at) g.mergeForces(h.id, f.id); else if (pw < g.forcePower(h)) g.aiOrder(f, h.at); } }
  }
}
function state() {
  const p = P(), o = own(); p.tax = p.gold < 300 && p.net < 0 ? 2 : p.gold > 1500 && p.net > 0 ? 0 : 1;
  if (g.t % 3 === 0) { const R = {}; for (const s of o) if (s.kind !== 'pont') R[s.region] = (R[s.region] || 0) + s.pop;
    for (const [r, c] of Object.entries(p.gov)) if (c.gov && !R[r]) g.setGovernor(me, +r, null);
    const L = Object.keys(R).filter((r) => !p.gov[r]?.gov).sort((a, b) => R[b] - R[a]);
    for (const r of L) { if (g.courtOf(me).filter((x) => x.region != null).length >= 2 + 0.4 * g.courtMax(me)) break; const v = g.idleOf(me, 'gov')[0]; if (!v || g.talent(v, 'gov') < 3) break; g.setGovernor(me, +r, v.id); Object.assign(g.regionCfg(me, +r), { pct: 0 }); } }
  g.aiEmbassies(me); g.aiCourtiers(me, o); g.aiEnvoys(me); if (P().alive) { P().autoTrade = true; }
  g.setCourt(me, g.warsOf(me).length ? 'militaire' : 'noblesse');
  if (!p.palaceQ && p.gold > 3500) { const wish = ['temple', 'examens', 'monastere', 'daimyos', 'monnaie', 'gouverneurs', 'academie', 'arsenal']; for (let lv = 1; lv <= 3 && !p.palaceQ; lv++) for (const k of wish) { const c = g.canPalace(k, me); if (c.ok && c.lv === lv && c.cost < p.gold * 0.6) { g.buildPalace(k); break; } } }
  if (p.gold > 9000) { const b = o.filter((s) => g.canMonument(s.index, me).ok).sort((a, b) => b.pop - a.pop)[0]; if (b && g.canMonument(b.index, me).cost < p.gold * 0.7) g.buildMonument(b.index, me); }
}
function economy() { const o = own(), p = P(); for (let i = 0; i < 3; i++) g.aiClaim(me, own()); g.aiFortify(me, o); g.aiBuild(me, 'expansionniste', o); if (p.gold > 5000) g.aiBuild(me, 'marchand', o); p.expedT = g.t;   // pas d'expédition de prestige : les tributaires qu'elle rapporte ne pourraient plus être annexés
  g.aiNaval(me, o); g.aiColony(me, o); }
/** Suivi de la cour (variable d'environnement COUR=1) : combien de personnes différentes servent, à quels postes, combien partent. */
const vus = new Map(), COUR = !!process.env.COUR; let avant = new Set();
function suivi() {
  if (!COUR || !P().alive) return; const L = g.courtOf(me), now = new Set(L.map((x) => x.id));
  for (const x of L) { const v = vus.get(x.id) || { t0: g.t, posts: {}, fam: x.fam, hist: !x.fictional }; v.t1 = g.t; const k = g.postOf(x); v.posts[k] = (v.posts[k] || 0) + 1; vus.set(x.id, v); }
  for (const id of avant) if (!now.has(id)) { const x = g.gen.get(id), v = vus.get(id); v.fin = !x || x.status === 'dead' ? 'mort' : x.status === 'captive' ? 'captif' : 'parti'; } avant = now;
  if (g.t % 120 && g.t !== 1) return; const n = {}, F = {}, W = g.facPower(me), nat = g.facGifts(me, g.nat[me]._have); for (const x of L) { const k = g.postOf(x); n[k] = (n[k] || 0) + 1; F[x.fam.slice(3)] = (F[x.fam.slice(3)] || 0) + 1; }
  const V = [...vus.values()], svt = V.filter((v) => Object.keys(v.posts).some((k) => k !== 'cour' && k !== 'voyage'));
  console.log(`  COUR ${g.date.year} ${L.length}/${g.courtMax(me)} postes ${JSON.stringify(n)} | vus ${V.length} dont en poste ${svt.length}, historiques ${V.filter((v) => v.hist).length}, morts ${V.filter((v) => v.fin === 'mort').length} partis ${V.filter((v) => v.fin === 'parti').length} captifs ${V.filter((v) => v.fin === 'captif').length} | loyauté ${Math.round(L.reduce((a, x) => a + x.loy, 0) / L.length)} niveau ${(L.reduce((a, x) => a + x.lvl, 0) / L.length).toFixed(1)} | factions ${Object.entries(F).map(([k, v]) => `${k} ${v} (${Math.round(100 * W[L.find((x) => x.fam.slice(3) === k).fam])} %, joie ${g.famJoy(me, L.find((x) => x.fam.slice(3) === k).fam)})`).join(', ')} | avantages ${Object.entries(nat).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')} | achats ${(P().imports || []).map((x) => x.res).join(',')} | commerce ${Math.round(P().tradeR || 0)} sans chef ${[...g.forces.values()].filter((f) => f.owner === me && !f.general).length}/${[...g.forces.values()].filter((f) => f.owner === me).length} | monde ${[...g.gen.values()].filter((x) => x.owner).length}`);
}
const t0 = Date.now();
for (let i = 0; i < months && P().alive; i++) {
  const notes = g.pendingNotes = [];
  diplomacy(notes); war(notes); state(); g.campaignMonth(me, 'defensif', own(), notes); economy(); g.aiRecruit(me, 'expansionniste', own()); armies(notes);
  for (const f of [...g.forces.values()]) if (f.owner === me && f.mode === 'siege') g.negotiate(f.id);
  await g.endTurn(async () => undefined);
  suivi();
  if (g.t % 60 === 0) { const n = g.sites.filter((s) => s.kind !== 'mer').length, big = g.alive().filter((q) => q.id !== me).sort((a, b) => g.points(b.id, true) - g.points(a.id, true)).slice(0, 3), p = P(), o = own();
    console.log(`${g.date.year} | ${me} ${(100 * o.length / n).toFixed(0)} % des lieux, poids ${(100 * g.points(me, true) / g.totalPoints()).toFixed(0)} % | or ${Math.round(p.gold)} net ${Math.round(p.net)} | force ${Math.round(g.power(me))} | content ${Math.round(o.reduce((a, s) => a + s.content, 0) / o.length)} | rép ${Math.round(p.rep)} | guerres ${g.warsOf(me).join(',')} | vassaux ${g.vassalsOf(me).length} | ${g.alive().length} royaumes : ${big.map((q) => q.id + ' ' + Math.round(100 * g.points(q.id, true) / g.totalPoints()) + ' % f' + Math.round(g.power(q.id))).join(', ')} | ${Math.round((Date.now() - t0) / g.t)} ms`); }
}
if (!P().alive) console.log('Royaume disparu en', g.date.year); if (out) fs.writeFileSync(out, JSON.stringify(g.saveData()));
