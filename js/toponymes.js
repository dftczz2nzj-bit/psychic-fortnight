// Noms de la carte selon le zoom : puissances, sous-continents, régions, mers, fleuves, massifs, déserts, îles, lacs, routes historiques.
import { project, clamp, WORLD_W, WORLD_H } from './geo.js';
import { RIVERS } from './data/relief.js';
import { ROUTES_HIST } from './data/routes_hist.js';
import { REGION_LABELS } from './data/labels.js';
import { POLITIES } from './data/polities.js';

const F = "Georgia,'Times New Roman',serif", H = 'rgba(247,238,212,0.85)', H2 = 'rgba(247,238,212,0.5)';
// grands ensembles, vus de loin
const CONT = [['Inde', 22, 78.5], ['Chine', 31.5, 111], ['Arabie', 22, 46], ['Perse', 32.5, 55], ['Asie centrale', 43.5, 69], ['Insulinde', -1.5, 113], ['Indochine', 16.5, 102.5], ['Mongolie', 46, 104], ['Tibet', 32, 88], ['Afrique', 9, 37], ['Japon', 37.3, 139]];
// massifs et déserts : nom, tracé (lat, lon), 1 = visible dès la vue de région
const MASS = [['Himalaya', [[33.5, 77], [29.6, 82.5], [28, 87.5], [28.2, 93]], 1], ['Karakoram', [[36.6, 73.8], [35.4, 77.6]], 1], ['Hindou Kouch', [[34.7, 67.6], [36.3, 72.2]], 1], ['Tian Shan', [[41.3, 74.5], [42.6, 80], [43.3, 86]], 1], ['Kunlun', [[36.2, 79.5], [36.2, 86], [35.6, 93]], 1], ['Altaï', [[49, 87.5], [46, 93]], 1],
  ['Zagros', [[35, 46.8], [31.8, 50.2], [28.8, 53.2]], 1], ['Caucase', [[43.6, 40.5], [42.6, 44.5], [41.2, 48.2]], 1], ['Monts Taurus', [[36.7, 30.5], [37.2, 34], [38, 38]], 2], ['Elbourz', [[36.7, 50], [36.2, 54]], 2], ['Ghats occidentaux', [[19.5, 73.6], [15, 74.5], [10.6, 76.9]], 2], ['Ghats orientaux', [[13.5, 79], [18.3, 82.8]], 2],
  ['Monts Vindhya', [[22.7, 75], [23.8, 80.5]], 2], ['Monts Aravalli', [[24.6, 72.9], [27.4, 75.9]], 2], ['Pamir', [[38.3, 71.8], [38.3, 74.6]], 2], ['Monts Soulaïman', [[32, 69.8], [29.4, 69.6]], 2], ['Qinling', [[33.9, 105.8], [33.7, 110.5]], 2], ['Hengduan', [[31, 98.8], [26.5, 99.4]], 2], ['Cordillère annamitique', [[19.5, 103.8], [16, 107.2], [12.8, 108.6]], 2],
  ['Grand Khingan', [[51, 122], [46.5, 119.8]], 2], ['Monts Barisan', [[1.5, 99.5], [-4.5, 103.6]], 2], ['Alpes japonaises', [[36.9, 137.8], [35.3, 138]], 2], ['Hauts plateaux d’Abyssinie', [[13.5, 38.3], [7.5, 38.6]], 2], ['Monts du Hedjaz', [[26.5, 37.2], [21.5, 40.6], [18.5, 42.2]], 2],
  ['Taklamakan', [[38.9, 78.5], [39.1, 86.5]], 1], ['Rub al-Khali', [[19.2, 47.5], [20.5, 54]], 1], ['Karakoum', [[39.8, 56.5], [39.2, 61.5]], 1], ['Kyzylkoum', [[42.5, 61.5], [41.8, 65.5]], 2], ['Désert du Thar', [[26.4, 69.8], [27.6, 73]], 2], ['Grand Néfoud', [[28.4, 39.2], [28.2, 43]], 2], ['Dacht-e Kavir', [[34.8, 52.2], [34.6, 56.5]], 2], ['Dacht-e Lout', [[31.8, 57.6], [29.6, 59.2]], 2]];
