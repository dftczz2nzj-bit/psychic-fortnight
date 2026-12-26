// Joue des parties complètes sans affichage et contrôle toutes les variables à chaque tour.
// Usage : node tools/simulate.mjs <ère> <royaume> <graine> [mois=480]  -> un rapport JSON sur la sortie standard
import { Game } from '../js/game.js';
const [era, player, seed, months = 480] = [+process.argv[2], process.argv[3], +process.argv[4], +(process.argv[5] || 480)];
const g = new Game({ era, player, seed });
// 6e argument « libre » : aucun joueur, l'ordinateur mène tous les royaumes et la partie ne s'arrête jamais (longues observations)
const FREE = process.argv[6] === 'libre'; if (FREE) g.checkEnd = function (notes) { for (const [q, p] of Object.entries(this.polities)) if (p.alive) this.checkAlive(q, notes); };
const bad = new Map(), stat = { battles: 0, captures: 0, revolts: 0, claims: 0 }, acts = {}, curve = [];
const err = (rule, d) => { const e = bad.get(rule) || { n: 0, t0: g.t, ex: d }; e.n++; e.t1 = g.t; bad.set(rule, e); };
let rs = seed * 97 + 5; const R = () => { rs = (rs * 48271) % 2147483647; return rs / 2147483647; }, pick = (a) => a[Math.floor(R() * a.length)];
const num = (o, path, depth = 0) => {   // aucun NaN / infini / undefined numérique, où que ce soit
  if (typeof o === 'number') { if (!Number.isFinite(o)) err('nombre invalide : ' + path.replace(/\d+/g, '#'), path + ' = ' + o); return; }
  if (!o || typeof o !== 'object' || depth > 7) return;
  for (const k in o) { const v = o[k]; if (typeof v === 'number') { if (!Number.isFinite(v)) err('nombre invalide : ' + (path + '.' + k).replace(/\d+/g, '#'), path + '.' + k + ' = ' + v); } else if (v && typeof v === 'object') num(v, path + '.' + k, depth + 1); }
};
const rng = (v, a, b, rule, d) => { if (!(v >= a - 1e-6 && v <= b + 1e-6)) err(rule, `${d} = ${v}`); };
function check() {
  num(g.saveData(), 'g');
  for (const p of Object.values(g.polities)) {
    rng(p.gold, 0, 1e7, 'or hors bornes', p.id); rng(p.rep, 0, 100, 'réputation hors 0-100', p.id); rng(p.weary, 0, 200, 'lassitude > 200 ou < 0', p.id); rng(p.tax, 0, 2, 'impôt', p.id);
    if (p.granary !== undefined) rng(p.granary, 0, 1e6, 'grenier négatif', p.id);
    for (const k in p.palace || {}) rng(p.palace[k], 1, 3, 'palais : niveau', `${p.id} ${k}`); if (Object.keys(p.palace || {}).length > 5) err('palais : trop de bâtiments', p.id); if (p.alive && p.capital != null && g.sites[p.capital].owner !== p.id) err('capitale hors du royaume', p.id);
    const n = g.countOwned(p.id); if (p.alive && !n) err('royaume vivant sans lieu', p.id); if (!p.alive && n) err('royaume mort avec des lieux', `${p.id} ${n}`);
    if (p.alive && p.nsites !== undefined && p.nsites !== g.sites.filter((s) => s.owner === p.id && s.kind !== 'pont').length && p.nsites !== n) err('compteur nsites faux', `${p.id} ${p.nsites}/${n}`);
  }
  for (const s of g.sites) {
    const d = s.id; rng(s.content, 0, 100, 'contentement hors 0-100', d); rng(s.pop, 0, 2e5, 'population', d); if (!Number.isInteger(s.pop)) err('population non entière', `${d} ${s.pop}`);
    rng(s.tech, 1, 50, 'technologie hors 1-50', d); rng(s.wall, 0, 3, 'muraille', d); for (const k in s.lv) rng(s.lv[k], 0, 5, 'niveau ' + k, d);
    rng(s.reserve, 0, Math.max(60, s.pop * 0.1 + 500), 'réserve anormale (< 0 ou très au-dessus de 10 % de la pop.)', `${d} pop ${s.pop}`); rng(s.vets, 0, 1e5, 'vétérans', d); rng(s.conquered, 0, 24, 'conquis', d);
    if (s.wall && !s.lv.def) err('muraille sans défense', d);
    if (s.owner && !g.polities[s.owner]) err('propriétaire inconnu', `${d} ${s.owner}`);
    if (s.comptoir && s.comptoir === s.owner) err('comptoir chez soi', `${d} ${s.owner}`); if (s.comptoir && !(g.polities[s.comptoir] && g.polities[s.comptoir].alive)) err('comptoir d’un royaume disparu', `${d} ${s.comptoir}`);
    if (s.siege && ![...g.forces.values()].some((f) => f.at === s.index && f.mode === 'siege')) err('siège sans assiégeant', d);
    const slots = Object.entries(s.lv).filter(([k, v]) => v > 0 && k !== 'port').length; if (slots > s.slots) err('plus de bâtiments que d’emplacements', `${d} ${slots}/${s.slots}`);
    for (const id of s.garrison) { const u = g.units.get(id); if (!u) err('garnison : unité inexistante', `${d} ${id}`); else { if (u.site !== s.index) err('garnison : lieu incohérent', id); if (u.owner !== s.owner) err('garnison étrangère', `${d} ${s.owner}/${u.owner}`); } }
    for (const q of s.queue) rng(q.left, 0, 60, 'file : durée', d);
  }
  for (const u of g.units.values()) {
    rng(u.men, 1, u.max, 'effectif hors 1-max', `${u.id} ${u.cls}`); if (u.force && !g.forces.has(u.force)) err('unité : force inexistante', u.id); if (!u.force && u.site == null) err('unité nulle part', u.id); if (u.force && u.site != null) err('unité à deux endroits', u.id);
    if (u.force && g.forces.has(u.force) && !g.forces.get(u.force).units.includes(u.id)) err('unité absente de sa force', u.id);
  }
  for (const u of g.units.values()) if (u.lentBy && !g.pair(u.lentBy, u.owner).hire) err('régiment loué sans contrat', `${u.id} ${u.lentBy}->${u.owner}`);
  for (const v of g.gov.values()) { rng(v.lvl, 1, 10, 'gouverneur : niveau', v.name); for (const k of ['admin', 'build', 'order']) rng(v[k], 0, 10, 'gouverneur : ' + k, v.name); if (v.region != null && v.owner && g.polities[v.owner].gov[v.region]?.gov !== v.id) err('gouverneur : région incohérente', v.name); }
  for (const f of g.forces.values()) {
    rng(f.morale, 0, 100, 'moral hors 0-100', f.id); rng(f.provisions, 0, 1e4, 'provisions négatives', f.id); if (!f.units.length) err('force vide', f.id);
    if (f.at == null && !f.edge) err('force nulle part', f.id); if (!g.polities[f.owner] || !g.polities[f.owner].alive) err('force d’un royaume disparu', `${f.id} ${f.owner}`);
    if (f.general) { const x = g.gen.get(f.general); if (!x) err('général inexistant', f.id); else { if (x.force !== f.id) err('général : force incohérente', `${x.name}`); if (x.owner !== f.owner) err('général d’un autre royaume', `${x.name} ${x.owner}/${f.owner}`); } }
    for (const id of f.units) { const u = g.units.get(id); if (!u) err('force : unité inexistante', id); else if (u.owner !== f.owner) err('force : unité étrangère', id); }
    if (g.isFleet(f) && f.at != null && !g.sites[f.at].coastal && g.sites[f.at].kind !== 'mer') err('flotte à l’intérieur des terres', `${f.name} à ${g.sites[f.at].name}`);
    if (!g.isFleet(f) && f.at != null && g.sites[f.at].kind === 'mer') err('armée de terre en pleine mer', `${f.name} à ${g.sites[f.at].name}`);
  }
  for (const x of g.gen.values()) { for (const k of ['tact', 'siege', 'march', 'cha']) rng(x[k], 0, 10, 'général : ' + k, x.name); rng(x.lvl, 1, 10, 'général : niveau', x.name); if (x.force && !g.forces.has(x.force)) err('général affecté à une force dissoute', x.name); if (x.status === 'hired' && !x.owner) err('général engagé sans maître', x.name); if (x.status === 'hired' && x.owner && g.polities[x.owner] && !g.polities[x.owner].alive) err('général au service d’un royaume disparu', x.name); }
  for (const v of g.gov.values()) if (v.status === 'hired' && v.owner && g.polities[v.owner] && !g.polities[v.owner].alive) err('gouverneur au service d’un royaume disparu', v.name);
  for (const p of g.pairs.values()) {
    const d = `${p.a}/${p.b}`, dead = !(g.polities[p.a] && g.polities[p.a].alive && g.polities[p.b] && g.polities[p.b].alive); rng(p.rel, -100, 100, 'relation hors ±100', d); rng(p.truce, 0, 60, 'trêve', d);
    if (dead) { if (p.war) err('guerre avec un royaume disparu', d); if (p.alliance || p.lord) err('traité avec un royaume disparu', d); continue; }
    if (p.war && p.emb) err('ambassade entre ennemis', d); for (const k in p.emb || {}) { rng(p.emb[k].up, 0.5, 20, 'ambassade : entretien', d); if ((p.emb[k].cut || 0) > 3) err('ambassade sans accès', d); }
    if (p.war && p.hire) err('régiments loués entre ennemis', d);
    if (p.war && (p.chauth || p.secret || (p.diwani || []).length)) err('tribut entre ennemis', d);
    if (p.war && p.alliance) err('alliés en guerre', d); if (p.war && p.trade.length) err('commerce entre ennemis', d); if (p.war && p.lord) err('suzerain et vassal en guerre', d); if (p.war && p.coop) err('coopération entre ennemis', d); if (p.war && p.truce > 0) err('guerre pendant une trêve', d);
    for (const t of p.trade) if (!g.sites.some((s) => s.owner === t.exp && s.res === t.res && s.lv.res > 0)) err('accord commercial sans ressource', `${d} ${t.res}`);
  }
}
const act = (n, f) => { const G = g.polities[player].gold; let r; try { r = f(); } catch (e) { err('EXCEPTION ' + n, String(e.stack).split('\n').slice(0, 3).join(' ')); return; } acts[n] = acts[n] || [0, 0]; acts[n][0]++; if (r && r !== null && typeof r !== 'string' && r.ok !== false) acts[n][1]++; if (g.polities[player].gold < -1e-6) err('or négatif après ' + n, `${G} -> ${g.polities[player].gold}`); return r; };
function playTurn() {   // joueur automatique : la logique des royaumes + toutes les actions offertes au joueur, tirées au hasard
  g.busy = true; const notes = g.pendingNotes = []; try { g.aiMonth(player, notes); } catch (e) { err('EXCEPTION tour joueur', String(e.stack).split('\n').slice(0, 3).join(' ')); } g.busy = false; g.recompute();
  const me = player, mine = g.ownedBy(me), al = g.alive().map((p) => p.id).filter((q) => q !== me); if (!mine.length || !al.length) return;
  const F = () => [...g.forces.values()].filter((f) => f.owner === me && f.at != null);
  const s = pick(mine), q = pick(al), f = pick(F() ), a = [];
  a.push(['impôt', () => { g.polities[me].tax = Math.floor(R() * 3); g.recompute(); return true; }], ['construire', () => g.build(s.index, pick(['res', 'urb', 'def', 'rel', 'port', 'wall']))], ['recruter', () => g.recruit(s.index, pick(['inf', 'cav', 'art', 'spe', 'ship']), me, R() < 0.2)],
    ['tribut', () => { const ty = pick(['chauth', 'submit', 'secret', 'diwani', 'lend', 'hireFrom']); return g.propose(ty, me, q, ty === 'diwani' ? { region: s.region } : {}); }], ['réponse', () => { if (!(g.demands || []).length) return false; g.answerDemand(0, R() < 0.5); return true; }], ['cartaz', () => { g.setCartaz(me, R() < 0.7); return true; }], ['terre brûlée', () => { const z = mine.filter((x) => g.canScorch(x.index).ok); return z.length ? g.scorch(pick(z).index) : false; }], ['palais', () => { const z = g.palaceChoices(me).filter((k) => g.canPalace(k).ok); return z.length ? g.buildPalace(pick(z)) : false; }], ['raser', () => R() < 0.05 && g.razePalace(pick(Object.keys(g.polities[me].palace || { x: 1 })))], ['capitale', () => R() < 0.2 && g.moveCapital(s.index)], ['culture', () => g.adoptCulture()], ['drapeau', () => g.setFlag(pick(g.flagIdeas(me)))], ['mercenaires', () => g.hireMerc(s.index, pick(['inf', 'cav', 'art', 'ship']))], ['don', () => g.giveGold(me, q, pick([250, 1000, 3000])) > 0], ['convoi', () => { const c = g.convoyIdeas(me, 1)[0]; return c ? g.openConvoy(c.a, c.b) : false; }], ['course', () => { const z = mine.filter((x) => x.lv.port > 0); return z.length ? g.setCourse(pick(z).index, R() < 0.5) : false; }], ['expédition', () => g.launchExped()], ['aide', () => { const z = g.pactCalls(me); return z.length ? g.sendAid(me, pick(z).enemy) === null : false; }], ['métropole', () => g.setMetro(me, Math.floor(R() * 5))], ['colonie', () => { const z = mine.filter((x) => g.canColony(x.index).ok); return z.length ? g.foundColony(pick(z).index) : false; }], ['rançon', () => { g.setRansom(me, s.region, R() < 0.5); return true; }], ['cour', () => g.setCourt(me, pick([null, 'savante', 'noblesse', 'bourgeoisie', 'militaire']))], ['monument', () => g.buildMonument(s.index)], ['revendiquer', () => { const z = g.sites.filter((x) => !x.owner && g.adj[x.index].some((e) => g.sites[e.to].owner === me)); return z.length ? g.claim(pick(z).index) : false; }],
    ['engager général', () => { const z = [...g.gen.values()].filter((x) => x.status === 'free'); return z.length ? g.hireGeneral(pick(z).id) : false; }], ['engager gouverneur', () => { const z = [...g.gov.values()].filter((x) => x.status === 'free'); return z.length ? g.hireGovernor(pick(z).id) : false; }],
    ['nommer gouverneur', () => { const v = g.governorsOf(me).filter((x) => x.region == null); if (!v.length) return false; g.setGovernor(me, s.region, pick(v).id); Object.assign(g.regionCfg(me, s.region), { pct: 50, auto: true }); return true; }],
    ['traité', () => { const ty = pick(['trade', 'coop', 'passage', 'alliance', 'marriage', 'protectorate', 'peace']); const z = mine.filter((x) => x.res && x.lv.res > 0); return g.propose(ty, me, q, ty === 'trade' && z.length ? { res: pick(z).res } : {}); }],
    ['ambassade', () => g.openEmb(me, q).ok], ['fermer ambassade', () => { const z = g.embList(me); if (!z.length || R() > 0.05) return false; g.closeEmb(me, pick(z).q, 'test'); return true; }],
    ['paix', () => { const w = al.filter((x) => g.atWar(me, x)); return w.length ? g.propose('peace', me, pick(w)) : false; }], ['comptoir', () => { const z = g.sites.filter((x) => x.coastal && x.owner && x.owner !== me); return g.buildComptoir(pick(z).index) === null; }], ['concession', () => { const z = g.sites.filter((x) => g.concessionCost(me, x) !== null); return z.length ? g.concession(me, pick(z).index) === null : false; }]);
  if (R() < 0.05) a.push(['guerre', () => g.declareWar(me, q)], ['raser', () => g.demolish(s.index, pick(['res', 'urb', 'def', 'rel', 'port', 'wall']))], ['licencier', () => { const u = pick([...g.units.values()].filter((x) => x.owner === me)); if (!u) return false; g.disband(u.id); return true; }], ['rompre un traité', () => { const z = al.map((x) => g.pair(me, x)).filter((p) => p.coop || p.passage || p.alliance || p.trade.length); if (!z.length) return false; const p = pick(z), o = p.a === me ? p.b : p.a; g.cancelTreaty(p.trade.length ? 'trade' : p.alliance ? 'alliance' : p.coop ? 'coop' : 'passage', me, o, p.trade[0] && p.trade[0].res); return true; }]);
  if (f) a.push(['déplacer', () => g.orderMove(f.id, pick(g.sites).index)], ['scinder', () => (f.units.length > 1 && R() < 0.2 ? g.splitForce(f.id, f.units.slice(0, 1)) : false)], ['fusionner', () => { const o = F().find((x) => x !== f && x.at === f.at); return o ? g.mergeForces(f.id, o.id) : false; }], ['garnison', () => (R() < 0.2 ? g.garrisonForce(f.id) : false)], ['général', () => { const z = g.generalsOf(me).filter((x) => !x.force); return z.length ? g.assignGeneral(f.id, pick(z).id) : false; }], ['former une armée', () => { const u = g.garrisonUnits(s).map((x) => x.id); return u.length ? g.createForce(me, u, s.index, null) : false; }], ['embarquer', () => { const L = F().filter((x) => !g.isFleet(x)), z = F().filter((x) => g.isFleet(x)); for (const x of L) for (const y of z) if (x.at === y.at) return g.embark(x.id, y.id); return false; }], ['débarquer', () => { const y = F().find((x) => g.isFleet(x) && g.forceUnits(x).some((u) => u.cls !== 'ship')); return y ? g.disembark(y.id) : false; }], ['négocier', () => { const y = F().find((x) => x.mode === 'siege'); return y ? g.negotiate(y.id) : false; }], ['pillage/siège', () => { f.pillage = R() < 0.3; f.siegeMode = pick(['auto', 'assault', 'bombard', 'blockade']); return true; }]);
  for (const [n, fn] of a) if (R() < 0.35) act(n, fn);
}
const strip = (d) => JSON.stringify(d);
let ms = 0, mx = 0;
for (let i = 0; i < months && !g.over; i++) {
  if (FREE) { if (g.polities[player].alive) g.aiMonth(player, []); } else playTurn(); const own = g.sites.map((s) => s.owner), t = performance.now(); let sum;
  try { sum = await g.endTurn((info) => pick(['att', 'def', 'man', undefined])); } catch (e) { err('EXCEPTION fin de tour', String(e.stack).split('\n').slice(0, 4).join(' ')); g.busy = false; g.t++; if ((bad.get('EXCEPTION fin de tour').n) > 5) break; }
  const d = performance.now() - t; ms += d; mx = Math.max(mx, d); for (const n of (sum && sum.notes) || []) { if (n.type === 'battle') stat.battles++; if (/undefined|NaN|\[object|null/.test(n.text)) err('texte de notification cassé', n.text); }
  g.sites.forEach((s, k) => { if (s.owner !== own[k]) { if (!s.owner) stat.revolts++; else if (!own[k]) stat.claims++; else stat.captures++; } });
  if (FREE ? i % 12 === 11 : !g.over || g.polities[player].alive) check();   // après une défaite la partie est figée : rien à contrôler
  if (i % (FREE ? 600 : 60) === 59) { const a = g.saveData(), txt = strip(a); const h = new Game({ era, player, seed }); try { h.loadData(JSON.parse(txt)); const b = JSON.parse(strip(h.saveData())), a2 = JSON.parse(txt); for (const k in a2) { const x = strip(a2[k]), y = strip(b[k]); if (x !== y) { let w = ''; if (Array.isArray(a2[k])) { const z = a2[k].findIndex((e, n) => strip(e) !== strip(b[k][n])); w = `#${z} ${strip(a2[k][z]).slice(0, 160)} -> ${strip(b[k][z] ?? null).slice(0, 160)}`; } err('sauvegarde : « ' + k + ' » change au rechargement', w); } } } catch (e) { err('EXCEPTION rechargement', String(e.stack).split('\n').slice(0, 3).join(' ')); }
    stat.saveKo = Math.round(txt.length / 1000); }
  if (FREE && g.t % 600 === 0) { const tot = g.totalPoints(), P = g.alive().map((p) => [p.id, 100 * g.points(p.id, true) / tot, p]).sort((a, b) => b[1] - a[1]);
    console.error(`${era}/${seed} an ${g.t / 12} | ${P.length} royaumes | ${P.slice(0, 6).map(([k, v, p]) => `${k} ${v.toFixed(0)}% or ${Math.round(p.gold / 1000)}k net ${Math.round(p.net)} pal ${Object.values(p.palace || {}).reduce((a, b) => a + b, 0)}${p.cult ? ' >' + p.cult : ''}`).join(', ')} | or total ${Math.round(P.reduce((a, q) => a + q[2].gold, 0) / 1000)}k | guerres ${[...g.pairs.values()].filter((q) => q.war).length} | tech ${(g.sites.reduce((a, q) => a + q.tech, 0) / g.sites.length).toFixed(0)} | pop ${(g.sites.reduce((a, q) => a + q.pop, 0) / 1e6).toFixed(2)}M | content ${Math.round(g.sites.reduce((a, q) => a + q.content, 0) / g.sites.length)} | unités ${g.units.size} | prises ${stat.captures} révoltes ${stat.revolts} | capitales ${g.moveN || 0} cultures ${g.accN || 0} corsaires ${g.raidN || 0} expéd ${g.expedN || 0} loués ${g.hireN || 0} | ms ${Math.round(ms / g.t)}`); }
  if (g.t % 60 === 0 || g.over || i === 0) { const O = g.sites.filter((s) => s.owner), P = g.alive(), av = (f) => O.reduce((a, s) => a + f(s), 0) / O.length, top = P.map((p) => [p.id, g.countOwned(p.id)]).sort((a, b) => b[1] - a[1])[0];
    curve.push({ t: g.t, royaumes: P.length, moi: g.countOwned(player), or: Math.round(g.polities[player].gold), pct: +(100 * g.points(player) / g.totalPoints()).toFixed(1), orMax: Math.round(Math.max(...P.map((p) => p.gold))), popM: +(g.sites.reduce((a, s) => a + s.pop, 0) / 1e6).toFixed(2), cont: Math.round(av((s) => s.content)), tech: +av((s) => s.tech).toFixed(1), libres: g.sites.length - O.length, unites: g.units.size, guerres: [...g.pairs.values()].filter((p) => p.war && g.polities[p.a]?.alive && g.polities[p.b]?.alive).length, premier: top.join(' ') }); }
}
console.log(JSON.stringify({ era, player, seed, tours: g.t, fin: g.over, ms: Math.round(ms / g.t), max: Math.round(mx), stat, curve, acts, bad: [...bad].map(([r, e]) => ({ r, ...e })).sort((a, b) => b.n - a.n) }));
