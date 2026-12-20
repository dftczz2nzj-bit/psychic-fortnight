import { Game } from './game.js';
import { Camera } from './camera.js';
import { MapRenderer } from './renderer.js';
import { UI } from './ui.js';
import { Overlay } from './overlay.js';
import { ICON, unitIcon, catIcon } from './icons.js';
import { computeTerritory, paintTerritory, traceBorders } from './territory.js';

const canvas = document.getElementById('map');
const game = new Game({ era: 1, player: 'pt' });
const camera = new Camera();
const renderer = new MapRenderer(canvas, game, camera);
renderer.setStyle('atlas');

function refreshTerritory() {
  const owners = computeTerritory(game.sites);
  paintTerritory(owners, renderer.terrCanvas);
  renderer.borders = traceBorders(owners);
}
refreshTerritory();

let ui;
function restart(arg, player, begin) {
  if (arg === 'load') {
    try { game.loadData(JSON.parse(localStorage.getItem('inde_save'))); } catch (e) { ui.toast('Sauvegarde illisible'); return ui.showStart(false); }
    document.getElementById('modal').hidden = true; centerOnPlayer(); return;
  }
  if (arg === undefined) { ui.multi.clear(); return ui.showStart(hasSave()); }
  if (!begin) { game.start(arg, firstPolity(arg), 1); ui.showPolities(arg); return; }
  game.start(arg, player, (Date.now() % 9973) + 1);
  ui.multi.clear(); ui.selForce = null; ui.view = null;
  centerOnPlayer(); game.save();
}
const firstPolity = (era) => ({ 1: 'pt', 2: 'mu', 3: 'mu', 4: 'gb', 5: 'gb' }[era]);
const hasSave = () => { try { return !!localStorage.getItem('inde_save'); } catch (e) { return false; } };
function centerOnPlayer() {
  const mine = game.sites.filter((s) => s.owner === game.player && s.kind !== 'pont');
  if (!mine.length) return;
  const cx = mine.reduce((a, s) => a + s.x, 0) / mine.length, cy = mine.reduce((a, s) => a + s.y, 0) / mine.length;
  const best = mine.reduce((a, s) => (Math.hypot(s.x - cx, s.y - cy) < Math.hypot(a.x - cx, a.y - cy) ? s : a));
  camera.focus(best.x, best.y, 26); renderer.requestDraw();
}
ui = new UI(game, renderer, camera, restart);
ui.overlay = new Overlay(game, renderer, camera, ui);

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

window.addEventListener('resize', () => renderer.resize());

renderer.resize();
startUp();

// pour les tests et la mise au point depuis la console
window.__jeu = { game, camera, renderer, ui };
