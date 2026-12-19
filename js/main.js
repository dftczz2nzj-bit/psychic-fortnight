import { Game } from './game.js';
import { Camera } from './camera.js';
import { MapRenderer } from './renderer.js';
import { UI } from './ui.js';
import { computeTerritory, paintTerritory, traceBorders, shareOf } from './territory.js';

const canvas = document.getElementById('map');
const game = new Game();
const camera = new Camera();
const renderer = new MapRenderer(canvas, game, camera);

let owners = null;
function refreshTerritory() {
  owners = computeTerritory(game.sites);
  paintTerritory(owners, renderer.terrCanvas);
  renderer.borders = traceBorders(owners);
}
refreshTerritory();

const styleBtn = document.getElementById('styleBtn');
styleBtn.addEventListener('click', () => {
  renderer.nextStyle();
  styleBtn.textContent = `Style : ${renderer.style.name}`;
});
const startStyle = new URLSearchParams(location.search).get('style');
if (startStyle || true) { renderer.setStyle(startStyle || 'carte'); styleBtn.textContent = `Style : ${renderer.style.name}`; }

const ui = new UI(game, renderer, camera, (polity) => shareOf(owners, polity));

function keepSelectionVisible() {
  if (game.selected == null) return;
  const site = game.sites[game.selected];
  const hud = document.getElementById('hud').getBoundingClientRect();
  const panel = document.getElementById('panel');
  const bar = document.getElementById('bar').getBoundingClientRect();
  const bottom = panel.hidden ? bar.top : panel.getBoundingClientRect().top;
  camera.ensureVisible(site.x, site.y, hud.bottom, bottom);
}

let lastSelected = null;
game.onChange((structural) => {
  if (structural) refreshTerritory();
  ui.update();
  if (game.selected !== lastSelected) {
    lastSelected = game.selected;
    keepSelectionVisible();
  }
  renderer.requestDraw();
});

// ---------- gestes : déplacement, pincement, molette, toucher ----------
const pointers = new Map();
let tapCandidate = null;
let lastPinch = null;

canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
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
      const site = renderer.pick(e.offsetX, e.offsetY);
      game.select(site ? site.index : null);
    }
  }
  tapCandidate = null;
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  camera.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0016));
  renderer.requestDraw();
}, { passive: false });

window.addEventListener('resize', () => renderer.resize());

renderer.resize();
ui.update();
renderer.requestDraw();

// pour les tests et la mise au point depuis la console
window.__jeu = { game, camera, renderer };
