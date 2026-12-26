// Tuiles rendues une fois dans le navigateur puis réutilisées (routes, relief et décor au zoom proche).
const now = () => performance.now();

/** Densité de rendu : demi-puissances de 2, toujours ≥ densité de l'écran (jamais étirée). */
export const tileK = (d) => 2 ** (Math.ceil(2 * Math.log2(d) - 0.01) / 2);

export class TileCache {
  /** render(c, x0, y0, taille, K) dessine en unités du monde ; renvoie false si des images manquent encore. */
  constructor(render, { px = 512, max = 48 } = {}) { this.render = render; this.px = px; this.max = max; this.T = new Map(); this.f = 0; }

  clear() { for (const t of this.T.values()) { t.cv.width = 0; t.cv.height = 0; } this.T.clear(); }

  /** v = { cx, cy, w, h, s, dpr } ; fallback() dessine un repli (contexte déjà limité à la tuile manquante). */
  draw(ctx, v, sig, alpha, fallback, redraw, budget = 9) {
    const { px } = this, d = v.s * v.dpr, K = tileK(d), S = px / K, f = ++this.f;
    const ox = v.dpr * (v.w / 2 - v.cx * v.s), oy = v.dpr * (v.h / 2 - v.cy * v.s), W = v.w * v.dpr, H = v.h * v.dpr;
    const X = (i, s) => Math.round(ox + i * s * d), Y = (j, s) => Math.round(oy + j * s * d);
    const i0 = Math.floor(-ox / d / S), i1 = Math.floor((W - ox) / d / S), j0 = Math.floor(-oy / d / S), j1 = Math.floor((H - oy) / d / S);
    const moving = this.lastD !== undefined && Math.abs(this.lastD - d) > 1e-6; this.lastD = d;
    const L = []; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) L.push([i, j, (i - (i0 + i1) / 2) ** 2 + (j - (j0 + j1) / 2) ** 2]);
    L.sort((a, b) => a[2] - b[2]);
    const t0 = now(); let pend = 0, done = 0;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const [i, j] of L) {
      const key = `${K}|${i}|${j}`; let t = this.T.get(key);
      if (!t || t.sig !== sig || !t.ok) {
        const alt = t && t.ok ? null : this.cover(i * S, j * S, S, K);
        if ((!moving || !(alt || (t && t.ok))) && (done === 0 || now() - t0 < budget)) {
          const cv = document.createElement('canvas'); cv.width = px; cv.height = px;
          const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.setTransform(K, 0, 0, K, -i * S * K, -j * S * K);
          const ok = this.render(c, i * S, j * S, S, K) !== false; done++;
          if (ok) { if (t) t.cv.width = 0; t = { cv, sig, ok: true, K, i, j, S, f }; this.T.set(key, t); } else cv.width = 0;
        }
        if (!t || !t.ok || t.sig !== sig) pend++;
        if (!t || !t.ok) {
          const x = X(i, S), y = Y(j, S);
          ctx.save(); ctx.beginPath(); ctx.rect(x, y, X(i + 1, S) - x, Y(j + 1, S) - y); ctx.clip();
          if (alt) { ctx.globalAlpha = alpha; for (const a of alt) { a.f = f; const ax = X(a.i, a.S), ay = Y(a.j, a.S); ctx.drawImage(a.cv, ax, ay, X(a.i + 1, a.S) - ax, Y(a.j + 1, a.S) - ay); } } else if (fallback) fallback();
          ctx.restore(); continue;
        }
      }
      t.f = f; const x = X(i, S), y = Y(j, S);
      ctx.globalAlpha = alpha; ctx.drawImage(t.cv, x, y, X(i + 1, S) - x, Y(j + 1, S) - y);
    }
    ctx.restore();
    if (this.T.size > this.max) for (const [k, t] of [...this.T].filter(([, t]) => t.f < f).sort((a, b) => a[1].f - b[1].f).slice(0, this.T.size - this.max)) { t.cv.width = 0; t.cv.height = 0; this.T.delete(k); }
    if (pend) { if (moving) { clearTimeout(this.tm); this.tm = setTimeout(redraw, 90); } else if (done) redraw(); }
    this.pending = pend; return pend;
  }

  /** tuiles d'une autre densité couvrant entièrement le carré, sinon null */
  cover(x, y, S, K) {
    const Ks = new Map(); for (const t of this.T.values()) if (t.ok && t.K !== K) Ks.set(t.K, Math.max(Ks.get(t.K) || 0, t.f));
    for (const [K2] of [...Ks].sort((a, b) => b[1] - a[1])) {
      const s = this.px / K2, e = 1e-6, out = []; let ok = true;
      for (let j = Math.floor((y + e) / s); ok && j <= Math.floor((y + S - e) / s); j++) for (let i = Math.floor((x + e) / s); i <= Math.floor((x + S - e) / s); i++) { const t = this.T.get(`${K2}|${i}|${j}`); if (!t || !t.ok) { ok = false; break; } out.push(t); }
      if (ok && out.length) return out;
    }
    return null;
  }
}

// ---- sprites de décor chargés à la demande, les plus anciens sont libérés ----
export const DECOR_V = 18;
const SPR = new Map(); let sprN = 0; const SPR_MAX = 140;
export function sprite(file, redraw) {
  let o = SPR.get(file);
  if (!o) {
    o = { im: new Image(), ok: false, err: false }; SPR.set(file, o);
    o.im.onload = () => { o.ok = true; redraw && redraw(); }; o.im.onerror = () => { o.err = true; redraw && redraw(); };
    o.im.src = `assets/v2/decor/${file}.webp?v=${DECOR_V}`;
    if (SPR.size > SPR_MAX) for (const [k] of [...SPR].filter(([, q]) => (q.ok || q.err) && q.n < sprN - 400).sort((a, b) => a[1].n - b[1].n).slice(0, SPR.size - SPR_MAX)) SPR.delete(k);
  }
  o.n = ++sprN; return o;
}

// ---- fond (animaux, décor) : même liste de dessins que le fond figé ----
let BASE = null, BASEP = null;
export function loadBase(redraw) { if (!BASEP) BASEP = fetch('assets/v2/base_ops.json?v=2').then((r) => r.json()).then((j) => { BASE = j; redraw && redraw(); }).catch(() => {}); return BASEP; }
export function renderBase(c, x0, y0, w, h, landPath, seaPath, redraw) {
  if (!BASE) { loadBase(redraw); return false; }
  const need = [[], []]; let ok = true;
  [BASE.sea, BASE.land].forEach((L, k) => { for (const o of L) { const [fi, x, y, ow, a] = o, oh = ow * BASE.ar[fi]; if (x + ow / 2 < x0 || x - ow / 2 > x0 + w || y + oh * (1 - a) < y0 || y - oh * a > y0 + h) continue; const s = sprite(BASE.f[fi], redraw); if (!s.ok && !s.err) ok = false; need[k].push([s, x, y, ow, oh, a]); } });
  if (!ok) return false;
  need.forEach((L, k) => { if (!L.length) return; c.save(); if (k) c.clip(landPath); else c.clip(seaPath, 'evenodd'); for (const [s, x, y, ow, oh, a] of L) if (s.ok) c.drawImage(s.im, x - ow / 2, y - oh * a, ow, oh); c.restore(); });
  return true;
}
