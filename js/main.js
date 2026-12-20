import { VERSION, BUILD_DATE } from './version.js';
import { MapGame } from './viewer.js';
import { Camera } from './camera.js';
import { MapRenderer } from './renderer.js';
import { loadBiomes } from './terrain.js';
import { BUILDINGS, KINDS, SPECIALTIES } from './data/buildings.js';

const canvas = document.getElementById('map');

async function boot() {
  await loadBiomes();
  const game = new MapGame();
  const camera = new Camera();
  const renderer = new MapRenderer(canvas, game, camera);
  renderer.setStyle('atlas');
  document.getElementById('count').textContent = `${game.sites.filter((s) => s.kind !== 'pont' && s.kind !== 'mer').length} lieux`;

  const sheet = document.getElementById('vsheet');
  function showSheet() {
    const s = game.selected == null ? null : game.sites[game.selected];
    sheet.classList.toggle('on', !!s);
    if (!s) return;
    document.getElementById('vt').textContent = s.name;
    const bits = [KINDS[s.kind].name];
    if (s.kind === 'ville') bits[0] = ['', 'Grande métropole', 'Grande ville', 'Ville', 'Bourg'][s.tier];
    if (s.spec) bits.push(SPECIALTIES[s.spec].name);
    if (s.port) bits.push('port');
    if (s.building === 'fort' || s.building === 'fortress') bits.push(BUILDINGS[s.building].name || 'fortifié');
    bits.push(s.region || '');
    document.getElementById('vp').textContent = bits.filter(Boolean).join(' · ') + ` — ${s.lat.toFixed(1)}°N ${s.lon.toFixed(1)}°E`;
  }
  game.onChange(() => { showSheet(); renderer.requestDraw(); });

  const pointers = new Map();
  let tap = null, lastPinch = null;
  const reset = () => { pointers.clear(); tap = null; lastPinch = null; };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.isPrimary) reset();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (pointers.size === 1) tap = { x: e.offsetX, y: e.offsetY, t: performance.now(), moved: false }; else { tap = null; lastPinch = null; }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const nx = e.offsetX, ny = e.offsetY;
    if (pointers.size === 1) {
      camera.panBy(nx - p.x, ny - p.y);
      if (tap && Math.hypot(nx - tap.x, ny - tap.y) > 8) tap.moved = true;
    } else if (pointers.size === 2) {
      p.x = nx; p.y = ny;
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (lastPinch) { camera.panBy(mid.x - lastPinch.mid.x, mid.y - lastPinch.mid.y); if (lastPinch.dist > 0) camera.zoomAt(mid.x, mid.y, dist / lastPinch.dist); }
      lastPinch = { dist, mid };
      renderer.requestDraw();
      return;
    }
    p.x = nx; p.y = ny;
    renderer.requestDraw();
  });
  function end(e) {
    pointers.delete(e.pointerId); lastPinch = null;
    if (tap && pointers.size === 0 && e.type === 'pointerup' && !tap.moved && performance.now() - tap.t < 600) {
      const s = renderer.pick(e.offsetX, e.offsetY);
      game.select(s ? s.index : null);
    }
    tap = null;
  }
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('lostpointercapture', (e) => { if (pointers.has(e.pointerId)) reset(); });
  for (const t of ['touchend', 'touchcancel']) window.addEventListener(t, (e) => { if (!e.touches || !e.touches.length) reset(); }, { passive: true });
  window.addEventListener('blur', reset);
  canvas.addEventListener('gesturestart', (e) => e.preventDefault());
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); camera.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0016)); renderer.requestDraw(); }, { passive: false });
  document.getElementById('spr').onclick = async (e) => { const on = await renderer.toggleSprites(); e.target.classList.toggle('on', on); };
  document.getElementById('zin').onclick = () => { camera.zoomAt(camera.w / 2, camera.h / 2, 1.6); renderer.requestDraw(); };
  document.getElementById('zout').onclick = () => { camera.zoomAt(camera.w / 2, camera.h / 2, 1 / 1.6); renderer.requestDraw(); };
  { const sm = document.querySelector('#vhud small'); if (sm) sm.textContent = `${VERSION} · ${BUILD_DATE}`; }
  // réglage de la taille des décors (curseurs)
  {
    const defs = [['animaux', 'Animaux de terre'], ['relief', 'Montagnes et arbres'], ['mer', 'Créatures marines']];
    let vals = { animaux: 2.3, relief: 0.6, mer: 1.15 };
    try { Object.assign(vals, JSON.parse(localStorage.getItem('inde2_sz2') || '{}')); } catch (_) {}
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:30;background:rgba(30,22,12,.92);color:#f1e2b8;border:1px solid #8a7240;border-radius:12px;padding:10px 12px;font:13px system-ui;display:none';
    box.innerHTML = defs.map(([k, l]) => `<div style="margin:6px 0"><label>${l} : <b id="sz_${k}">${vals[k].toFixed(2)}</b>×</label><input id="rg_${k}" type="range" min="0.3" max="2.5" step="0.05" value="${vals[k]}" style="width:100%"></div>`).join('') + '<div style="opacity:.7;font-size:11px">Le fond se refait au relâchement (la 1re fois, charge les sprites).</div>';
    document.body.appendChild(box);
    const btn = document.createElement('button'); btn.className = 'mini'; btn.textContent = '⚙'; btn.onclick = () => { box.style.display = box.style.display === 'none' ? 'block' : 'none'; };
    document.getElementById('spr').after(btn);
    for (const [k] of defs) {
      const el = box.querySelector('#rg_' + k);
      el.oninput = () => { vals[k] = +el.value; box.querySelector('#sz_' + k).textContent = vals[k].toFixed(2); };
      el.onchange = async () => { try { localStorage.setItem('inde2_sz2', JSON.stringify(vals)); } catch (_) {} if (!renderer.useSprites) await renderer.toggleSprites(); await renderer.rebake(vals); };
    }
  }
  document.getElementById('refresh').onclick = async () => {
    const btn = document.getElementById('refresh'); btn.textContent = '…';
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (_) {}
    try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (_) {}
    // force le rechargement réel de tout ce que la page a chargé (scripts, images, données), contournant le cache du navigateur
    try {
      const urls = new Set(performance.getEntriesByType('resource').map((r) => r.name.split('?')[0]).filter((u) => u.startsWith(location.origin)));
      urls.add(location.origin + location.pathname);
      await Promise.all([...urls].map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
    } catch (_) {}
    location.href = location.pathname + '?v=' + Date.now();
  };
  window.addEventListener('resize', () => renderer.resize());
  renderer.resize();
  window.__jeu = { game, camera, renderer };
}
boot();