// îles et lacs : nom, lat, lon, zoom minimal, eau ?
const PTS = [['Honshū', 36.2, 138.9, 14], ['Kyūshū', 32.6, 131, 14], ['Shikoku', 33.7, 133.6, 20], ['Hokkaidō', 43.4, 142.8, 12], ['Hainan', 19.2, 109.8, 12], ['Luçon', 16.8, 121.2, 12], ['Mindanao', 7.7, 124.8, 12], ['Socotra', 12.5, 53.9, 12], ['Îles Andaman', 12.3, 92.8, 14], ['Îles Nicobar', 7.9, 93.6, 18], ['Maldives', 4.2, 73.4, 12], ['Laquedives', 10.8, 72.6, 14], ['Bali', -8.4, 115.1, 20], ['Timor', -9.2, 125, 12], ['Halmahera', 0.8, 127.9, 16], ['Ceram', -3.1, 129.4, 16], ['Flores', -8.6, 121.2, 18], ['Chypre', 35, 33.2, 14], ['Zanzibar', -6.1, 39.4, 20], ['Îles Ryūkyū', 26.5, 128, 14], ['Chejudo', 33.4, 126.5, 22],
  ['Lac Balkhach', 46.4, 74.5, 12, 1], ['Lac de Van', 38.6, 42.8, 22, 1], ['Lac d’Ourmia', 37.7, 45.4, 22, 1], ['Lac Victoria', -1, 33, 12, 1], ['Lac Tana', 12, 37.3, 22, 1], ['Lac Kokonor', 36.9, 100.2, 18, 1], ['Lac Issyk-Koul', 42.4, 77.3, 18, 1], ['Tonlé Sap', 12.9, 104, 18, 1]];
const BIG = new Set(['Fleuve Jaune', 'Gange', 'Mékong', 'Yangzi Jiang', 'Euphrate', 'Indus', 'Nil', 'Irrawaddy', 'Tigre', 'Brahmapoutre', 'Amou-Daria', 'Syr-Daria', 'Salouen', 'Amour', 'Godavari']);

