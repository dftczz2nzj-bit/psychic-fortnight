import { EXPED_COST, EXPED_MONTHS } from './engine/naval.js';
import { DIWANI_COST } from './engine/statecraft.js';
import { METRO } from './engine/colony.js';
import { COURT_FROM, COURTS, COURT_LOCK } from './engine/splendor.js';
import { flagURL, specURL, syncFlags } from './flags.js';
import { AMB, SPY, MISSIONS, SPY_MAX } from './engine/envoys.js';
import { TOLLS } from './engine/trade.js';
import { PALACE } from './engine/palace.js';
import { spriteImg } from './unitsprites.js';
import { POLITIES } from './data/polities.js';
import { CULTURES, CLASS_NAMES } from './data/cultures.js';
import { RESOURCES } from './data/resources.js';
import { CATS, slotName, wallName, TECH_REQ } from './data/slots.js';
import { CLASSES } from './data/troops.js';
import { ERAS } from './data/eras.js';
import { MONTHS } from './engine/util.js';
import { GAME_MONTHS } from './game.js';
import { Game } from './game.js';
import { unitIcon, catIcon, ICON, resImg } from './icons.js';
import { portraitUrl } from './portraits.js';
const FLAG_PATS = [['solid', 'Uni'], ['bord', 'Bordure'], ['h2', '2 bandes'], ['h3', '3 bandes'], ['v2', '2 pals'], ['v3', '3 pals'], ['cross', 'Croix'], ['saltire', 'Sautoir']];
const FLAG_EMB = [['', 'Aucun'], ['star', 'Étoile'], ['sun', 'Soleil'], ['disc', 'Disque'], ['crescent', 'Croissant'], ['lotus', 'Lotus'], ['wheel', 'Roue'], ['dragon', 'Dragon'], ['mountain', 'Montagne'], ['yinyang', 'Yin-yang'], ['stripes', 'Griffes']];
const FLAG_N = { solid: 1, bord: 2, h2: 2, h3: 3, v2: 2, v3: 3, cross: 2, saltire: 2 };
const FLAG_COLS = ['#ffffff', '#111111', '#c8102e', '#e8751a', '#f4c542', '#1b6e3a', '#1f6f8a', '#1d4ed8', '#6a1b9a'];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n0 = (v) => Math.round(v).toLocaleString('fr-FR');
const sgn = (v) => (v >= 0 ? '+' : '−') + n0(Math.abs(v));
const STANCES = { ask: 'Demander', att: 'Attaque', def: 'Défense', man: 'Manœuvre', auto: 'Auto' };
const PRIO = { food: 'Nourriture', gold: 'Or', def: 'Défense', tech: 'Technologie', bal: 'Équilibré' };
const CAT_ORDER = ['res', 'urb', 'def', 'rel', 'port'];
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

export class UI {
  constructor(game, renderer, camera, onRestart) {
    this.game = game; this.renderer = renderer; this.cam = camera; this.onRestart = onRestart;
    this.view = null;          // 'site' | 'royaume' | 'armees' | 'diplo' | 'alertes' | 'force'
    this.tab = 'lieux';
    this.multi = new Set();
    this.selForce = null; this.moveMode = false; this.preview = null;
    this.filter = 'all'; this.sortBy = 'tier';
    this.diploTarget = null; this.chSlider = {};
    this.layerName = 'politique';
    this.overlay = null;
    this.bind();
  }

