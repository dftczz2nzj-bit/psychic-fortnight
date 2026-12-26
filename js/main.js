import { MOIS } from './saisons.js';
import { loadFonts } from './fonts.js';
import { VERSION, BUILD_DATE } from './version.js';
import { loadBiomes } from './terrain.js';
import { Game } from './game.js';
import { Camera } from './camera.js';
import { MapRenderer } from './renderer.js';
import { UI } from './ui.js';
import { Overlay } from './overlay.js';
import { ICON, unitIcon, catIcon, UI_SCALE } from './icons.js';
import { computeTerritory, paintTerritory, traceBorders } from './territory.js';

await loadBiomes();
loadFonts(() => renderer && renderer.requestDraw && renderer.requestDraw());
const canvas = document.getElementById('map');
const game = new Game({ era: 1, player: 'pt' });
const camera = new Camera();
const renderer = new MapRenderer(canvas, game, camera);
renderer.setStyle('atlas');

function refreshTerritory() {
  const owners = computeTerritory(game.sites);
  renderer.terr = owners;
  paintTerritory(owners, renderer.terrCanvas);
  renderer.borders = traceBorders(owners);
}
refreshTerritory();

let ui;
function restart(arg, player, begin) {
  if (arg === 'load') {
    try { game.loadData(JSON.parse(localStorage.getItem('inde2_save'))); } catch (e) { ui.toast('Sauvegarde illisible'); return ui.showStart(false); }
    document.getElementById('modal').hidden = true; centerOnPlayer(); return;
  }
  if (arg === undefined) { ui.multi.clear(); return ui.showStart(hasSave()); }
  if (!begin) { game.start(arg, firstPolity(arg), 1); ui.showPolities(arg); return; }
  game.start(arg, player, (Date.now() % 9973) + 1);
  ui.multi.clear(); ui.selForce = null; ui.view = null;
  centerOnPlayer(); game.save();
}
const firstPolity = (era) => ({ 1: 'pt', 2: 'mu', 3: 'mu', 4: 'gb', 5: 'gb' }[era]);
const hasSave = () => { try { return !!localStorage.getItem('inde2_save'); } catch (e) { return false; } };
function centerOnPlayer() {
  const mine = game.sites.filter((s) => s.owner === game.player && s.kind !== 'pont');
  if (!mine.length) return;
  // cadre le cœur du royaume : on écarte les lieux très excentrés (colonies lointaines)
  const mx = mine.reduce((a, s) => a + s.x, 0) / mine.length, my = mine.reduce((a, s) => a + s.y, 0) / mine.length;
  const d = mine.map((s) => Math.hypot(s.x - mx, s.y - my)).sort((a, b) => a - b);
  const lim = Math.max(6, d[Math.floor(d.length * 0.85)] * 1.1);
  const core = mine.filter((s) => Math.hypot(s.x - mx, s.y - my) <= lim);
  camera.fitBox(Math.min(...core.map((s) => s.x)), Math.min(...core.map((s) => s.y)), Math.max(...core.map((s) => s.x)), Math.max(...core.map((s) => s.y)));
  renderer.requestDraw();
}
ui = new UI(game, renderer, camera, restart);
ui.overlay = new Overlay(game, renderer, camera, ui); ui.overlay.tradeOn = () => ui.view === 'royaume' && ui.tab === 'commerce';

game.onChange((structural) => {
  if (structural) refreshTerritory();
  ui.update();
  renderer.requestDraw();
});

for (const [id, svg] of [['n1', ICON.crown], ['n2', ICON.sword], ['n3', ICON.hourglass], ['n4', ICON.scroll], ['n5', ICON.hand], ['bell', ICON.bell]]) document.getElementById(id).innerHTML = svg;

function startUp() {
  ui.showStart(hasSave());
  ui.update();
  renderer.requestDraw();
}

// ---------- gestes : déplacement, pincement, molette, toucher ----------
const pointers = new Map();
let tapCandidate = null;
let lastPinch = null;

function resetGestures() { pointers.clear(); tapCandidate = null; lastPinch = null; }

canvas.addEventListener('pointerdown', (e) => {
  // un doigt primaire = aucun autre doigt posé : on oublie les doigts fantômes (relâchement perdu)
  if (e.isPrimary) resetGestures();
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignoré */ }
  pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (pointers.size === 1) {
    tapCandidate = { x: e.offsetX, y: e.offsetY, t: performance.now(), moved: false };
  } else {
    tapCandidate = null;
    lastPinch = null;
  }
});

canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const nx = e.offsetX;
  const ny = e.offsetY;
  if (pointers.size === 1) {
    camera.panBy(nx - p.x, ny - p.y);
    if (tapCandidate && Math.hypot(nx - tapCandidate.x, ny - tapCandidate.y) > 8) tapCandidate.moved = true;
  } else if (pointers.size === 2) {
    p.x = nx; p.y = ny;
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (lastPinch) {
      camera.panBy(mid.x - lastPinch.mid.x, mid.y - lastPinch.mid.y);
      if (lastPinch.dist > 0) camera.zoomAt(mid.x, mid.y, dist / lastPinch.dist);
    }
    lastPinch = { dist, mid };
    renderer.requestDraw();
    return;
  }
  p.x = nx; p.y = ny;
  renderer.requestDraw();
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  lastPinch = null;
  if (tapCandidate && pointers.size === 0 && e.type === 'pointerup') {
    const dt = performance.now() - tapCandidate.t;
    if (!tapCandidate.moved && dt < 600) {
      ui.onTap(e.offsetX, e.offsetY);
    }
  }
  tapCandidate = null;
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('lostpointercapture', (e) => { if (pointers.has(e.pointerId)) { pointers.delete(e.pointerId); lastPinch = null; tapCandidate = null; } });
// sécurité : si plus aucun doigt ne touche l'écran, on repart de zéro
for (const type of ['touchend', 'touchcancel']) window.addEventListener(type, (e) => { if (!e.touches || e.touches.length === 0) resetGestures(); }, { passive: true });
window.addEventListener('blur', resetGestures);
document.addEventListener('visibilitychange', resetGestures);
canvas.addEventListener('gesturestart', (e) => e.preventDefault());
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  camera.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0016));
  renderer.requestDraw();
}, { passive: false });