function smooth(P, n) { for (let k = 0; k < n; k++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(P[P.length - 1]); P = o; } return P; }
const line = (P) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, len = 0; P.forEach((p, i) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (i) len += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); }); return { P, x0, y0, x1, y1, len }; };
let D = null;
function data(sites) {
  if (D) return D;
  const riv = new Map(); for (const R of RIVERS) { if (!R.name) continue; if (!riv.has(R.name)) riv.set(R.name, []); riv.get(R.name).push(line(smooth(R.pts.map(([a, b]) => project(a, b)), 1))); }
  for (const L of riv.values()) L.sort((a, b) => b.len - a.len);
  const by = new Map(sites.map((s) => [s.name, s]));
  return (D = { riv: [...riv].sort((a, b) => b[1][0].len - a[1][0].len), mass: MASS.map(([n, p, l]) => [n, line(smooth(p.map(([a, b]) => project(a, b)), 3)), l]), pts: PTS.map(([n, a, b, z, w]) => [n, ...project(a, b), z, w]), cont: CONT.map(([n, a, b]) => [n, ...project(a, b)]), reg: REGION_LABELS.map(([n, a, b, k]) => [n, ...project(a, b), k]),
    routes: ROUTES_HIST.map((R) => { const P = R.etapes.map((n) => by.get(n)).filter(Boolean); return [R.nom.replace(/ \(.*/, ''), P.slice(1).map((q, i) => line([[P[i].x, P[i].y], [q.x, q.y]])).sort((a, b) => b.len - a.len)]; }) });
}
const wid = new Map();
function widths(ctx, font, text) { const k = font + '|' + text; let w = wid.get(k); if (!w) { if (wid.size > 3000) wid.clear(); ctx.font = font; w = [...text].map((c) => ctx.measureText(c).width); wid.set(k, w); } return w; }

/** Un tracé de noms pour une image : mémorise les places prises pour que deux noms ne se couvrent jamais. */
export class Toponymes {
  constructor(r) { this.r = r; this.boxes = []; }
  hit(b) { for (const q of this.boxes) if (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) return true; return false; }

  /** Écrit un nom le long d'un tracé (coordonnées du monde). */
  along(L, text, font, size, fill, sp, off = 0) {
    const { ctx, cam } = this.r, s = cam.scale, vx0 = cam.cx - cam.w / 2 / s, vx1 = cam.cx + cam.w / 2 / s, vy0 = cam.cy - cam.h / 2 / s, vy1 = cam.cy + cam.h / 2 / s;
    if (L.x1 < vx0 || L.x0 > vx1 || L.y1 < vy0 || L.y0 > vy1) return false;
    const W = widths(ctx, font, text), T = W.reduce((a, b) => a + b + sp, 0); if (L.len * s < T * 1.02) return false;
    const P = L.P.map((q) => cam.toScreen(q[0], q[1])), cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const tot = cum[cum.length - 1], at = (d) => { let lo = 1, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; } const t = (d - cum[lo - 1]) / ((cum[lo] - cum[lo - 1]) || 1); return [P[lo - 1][0] + (P[lo][0] - P[lo - 1][0]) * t, P[lo - 1][1] + (P[lo][1] - P[lo - 1][1]) * t]; };
    const n = Math.min(24, Math.max(3, Math.round(tot / 90))), order = [...Array(n + 1).keys()].sort((a, b) => Math.abs(a - n / 2) - Math.abs(b - n / 2));
    for (const k of order) {
      const f = k / n * (tot - T), a = at(f), b = at(f + T); if (Math.min(a[0], b[0]) < 6 || Math.max(a[0], b[0]) > cam.w - 6 || Math.min(a[1], b[1]) < 6 || Math.max(a[1], b[1]) > cam.h - 6) continue;
      const rev = b[0] < a[0], pos = []; let d = 0, turn = 0, pa = null, ok = true;
      for (let i = 0; i < W.length; i++) { const w = W[i] + sp, m = rev ? f + T - d - w / 2 : f + d + w / 2, q = at(m), q1 = at(Math.max(0, m - 9)), q2 = at(Math.min(tot, m + 9)); let an = Math.atan2(q2[1] - q1[1], q2[0] - q1[0]); if (rev) an += Math.PI; if (pa != null) turn = Math.max(turn, Math.abs((((an - pa + Math.PI * 3) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI)); pa = an; pos.push([q[0], q[1], an]); d += w; if (turn > 0.5) { ok = false; break; } }
      if (!ok) continue; const z = size * 0.55, bs = pos.map((p) => { const X = p[0] - Math.sin(p[2]) * off, Y = p[1] + Math.cos(p[2]) * off; return [X - z, Y - z, X + z, Y + z]; }); if (bs.some((q) => this.hit(q))) continue;
      this.boxes.push(...bs); const ch = [...text]; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 3.2; ctx.strokeStyle = H; ctx.fillStyle = fill;
      for (const pass of [0, 1]) pos.forEach((p, i) => { ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]); if (pass) ctx.fillText(ch[i], 0, off); else ctx.strokeText(ch[i], 0, off); ctx.restore(); });
      return true;
    }
    return false;
  }

  /** Écrit un nom à plat, lettres espacées. */
  flat(x, y, text, font, size, fill, halo, sp) {
    const { ctx, cam } = this.r, [sx, sy] = cam.toScreen(x, y); if (sx < -80 || sx > cam.w + 80 || sy < 0 || sy > cam.h || y < 0.6 || y > WORLD_H - 0.6 || x < 1 || x > WORLD_W - 1) return false;
    const W = widths(ctx, font, text), w = W.reduce((a, b) => a + b + sp, -sp), b = [sx - w / 2 - 4, sy - size * 0.6, sx + w / 2 + 4, sy + size * 0.6]; if (b[2] < 30 || b[0] > cam.w - 30 || this.hit(b)) return false;
    this.boxes.push(b); const ch = [...text]; ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = halo; ctx.fillStyle = fill;
    for (const pass of [0, 1]) { let cx = sx - w / 2; ch.forEach((c, i) => { if (pass) ctx.fillText(c, cx, sy); else ctx.strokeText(c, cx, sy); cx += W[i] + sp; }); }
    return true;
  }

  /** Centre et taille de chaque puissance, d'après les lieux que le joueur connaît. */
  powers() {
    const g = this.r.game, k = `${g._ov}|${g.t}|${g.fogVer || 0}`; if (this.pk === k && this.pg === g) return this.pw; this.pk = k; this.pg = g;
    const by = new Map(); for (const s of g.sites) if (s.owner && s.kind !== 'pont' && s.kind !== 'mer' && this.r.siteShown(s)) { if (!by.has(s.owner)) by.set(s.owner, []); by.get(s.owner).push(s); }
    const out = []; for (const [id, S] of by) { let b = S[0], bn = -1; for (const s of S) { let n = 0; for (const t of S) if (Math.hypot(t.x - s.x, t.y - s.y) < 9) n++; if (n > bn) { bn = n; b = s; } } const C = S.filter((t) => Math.hypot(t.x - b.x, t.y - b.y) < 10); out.push({ id, n: S.length, x: C.reduce((a, s) => a + s.x, 0) / C.length, y: C.reduce((a, s) => a + s.y, 0) / C.length }); }
    return (this.pw = out.sort((a, b) => b.n - a.n));
  }
  color(id, l = 26) { const h = POLITIES[id].hsl; return `hsl(${h[0]} ${Math.min(85, h[1])}% ${l}%)`; }

  /** Avant les noms de villes : les puissances, maîtresses de la vue tant qu'on est loin. */
  before() {
    this.boxes = []; const s = this.r.cam.scale; if (s >= 22) return this.boxes;
    for (const o of this.powers()) { if (o.n < (s < 9 ? 8 : 3)) continue; const sz = clamp(7 + Math.sqrt(o.n) * (s < 9 ? 0.65 : 1), 10.5, 22); this.flat(o.x, o.y, POLITIES[o.id].short.toUpperCase(), `700 ${sz}px ${F}`, sz, this.color(o.id), H, s < 9 ? 1.5 : 3); }
    return this.boxes;
  }

  /** Après les noms de villes : la géographie. */
  after() {
    const s = this.r.cam.scale, d = data(this.r.game.sites);
    const seas = () => { const z = clamp(s * 0.62, 11, 17); for (const [n, x, y, k] of d.reg) if (k === 'sea') this.flat(x, y, n, `italic ${z}px ${F}`, z, 'rgba(40,86,125,0.9)', 'rgba(235,235,215,0.5)', 2); };
    const land = (up, a) => { for (const [n, x, y, k] of d.reg) if (k === 'land') this.flat(x, y, up ? n.toUpperCase() : n, `${up ? '' : 'italic '}600 12px ${F}`, 12, `rgba(86,62,34,${a})`, up ? H2 : H, up ? 5 : 2); };
    const river = (all, z) => { for (const [n, L] of d.riv) { if (!all && !BIG.has(n)) continue; for (let i = 0; i < Math.min(4, L.length); i++) if (this.along(L[i], n, `italic 600 ${z}px ${F}`, z, '#1f5f86', 1.2)) break; } };
    const mass = (lv, z) => { for (const [n, L, l] of d.mass) if (l <= lv) this.along(L, n, `600 ${z}px ${F}`, z, '#6b4423', s < 20 ? 1.5 : 4); };
    const pts = () => { for (const [n, x, y, z, w] of d.pts) if (s >= z) this.flat(x, y, n, `italic 600 11.5px ${F}`, 12, w ? '#1f5f86' : 'rgba(86,62,34,0.9)', H, 1); };
    if (s < 9) { for (const [n, x, y] of d.cont) this.flat(x, y, n.toUpperCase(), `500 10px ${F}`, 10, 'rgba(86,62,34,0.75)', H2, 4); seas(); return; }
    if (s < 22) { mass(1, 12); river(false, 11.5); land(false, 0.8); pts(); seas(); return; }
    for (const [n, L] of d.routes) for (const q of L) if (this.along(q, n, `italic 600 11px ${F}`, 11, '#8a2f1c', 0.8, -9)) break;
    mass(2, 13); river(true, 12); pts(); if (s < 45) land(true, 0.6); seas();
  }
}