  bind() {
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      const a = el.dataset.act;
      this.guard(() => { if (this.acts[a]) this.acts[a].call(this, el.dataset, el, e); });
    });
    document.addEventListener('change', (e) => {
      const el = e.target.closest('[data-chg]');
      if (el && this.chg[el.dataset.chg]) this.guard(() => this.chg[el.dataset.chg].call(this, el.dataset, el.value, el));
    });
    document.addEventListener('input', (e) => {
      const el = e.target.closest('[data-inp]');
      if (el && this.inp[el.dataset.inp]) this.guard(() => this.inp[el.dataset.inp].call(this, el.dataset, el.value, el));
    });
  }

  /** Une action sur un élément disparu (force détruite, lieu perdu…) ne doit pas figer l'interface : on referme la fiche et on prévient. */
  guard(fn) {
    const g = this.g;
    if (this.selForce && !g.forces.has(this.selForce)) { this.selForce = null; this.preview = null; }
    try { fn(); } catch (err) {
      console.warn('action ignorée :', err);
      this.selForce = null; this.preview = null;
      try { this.toast('Cet élément n’existe plus'); this.open('armees'); } catch (_) { /* ignoré */ }
    }
  }

  get g() { return this.game; }
  me() { return this.g.polities[this.g.player]; }
  toast(t, ms = 2200) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), ms); }

  // ---------- fenêtres ----------
  open(view, extra = {}) { this.view = view; Object.assign(this, extra); this.moveMode = false; this.renderSheet(); }
  closeSheet() { this.view = null; this.moveMode = false; this.preview = null; $('sheet').classList.remove('on'); $('sheet').classList.remove('tall'); this.g.select(null); this.renderer.requestDraw(); this.updateNav(); }

  update() {
    const g = this.g; if (!g.polities || !g.player) return;
    if (syncFlags(g.polities)) this.renderer.requestDraw();
    const p = this.me();
    const d = g.date;
    $('date').textContent = `${MONTHS[d.month]} ${d.year}`;
    $('turnno').textContent = g.endless ? `Tour ${g.turn}` : `Tour ${g.turn}/${GAME_MONTHS}`;
    $('dot').style.background = `center/cover url(${flagURL(g.player, POLITIES[g.player].css)})`;
    $('who').textContent = POLITIES[g.player].short;
    $('gold').textContent = n0(p.gold);
    const net = Math.round(p.net || 0);
    $('net').textContent = sgn(net); $('net').className = net >= 0 ? 'pos' : 'neg';
    $('foodnet').textContent = `${sgn(p.foodNet || 0)} · ${n0(p.granary || 0)}`; $('foodnet').className = (p.foodNet || 0) >= 0 ? 'pos' : 'neg';
    const pct = Math.round((100 * g.points(g.player)) / Math.max(1, g.totalPoints()));
    $('pct').textContent = `${pct} %`;
    const na = g.alerts.length;
    $('alertBadge').textContent = na; $('alertBadge').hidden = !na;
    if (g.selected != null && this.view !== 'site' && !this.moveMode && !this.multiMode) this.view = 'site';
    if (g.selected == null && this.view === 'site') { this.view = null; }
    this.updateNav();
    if (this.view) this.renderSheet(); else $('sheet').classList.remove('on');
    this.renderBulk();
  }
  updateNav() {
    document.querySelectorAll('#nav [data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === (this.view === 'force' ? 'armees' : this.view)));
  }

  renderSheet() {
    const sh = $('sheet');
    const v = this.view;
    if (!v) { sh.classList.remove('on'); return; }
    const scroll = $('sheetBody').scrollTop;
    const R = { site: () => this.vSite(), royaume: () => this.vRoyaume(), armees: () => this.vArmees(), force: () => this.vForce(), person: () => this.vPerson(), diplo: () => this.vDiplo(), alertes: () => this.vAlertes() }[v];
    if (!R) return;
    const { title, body, sub } = R();
    $('sheetTitle').innerHTML = title; $('sheetSub').innerHTML = sub || '';
    $('sheetBody').innerHTML = body;
    sh.classList.add('on'); sh.classList.toggle('tall', v === 'royaume' || v === 'diplo');
    $('sheetBody').scrollTop = scroll;
    this.updateNav();
  }
  renderBulk() {
    const n = this.multi.size; const bar = $('bulk');
    bar.hidden = !n;
    if (!n) return;
    bar.innerHTML = `<b>${n} lieux</b>` + CAT_ORDER.map((c) => `<button data-act="batchBuild" data-cat="${c}" title="${CATS[c].name}">${catIcon(c, POLITIES[this.g.player].culture)}↑</button>`).join('')
      + `<button data-act="batchRecruit" data-cls="inf">${unitIcon('inf')}+</button><button data-act="batchRecruit" data-cls="cav">${unitIcon('cav')}+</button><button data-act="multiOff">✕</button>`;
  }

  // ---------- vue : lieu ----------
  siteOrder() { return this.g.sites.filter((s) => s.owner === this.g.player && s.kind !== 'pont').sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name)); }
  vSite() {
    const g = this.g; const s = g.sites[g.selected]; const me = g.player;
    const own = s.owner === me; const known = g.isKnown(s.index); const seen = g.isVisible(s.index);
    const cult = CULTURES[s.culture];
    const ownerCult = s.owner ? g.cultOf(s.owner) : s.culture;
    const stars = '★'.repeat(5 - s.tier).padEnd(4, '☆').slice(0, 4);
    const nav = own ? `<button class="mini" data-act="siteStep" data-d="-1">◀</button><button class="mini" data-act="siteStep" data-d="1">▶</button>` : '';
    const title = `${esc(s.name)} <small class="own" style="--c:${s.owner ? POLITIES[s.owner].css : '#999'}">${esc(g.polityName(s.owner))}</small>`;
    let sub = `<span>${cult.name}</span><span class="tier">${stars}</span>${nav}`;
    if (!known) return { title: esc(s.name), sub: '', body: '<p class="muted">Terre inconnue. Envoyez des éclaireurs.</p>' };
    let b = '';
    if (!seen) b += `<p class="muted">Hors de vue — renseignements vieux de ${g.infoAge(s.index)} mois (propriétaire : ${esc(g.polityName(g.known[s.index].owner))}).</p>`;
    b += `<div class="stats">
      <div><i>Population</i><b>${n0(s.pop)}</b></div>
      <div><i>Contentement</i><b class="${s.content < 30 ? 'neg' : ''}">${Math.round(s.content)}</b></div>
      <div><i>Technologie</i><b>${s.tech} <small>${'IVXLC'.slice(0, 0)}</small></b></div>
      <div><i>Nourriture</i><b class="${s.foodNet < 0 ? 'neg' : 'pos'}">${sgn(s.foodNet)}</b></div>
      <div><i>Or</i><b>${sgn(s.gold)}</b></div>
      <div><i>Réserve</i><b>${n0(s.reserve)}</b></div></div>`;
    if (s.res) {
      const r = RESOURCES[s.res];
      b += `<div class="res c${r.cat}">${resImg(s.res, 'big')}<b>${r.name}</b> <small>catégorie ${r.cat}</small><br><span class="muted">${s.lv.res ? 'Exploitée' : 'Non exploitée'} · avantage national : ${esc(r.text)}</span></div>`;
    }
    if (s.owner && g.polities[s.owner]?.capital === s.index) b += `<div class="muted">${ICON.crown} Capitale : si elle tombe, la moitié du trésor est perdue.</div>`;
    if (own && s.kind === 'ville' && s.lv.urb >= 2 && g.polities[me].capital !== s.index) { const c = g.canMove(s.index, me), to = g.polities[me].move?.to === s.index; b += `<div class="row"><small class="fx">${ICON.crown} ${to ? `La cour arrive dans ${g.polities[me].move.left} mois` : 'Déplacer la capitale ici : 6 mois, palais fermé pendant le voyage'}</small>${to ? '' : c.ok ? `<button class="mini" data-act="moveCap">${n0(c.cost)} or</button>` : `<small class="why">${esc(c.reason)}</small>`}</div>`; }
    if (own && g.polities[me].capital === s.index) b += '<div class="btns"><button data-act="palTab">Ouvrir le palais</button></div>';
    if (!own && s.monument) b += `<div class="muted">${ICON.star} ${esc(s.monument)}</div>`;
    if (own && s.lv.port > 0 && g.shipsAt(me, s) > 0) b += `<div class="row"><small class="fx">${s.course ? 'Vos navires font la course : ils pillent les marchands étrangers proches.' : 'Lancer ces navires à la course : ils pilleront les marchands étrangers, au prix de votre réputation.'}</small><button class="mini ${s.course ? 'bad' : ''}" data-act="course">${s.course ? 'Rappeler' : 'Corsaires'}</button></div>`;
    { const tr = g.traffic?.get(s.index), mine = own ? g.routesOf(me).find((r) => r.a === s.index) : null; if (tr >= 1) b += `<div class="muted">Carrefour marchand : ${n0(tr)} or de marchandises y passent chaque mois.</div>`;
      if (mine) b += `<div class="row"><small class="fx">Vend ${RESOURCES[mine.res].name.toLowerCase()} à ${esc(g.sites[mine.b].name)} : ${mine.stop ? esc(mine.stop) : `+${n0(mine.v || 0)} or par mois`}</small></div>`;
      else if (own && s.res && s.lv.res > 0 && s.kind !== 'pont') b += this._srAt === s.index && this._sr ? '<h4>Où vendre ?</h4>' + (this._sr.map((x, k) => this.routeRow(x, `<button class="mini" data-act="siteRoute" data-k="${k}">Ouvrir · ${x.cost} or</button>`, `<b class="pos">+${n0(x.v)} or</b> par mois`)).join('') || '<p class="muted small">Aucun débouché rentable.</p>') : `<div class="btns"><button data-act="siteTrade">Ouvrir une route marchande</button></div>`; }
    if (g.isScorched(s)) b += `<div class="warn">Terre brûlée : aucun vivre pour l’ennemi, fièvres (encore ${s.scorch.until - g.t} mois)</div>`;
    else if (own && g.canScorch(s.index).ok) b += `<div class="row"><small class="fx">Terre brûlée : la population et la garnison se replient sur ${esc(g.refuge(s).name)}${g.polities[me].capital === s.index ? ', le trésor aussi' : ''} ; l’ennemi s’épuise 18 mois.</small><button class="mini bad" data-act="scorch">Brûler</button></div>`;
    if (s.siege) b += `<div class="warn">Siège en cours — brèche ${Math.round(s.siege.breach)}/${g.siegeNeed(s)}</div>`;
    if (s.conquered > 0) b += `<div class="muted">Conquête récente : ${s.conquered} mois d’agitation.</div>`;
    if (!own) {
      b += `<div class="btns">`;
      if (!s.owner && g.adj[s.index].some((e) => g.sites[e.to].owner === me)) b += `<button data-act="claim" data-i="${s.index}">Revendiquer · 60 or</button>`;
      if (s.owner && POLITIES[me].culture === 'eu' && s.coastal && !s.comptoir && s.owner !== me) b += `<button data-act="comptoir" data-i="${s.index}">Droit de comptoir · 150 or</button>`;
      { const cc = g.concessionCost(me, s); if (cc !== null) b += `<button data-act="concession" data-i="${s.index}">Obtenir la concession · ${n0(cc)} or</button>`; }
      if (s.owner && s.owner !== me) b += `<button data-act="diploWith" data-p="${s.owner}">Diplomatie</button>`;
      if (this.selForce) b += `<button class="primary" data-act="moveTo" data-i="${s.index}">Envoyer ${esc(g.forces.get(this.selForce)?.name || 'la force')} ici</button>`;
      b += `</div>`;
      const here = g.visibleForces().filter((f) => f.at === s.index);
      if (here.length) b += `<h4>Forces sur place</h4>` + here.map((f) => `<div class="row"><span style="color:${POLITIES[f.owner].css}">${ICON.flag}</span> ${esc(g.polityName(f.owner))} · ~${n0(Math.round(g.forceMen(f) / 100) * 100)} h</div>`).join('');
      return { title, sub, body: b };
    }
    // emplacements
    b += `<h4>Emplacements ${g.usedSlots(s)}/${s.slots}</h4><div class="tiles">`;
    for (const cat of CAT_ORDER) {
      const lv = s.lv[cat];
      if (!lv) continue;
      const nxt = lv < 5 ? g.canBuild(s.index, cat, lv + 1) : null;
      const nm = slotName(cat, lv, { culture: cat === 'rel' ? s.culture : ownerCult, owner: ownerCult, res: s.res });
      const q = s.queue.find((x) => x.kind === 'build' && x.cat === cat);
      b += `<div class="tile"><div class="ti">${catIcon(cat, s.culture, lv)}</div><div class="tn">${esc(nm)}</div><div class="tl">niv. ${lv}${q ? ` → ${q.lv} (${q.left} m)` : ''}</div><small class="fx">${esc(g.effectText(s, cat, 0, lv))}</small>`
        + (lv < 5 && !q ? `<small class="fx nx">↑ ${esc(g.effectText(s, cat, lv, lv + 1))}</small>` : '')
        + (lv < 5 && !q ? (nxt.ok ? `<button data-act="build" data-cat="${cat}">↑ ${n0(nxt.cost)} or</button>` : `<small class="why">${esc(nxt.reason)}</small>`) : '') + `</div>`;
    }
    const free = g.freeSlots(s);
    if (free > 0) {
      const opts = CAT_ORDER.filter((c) => !s.lv[c] && g.canBuild(s.index, c, 1).ok);
      if (opts.length) b += `<div class="fxlist"><b>Que bâtir ?</b>${opts.map((c) => `<div>${catIcon(c, s.culture)} <b>${esc(CATS[c].name)}</b> : ${esc(g.effectText(s, c, 0, 1))}</div>`).join('')}</div>`;
    }
    for (let i = 0; i < free; i++) b += `<div class="tile free"><div class="ti">+</div><div class="tn">Libre</div>${this.freeChoices(s)}</div>`;
    b += `</div>`;
    if (s.lv.def) {
      const nxt = s.wall < 3 ? g.canBuild(s.index, 'wall', s.wall + 1) : null;
      b += `<div class="row"><span>${catIcon('wall', 'hi', s.wall)} Enceinte : ${s.wall ? wallName(s.wall) : 'aucune'}${s.wall ? ` <button class="mini bad" data-act="raze" data-cat="wall">Raser</button>` : ''}${s.wall < 3 ? `<br><small class="fx nx">↑ ${esc(g.effectText(s, 'wall', s.wall, s.wall + 1))}</small>` : ''}</span>${nxt ? `${nxt.ok ? `<button class="mini" data-act="build" data-cat="wall">↑ ${n0(nxt.cost)} or</button>` : `<small class="why">${esc(nxt.reason)}</small>`}` : ''}</div>`;
    }
    { const mc = g.canMonument(s.index);
      if (s.monument) b += `<div class="row"><span>${ICON.star} <b>${esc(s.monument)}</b><br><small class="fx">contentement +15 ici, +2 dans tout le royaume</small></span></div>`;
      else if (s.kind === 'ville' && s.lv.urb >= 4 && !s.queue.some((q) => q.kind === 'monument')) b += `<div class="row"><span>${ICON.star} ${esc(g.monumentName(s))}<br><small class="fx nx">contentement +15 ici, +2 partout · réputation +10 · 24 mois</small></span>${mc.ok ? `<button class="mini" data-act="monument">Bâtir · ${n0(mc.cost)} or</button>` : `<small class="why">${esc(mc.reason)}</small>`}</div>`; }
    if (s.colony) b += `<div class="row"><span>${ICON.flag} <b>Colonie militaire</b><br><small class="fx">+1 emplacement · +5 vivres · garnison presque gratuite · 15 or par mois</small></span></div>`;
    else if (g.harsh(s) && s.slots < 4) { const cc = g.canColony(s.index); b += `<div class="row"><span>${ICON.flag} Colonie militaire<br><small class="fx nx">terre hostile : 2 unités s’installent, +1 emplacement, 15 or par mois ; perdue après 6 mois sans solde</small></span>${cc.ok ? `<button class="mini" data-act="colony">Fonder · ${n0(cc.cost)} or</button>` : `<small class="why">${esc(cc.reason)}</small>`}</div>`; }
    if (g.ransomed(s)) b += `<div class="warn">Région rançonnée : +${n0(g.ransomGold(s))} or par mois, la population fuit.</div>`;
    // recrutement
    b += `<h4>Recruter</h4><div class="btns rec">`;
    for (const cls of ['inf', 'cav', 'art', 'spe', 'ship']) {
      const why = g.recruitReq(s.index, cls);
      const sample = g.unitName({ cls, cult: s.culture, tech: s.tech, owner: me });
      b += `<button data-act="recruit" data-cls="${cls}" class="${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${spriteImg(cls, s.culture, POLITIES[g.player].css)}<span>${esc(sample)}</span><small>${g.recruitCost(me, cls, s)} or</small></button>`;
    }
    b += `</div><small class="muted">Mercenaires : prêts tout de suite, deux fois plus chers</small><div class="btns">${['inf', 'cav', 'art', 'ship'].map((cls) => { const why = g.mercReq(s.index, cls); return `<button data-act="merc" data-cls="${cls}" class="${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${esc(CLASS_NAMES[cls])} · ${g.recruitCost(me, cls, s, true)} or</button>`; }).join('')}</div>`;
    const q = s.queue.map((x, k) => ({ x, k }));
    if (q.length) b += `<h4>En cours</h4>` + q.map(({ x, k }) => `<div class="row"><span>${x.kind === 'monument' ? esc(g.monumentName(s)) : x.kind === 'build' ? (x.cat === 'wall' ? 'Enceinte' : esc(g.slotLabel(s, x.cat))) : esc(CLASS_NAMES[x.cls])} · ${x.left} mois</span><button class="mini" data-act="cancelQ" data-k="${k}">Annuler</button></div>`).join('');
    // garnison et forces
    const gar = g.garrisonUnits(s);
    b += `<h4>Garnison ${gar.length}/${g.garrisonCap(s)}</h4>`;
    if (gar.length) {
      b += gar.map((u) => `<label class="row"><span><input type="checkbox" data-act="pickUnit" data-u="${u.id}" ${this.pickedUnits?.has(u.id) ? 'checked' : ''}> ${spriteImg(u.cls, u.cult || POLITIES[u.owner].culture, POLITIES[u.owner].css)} ${esc(g.unitName(u))} · ${n0(u.men)}${u.vet ? ' ★' : ''}</span></label>`).join('');
      b += `<div class="btns"><button data-act="formForce">Former une armée</button><button data-act="disband">Dissoudre</button></div>`;
    }
    const fs = [...g.forces.values()].filter((f) => f.at === s.index && f.owner === me);
    for (const f of fs) b += `<div class="row link" data-act="openForce" data-f="${f.id}"><span>${ICON.flag} ${esc(f.name)} · ${n0(g.forceMen(f))} h</span><span>›</span></div>`;
    return { title, sub, body: b };
  }
  freeChoices(s, withIdx = false) {
    const g = this.g; const out = [];
    for (const cat of CAT_ORDER) {
      if (s.lv[cat]) continue;
      const c = g.canBuild(s.index, cat, 1);
      out.push(`<button class="mini ${c.ok ? '' : 'dis'}" data-act="build" data-cat="${cat}" ${withIdx ? `data-i="${s.index}"` : ''} ${c.ok ? '' : 'data-why="' + esc(c.reason) + '"'}>${catIcon(cat, s.culture)}${c.ok ? c.cost : ''}</button>`);
    }
    return `<div class="choices">${out.join('')}</div>`;
  }

  /** Tous les emplacements libres du royaume, avec choix de construction direct. */
  mainClassOf(f) { const by = {}; for (const u of this.g.forceUnits(f)) by[u.cls] = (by[u.cls] || 0) + u.men; let b = 'inf', v = -1; for (const k in by) if (by[k] > v) { v = by[k]; b = k; } return b; }
  tLibres() {
    const g = this.g; const me = g.player;
    const list = g.sites.filter((s) => s.owner === me && s.kind !== 'pont' && g.freeSlots(s) > 0).sort((a, b) => g.freeSlots(b) - g.freeSlots(a) || b.pop - a.pop);
    const total = list.reduce((a, s) => a + g.freeSlots(s), 0);
    return `<p class="muted">${total} emplacements libres dans ${list.length} lieux. Touchez un bouton pour bâtir (coût en or).</p>` + (list.map((s) => `<div class="row col"><span class="grow link" data-act="goSite" data-i="${s.index}"><b>${esc(s.name)}</b> <small>${g.freeSlots(s)} libre${g.freeSlots(s) > 1 ? 's' : ''} · ${n0(s.pop)} h · tech ${s.tech}${s.res ? ' · ' + RESOURCES[s.res].name : ''}</small></span>${this.freeChoices(s, true)}</div>`).join('') || '<p class="muted">Aucun emplacement libre.</p>');
  }

  // ---------- ambassadeurs et espions ----------
  envCard(x, right = '', under = '') {
    const g = this.g, amb = x.kind === 'amb', st = amb ? AMB[x.style] : SPY[x.style], job = x.job ? `${MISSIONS[x.job.m].name} : encore ${x.job.left} mois` : '';
    return `<div class="card"><div class="row">${this.pf(x.kind, x)}<span class="grow"><b>${esc(x.name)}</b> <small>${amb ? (x.female ? 'ambassadrice' : 'ambassadeur') : (x.female ? 'espionne' : 'espion')} · niv. ${x.lvl}</small><br><small class="fx"><b>${st.name}</b> : ${amb ? st.text(x.lvl) : st.text}</small>${job ? `<br><small>${esc(job)}</small>` : ''}</span>${right}</div>${under}</div>`;
  }
  /** Sur la page d'un pays : l'ambassadeur en poste et nos espions sur place. */
  agentsAt(t) {
    const g = this.g, me = g.player, n1 = (v) => v.toFixed(1).replace('.', ','), war = g.atWar(me, t), a = g.ambassador(me, t); let b = '';
    if (g.seesInto(me, t)) { const f = [...g.forces.values()].filter((x) => x.owner === t), p = g.polities[t], w = p.camp && g.polities[p.camp.to]?.alive ? ` · prépare une campagne contre ${esc(g.polityName(p.camp.to))}` : ''; b += `<div class="card"><small class="fx"><b>Vu sur place</b> : trésor ${n0(p.gold)} or (${sgn(p.net)} par mois) · ${f.length} armée${f.length > 1 ? 's' : ''}, ${n0(f.reduce((s, x) => s + g.forceMen(x), 0))} hommes${w}</small></div>`; }
    if (!war && g.hasEmb(me, t)) {
      if (a) b += this.envCard(a, `<button class="mini" data-act="envPost" data-id="${a.id}" data-q="">Rappeler</button>`);
      else { const free = g.envoysOf(me, 'amb').filter((x) => !x.at), of = g.envOffers(me, 'amb'); b += `<details class="eco"><summary><b>Nommer un ambassadeur</b></summary>${free.map((x) => this.envCard(x, `<button class="mini" data-act="envPost" data-id="${x.id}" data-q="${t}">Envoyer</button>`)).join('')}${of.map((x) => this.envCard(x, `<button class="mini" data-act="envHire" data-id="${x.id}" data-q="${t}">${g.hireEnvCost(x)} or<br>${n1(g.envPay(x))}/mois</button>`)).join('')}<p class="muted small">Il agit tant qu’il reste en poste et progresse avec les années.</p></details>`; }
    }
    const S = g.spiesAt(me, t), free = g.envoysOf(me, 'spy').filter((x) => x.at !== t && !x.job && g.canPost(x, t).ok);
    b += S.map((x) => this.envCard(x, x.job ? '' : `<button class="mini" data-act="envPost" data-id="${x.id}" data-q="">Rappeler</button>`, x.job ? '' : `<div class="btns">${Object.entries(MISSIONS).map(([m, M]) => { const c = g.canMission(x, m); return `<button data-act="mission" data-id="${x.id}" data-m="${m}" class="${c.ok ? '' : 'dis'}" ${c.ok ? '' : `data-why="${esc(c.reason)}"`}>${M.name} · ${M.cost} or<br><small>${M.text} · ${Math.round(100 * g.missionOdds(x, m))} %</small></button>`; }).join('')}</div>`)).join('');
    if (free.length) b += `<div class="btns">${free.map((x) => `<button data-act="envPost" data-id="${x.id}" data-q="${t}">Envoyer ${esc(x.name)} (espion)</button>`).join('')}</div>`;
    else if (!S.length && (g.linked(me, t) || g.adjacentPolities(me, t))) b += '<div class="btns"><button data-act="agentsTab">Engager un espion</button></div>';
    return b;
  }
  tAgents() {
    const g = this.g, me = g.player, n1 = (v) => v.toFixed(1).replace('.', ','), A = g.envoysOf(me, 'amb'), S = g.envoysOf(me, 'spy');
    const go = (x) => (x.at && x.at !== me ? `<button class="mini" data-act="diploWith" data-p="${x.at}">${esc(POLITIES[x.at].short)} ›</button>` : '');
    const opt = (x) => { const L = Object.keys(g.polities).filter((q) => q !== me && this.knowsPolity(q) && g.canPost(x, q).ok && !(x.kind === 'amb' && g.ambassador(me, q))); return `<div class="btns">${x.kind === 'spy' && x.at !== me && !x.job ? `<button data-act="envPost" data-id="${x.id}" data-q="${me}">Contre-espionnage chez vous</button>` : ''}${!x.at ? L.slice(0, 8).map((q) => `<button data-act="envPost" data-id="${x.id}" data-q="${q}">→ ${esc(POLITIES[q].short)}</button>`).join('') : ''}<button class="danger" data-act="envFire" data-id="${x.id}">Congédier</button></div>`; };
    let b = '<h4>Vos ambassadeurs</h4>' + (A.map((x) => this.envCard(x, go(x) || '<span class="tag">À la cour</span>', opt(x))).join('') || '<p class="muted small">Aucun. Une ambassade sans ambassadeur fonctionne, mais sans bonus.</p>');
    b += `<h4>Vos espions <small class="muted">${S.length} / ${SPY_MAX}</small></h4>` + (S.map((x) => this.envCard(x, x.at === me ? '<span class="tag">Veille chez vous</span>' : go(x) || '<span class="tag">Disponible</span>', opt(x))).join('') || '<p class="muted small">Aucun.</p>');
    b += '<p class="muted small">Un espion s’installe dans un pays voisin ou relié par une ambassade, et y reste même en guerre. Démasqué, il est perdu : relation −15, réputation −3 et un motif de guerre pour la victime. Chez vous, il gêne les espions étrangers.</p>';
    for (const [k, n] of [['amb', 'Ambassadeurs à engager'], ['spy', 'Espions à engager']]) b += `<h4>${n}</h4>` + g.envOffers(me, k).map((x) => this.envCard(x, `<button class="mini" data-act="envHire" data-id="${x.id}">${g.hireEnvCost(x)} or<br>${n1(g.envPay(x))}/mois</button>`)).join('');
    return b + '<p class="muted small">Les candidats changent chaque année.</p>';
  }

  // ---------- vue : royaume ----------
  vRoyaume() {
    const g = this.g; const me = g.player; const p = this.me();
    const tabs = [['lieux', 'Lieux'], ['libres', 'Libres'], ['chantiers', 'Chantiers'], ['forces', 'Forces'], ['gens', 'Généraux'], ['agents', 'Ambassadeurs et espions'], ['palais', 'Palais'], ['regions', 'Régions'], ['commerce', 'Commerce'], ['tresor', 'Trésor'], ['eco', 'Économie']];
    const sub = `<div class="tabs">${tabs.map(([k, n]) => `<button data-act="tab" data-t="${k}" class="${this.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const body = { lieux: () => this.tLieux(), libres: () => this.tLibres(), chantiers: () => this.tChantiers(), forces: () => this.tForces(), gens: () => this.tGens(), agents: () => this.tAgents(), palais: () => this.tPalais(), regions: () => this.tRegions(), commerce: () => this.tCommerce(), tresor: () => this.tTresor(), eco: () => this.tEco() }[this.tab]();
    return { title: `${esc(POLITIES[me].name)}`, sub, body };
  }
  tLieux() {
    const g = this.g; let list = g.sites.filter((s) => s.owner === g.player && s.kind !== 'pont');
    const f = this.filter;
    if (f === 'villes') list = list.filter((s) => s.kind === 'ville'); else if (f === 'ruraux') list = list.filter((s) => s.kind !== 'ville');
    else if (f === 'alerte') list = list.filter((s) => s.content < 40 || s.foodNet < 0 || s.siege);
    else if (f === 'libre') list = list.filter((s) => g.freeSlots(s) > 0);
    const sorts = { tier: (a, b) => a.tier - b.tier || a.name.localeCompare(b.name), pop: (a, b) => b.pop - a.pop, content: (a, b) => a.content - b.content, tech: (a, b) => b.tech - a.tech };
    list.sort(sorts[this.sortBy]);
    const opt = (o, cur) => Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${v}</option>`).join('');
    let b = `<div class="bar"><select data-chg="filter">${opt({ all: 'Tous', villes: 'Villes', ruraux: 'Ruraux', alerte: 'À surveiller', libre: 'Emplacement libre' }, f)}</select>
      <select data-chg="sort">${opt({ tier: 'Importance', pop: 'Population', content: 'Contentement', tech: 'Technologie' }, this.sortBy)}</select>
      <button class="mini" data-act="selAll">Tout</button><button class="mini" data-act="multiOff">Aucun</button></div>
      <div class="muted small">${list.length} lieux · cochez puis utilisez la barre d’actions groupées en bas.</div>`;
    b += list.slice(0, 250).map((s) => `<div class="row site"><label><input type="checkbox" data-act="pick" data-i="${s.index}" ${this.multi.has(s.index) ? 'checked' : ''}></label>
      <span class="grow" data-act="goSite" data-i="${s.index}"><b>${esc(s.name)}</b><small>${n0(s.pop)} h · cont. ${Math.round(s.content)} · tech ${s.tech} · ${g.freeSlots(s)} libre${s.res ? ' · ' + RESOURCES[s.res].name : ''}</small></span>
      <span class="${s.foodNet < 0 ? 'neg' : 'pos'}">${sgn(s.foodNet)}</span></div>`).join('');
    return b;
  }
  /** Regroupe les améliorations possibles par catégorie et niveau actuel. */
  tChantiers() {
    const g = this.g; const me = g.player; let b = '';
    const groups = [];
    for (const cat of [...CAT_ORDER, 'wall']) {
      for (let lv = 0; lv < (cat === 'wall' ? 3 : 5); lv++) {
        const items = [];
        for (const s of g.sites) {
          if (s.owner !== me || s.kind === 'pont' && cat !== 'def') continue;
          const cur = cat === 'wall' ? s.wall : s.lv[cat];
          if (cur !== lv || (lv === 0 && cat === 'wall')) continue;
          const c = g.canBuild(s.index, cat, lv + 1, me);
          if (c.ok) items.push({ s, c });
        }
        if (items.length) groups.push({ cat, lv, items });
      }
    }
    if (!groups.length) b += '<p class="muted">Aucune amélioration possible pour le moment.</p>';
    for (const gr of groups) {
      const key = `${gr.cat}${gr.lv}`;
      const n = cl(this.chSlider[key] ?? gr.items.length, 1, gr.items.length);
      const sorted = [...gr.items].sort((a, c) => a.s.tier - c.s.tier);
      const total = sorted.slice(0, n).reduce((a, x) => a + x.c.cost, 0);
      const label = gr.cat === 'wall' ? `Enceintes niveau ${gr.lv}` : gr.cat === 'res' ? `Exploitations niveau ${gr.lv}` : lv0(gr.lv, CATS[gr.cat].name);
      b += `<div class="chant"><div class="ch-h"><span>${catIcon(gr.cat, POLITIES[me].culture)} <b>${label}</b> : ${gr.items.length} lieux</span><button class="mini" data-act="upAll" data-k="${key}">Tout améliorer</button></div>
        <div class="ch-s"><input type="range" min="1" max="${gr.items.length}" value="${n}" data-inp="chs" data-k="${key}"><span>${n} lieux · ${n0(total)} or</span></div></div>`;
    }
    const ongoing = [];
    for (const s of g.sites) if (s.owner === me) for (const q of s.queue) if (q.kind === 'build') ongoing.push({ s, q });
    b += `<h4>Chantiers en cours (${ongoing.length})</h4>` + (ongoing.map(({ s, q }) => `<div class="row link" data-act="goSite" data-i="${s.index}"><span>${esc(s.name)} · ${q.cat === 'wall' ? 'Enceinte' : esc(g.slotLabel(s, q.cat))} → niv. ${q.lv}</span><span>${q.left} m</span></div>`).join('') || '<p class="muted">Aucun.</p>');
    return b;
  }
  tForces() {
    const g = this.g; const fs = [...g.forces.values()].filter((f) => f.owner === g.player);
    return fs.map((f) => this.forceRow(f)).join('') || '<p class="muted">Aucune force en campagne.</p>';
  }
  forceRow(f) {
    const g = this.g; const gen = g.generalOf(f);
    const st = f.mode === 'siege' ? 'Siège' : f.route.length || f.edge ? `En marche (${f.route.length + (f.edge ? 1 : 0)} étapes)` : 'En place';
    return `<div class="row link force" data-act="openForce" data-f="${f.id}"><span class="fi">${g.isFleet(f) ? spriteImg('ship', POLITIES[f.owner].culture, POLITIES[f.owner].css) : spriteImg(this.g.forceUnits(f).length ? (this.mainClassOf(f)) : 'inf', POLITIES[f.owner].culture, POLITIES[f.owner].css)}</span><span class="grow"><b>${esc(f.name)}</b> · ${n0(g.forceMen(f))} h<small>${esc(gen ? gen.name : 'sans général')} · ${esc(g.forceSite(f).name)} · ${st}</small></span><span class="meters"><i style="--v:${f.morale}%" title="moral"></i><i class="p" style="--v:${f.provisions * 33}%" title="vivres"></i></span></div>`;
  }
  pf(kind, x, big) {
    const u = portraitUrl(kind, x), c = x.k && POLITIES[x.k] ? POLITIES[x.k].css : '#888';
    return u ? `<img class="pf${big ? ' big' : ''}" style="--c:${c}" src="${u}" alt="">` : `<span class="pf${big ? ' big' : ''} none" style="--c:${c}">${kind === 'g' ? '⚔' : kind === 'spy' ? '☾' : '✒'}</span>`;
  }
  vPerson() {
    const g = this.g; const me = g.player; const kind = this.pKind; const x = (kind === 'v' ? g.gov : g.gen).get(this.pId);
    if (!x) return { title: 'Introuvable', body: '<p class="muted">Cette personne n’existe plus.</p>' };
    const pol = x.k && POLITIES[x.k];
    const mine = x.owner === me, free = x.status === 'free';
    const stat = (k, n) => `<span>${n} <b>${x[k]}</b>${kind === 'g' && mine && x.points ? `<button class="mini" data-act="spend" data-g="${x.id}" data-k="${k}">+</button>` : ''}</span>`;
    const attrs = kind === 'g' ? [['tact', 'Tactique'], ['siege', 'Siège'], ['march', 'Marche'], ['cha', 'Charisme']] : [['admin', 'Administration'], ['build', 'Construction'], ['order', 'Ordre public']];
    let where = free ? 'Disponible' : (mine ? 'À votre service' : `Au service de ${esc(g.polityName(x.owner))}`);
    if (kind === 'g' && x.force && g.forces.get(x.force)) where += ` · <a data-act="openForce" data-f="${x.force}" class="lnk">${esc(g.forces.get(x.force).name)} ›</a>`;
    if (kind === 'v' && x.region != null && g.regions[x.region]) where += ` · ${esc(g.regions[x.region].name)}`;
    const conf = kind === 'g' ? (() => { const c = g.confidence({ general: x.id }); return c > 1.2 ? 'audacieux' : c < 0.85 ? 'prudent' : 'posé'; })() : '';
    let b = `<button class="mini" data-act="backGens">‹ Généraux</button><div class="person" style="margin-top:8px">${this.pf(kind, x, true)}<div class="pinfo">
      <div class="muted small">${kind === 'v' ? 'Gouverneur' : (x.female ? 'Générale' : 'Général')}${x.fictional ? '' : ' historique'} · niveau ${x.lvl}${x.points ? ` · <b class="pos">+${x.points} pts</b>` : ''}</div>
      <div>${pol ? `<span class="dotp" style="background:${pol.css}"></span>${esc(pol.name)}` : ''}</div>
      <div class="small">${esc(x.trait || '')}${conf ? ' · ' + conf : ''}${x.dates ? ' · ' + esc(x.dates) : ''}</div>
      <div class="small muted">${where}</div></div></div>
      <div class="attrs big">${attrs.map(([k, n]) => stat(k, n)).join('')}</div>`;
    if (x.wounds) b += `<p class="small neg">Blessé (${x.wounds})</p>`;
    if (free) b += `<div class="row"><span class="grow small muted">Coût d’engagement</span><button class="mini" data-act="${kind === 'v' ? 'hireV' : 'hireG'}" data-g="${x.id}">${g.hireCost(x, me)} or</button></div>`;
    return { title: esc(x.name), body: b, sub: '' };
  }
  tGens() {
    const g = this.g; const me = g.player; let b = '<h4>Vos généraux</h4>';
    for (const x of g.generalsOf(me)) {
      b += `<div class="card"><div class="row link" data-act="openPerson" data-k="g" data-g="${x.id}">${this.pf('g', x)}<b class="grow">${esc(x.name)}</b><span>niv. ${x.lvl}${x.points ? ` · <b class="pos">+${x.points} pts</b>` : ''}</span></div>
        <div class="attrs">${['tact:Tactique', 'siege:Siège', 'march:Marche', 'cha:Charisme'].map((t) => { const [k, n] = t.split(':'); return `<span>${n} <b>${x[k]}</b>${x.points ? `<button class="mini" data-act="spend" data-g="${x.id}" data-k="${k}">+</button>` : ''}</span>`; }).join('')}</div>
        <small class="muted">${esc(x.trait)} · ${(() => { const c = g.confidence({ general: x.id }); return c > 1.2 ? 'audacieux' : c < 0.85 ? 'prudent' : 'posé'; })()} ${x.dates ? '· ' + esc(x.dates) : ''} · ${x.force ? esc(g.forces.get(x.force)?.name || '') : 'sans affectation'}</small></div>`;
    }
    b += '<h4>Vos gouverneurs</h4>';
    const mv = g.governorsOf(me);
    for (const x of mv) b += `<div class="row link" data-act="openPerson" data-k="v" data-g="${x.id}">${this.pf('v', x)}<span class="grow"><b>${esc(x.name)}</b> <small>niv. ${x.lvl} · A${x.admin} B${x.build} O${x.order}${x.region != null && g.regions[x.region] ? ' · ' + esc(g.regions[x.region].name) : ''}</small></span><span>›</span></div>`;
    if (!mv.length) b += '<p class="muted small">Aucun gouverneur engagé.</p>';
    b += '<h4>Mercenaires disponibles</h4>';
    const free = [...g.gen.values()].filter((x) => x.status === 'free').sort((a, c) => (a.k === me ? -1 : 0) - (c.k === me ? -1 : 0) || c.lvl - a.lvl).slice(0, 40);
    for (const x of free) b += `<div class="row link" data-act="openPerson" data-k="g" data-g="${x.id}">${this.pf('g', x)}<span class="grow"><b>${esc(x.name)}</b> <small>${esc(g.polityName(x.k))} · niv. ${x.lvl} · T${x.tact} S${x.siege} M${x.march} C${x.cha}</small></span><button class="mini" data-act="hireG" data-g="${x.id}">${g.hireCost(x, me)} or</button></div>`;
    b += '<h4>Gouverneurs disponibles</h4>';
    const fv = [...g.gov.values()].filter((x) => x.status === 'free').sort((a, c) => (a.k === me ? -1 : 0) - (c.k === me ? -1 : 0) || c.lvl - a.lvl).slice(0, 40);
    for (const x of fv) b += `<div class="row link" data-act="openPerson" data-k="v" data-g="${x.id}">${this.pf('v', x)}<span class="grow"><b>${esc(x.name)}</b> <small>${esc(g.polityName(x.k))} · A${x.admin} B${x.build} O${x.order}</small></span><button class="mini" data-act="hireV" data-g="${x.id}">${g.hireCost(x, me)} or</button></div>`;
    return b;
  }
  tRegions() {
    const g = this.g; const me = g.player; let b = '<p class="muted small">Un gouverneur gère une région : il reçoit un % des revenus de la région et construit selon sa priorité. 0 % = gestion manuelle.</p>';
    const regions = [...new Set(g.sites.filter((s) => s.owner === me).map((s) => s.region))];
    const govs = g.governorsOf(me);
    for (const rg of regions) {
      const cfg = g.regionCfg(me, rg); const R = g.regions[rg];
      const n = g.sites.filter((s) => s.owner === me && s.region === rg).length;
      b += `<div class="card"><div class="row"><b>${esc(R.name)}</b><small>${n} lieux</small></div>
        <div class="row"><select data-chg="gov" data-r="${rg}"><option value="">— aucun gouverneur —</option>${govs.map((v) => `<option value="${v.id}" ${cfg.gov === v.id ? 'selected' : ''} ${v.region != null && v.region !== rg ? 'disabled' : ''}>${esc(v.name)} (A${v.admin} B${v.build})</option>`).join('')}</select>
        <select data-chg="prio" data-r="${rg}">${Object.entries(PRIO).map(([k, v]) => `<option value="${k}" ${cfg.prio === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="ch-s"><input type="range" min="0" max="100" step="10" value="${cfg.pct}" data-inp="gpct" data-r="${rg}" ${cfg.gov ? '' : 'disabled'}><span>${cfg.pct} % · réserve ${n0(cfg.carry)}</span></div>${(() => { const F = g.sites.filter((s) => s.owner === me && s.region === rg && s.kind !== 'pont' && s.culture !== POLITIES[me].culture); if (!F.length) return ''; const e = F.reduce((a, s) => a + s.pop / 100 * 0.9 + 3 * s.lv.res + 2 * s.lv.port, 0); return `<div class="row"><small class="fx">${cfg.ransom ? 'Rançonnée' : 'Rançonner'} : +${n0(e)} or / mois, contentement −18, la population fuit</small><button class="mini ${cfg.ransom ? 'bad' : ''}" data-act="ransom" data-r="${rg}">${cfg.ransom ? 'Arrêter' : 'Rançonner'}</button></div>`; })()}</div>`;
    }
    return b;
  }
  /** Palais de la capitale, culture de la cour, drapeau. */
  tPalais() {
    const g = this.g, me = g.player, p = this.me(), c = g.capitalOf(me); if (c == null) return '<p class="muted">Vous n’avez pas de capitale.</p>';
    const cap = g.sites[c], L = p.palace || {}, cult = g.cultOf(me), lvl = (n) => '●'.repeat(n) + '○'.repeat(3 - n);
    let b = `<div class="row link" data-act="goCap" data-i="${c}"><span>${ICON.crown} <b>${esc(cap.name)}</b><br><small class="muted">${p.move ? `la cour part pour ${esc(g.sites[p.move.to].name)}, encore ${p.move.left} mois ; palais fermé` : 'Pour déplacer la capitale, ouvrez la ville choisie'}</small></span><span>›</span></div>`;
    b += `<h4>Palais <small class="muted">${Object.keys(L).length} / ${g.palaceSlots(me)} bâtiments</small></h4>`;
    if (p.palaceQ) b += `<div class="row"><small class="fx">Chantier : ${esc(PALACE[p.palaceQ.k].name)}, encore ${p.palaceQ.left} mois</small></div>`;
    b += g.palaceChoices(me).sort((x, y) => (L[y] || 0) - (L[x] || 0)).map((k) => { const D = PALACE[k], n = L[k] || 0, q = g.canPalace(k); return `<div class="row"><span><b>${esc(D.name)}</b> <small>${lvl(n)}${D.cult ? ' · ' + D.cult.map((x) => esc(CULTURES[x].short)).join(', ') : ''}</small><br>${n ? `<small class="fx">${esc(D.text(n))}</small>` : ''}${n < 3 ? `${n ? '<br>' : ''}<small class="fx nx">${n ? 'puis ' : ''}${esc(D.text(n + 1))}</small>` : ''}</span><span>${q.ok ? `<button class="mini" data-act="palace" data-k="${k}">${n ? 'Améliorer' : 'Bâtir'} · ${n0(q.cost)} or · ${q.months} mois</button>` : `<small class="why">${esc(q.reason)}</small>`}${n && p.palaceQ?.k !== k ? `<button class="mini bad" data-act="raze" data-k="${k}">Raser</button>` : ''}</span></div>`; }).join('');
    b += '<p class="muted small">Si la capitale tombe, chaque bâtiment perd un niveau. Un grand monument dans la capitale ouvre une cinquième place.</p>';
    const a = g.canAdopt(me), sh = g.cultureShare(me);
    b += `<h4>Culture de la cour : ${esc(CULTURES[cult].name)}</h4><p class="muted small">Votre population : ${Object.entries(sh).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `${esc(CULTURES[k].name)} ${Math.round(v * 100)} %`).join(' · ')}</p>`;
    b += p.acc ? `<div class="row"><small class="fx">La cour adopte la culture ${esc(CULTURES[p.acc.cult].name.toLowerCase())} : encore ${p.acc.left} mois.</small></div>` : `<div class="row"><small class="fx">Adopter la culture de la capitale${a.ok ? ` (${esc(CULTURES[a.cult].name.toLowerCase())})` : ''} : ces habitants vous acceptent comme un des leurs, mais ceux de votre ancienne culture vous verront comme un étranger.${POLITIES[me].culture === 'eu' ? ' La métropole cessera de vous soutenir.' : ''}</small>${a.ok ? `<button class="mini" data-act="adopt">Adopter · ${n0(a.cost)} or · 24 mois</button>` : `<small class="why">${esc(a.reason)}</small>`}</div>`;
    const cur = p.flag || POLITIES[me].flag || 'solid:#1f6b3a|star:#ffffff', D = this.flagDraft || (this.flagDraft = cur), [f1, f2] = D.split('|'), [pat, cs] = f1.split(':'), cols = cs.split(','), ch = f2 ? f2.split(':') : ['', '#ffffff'];
    b += `<h4>Drapeau</h4><div class="btns">${[null, ...g.flagIdeas(me)].map((s) => `<button data-act="flagPick" data-s="${s || ''}"><img class="flag" src="${s ? specURL(s) : flagURL(me, POLITIES[me].css)}"></button>`).join('')}</div>`;
    b += `<div class="row"><img src="${specURL(D)}" style="width:108px;height:72px"><button class="mini" data-act="flagSet">Hisser ce drapeau</button></div>`;
    b += `<small class="muted">Motif</small><div class="btns">${FLAG_PATS.map(([k, n]) => `<button class="${k === pat ? 'on' : ''}" data-act="flagPart" data-w="pat" data-v="${k}">${n}</button>`).join('')}</div><small class="muted">Emblème</small><div class="btns">${FLAG_EMB.map(([k, n]) => `<button class="${k === ch[0] ? 'on' : ''}" data-act="flagPart" data-w="emb" data-v="${k}">${n}</button>`).join('')}</div>`;
    b += [0, 1, 2, 'e'].filter((i) => i === 'e' ? ch[0] : i < (FLAG_N[pat] || 1)).map((i) => `<div class="row"><small class="muted">${i === 'e' ? 'Emblème' : 'Couleur ' + (i + 1)}</small><span>${FLAG_COLS.map((x) => `<button class="mini" data-act="flagPart" data-w="${i}" data-v="${x}" aria-label="couleur" style="background:${x};min-width:24px;min-height:28px;margin:1px;border:2px solid ${(i === 'e' ? ch[1].split(',')[0] : cols[i]) === x ? '#f4c542' : 'transparent'}"></button>`).join('')}</span></div>`).join('');
    return b + (p.flag ? '<div class="btns"><button data-act="flagReset">Reprendre le drapeau d’origine</button></div>' : '');
  }
  /** Routes marchandes : en cours, puis à ouvrir. Une idée est gardée le temps du mois. */
  tradeIdeasNow() { const g = this.g, k = `${g.t}|${g.routesOf(g.player).length}|${(g._pv || 0)}|${g._ov}`; if (!this._ti || this._ti.k !== k) this._ti = { k, L: g.tradeIdeas(g.player, 6, 10) }; return this._ti.L; }
  routeRow(x, right, sub) { const g = this.g, S = g.sites, B = S[x.b], me = g.player; return `<div class="row"><span class="grow">${resImg(x.res)}<b>${RESOURCES[x.res].name}</b> <small>${esc(S[x.a].name)} → ${esc(B.name)}${B.owner && B.owner !== me ? ` (${esc(POLITIES[B.owner].short)})` : ''}</small><br><small class="fx">${x.sea ? 'par mer' : 'par caravane'}, ${n0(x.km)} km · ${sub}</small></span>${right}</div>`; }
  tradeHtml() {
    const g = this.g, me = g.player, P = this.me(), L = g.routesOf(me), max = g.tradeMax(me), K = g.tradeMarket();
    let b = `<div class="stats"><div><i>Vos routes</i><b class="pos">${sgn(P.tradeR || 0)}</b></div><div><i>Péages reçus</i><b class="pos">${sgn(P.tollIn || 0)}</b></div><div><i>Routes</i><b>${L.length} / ${max}</b></div></div>`;
    b += '<h4>Vos routes</h4>' + (L.map((r, k) => { const x = g.tradeRun(me, r, K), pay = x.pay.reduce((a, y) => a + y[1], 0), who = [...new Set(x.pay.map((y) => POLITIES[y[0]].short))].slice(0, 3).join(', '); return this.routeRow(r, `<button class="mini bad" data-act="closeRoute" data-k="${k}">Fermer</button>`, x.stop ? `<span class="neg">${esc(x.stop)}</span>` : `<b class="pos">+${n0(x.v)} or</b> par mois${pay >= 0.5 ? `, après ${n0(pay)} de péages (${esc(who)})` : ''}`); }).join('') || '<p class="muted small">Aucune route ouverte.</p>');
    b += '<h4>À ouvrir</h4>' + (L.length >= max ? '<p class="muted small">Tous vos marchands sont occupés. De grandes villes et de meilleurs ports permettent plus de routes (14 au plus).</p>' : this.tradeIdeasNow().map((x, k) => this.routeRow(x, `<button class="mini ${P.gold < x.cost ? 'dis' : ''}" data-act="openRoute" data-k="${k}">Ouvrir · ${x.cost} or</button>`, `<b class="pos">+${n0(x.v)} or</b> par mois`)).join('') || '<p class="muted small">Aucun débouché : exploitez des ressources et ouvrez des ambassades chez les pays qui ont de grandes villes.</p>');
    b += `<div class="row"><small class="fx">Laisser vos marchands ouvrir les routes eux-mêmes</small><button class="mini" data-act="autoTrade">${P.autoTrade ? 'Reprendre la main' : 'Déléguer'}</button></div>`;
    b += `<h4>Vos péages</h4><div class="seg">${TOLLS.map(([n, r], i) => `<button data-act="toll" data-v="${i}" class="${(P.toll ?? 1) === i ? 'on' : ''}">${n} · ${Math.round(r * 100)} %</button>`).join('')}</div><p class="muted small">Prélevés sur les marchands étrangers qui traversent vos terres ou vos détroits. Trop lourds, ils passent ailleurs.</p>`;
    const T = [...(g.traffic || [])].filter(([i]) => g.sites[i].owner === me && g.sites[i].kind === 'ville').sort((x, y) => y[1] - x[1]).slice(0, 5);
    if (T.length) b += '<h4>Vos carrefours</h4>' + T.map(([i, v]) => `<div class="row link" data-act="goSite" data-i="${i}"><small>${esc(g.sites[i].name)}</small><small class="muted">${n0(v)} or de marchandises par mois</small></div>`).join('');
    return b + '<p class="muted small">Un produit rare, vendu loin, dans une grande ville, rapporte plus ; le vendre partout fait baisser son prix. Les navires à quai au port de départ protègent des corsaires. La neige ferme certains cols en hiver.</p>';
  }
  /** Détroits et expédition de prestige. */
  seaHtml() {
    const g = this.g, me = g.player, P = this.me(), ex = g.canExped(me);
    let b = '<h4>Détroits</h4>';
    b += g.straitList().map((s) => { const h = (g.straitHold || {})[s.index]; return `<div class="row"><small>${esc(s.name)}</small><small class="${h === me ? 'pos' : 'muted'}">${h ? esc(g.polityName(h)) : 'libre'}</small></div>`; }).join('');
    b += '<p class="muted small">Le maître d’un détroit touche 15 or par mois et le péage des navires marchands étrangers. Il faut y tenir le port le plus fort (niveau 2 au moins).</p>';
    b += `<h4>Expédition de prestige</h4><div class="row"><small class="fx">${P.exped ? `La flotte rentre dans ${EXPED_MONTHS - (g.t - P.exped.t)} mois.` : 'Visite 8 royaumes côtiers : relations +18, réputation +8, présents et parfois de nouveaux tributaires.'}</small>${P.exped ? '' : ex.ok ? `<button class="mini" data-act="exped">Envoyer · ${n0(EXPED_COST)} or</button>` : `<small class="why">${esc(ex.reason)}</small>`}</div>`;
    return b;
  }
  tCommerce() {
    const g = this.g; const me = g.player; g.refreshNat();
    const cp = g.cartazPorts(me), P = this.me();
    let b = this.tradeHtml() + `<h4>Péage maritime (cartaz)</h4><div class="row"><small class="fx">${cp.length ? `${cp.length} place${cp.length > 1 ? 's' : ''} navale${cp.length > 1 ? 's' : ''} : ${cp.map((s) => esc(s.name)).join(', ')} · +${n0(P.cartazIn || 0)} or par mois` : 'Il faut un port de niveau 3, une défense de niveau 2 et un navire sur place.'}</small><button class="mini ${P.cartaz ? 'bad' : ''}" data-act="cartaz">${P.cartaz ? 'Lever le péage' : 'Imposer'}</button></div><p class="muted small">Les ports étrangers proches vous paient ; un navire en surveille quatre. Vos voisins vous en voudront et auront un motif de guerre.${P.cartazOut ? ` Vous payez vous-même ${n0(P.cartazOut)} or.` : ''}</p>`;
    b += this.seaHtml();
    b += '<h4>Avantages nationaux</h4>';
    const have = [...(g.nat[me]?._have || [])];
    b += have.map((r) => `<div class="row"><span>${resImg(r)}<b>${RESOURCES[r].name}</b></span><small>${esc(RESOURCES[r].text)}</small></div>`).join('') || '<p class="muted">Aucun : exploitez des ressources.</p>';
    return b;
  }
  tEco() {
    const g = this.g; const pid = g.player; const R = g.ecoReport(pid); const G = R.gold; const F = R.food; const P = R.pop;
    const row = (l, v, cls = '', sub = '') => `<div class="row"><span>${l}${sub ? ` <small class="muted">${sub}</small>` : ''}</span><b class="${cls}">${v}</b></div>`;
    const plus = (v) => '+' + n0(v), minus = (v) => '−' + n0(v);
    const CN = { inf: 'Infanterie', cav: 'Cavalerie', art: 'Artillerie', spe: 'Spécialistes', ship: 'Navires' };
    const inc = [['Impôts des villes', G.taxCity, 'population × taux d’impôt × contentement'], ['Impôts des campagnes', G.taxRural, 'lieux sans bâtiment urbain'], ['Ports', G.port, 'droits de quai'], ['Ressources locales', G.resGold, 'exploitations à ressource de valeur'], ['Revenu de base des exploitations', G.resBase, 'niveau × (1 + 5 % par niveau de techno)'], ['Comptoirs', G.comptoir, ''], ['Rançons', G.ransom, 'régions rançonnées'], ['Péages des marchands', G.toll, 'marchandises étrangères de passage'], ['Tributs et péages maritimes', G.dipIn, 'chauth, diwani, cartaz, détroits, régiments loués'], ['Dons et petit commerce', G.grant, 'petits royaumes (8 lieux ou moins)'], ['Routes marchandes', G.trade, 'vos produits vendus au loin'], ['Tributs reçus', G.tribIn, 'vos vassaux'], ['Autres', G.other, 'écarts et arrondis']].filter((x) => Math.abs(x[1]) >= 0.5);
    const out = [['Défenses, enceintes, ports, ponts', G.up, 'les grandes places coûtent très cher'], ['Cultes', G.relCost, '2 par niveau'], ['Administration', G.admin, 'croît avec le nombre de lieux'], ['Armées', G.units, `${n0(R.men)} hommes`], ['Généraux et gouverneurs', G.gens, `${G.ng} personnes`], ['Tributs et péages versés', G.dipOut, 'chauth, diwani, cartaz, régiments engagés'], ['Ambassades, ambassadeurs, espions', G.emb, `${g.embList(pid).length} ambassades`], ['Contribution à la métropole', G.metro, ''], ['Cour et noblesse', G.court, g.polities[pid].courtP ? COURTS[g.polities[pid].courtP].name : 'suit vos revenus'], ['Tribut versé', G.tribOut, 'à votre suzerain']].filter((x) => x[1] >= 0.5);
    const totIn = inc.reduce((a, x) => a + x[1], 0), totOut = out.reduce((a, x) => a + x[1], 0);
    const sec = (title, inner, open = false) => `<details class="eco" ${open ? 'open' : ''}><summary><b>${title}</b></summary>${inner}</details>`;
    let b = `<div class="stats"><div><i>Or / mois</i><b class="${G.net >= 0 ? 'pos' : 'neg'}">${sgn(G.net)}</b></div><div><i>Vivres / mois</i><b class="${F.net >= 0 ? 'pos' : 'neg'}">${sgn(F.net)}</b></div><div><i>Population</i><b>${n0(P.total)}</b></div><div><i>Techno. royaume</i><b>${R.natTech}</b></div></div>`;
    b += sec('Or : revenus', inc.map(([l, v, s]) => row(l, plus(v), 'pos', s)).join('') + row('Total des revenus', plus(totIn), 'pos'), true);
    b += sec('Or : dépenses', out.map(([l, v, s]) => row(l, minus(v), 'neg', s)).join('') + row('Total des dépenses', minus(totOut), 'neg') + row('Solde mensuel', sgn(totIn - totOut), totIn - totOut >= 0 ? 'pos' : 'neg'), true);
    b += sec('Armées : coût par type', Object.entries(R.byCls).map(([c, x]) => row(CN[c] || c, minus(x.up), 'neg', `${x.n} unités · ${n0(x.men)} h${x.merc ? ` · ${x.merc} mercenaires` : ''}`)).join('') || '<p class="muted small">Aucune unité.</p>');
    b += sec('Lieux qui rapportent le plus', R.top.map((x) => row(`<a data-act="goSite" data-i="${x.i}">${esc(x.name)}</a>`, plus(x.g) + ' or', 'pos', x.food >= 0 ? `vivres ${plus(x.food)}` : `vivres ${minus(-x.food)}`)).join('') + '<p class="muted small">Les moins rentables :</p>' + R.worst.map((x) => row(`<a data-act="goSite" data-i="${x.i}">${esc(x.name)}</a>`, (x.g >= 0 ? plus(x.g) : minus(-x.g)) + ' or', x.g >= 0 ? '' : 'neg')).join(''));
    b += sec('Ressources', R.perRes.map((r) => row(r.name, r.food ? plus(r.farm) + ' vivres' : plus(r.gold) + ' or', 'pos', `${r.n} exploitation${r.n > 1 ? 's' : ''}`)).join('') || '<p class="muted small">Aucune exploitation.</p>');
    b += sec('Vivres', row('Cultures et élevages', plus(F.farm), 'pos') + row('Arrière-pays des villes', plus(F.base), 'pos', '0,85 par centaine d’habitants') + row('Consommation de la population', minus(F.need), 'neg', '0,77 par centaine') + (F.relFood >= 0.5 ? row('Cultes', minus(F.relFood), 'neg') : '') + row('Solde mensuel', sgn(F.net), F.net >= 0 ? 'pos' : 'neg') + row('Réserve nationale', `${n0(F.granary)} / ${n0(F.cap)}`, '', 'nourrit les armées hors de vos terres'), true);
    b += sec('Population', row('Évolution ce mois', sgn(P.delta), P.delta >= 0 ? 'pos' : 'neg') + row('Croissance', plus(P.grow), 'pos') + row('Pertes', minus(Math.abs(P.famine)), 'neg') + row('Lieux en famine', P.starving, P.starving ? 'neg' : '') + row('Lieux mécontents', P.unhappy, P.unhappy ? 'neg' : '', 'pas de croissance sous 40') + row('Lieux au plafond', P.capped) + '<p class="muted small">Une ville garde sa population d’elle-même. Elle recule seulement en cas de siège, de pillage, de levées de soldats ou de mécontentement.</p>', true);
    b += sec('Population par région', R.regions.map((r) => row(esc(g.regions[r.id] ? g.regions[r.id].name : 'Région ' + r.id), n0(r.pop), r.d >= 0 ? '' : 'neg', `${r.n} lieux · ${sgn(r.d)} h/mois · ${sgn(r.gold)} or`)).join(''));
    if (R.bad.length) b += sec('Lieux en recul', R.bad.map((x) => `<div class="row link" data-act="goSite" data-i="${x.i}"><span>${esc(x.name)} <small class="muted">${esc(x.why)}</small></span><b class="neg">${n0(x.pop)} (${sgn(x.d)})</b></div>`).join(''), true);
    b += sec('Technologie', `<p class="muted small">Le royaume est au niveau ${R.natTech}. Une terre conquise en profite à 2 niveaux près (places fortes, artillerie, enceintes) et rattrape son retard en quelques mois. Le niveau de chaque lieu sert à son revenu et à ses troupes.</p>`);
    return b;
  }
  /** Lien avec la métropole : contribution choisie, soutien reçu. */
  metroHtml() {
    const g = this.g, me = g.player, p = this.me(); if (POLITIES[me].culture !== 'eu') return '';
    const lv = g.metroLevel(me), S = g.metroSupport(me);
    return `<h4>La métropole <small class="muted">soutien actuel : ${METRO[S].name}</small></h4>`
      + METRO.map((m, i) => `<div class="row"><span><b>${m.name}</b><br><small class="fx">${m.text}</small></span>${i === lv ? `<span class="tag">${m.pct} % · ${n0(p.metroC || 0)} or</span>` : `<button class="mini" data-act="metro" data-v="${i}">${m.pct} % · ${n0(m.pct / 100 * Math.max(0, p.income))} or</button>`}</div>`).join('')
      + '<p class="muted small">Vous versez une part de vos revenus ; le soutien suit d’un cran tous les quatre mois.</p>';
  }
  /** Cour : elle grandit avec les revenus ; on choisit sa priorité. */
  courtHtml() {
    const g = this.g, me = g.player, p = this.me(), wait = p.courtT != null ? COURT_LOCK - (g.t - p.courtT) : 0, f = Math.round(100 * g.courtForce(me)), cost = g.courtCost(me);
    if (!f) return `<h4>La cour</h4><p class="muted small">Votre royaume est encore trop modeste. Une cour apparaît au-delà de ${COURT_FROM} or de revenus par mois, puis grandit peu à peu avec eux.</p>`;
    return `<h4>La cour <small class="muted">coûte ${n0(cost)} or / mois · éclat ${f} %</small></h4>`
      + Object.entries(COURTS).map(([k, c]) => { const on = (p.courtP || 'noblesse') === k; return `<div class="row"><span><b>${c.name}</b><br><small class="fx">${c.text}</small></span>${on ? '<span class="tag">En place</span>' : wait > 0 ? `<small class="why">dans ${wait} mois</small>` : `<button class="mini" data-act="court" data-k="${k}">Choisir</button>`}</div>`; }).join('')
      + '<p class="muted small">Les avantages affichés sont ceux d’une cour à 100 % d’éclat. Son coût suit vos revenus, jamais votre trésor. Une priorité s’installe pour 3 ans.</p>';
  }
  tTresor() {
    const g = this.g; const p = this.me();
    return `<div class="stats"><div><i>Trésor</i><b>${n0(p.gold)}</b></div><div><i>Revenus</i><b class="pos">${sgn(p.income)}</b></div><div><i>Commerce</i><b class="pos">${sgn(p.trade || 0)}</b></div><div><i>Entretien</i><b class="neg">−${n0(p.upkeep)}</b></div><div><i>dont administration</i><b>−${n0(p.admin || 0)}</b></div><div><i>Solde / mois</i><b class="${p.net >= 0 ? 'pos' : 'neg'}">${sgn(p.net)}</b></div></div>
      <h4>Impôts</h4><div class="seg">${['Légers', 'Normaux', 'Lourds'].map((n, i) => `<button data-act="tax" data-v="${i}" class="${p.tax === i ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="muted small">Impôts lourds : +25 % d’or mais contentement en baisse. Légers : −20 % d’or, contentement en hausse.</p>
      ${this.metroHtml()}
      ${this.courtHtml()}
      <p class="muted small">Réputation ${Math.round(p.rep)}/100 · Lassitude de guerre ${Math.round(p.weary)}</p>`;
  }

  // ---------- vue : armées ----------
  vArmees() {
    const g = this.g;
    return { title: 'Armées', sub: '', body: this.tForces() + '<p class="muted small">Touchez une force, puis « Déplacer » et un lieu sur la carte.</p>' };
  }
  vForce() {
    const g = this.g; const f = g.forces.get(this.selForce);
    if (!f) { this.view = 'armees'; return this.vArmees(); }
    const gen = g.generalOf(f); const site = g.forceSite(f); const fleet = g.isFleet(f);
    const free = g.generalsOf(g.player).filter((x) => !x.force || x.force === f.id);
    const others = [...g.forces.values()].filter((o) => o.id !== f.id && o.owner === f.owner && o.at === f.at && f.at != null);
    let b = `<div class="stats"><div><i>Effectif</i><b>${n0(g.forceMen(f))}</b></div><div><i>Moral</i><b class="${f.morale < 40 ? 'neg' : ''}">${f.morale}</b></div><div><i>Vivres</i><b class="${f.provisions < 1 ? 'neg' : ''}">${f.provisions.toFixed(1)} m</b></div><div><i>Vitesse</i><b>${Math.round(g.forceSpeed(f))} km</b></div><div><i>Puissance</i><b>${Math.round(g.forcePower(f))}</b></div><div><i>Lieu</i><b>${esc(site.name)}</b></div></div>`;
    if (f.route.length || f.edge) b += `<div class="muted">Destination : ${esc(g.sites[f.route[f.route.length - 1] ?? f.edge.to].name)}</div>`;
    b += `<div class="btns"><button class="primary" data-act="moveMode">Déplacer…</button><button data-act="stopForce">Arrêter</button>`;
    if (f.at != null && site.owner === f.owner) b += `<button data-act="garrison">Mettre en garnison</button>`;
    if (fleet && f.at != null && f.units.length > 1) b += `<button data-act="disembark">Débarquer les troupes</button>`;
    b += `<button data-act="centerForce">Voir sur la carte</button></div>`;
    b += `<div class="row"><span>Général</span><select data-chg="fgen">${`<option value="">— aucun —</option>` + free.map((x) => `<option value="${x.id}" ${gen && gen.id === x.id ? 'selected' : ''}>${esc(x.name)} (T${x.tact})</option>`).join('')}</select></div>`;
    b += `<div class="row"><span>En bataille</span><select data-chg="fstance">${Object.entries(STANCES).filter(([k]) => k !== 'auto').map(([k, v]) => `<option value="${k}" ${f.stance === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`;
    if (f.mode === 'siege' || (f.at != null && site.owner && g.atWar(f.owner, site.owner))) {
      b += `<div class="row"><span>Siège</span><select data-chg="fsiege">${[['auto', 'Automatique'], ['blockade', 'Blocus'], ['bombard', 'Bombarder'], ['assault', 'Assaut']].map(([k, v]) => `<option value="${k}" ${f.siegeMode === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`;
      b += `<div class="btns"><button data-act="negotiate">Négocier la reddition</button><label class="chk"><input type="checkbox" data-chg="fpill" ${f.pillage ? 'checked' : ''}> Piller à la prise</label></div>`;
    }
    b += `<h4>Unités</h4>` + g.forceUnits(f).map((u) => `<label class="row"><span><input type="checkbox" data-act="pickUnit" data-u="${u.id}" ${this.pickedUnits?.has(u.id) ? 'checked' : ''}> ${spriteImg(u.cls, u.cult || POLITIES[u.owner].culture, POLITIES[u.owner].css)} ${esc(g.unitName(u))} · ${n0(u.men)}${u.vet ? ' ★'.repeat(Math.min(3, u.vet)) : ''}</span></label>`).join('');
    if (f.at != null && !fleet) for (const o of [...g.forces.values()].filter((o) => o.owner === f.owner && o.at === f.at && g.isFleet(o))) b += `<div class="btns"><button data-act="embark" data-o="${o.id}">Embarquer sur ${esc(o.name)}</button></div>`;
    if (f.at != null) b += `<div class="btns"><button data-act="splitForce">Détacher la sélection</button>${others.map((o) => `<button data-act="merge" data-o="${o.id}">Fusionner avec ${esc(o.name)}</button>`).join('')}</div>`;
    return { title: esc(f.name), sub: `<button class="mini" data-act="back">‹ Armées</button>`, body: b };
  }

  // ---------- vue : diplomatie ----------
  vDiplo() {
    const g = this.g; const me = g.player;
    if (this.diploTarget) return this.vDiploOne();
    const dem = (g.demands || []).map((d, k) => `<div class="card"><b>${esc(g.polityName(d.from))} ${d.type === 'chauth' ? 'exige le chauth' : 'veut percevoir vos impôts'}</b><p class="muted small">${d.type === 'chauth' ? `Vous versez 15 % de vos revenus (${n0(0.15 * Math.max(0, this.me().income))} or par mois) et il ne vous attaque plus. Refuser lui donne un motif de guerre.` : `Il vous paie ${DIWANI_COST} or tout de suite, puis garde la moitié de l’or de la région ${esc(g.regions[d.opts.region].name)}.`}</p><div class="btns"><button data-act="answer" data-k="${k}" data-y="1">Accepter</button><button data-act="answer" data-k="${k}" data-y="">Refuser</button></div></div>`).join('');
    const known = Object.values(g.polities).filter((p) => p.alive && p.id !== me && this.knowsPolity(p.id));
    known.sort((a, c) => g.power(c.id) - g.power(a.id));
    const b = known.map((p) => {
      const pr = g.pair(me, p.id);
      const tags = [pr.war ? '<span class="tag red">Guerre</span>' : '', g.hasEmb(me, p.id) ? '<span class="tag">Ambassade</span>' : '', pr.alliance ? '<span class="tag">Alliance</span>' : '', pr.lord === me ? '<span class="tag">Protectorat</span>' : '', pr.lord === p.id ? '<span class="tag red">Suzerain</span>' : '', pr.coop ? '<span class="tag">Coopération</span>' : '', pr.passage ? '<span class="tag">Passage</span>' : '', ((n) => (n ? `<span class="tag">Commerce ×${n}</span>` : ''))(g.routesOf(me).filter((r) => g.sites[r.b].owner === p.id).length + g.routesOf(p.id).filter((r) => g.sites[r.b].owner === me).length), pr.truce > 0 ? '<span class="tag">Trêve</span>' : ''].join('');
      return `<div class="row link" data-act="diploWith" data-p="${p.id}"><img class="flag" src="${flagURL(p.id, POLITIES[p.id].css)}"><span class="grow"><b>${esc(POLITIES[p.id].short)}</b><small>${CULTURES[POLITIES[p.id].culture].name} · ${g.countOwned(p.id)} lieux · puissance ${n0(g.power(p.id))}</small>${tags}</span><span class="rel ${pr.rel < 0 ? 'neg' : 'pos'}">${Math.round(pr.rel)}</span></div>`;
    }).join('');
    const EL = g.embList(me), eb = `<p class="muted small">${EL.length} ambassade${EL.length > 1 ? 's' : ''} · ${(this.me().embC || 0).toFixed(1).replace('.', ',')} or par mois. Sans ambassade, on ne peut que faire la guerre ou demander la paix.</p>`;
    return { title: 'Diplomatie', sub: '', body: dem + eb + (b || '<p class="muted">Aucun royaume connu.</p>') };
  }
  knowsPolity(pid) { return this.g.sites.some((s) => s.owner === pid && this.g.isKnown(s.index)); }
  vDiploOne() {
    const g = this.g; const me = g.player; const t = this.diploTarget; const pr = g.pair(me, t);
    const act = (type, label, opts = '') => { const ev = g.evaluate(type, me, t, opts ? JSON.parse(opts.replace(/&quot;/g, '"')) : {}); return `<button data-act="propose" data-type="${type}" data-opts="${opts}" class="${ev.ok ? '' : 'dis'}" ${ev.ok ? '' : `data-why="${esc(ev.reason)}"`}>${label}</button>`; };
    let b = `<div class="stats"><div><i>Relation</i><b class="${pr.rel < 0 ? 'neg' : 'pos'}">${Math.round(pr.rel)}</b></div><div><i>Lieux</i><b>${g.countOwned(t)}</b></div><div><i>Puissance</i><b>${n0(g.power(t))}</b></div></div>`;
    b += this.embHtml(t) + this.agentsAt(t);
    for (const { enemy, c, p: wp } of g.pactCalls(me)) if (enemy === t || c.ally === t) { const l = g.pactLeft(me, enemy, wp, c), far = !g.pactReach(me, enemy, c); b += `<div class="card"><b>Devoir d’alliance</b><p class="small ${l <= 3 ? 'neg' : ''}">Aidez ${esc(g.polityName(c.ally))} contre ${esc(g.polityName(enemy))} ${l > 0 ? `d’ici ${l} mois` : 'tout de suite'}, sinon vous risquez l’exclusion : réputation −15.</p>${far ? `<button data-act="aid" data-p="${enemy}">Envoyer de l’or · ${n0(g.aidCost(me))}</button><p class="muted small">Ennemi hors de portée : l’or compte pour un an.</p>` : '<p class="muted small">Livrez bataille, assiégez ou prenez un lieu ennemi.</p>'}</div>`; }
    const st = [];
    if (pr.chauth) st.push([pr.chauth.by === me ? 'Vous paie le chauth (15 % de ses revenus)' : 'Vous lui payez le chauth (15 % de vos revenus)', 'chauth']);
    if (pr.secret) st.push([pr.secret.by === me ? 'Tribut secret versé (6 %) : si votre protecteur l’apprend, il se vengera' : 'Vous verse un tribut secret', 'secret']);
    for (const d of pr.diwani || []) st.push([`${d.by === me ? 'Vous percevez' : 'Il perçoit'} la moitié de l’or de la région ${g.regions[d.region].name}`, 'diwani', d.region]);
    if (pr.hire) st.push([pr.hire.from === me ? `Vous lui louez ${pr.hire.n} régiments (12 or chacun par mois)` : `Il vous loue ${pr.hire.n} régiments (12 or chacun par mois)`, 'hire']);
    if (st.length) b += `<h4>Tributs et contrats</h4>` + st.map(([x, k, r]) => `<div class="row"><small>${esc(x)}</small><button class="mini" data-act="endPact" data-k="${k}" data-r="${r ?? ''}">Mettre fin</button></div>`).join('');
    if (pr.war) {
      const gap = g.warGap(me, t); b += `<div class="card"><div class="row"><b>Score de guerre</b><span class="${gap >= 0 ? 'pos' : 'neg'}">${gap >= 0 ? '+' : ''}${gap}</span></div><small class="muted">Vous : ${(pr.sc && pr.sc[me]) || 0} · Eux : ${(pr.sc && pr.sc[t]) || 0} · depuis ${g.t - (pr.since ?? 0)} mois. L’ennemi accepte la paix s’il mène de 10 points ou s’il est épuisé.</small></div>`;
      b += `<div class="btns">${act('peace', 'Proposer la paix')}${act('chauth', 'Paix contre le chauth')}${this.me().gold > 100 ? act('peace', 'Paix + tribut 100', JSON.stringify({ tribute: 100 }).replace(/"/g, '&quot;')) : ''}</div>`;
    } else {
      if (g.hasEmb(me, t)) b += `<h4>Offrir de l’or</h4><div class="btns">${[250, 1000, 3000].map((n) => { const c = g.canGift(me, t, n); return `<button data-act="gift" data-n="${n}" class="${c.ok ? '' : 'dis'}" ${c.ok ? '' : `data-why="${esc(c.reason)}"`}>${n0(n)} or · +${Math.max(0, Math.round(g.giftGain(me, t, n)))}</button>`; }).join('')}</div><h4>Traités</h4>`;
      if (g.hasEmb(me, t)) b += `<div class="btns">${act('coop', 'Accord de coopération (technologie)')}${act('passage', 'Droit de passage')}${act('alliance', 'Alliance')}${act('marriage', 'Mariage dynastique · 100')}${act('protectorate', 'Exiger un protectorat')}${act('chauth', 'Exiger le chauth · 15 %')}${act('submit', 'Demander sa protection · 10 %')}${act('secret', 'Tribut secret · 6 %')}${act('lend', 'Lui louer 5 régiments')}${act('hireFrom', 'Engager 5 de ses régiments')}</div>`;
      if (POLITIES[me].culture === 'eu' && g.hasEmb(me, t)) { const rs = [...new Set(g.sites.filter((s) => s.owner === t).map((s) => s.region))].filter((r) => g.sites.some((s) => s.owner === me && s.region === r)); if (rs.length) b += `<h4>Percevoir ses impôts (diwani) · ${DIWANI_COST} or</h4><div class="btns">${rs.map((r) => act('diwani', esc(g.regions[r].name), JSON.stringify({ region: r }).replace(/"/g, '&quot;'))).join('')}</div>`; }
      { const R = [...g.routesOf(me).filter((r) => g.sites[r.b].owner === t).map((r) => ['→', r]), ...g.routesOf(t).filter((r) => g.sites[r.b].owner === me).map((r) => ['←', r])]; if (R.length) b += '<h4>Commerce entre vous</h4>' + R.map(([d, r]) => `<div class="row"><small>${d} ${RESOURCES[r.res].name} : ${esc(g.sites[r.a].name)} – ${esc(g.sites[r.b].name)}</small><small class="${r.stop ? 'neg' : 'pos'}">${r.stop ? esc(r.stop) : `${n0(r.v || 0)} or`}</small></div>`).join(''); }
      const why = g.canDeclare(me, t);
      b += `<h4>Guerre</h4><div class="btns"><button data-act="declare" class="danger ${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>Déclarer la guerre</button></div><div class="muted small">${g.warMotive(me, t) ? 'Motif : ' + esc(g.warMotive(me, t)) : 'Sans motif valable, votre réputation en souffrira.'}</div>`;
      const cancels = [];
      if (pr.coop) cancels.push(['coop', 'Rompre la coopération']); if (pr.passage) cancels.push(['passage', 'Retirer le passage']); if (pr.alliance) cancels.push(['alliance', 'Rompre l’alliance (réputation −7, −15 s’il est en guerre)']);
      if (cancels.length) b += `<h4>Accords</h4><div class="btns">${cancels.map(([k, n]) => `<button data-act="cancelTreaty" data-k="${k}">${n}</button>`).join('')}</div>`;
    }
    return { title: esc(POLITIES[t].name), sub: `<button class="mini" data-act="back">‹ Diplomatie</button>`, body: b };
  }

  /** Ambassade : état, coût, ouverture ou fermeture. */
  embHtml(t) {
    const g = this.g, me = g.player, pr = g.pair(me, t), f1 = (v) => v.toFixed(1).replace('.', ','); if (pr.war) return '';
    const mine = pr.emb && pr.emb[me], his = pr.emb && pr.emb[t], sub = his ? '<br>Il a une ambassade chez vous.' : '';
    if (mine) return `<div class="card"><div class="row"><span><b>Votre ambassade</b><br><small class="fx">Accès par ${mine.by} · ${f1(mine.up)} or par mois${sub}</small></span><button class="mini bad" data-act="closeEmb">Fermer</button></div>${mine.cut ? `<small class="neg">Accès coupé : elle fermera dans ${3 - mine.cut} mois.</small>` : ''}</div>`;
    if (pr.lord) return '<div class="card"><small class="fx">Le lien de protection tient lieu d’ambassade.</small></div>';
    const c = g.canEmb(me, t);
    return `<div class="card"><b>Pas d’ambassade chez eux</b><p class="muted small">Il en faut une pour offrir de l’or, commercer ou signer un traité.${sub}</p>${c.cost ? `<button data-act="openEmb" class="${c.ok ? '' : 'dis'}" ${c.ok ? '' : `data-why="${esc(c.reason)}"`}>Envoyer un émissaire · ${c.cost} or, puis ${f1(g.embUpkeep(me, t))} par mois (par ${c.by})</button>` : `<small class="why">${esc(c.reason)}</small>`}</div>`;
  }

  // ---------- vue : alertes ----------
  vAlertes() {
    const g = this.g;
    const b = g.alerts.map((a) => `<div class="row link alert p${a.prio}" data-act="alert" data-id="${a.id}"><span>${esc(a.text)}</span><span>›</span></div>`).join('') || '<p class="muted">Rien à signaler. Bon règne !</p>';
    return { title: 'À traiter', sub: '', body: b };
  }

  // ---------- actions ----------
  getUnitsPicked() { if (!this.pickedUnits) this.pickedUnits = new Set(); return this.pickedUnits; }
  withTurn(fn) { fn(); this.g.recompute(); this.g.emit(false); }

  get acts() {
    const g = this.g;
    return {
      view(d) { const v = d.view; if (this.view === v) return this.closeSheet(); this.g.selected = null; this.multiMode = false; this.open(v); },
      close() { this.closeSheet(); },
      tab(d) { this.tab = d.t; this.renderSheet(); this.renderer.requestDraw(); },
      endTurn() { this.doEndTurn(); },
      siteStep(d) { const list = this.siteOrder(); const i = list.findIndex((s) => s.index === g.selected); const n = list[(i + Number(d.d) + list.length) % list.length]; this.goSite(n.index); },
      goSite(d) { this.goSite(Number(d.i)); },
      build(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const i = d.i != null ? Number(d.i) : g.selected; if (!g.build(i, d.cat)) this.toast('Impossible (or insuffisant ?)'); },
      raze(d) { const s = g.sites[g.selected]; const what = d.cat === 'wall' ? 'l’enceinte' : g.slotLabel(s, d.cat); if (!window.confirm(`Raser ${what} à ${s.name} ? Aucun remboursement.`)) return; if (g.demolish(s.index, d.cat)) this.toast('Rasé : emplacement libéré'); },
      recruit(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); g.recruit(g.selected, d.cls); },
      cancelQ(d) { g.cancelQueue(g.selected, Number(d.k)); },
      monument() { if (!g.buildMonument(g.selected)) this.toast('Or insuffisant'); },
      claim(d) { if (!g.claim(Number(d.i))) this.toast('Revendication impossible'); },
      concession(d) { const r = g.concession(g.player, Number(d.i)); if (r) this.toast(r); else { this.toast('Concession obtenue'); this.renderSheet(); } },
      comptoir(d) { const r = g.buildComptoir(Number(d.i)); if (r) this.toast(r); },
      pickUnit(d, el) { const s = this.getUnitsPicked(); el.checked ? s.add(d.u) : s.delete(d.u); },
      formForce() {
        const s = g.sites[g.selected]; const ids = [...this.getUnitsPicked()].filter((u) => s.garrison.includes(u));
        const pick = ids.length ? ids : g.garrisonUnits(s).filter((u) => u.cls !== 'ship').map((u) => u.id);
        if (!pick.length) return this.toast('Aucune unité');
        const gen = g.generalsOf(g.player).find((x) => !x.force);
        const f = g.createForce(g.player, pick, s.index, gen ? gen.id : null);
        this.pickedUnits = new Set(); this.selForce = f.id; g.recompute(); this.open('force');
      },
      disband() { const ids = [...this.getUnitsPicked()]; ids.forEach((u) => g.disband(u)); this.pickedUnits = new Set(); },
      openForce(d) { this.selForce = d.f; const f = g.forces.get(d.f); g.selected = null; this.open('force'); if (f) { const [x, y] = g.forcePos(f); this.revealPt(x, y); } this.renderer.requestDraw(); },
      back() { if (this.view === 'diplo') { this.diploTarget = null; this.renderSheet(); } else { this.selForce = null; this.preview = null; this.open('armees'); this.renderer.requestDraw(); } },
      moveMode() { this.moveMode = true; this.view = 'force'; $('sheet').classList.remove('on'); this.toast('Touchez la destination sur la carte', 3500); },
      moveTo(d) { this.orderTo(Number(d.i)); },
      stopForce() { g.stopForce(this.selForce); },
      garrison() { g.garrisonForce(this.selForce); this.selForce = null; this.open('armees'); },
      disembark() { const nf = g.disembark(this.selForce); if (nf) { this.selForce = nf.id; this.renderSheet(); } else this.toast('Pas de troupes à débarquer'); },
      centerForce() { const f = g.forces.get(this.selForce); const [x, y] = g.forcePos(f); this.cam.focus(x, y, 50); $('sheet').classList.remove('on'); this.renderer.requestDraw(); setTimeout(() => { this.view = 'force'; this.renderSheet(); }, 900); },
      splitForce() { const ids = [...this.getUnitsPicked()]; const nf = g.splitForce(this.selForce, ids); if (nf) { this.pickedUnits = new Set(); this.selForce = nf.id; this.renderSheet(); } else this.toast('Cochez une partie des unités'); },
      embark(d) { if (g.embark(this.selForce, d.o)) { this.selForce = d.o; this.renderSheet(); } else this.toast('Embarquement impossible'); },
      merge(d) { g.mergeForces(this.selForce, d.o); this.renderSheet(); },
      negotiate() { if (!g.negotiate(this.selForce)) this.toast('La place refuse de se rendre'); },
      backGens() { this.tab = 'gens'; this.open('royaume'); },
      openPerson(d) { this.open('person', { pKind: d.k, pId: d.g }); },
      spend(d) { g.spendPoint(d.g, d.k); },
      hireG(d) { if (!g.hireGeneral(d.g)) this.toast('Or insuffisant'); },
      hireV(d) { if (!g.hireGovernor(d.g)) this.toast('Or insuffisant'); },
      answer(d) { g.answerDemand(Number(d.k), !!d.y); },
      endPact(d) { g.endPact(d.k, g.player, this.diploTarget, d.r); },
      palTab() { this.tab = 'palais'; this.open('royaume'); },
      goCap(d) { this.goSite(Number(d.i)); },
      palace(d) { if (!g.buildPalace(d.k)) this.toast('Or insuffisant'); },
      raze(d) { if (confirm(`Raser : ${PALACE[d.k].name} ?`)) g.razePalace(d.k); },
      moveCap() { const s = g.sites[g.selected]; if (confirm(`Faire de ${s.name} votre capitale ?`) && !g.moveCapital(s.index)) this.toast('Or insuffisant'); },
      adopt() { if (confirm('Changer la culture de votre cour ?') && !g.adoptCulture()) this.toast('Or insuffisant'); },
      flagPick(d) { this.flagDraft = d.s || g.polities[g.player].flag || POLITIES[g.player].flag; this.renderSheet(); },
      flagSet() { g.setFlag(this.flagDraft); this.toast('Drapeau hissé'); },
      flagReset() { this.flagDraft = null; g.setFlag(null); },
      flagPart(d) {
        const [f1, f2] = this.flagDraft.split('|'); let [pat, cs] = f1.split(':'); const cols = cs.split(','); let [e, ec] = f2 ? f2.split(':') : ['', '#ffffff'];
        if (d.w === 'pat') pat = d.v; else if (d.w === 'emb') e = d.v; else if (d.w === 'e') ec = d.v; else cols[+d.w] = d.v;
        while (cols.length < (FLAG_N[pat] || 1)) cols.push(['#ffffff', '#c8102e', '#111111'][cols.length]); if (e === 'yinyang' && !ec.includes(',')) ec += ',#c8102e'; if (e !== 'yinyang') ec = ec.split(',')[0];
        this.flagDraft = `${pat}:${cols.slice(0, FLAG_N[pat] || 1).join(',')}${e ? `|${e}:${ec}` : ''}`; this.renderSheet();
      },
      playOn() { g.endless = true; g.over = null; g.save(); $('modal').hidden = true; this.update ? this.update() : this.renderSheet(); this.renderer.requestDraw(); },
      merc(d) { const w = g.mercReq(g.selected, d.cls); if (w || !g.hireMerc(g.selected, d.cls)) this.toast(w || 'Impossible'); },
      envHire(d) { const x = g.hireEnvoy(g.player, d.id); if (!x) return this.toast('Or insuffisant ou plus de place'); if (d.q) { const r = g.postEnvoy(x.id, d.q); this.toast(r.ok ? 'En poste' : r.reason); } else this.toast('Engagé'); },
      envPost(d) { const r = g.postEnvoy(d.id, d.q || null); if (!r.ok) this.toast(r.reason); },
      envFire(d) { if (confirm('Le congédier ?')) g.fireEnvoy(d.id); },
      mission(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.startMission(d.id, d.m); this.toast(r.ok ? 'Mission lancée : résultat dans 3 mois' : r.reason); },
      agentsTab() { this.tab = 'agents'; this.open('royaume'); },
      openEmb(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.openEmb(g.player, this.diploTarget); this.toast(r.ok ? 'Ambassade ouverte' : r.reason); },
      closeEmb() { if (confirm('Fermer cette ambassade ?')) g.closeEmb(g.player, this.diploTarget, 'rappel'); },
      gift(d) { const v = g.giveGold(g.player, this.diploTarget, Number(d.n)); this.toast(v ? `Relation +${Math.round(v)}` : 'Don impossible'); },
      openRoute(d) { const x = this.tradeIdeasNow()[Number(d.k)]; if (!g.openRoute(x)) this.toast('Or insuffisant'); },
      siteRoute(d) { const x = (this._sr || [])[Number(d.k)]; this.toast(g.openRoute(x) ? 'Route ouverte' : g.routesOf(g.player).length >= g.tradeMax(g.player) ? 'Tous vos marchands sont occupés' : 'Or insuffisant'); },
      siteTrade() { this._sr = g.tradeFrom(g.player, g.selected, 4); this._srAt = g.selected; this.renderSheet(); },
      closeRoute(d) { g.closeRoute(Number(d.k)); },
      toll(d) { g.setToll(g.player, Number(d.v)); },
      autoTrade() { const p = this.me(); p.autoTrade = !p.autoTrade; this.renderSheet(); },
      exped() { if (!g.launchExped()) this.toast('Or insuffisant'); },
      course() { g.setCourse(g.selected, !g.sites[g.selected].course); },
      cartaz() { g.setCartaz(g.player, !this.me().cartaz); },
      scorch() { if (!window.confirm('Abandonner et brûler ce lieu ?')) return; if (!g.scorch(g.selected)) this.toast('Impossible'); },
      aid(d) { const r = g.sendAid(g.player, d.p); this.toast(r || 'Aide envoyée'); },
      metro(d) { g.setMetro(g.player, Number(d.v)); },
      colony() { if (!g.foundColony(g.selected)) this.toast('Or insuffisant'); },
      ransom(d) { const r = Number(d.r); g.setRansom(g.player, r, !g.regionCfg(g.player, r).ransom); },
      court(d) { g.setCourt(g.player, d.k || null); },
      tax(d) { this.me().tax = Number(d.v); g.recompute(); g.emit(false); },
      pick(d, el) { const i = Number(d.i); el.checked ? this.multi.add(i) : this.multi.delete(i); this.renderBulk(); this.renderer.requestDraw(); },
      selAll() { this.g.sites.filter((s) => s.owner === g.player && s.kind !== 'pont').forEach((s) => this.multi.add(s.index)); this.renderSheet(); this.renderBulk(); this.renderer.requestDraw(); },
      multiOff() { this.multi.clear(); this.multiMode = false; this.renderSheet(); this.renderBulk(); this.renderer.requestDraw(); },
      multiMode() { this.multiMode = !this.multiMode; this.toast(this.multiMode ? 'Touchez des lieux pour les sélectionner' : 'Sélection terminée'); },
      batchBuild(d) { this.batchBuild(d.cat); },
      batchRecruit(d) { let n = 0, c = 0; for (const i of this.multi) if (g.recruit(i, d.cls)) { n++; c += g.recruitCost(g.player, d.cls, g.sites[i]); } this.toast(n ? `${n} recrutements lancés` : 'Aucun recrutement possible'); },
      upAll(d) { this.upAll(d.k); },
      alert(d) { const a = g.alerts.find((x) => x.id === d.id); if (!a) return; if (a.view === 'diplo') return this.open('diplo'); if (a.view) { this.tab = a.view === 'chantiers' ? 'chantiers' : 'tresor'; return this.open('royaume'); } if (a.force) return this.acts.openForce.call(this, { f: a.force }); if (a.site != null) this.goSite(a.site); },
      alertes() { this.open('alertes'); },
      diploWith(d) { this.diploTarget = d.p; this.g.selected = null; this.open('diplo'); },
      propose(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const opts = d.opts ? JSON.parse(d.opts.replace(/&quot;/g, '"')) : {}; const r = g.propose(d.type, g.player, this.diploTarget, opts); this.toast(r.ok ? 'Accepté' : r.reason); },
      declare(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); if (confirm(`Déclarer la guerre à ${POLITIES[this.diploTarget].short} ?`)) g.declareWar(g.player, this.diploTarget); g.recompute(); g.emit(true); },
      cancelTreaty(d) { g.cancelTreaty(d.k, g.player, this.diploTarget); },
      async refresh() {
        $('layerMenu').hidden = true; this.toast('Mise à jour…');
        try { if (g.save) g.save(); } catch (e) {}
        try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
        try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
        try {
          const urls = new Set([location.pathname, 'index.html', 'manifest.webmanifest', 'assets/units/manifest.json', 'assets/buildings/manifest.json']);
          for (const e of performance.getEntriesByType('resource')) if (e.name.startsWith(location.origin)) urls.add(e.name);
          await Promise.all([...urls].map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
        } catch (e) {}
        location.replace(location.pathname + '?v=' + Date.now());
      },
      layers() { const el = $('layerMenu'); el.hidden = !el.hidden; },
      layer(d) { this.layerName = d.l; this.overlay.layer = d.l === 'fog' ? this.overlay.layer : d.l; if (d.l === 'fog') this.overlay.fogOn = !this.overlay.fogOn; $('layerMenu').hidden = true; this.renderer.requestDraw(); },
      sumClose() { $('modal').hidden = true; },
      sumGo(d) { $('modal').hidden = true; if (d.i !== '') this.goSite(Number(d.i)); },
      newGame() { this.onRestart(); },
      pickEra(d) { this.startEra = Number(d.e); this.onRestart(Number(d.e)); },
      begin(d) { $('modal').hidden = true; this.onRestart(this.startEra, d.p, true); },
      continueSave() { this.onRestart('load'); },
      stance(d) { this._stanceRes && this._stanceRes(d.s); $('modal').hidden = true; },
    };
  }
  get chg() {
    const g = this.g;
    return {
      filter(d, v) { this.filter = v; this.renderSheet(); },
      sort(d, v) { this.sortBy = v; this.renderSheet(); },
      gov(d, v) { g.setGovernor(g.player, Number(d.r), v || null); },
      prio(d, v) { g.regionCfg(g.player, Number(d.r)).prio = v; this.renderSheet(); },
      fgen(d, v) { const f = g.forces.get(this.selForce); if (!v) { if (f.general) { g.gen.get(f.general).force = null; f.general = null; } g.emit(false); } else g.assignGeneral(f.id, v); },
      fstance(d, v) { g.forces.get(this.selForce).stance = v; },
      fsiege(d, v) { g.forces.get(this.selForce).siegeMode = v; },
      fpill(d, v, el) { g.forces.get(this.selForce).pillage = el.checked; },
    };
  }
  get inp() {
    const g = this.g;
    return {
      chs(d, v, el) { this.chSlider[d.k] = Number(v); el.nextElementSibling.textContent = this.chantierText(d.k, Number(v)); },
      gpct(d, v, el) { const c = g.regionCfg(g.player, Number(d.r)); c.pct = Number(v); el.nextElementSibling.textContent = `${v} % · réserve ${n0(c.carry)}`; },
    };
  }

  // ---------- chantiers groupés ----------
  chantierItems(key) {
    const g = this.g; const cat = key.replace(/\d+$/, ''); const lv = Number(key.slice(cat.length));
    const items = [];
    for (const s of g.sites) {
      if (s.owner !== g.player || (s.kind === 'pont' && cat !== 'def')) continue;
      if ((cat === 'wall' ? s.wall : s.lv[cat]) !== lv) continue;
      const c = g.canBuild(s.index, cat, lv + 1); if (c.ok) items.push({ s, c });
    }
    return { cat, items: items.sort((a, c) => a.s.tier - c.s.tier) };
  }
  chantierText(key, n) { const { items } = this.chantierItems(key); return `${n} lieux · ${n0(items.slice(0, n).reduce((a, x) => a + x.c.cost, 0))} or`; }
  upAll(key) {
    const g = this.g; const { cat, items } = this.chantierItems(key);
    const n = cl(this.chSlider[key] ?? items.length, 1, items.length || 1);
    let done = 0, cost = 0;
    for (const it of items.slice(0, n)) { const c = g.canBuild(it.s.index, cat, (cat === 'wall' ? it.s.wall : it.s.lv[cat]) + 1); if (c.ok && g.build(it.s.index, cat)) { done++; cost += c.cost; } else if (g.polities[g.player].gold < c.cost) break; }
    delete this.chSlider[key];
    this.toast(done ? `${done} chantiers lancés · ${n0(cost)} or` : 'Or insuffisant');
  }
  batchBuild(cat) {
    const g = this.g; let n = 0, cost = 0, skipped = 0;
    for (const i of [...this.multi].sort((a, b) => g.sites[a].tier - g.sites[b].tier)) {
      const s = g.sites[i]; const lv = (cat === 'wall' ? s.wall : s.lv[cat]) + 1;
      const c = g.canBuild(i, cat, lv);
      if (c.ok && g.build(i, cat)) { n++; cost += c.cost; } else skipped++;
    }
    this.toast(n ? `${n} chantiers · ${n0(cost)} or${skipped ? ` · ${skipped} ignorés` : ''}` : 'Rien à améliorer dans la sélection');
  }

  // ---------- interactions carte ----------
  goSite(i) { this.cam.focus(this.g.sites[i].x, this.g.sites[i].y, Math.max(this.cam.scale, 32)); this.reveal(i); this.g.select(i); this.renderer.requestDraw(); }
  /** Garde le lieu dans la moitié haute de l'écran, au-dessus de la fiche. */
  revealPt(x, y) { const [sx, sy] = this.cam.toScreen(x, y); if (sy > this.cam.h * 0.42 || sy < 120 || sx < 30 || sx > this.cam.w - 30) { this.cam.panBy(this.cam.w / 2 - sx, this.cam.h * 0.28 - sy); } }
  reveal(i) { const s = this.g.sites[i]; const [, sy] = this.cam.toScreen(s.x, s.y); const want = this.cam.h * 0.28; if (sy > this.cam.h * 0.42 || sy < 120) this.cam.panBy(0, want - sy); }
  orderTo(i) {
    const g = this.g; const f = g.forces.get(this.selForce);
    if (!f || f.at == null) { this.toast('Cette force est en route : arrêtez-la d’abord'); return; }
    const r = g.orderMove(f.id, i);
    this.moveMode = false; this.preview = null; g.selected = null;
    if (!r) { this.toast('Aucun chemin possible (frontières closes ou fleuve sans pont)'); } else this.toast(`${Math.round(r.km)} km · environ ${f.eta} mois`);
    this.view = 'force'; this.renderSheet(); this.renderer.requestDraw();
  }
  /** Tap sur la carte. Retourne vrai si géré. */
  onTap(sx, sy) {
    const g = this.g; const ov = this.overlay;
    const site = this.renderer.pick(sx, sy);
    if (this.moveMode && site) {
      const f = g.forces.get(this.selForce);
      if (this.preview && this.preview.to === site.index) return this.orderTo(site.index);
      const r = g.route(f.at, site.index, f.owner, g.isFleet(f));
      if (!r) { this.toast('Aucun chemin vers ' + site.name); return; }
      this.preview = { to: site.index, path: r.path };
      this.toast(`${site.name} : ${Math.round(r.km)} km, ~${Math.ceil(r.km / g.forceSpeed(f))} mois. Touchez encore pour confirmer`, 3500);
      this.renderer.requestDraw(); return;
    }
    if (this.multiMode && site && site.owner === g.player) { this.multi.has(site.index) ? this.multi.delete(site.index) : this.multi.add(site.index); this.renderBulk(); this.renderer.requestDraw(); if (this.view === 'royaume') this.renderSheet(); return; }
    const f = ov && ov.pickForce(sx, sy);
    if (f && !site) { if (f.owner === g.player) { this.selForce = f.id; g.selected = null; this.open('force'); const [fx, fy] = g.forcePos(f); this.revealPt(fx, fy); } else this.toast(`${g.polityName(f.owner)} · ~${n0(Math.round(g.forceMen(f) / 100) * 100)} hommes`); this.renderer.requestDraw(); return; }
    if (site && this.selForce && this.view !== 'site') { /* sélection d'un lieu */ }
    if (site) this.reveal(site.index);
    g.select(site ? site.index : null);
    if (!site && this.view !== 'royaume' && this.view !== 'diplo') { this.closeSheet(); }
  }

  // ---------- fin de tour ----------
  async doEndTurn() {
    const g = this.g;
    if (g.busy || g.over) return;
    if (g.alerts.some((a) => a.prio === 1 && a.type === 'gold') && !confirm('Les soldes sont impayées. Passer quand même ?')) return;
    $('endTurn').classList.add('busy');
    const sum = await g.endTurn((info) => this.askStance(info));
    $('endTurn').classList.remove('busy');
    if (!sum) return;
    if (!sum.notes.length && !g.over) { this.toast(`${sum.month} ${sum.year} · ${sgn(sum.delta)} or`, 1400); return; }
    this.showSummary(sum);
  }
  askStance(info) {
    const g = this.g; const f = info.force; const e = info.enemy;
    return new Promise((res) => {
      this._stanceRes = res;
      const md = $('modal'); md.hidden = false;
      md.innerHTML = `<div class="dlg"><h3>Bataille ${info.site ? 'à ' + esc(info.site.name) : 'en rase campagne'}</h3>
        <p>${esc(f.name)} (~${n0(g.forceMen(f))} h) contre ${esc(g.polityName(e.owner))} (~${n0(Math.round(g.forceMen(e) / 100) * 100)} h).</p>
        <p class="muted small">Attaque bat Manœuvre · Défense bat Attaque · Manœuvre bat Défense.</p>
        <div class="btns col"><button data-act="stance" data-s="att">${ICON.sword} Attaque</button><button data-act="stance" data-s="def">${ICON.flag} Défense</button><button data-act="stance" data-s="man">${unitIcon('cav')} Manœuvre</button><button data-act="stance" data-s="auto">Laisser le général décider</button></div></div>`;
    });
  }
  showSummary(sum) {
    const g = this.g; const md = $('modal'); md.hidden = false;
    if (g.over) return this.showOver();
    const icon = { battle: ICON.sword, capture: ICON.flag, build: catIcon('urb'), recruit: unitIcon('inf'), diplo: ICON.scroll, revolt: ICON.bell, supply: ICON.food, tech: ICON.star, siege: ICON.sword, gold: ICON.gold, gov: ICON.crown, move: ICON.map };
    md.innerHTML = `<div class="dlg sum"><h3>${sum.month} ${sum.year}</h3><div class="stats"><div><i>Trésor</i><b>${n0(sum.gold)}</b></div><div><i>Variation</i><b class="${sum.delta >= 0 ? 'pos' : 'neg'}">${sgn(sum.delta)}</b></div><div><i>Lieux</i><b>${sum.sites ? sgn(sum.sites) : '='}</b></div></div>
      <div class="notes">${sum.notes.slice(0, 40).map((n) => `<div class="row link note" data-act="sumGo" data-i="${n.site ?? ''}">${icon[n.type] || ''}<span>${esc(n.text)}</span></div>`).join('') || '<p class="muted">Mois calme.</p>'}</div>
      <div class="btns"><button class="primary" data-act="sumClose">Continuer</button></div></div>`;
  }
  showOver() {
    const g = this.g; const o = g.over; const md = $('modal'); md.hidden = false;
    md.innerHTML = `<div class="dlg over"><h2 class="${o.win ? 'pos' : 'neg'}">${esc(o.title)}</h2><p>${o.rank}</p><p>${Math.round(o.pct * 100)} % du pouvoir de l’Orient · ${g.date.year}</p><div class="btns">${g.polities[g.player].alive && g.countOwned(g.player) ? '<button class="primary" data-act="playOn">Continuer sans limite</button>' : ''}<button class="${g.polities[g.player].alive ? '' : 'primary'}" data-act="newGame">Nouvelle partie</button></div></div>`;
  }

  // ---------- écran de départ ----------
  showStart(canContinue) {
    const md = $('modal'); md.hidden = false; this.view = null; $('sheet').classList.remove('on');
    md.innerHTML = `<div class="dlg start"><h1>Orient</h1><p class="muted">De Suez au Japon · 1498–1914</p>
      <h3>Choisissez une époque</h3><div class="eras">${ERAS.map((e) => `<button data-act="pickEra" data-e="${e.id}"><b>${e.name}</b><small>${e.span}</small></button>`).join('')}</div>
      ${canContinue ? '<div class="btns"><button data-act="continueSave">Reprendre la partie</button></div>' : ''}
      <div class="btns"><button data-act="refresh">↻ Forcer la dernière version</button></div></div>`;
  }
  showPolities(era) {
    const g = this.g; const md = $('modal'); md.hidden = false;
    const list = Object.values(g.polities).map((p) => ({ p, pts: g.points(p.id, true), n: g.countOwned(p.id), nb: g.neighborsOf(p.id).length })).filter((x) => x.n > 0).sort((a, b) => b.pts - a.pts);
    const maxp = list[0]?.pts || 1;
    const diff = (x) => { const r = x.pts / maxp; return r > 0.6 ? 'Facile' : r > 0.2 ? 'Moyen' : r > 0.08 ? 'Difficile' : 'Très difficile'; };
    md.innerHTML = `<div class="dlg start"><h3>${ERAS[era - 1].name} · ${ERAS[era - 1].start}</h3><div class="plist">${list.map((x) => `<div class="row link" data-act="begin" data-p="${x.p.id}"><img class="flag" src="${flagURL(x.p.id, POLITIES[x.p.id].css)}"><span class="grow"><b>${esc(POLITIES[x.p.id].name)}</b><small>${CULTURES[POLITIES[x.p.id].culture].name} · ${x.n} lieux · ${x.nb} voisins</small></span><span class="tag">${diff(x)}</span></div>`).join('')}</div>
      <div class="btns"><button data-act="newGame">‹ Époques</button></div></div>`;
  }
}
function lv0(lv, name) { return lv === 0 ? `${name} : nouveaux (niveau 1)` : `${name} niveau ${lv}`; }