// ---------- décor illustré, réglages, version, rafraîchissement ----------
const sprBtn = document.getElementById('spr');
const setSpr = async () => { const on = await renderer.toggleSprites(); sprBtn.classList.toggle('on', on); sprBtn.textContent = on ? '🎨 Décor illustré : oui' : '🎨 Décor illustré : non'; try { localStorage.setItem('inde2_spr', on ? '1' : '0'); } catch (_) {} };
sprBtn.onclick = setSpr;
try { if (localStorage.getItem('inde2_spr') !== '0') setSpr(); } catch (_) { setSpr(); }
{ const sm = document.getElementById('ver'); if (sm) sm.textContent = `${VERSION} · ${BUILD_DATE}`; }
{ const v = document.createElement('div'); v.textContent = VERSION; v.style.cssText = 'position:fixed;left:8px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:5;font:10px system-ui;color:#3d2c1c;opacity:.55;pointer-events:none;text-shadow:0 0 3px #f1e6c8'; document.body.appendChild(v); }
// réglage de la taille des décors (curseurs)
{
  const defs = [['animaux', 'Animaux de terre'], ['relief', 'Montagnes et arbres'], ['mer', 'Créatures marines']];
  let vals = { animaux: 2.3, relief: 0.6, mer: 1.15 };
  try { Object.assign(vals, JSON.parse(localStorage.getItem('inde2_sz2') || '{}')); } catch (_) {}
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:30;background:rgba(30,22,12,.92);color:#f1e2b8;border:1px solid #8a7240;border-radius:12px;padding:10px 12px;font:13px system-ui;display:none;max-height:72vh;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain';
  box.innerHTML = defs.map(([k, l]) => `<div style="margin:6px 0"><label>${l} : <b id="sz_${k}">${vals[k].toFixed(2)}</b>×</label><input id="rg_${k}" type="range" min="0.3" max="2.5" step="0.05" value="${vals[k]}" style="width:100%"></div>`).join('') + '<div style="opacity:.7;font-size:11px">Le fond se refait au relâchement (la 1re fois, charge les sprites).</div>';
  document.body.appendChild(box);
  { // taille des villes et villages (immédiat, sans régénérer la carte)
    let cs = 1; try { cs = +localStorage.getItem('inde2_city') || 1; } catch (_) {}
    renderer.citySize = cs;
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label>Villes et villages : <b id="sz_city">${cs.toFixed(2)}</b>×</label><input id="rg_city" type="range" min="0.3" max="1.5" step="0.05" value="${cs}" style="width:100%">`;
    box.insertBefore(row, box.firstChild);
    const el = row.querySelector('input');
    el.oninput = () => { renderer.citySize = +el.value; row.querySelector('b').textContent = (+el.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_city', el.value); } catch (_) {} };
  }
  { // taille des noms de lieux
    let v = 1; try { v = +localStorage.getItem('inde2_names') || 1; } catch (_) {}
    renderer.nameSize = v;
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label>Noms de lieux : <b>${v.toFixed(2)}</b>×</label><input type="range" min="0.6" max="1.8" step="0.05" value="${v}" style="width:100%">`;
    box.insertBefore(row, box.firstChild);
    const el = row.querySelector('input');
    el.oninput = () => { renderer.nameSize = +el.value; row.querySelector('b').textContent = (+el.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_names', el.value); } catch (_) {} };
  }
  { // fermeture automatique : toucher la carte ou 6 s sans réglage
    let tm = 0;
    const close = () => { box.style.display = 'none'; clearTimeout(tm); };
    const arm = () => { clearTimeout(tm); if (box.style.display !== 'none') tm = setTimeout(close, 6000); };
    box.addEventListener('input', arm); box.addEventListener('pointerdown', arm);
    document.addEventListener('pointerdown', (e) => { if (box.style.display !== 'none' && !box.contains(e.target) && e.target.id !== 'cfg') close(); }, true);
    new MutationObserver(arm).observe(box, { attributes: true, attributeFilter: ['style'] });
  }
  { // taille des armées et des flottes
    for (const [k, label] of [['fleet', 'Flottes'], ['army', 'Armées']]) {
      let v = 1; try { v = +localStorage.getItem('inde2_u_' + k) || 1; } catch (_) {}
      UI_SCALE[k] = v;
      const row = document.createElement('div'); row.style.margin = '6px 0 10px';
      row.innerHTML = `<label>${label} : <b>${v.toFixed(2)}</b>×</label><input type="range" min="0.5" max="2" step="0.05" value="${v}" style="width:100%">`;
      box.insertBefore(row, box.firstChild);
      const el = row.querySelector('input');
      el.oninput = () => { UI_SCALE[k] = +el.value; row.querySelector('b').textContent = (+el.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_u_' + k, el.value); } catch (_) {} };
    }
  }
  { // largeur des routes (sprites)
    let rw = 0.1; try { const v = localStorage.getItem('inde2_roadw'); if (v !== null) rw = +v; } catch (_) {}
    renderer.roadW = rw;
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label>Largeur des routes : <b>${rw.toFixed(2)}</b>×</label><input type="range" min="0.1" max="1.5" step="0.05" value="${rw}" style="width:100%">`;
    box.insertBefore(row, box.firstChild);
    const el = row.querySelector('input');
    el.oninput = () => { renderer.roadW = +el.value; row.querySelector('b').textContent = (+el.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_roadw', el.value); } catch (_) {} };
  }
  { // saison (test) : mois + intensité
    let mo = -1, ia = 1; try { const v = localStorage.getItem('inde2_mois'); if (v !== null) mo = +v; const w = localStorage.getItem('inde2_saisonA'); if (w !== null) ia = +w; } catch (_) {}
    renderer.season = mo; renderer.seasonA = ia; { let ya = 'n'; try { ya = localStorage.getItem('inde2_saisonAn') || 'n'; } catch (_) {} renderer.seasonYear = ya; }
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label>Saison : <select><option value="-1">Selon le mois du jeu</option><option value="-2" ${mo === -2 ? 'selected' : ''}>Sol sans saison</option>${MOIS.map((n, i) => `<option value="${i}" ${i === mo ? 'selected' : ''}>${n}</option>`).join('')}</select></label> <label>Intensité <b>${ia.toFixed(2)}</b></label><input type="range" min="0" max="2" step="0.05" value="${ia}" style="width:100%"><label>Année (test) : <select class="an"><option value="n">Normale</option><option value="e">Hiver précoce et froid</option><option value="l">Hiver tardif et doux</option><option value="a">Selon l’année du jeu</option></select></label>`;
    box.insertBefore(row, box.firstChild);
    const se = row.querySelector('select'), ri = row.querySelector('input'), an = row.querySelector('select.an'); an.value = renderer.seasonYear; an.onchange = () => { renderer.seasonYear = an.value; renderer.requestDraw(); try { localStorage.setItem('inde2_saisonAn', an.value); } catch (_) {} };
    se.onchange = () => { renderer.season = +se.value; renderer.requestDraw(); try { localStorage.setItem('inde2_mois', se.value); } catch (_) {} };
    ri.oninput = () => { renderer.seasonA = +ri.value; row.querySelector('b').textContent = (+ri.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_saisonA', ri.value); } catch (_) {} };
  }
  { // transparence par couche
    const NOMS = [['fond', 'Fond illustré'], ['calques', 'Relief et forêts (calques)'], ['vivants', 'Petits sprites de saison'], ['scenes', 'Scènes de vie (DEV)'], ['territoire', 'Territoires'], ['routes', 'Routes et ponts'], ['noms', 'Noms'], ['lieux', 'Lieux (villes)']];
    renderer.LA = { fond: 0.62, calques: 0.62, vivants: 1, scenes: 0.62, territoire: 0.62, routes: 0.62, noms: 1, lieux: 1 };
    try { const sv = JSON.parse(localStorage.getItem('inde2_LA2') || '{}'); for (const k in sv) if (k in renderer.LA) renderer.LA[k] = +sv[k]; } catch (_) {}
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = '<div style="font-weight:600">Transparence par couche</div>' + NOMS.map(([k, n]) => `<label style="display:block;font-size:13px">${n} : <b>${Math.round(renderer.LA[k] * 100)}</b> %<input data-k="${k}" type="range" min="0" max="1" step="0.01" value="${renderer.LA[k]}" style="width:100%"></label>`).join('');
    box.insertBefore(row, box.firstChild);
    row.querySelectorAll('input').forEach((el) => { el.oninput = () => { renderer.LA[el.dataset.k] = +el.value; el.parentNode.querySelector('b').textContent = Math.round(+el.value * 100); renderer.requestDraw(); try { localStorage.setItem('inde2_LA2', JSON.stringify(renderer.LA)); } catch (_) {} }; });
  }
  { // mode DEV : affiche les outils de revue (partagé avec la page de revue des sprites)
    let dv = false; try { dv = localStorage.getItem('inde2_dev') === '1'; } catch (_) {}
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label><input type="checkbox" ${dv ? 'checked' : ''}> Mode DEV</label>`;
    box.insertBefore(row, box.firstChild);
    row.querySelector('input').onchange = (e) => { try { localStorage.setItem('inde2_dev', e.target.checked ? '1' : '0'); } catch (_) {} window.__dev = e.target.checked; };
    window.__dev = dv;
  }
  { // taille des décors de bord de route
    let rd = 1; try { const v = localStorage.getItem('inde2_roaddeco'); if (v !== null) rd = +v; } catch (_) {}
    renderer.roadDecoW = rd;
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label>Décors de route : <b>${rd.toFixed(2)}</b>×</label><input type="range" min="0.3" max="3" step="0.05" value="${rd}" style="width:100%">`;
    box.insertBefore(row, box.firstChild);
    const el = row.querySelector('input');
    el.oninput = () => { renderer.roadDecoW = +el.value; row.querySelector('b').textContent = (+el.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_roaddeco', el.value); } catch (_) {} };
  }
  { // courbes de niveau (0 = masquées)
    let ca = 0.7; try { const v = localStorage.getItem('inde2_cont'); if (v !== null) ca = +v; } catch (_) {}
    renderer.contourA = ca;
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label>Courbes de niveau : <b>${ca.toFixed(2)}</b></label><input type="range" min="0" max="1" step="0.05" value="${ca}" style="width:100%">`;
    box.insertBefore(row, box.firstChild);
    const el = row.querySelector('input');
    el.oninput = () => { renderer.contourA = +el.value; row.querySelector('b').textContent = (+el.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_cont', el.value); } catch (_) {} };
  }
  document.getElementById('cfg').onclick = () => { box.style.display = box.style.display === 'none' ? 'block' : 'none'; };
  for (const [k] of defs) {
    const el = box.querySelector('#rg_' + k);
    el.oninput = () => { vals[k] = +el.value; box.querySelector('#sz_' + k).textContent = vals[k].toFixed(2); };
    el.onchange = async () => { try { localStorage.setItem('inde2_sz2', JSON.stringify(vals)); } catch (_) {} if (!renderer.useSprites) await renderer.toggleSprites(); await renderer.rebake(vals); };
  }
}
window.addEventListener('resize', () => renderer.resize());

renderer.resize();
startUp();

// pour les tests et la mise au point depuis la console
window.__jeu = { game, camera, renderer, ui };
