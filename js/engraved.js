// Style « atlas gravé » : traits d'encre fins, lavis pâles, bâtiments vus en perspective cavalière.
// Inspiré des cartes du XVIIIᵉ siècle (Cassini, Vauban), mais en couleurs.
import { mulberry32 } from './geo.js';

const INK = '#3d2c1c';
const SOFT = 'rgba(61,44,28,0.55)';
const ROOFS = ['#d9917a', '#cf8266', '#e0a98a', '#c7826a'];
const WALL = '#f7efdb';
const GREEN = ['#a9c58a', '#bcd29a', '#97b87c'];

function make(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.lineJoin = 'round'; x.lineCap = 'round';
  draw(x, w, h);
  return c;
}

function line(c, pts, close, fill, lw, color = INK) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  c.lineWidth = lw; c.strokeStyle = color; c.stroke();
}

// ---------- sprites de décor ----------
function tree(color, shade, pine = false) {
  return make(48, 60, (c) => {
    c.strokeStyle = INK; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(24, 56); c.lineTo(24, 36); c.stroke();
    // ombre portée
    c.fillStyle = 'rgba(61,44,28,0.16)';
    c.beginPath(); c.ellipse(30, 56, 14, 4, 0, 0, Math.PI * 2); c.fill();
    if (pine) {
      for (let i = 0; i < 3; i++) {
        const y = 40 - i * 11, w = 15 - i * 3.5;
        line(c, [[24, y - 16], [24 + w, y], [24 - w, y]], true, i % 2 ? shade : color, 1.3);
      }
    } else {
      c.beginPath(); c.arc(24, 24, 17, 0, Math.PI * 2); c.fillStyle = color; c.fill();
      c.beginPath(); c.arc(24, 24, 17, -0.9, 2.3); c.lineTo(24, 24); c.closePath();
      c.fillStyle = shade; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
      c.beginPath(); c.arc(24, 24, 17, 0, Math.PI * 2); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
      c.lineWidth = 1; c.strokeStyle = SOFT;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(22 + i * 2, 25, 6 + i * 3, 0.3, 1.9); c.stroke(); }
    }
  });
}

function palm() {
  return make(52, 64, (c) => {
    c.strokeStyle = INK; c.lineWidth = 2;
    c.beginPath(); c.moveTo(26, 60); c.quadraticCurveTo(30, 40, 26, 24); c.stroke();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI + (i * Math.PI) / 6 - 0.1;
      c.beginPath(); c.moveTo(26, 24);
      c.quadraticCurveTo(26 + Math.cos(a) * 14, 14 + Math.sin(a) * 14, 26 + Math.cos(a) * 22, 26 + Math.sin(a) * 6 + 10);
      c.lineWidth = 3; c.strokeStyle = '#8fb06f'; c.stroke();
      c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
    }
  });
}

function bush() {
  return make(40, 30, (c) => {
    for (const [x, y, r] of [[13, 20, 8], [24, 16, 10], [31, 21, 7]]) {
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = '#b6cc92'; c.fill();
      c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
    }
  });
}

function hills() {
  return make(60, 34, (c) => {
    c.beginPath(); c.moveTo(4, 30); c.quadraticCurveTo(30, -8, 56, 30);
    c.fillStyle = '#eadcb8'; c.fill(); c.lineWidth = 1.3; c.strokeStyle = INK; c.stroke();
    c.lineWidth = 1; c.strokeStyle = SOFT;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(30 + i * 3.5, 12 + i * 2); c.lineTo(32 + i * 4.5, 29); c.stroke(); }
  });
}

function parcels(a, b) {
  return make(70, 44, (c) => {
    const quad = [[8, 38], [20, 6], [62, 6], [50, 38]];
    c.save();
    c.beginPath(); quad.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    c.fillStyle = a; c.fill(); c.clip();
    c.strokeStyle = b; c.lineWidth = 1.2;
    for (let i = -10; i < 24; i++) { c.beginPath(); c.moveTo(8 + i * 3.4, 40); c.lineTo(20 + i * 3.4, 4); c.stroke(); }
    c.restore();
    line(c, quad, true, null, 1.3);
  });
}

function tuft() {
  return make(30, 24, (c) => {
    c.strokeStyle = '#7d8a4e'; c.lineWidth = 1.5;
    for (const [x, h] of [[9, 10], [14, 14], [19, 11]]) { c.beginPath(); c.moveTo(x, 20); c.lineTo(x + (x % 2 ? 2 : -2), 20 - h); c.stroke(); }
  });
}

function dune() {
  return make(54, 26, (c) => {
    c.strokeStyle = 'rgba(120,88,40,0.8)'; c.lineWidth = 1.3;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(4, 10 + k * 5); c.quadraticCurveTo(18, 0 + k * 5, 28, 10 + k * 4); c.quadraticCurveTo(38, 18 + k * 2, 50, 12 + k * 4); c.stroke(); }
  });
}

function galleon() {
  return make(88, 84, (c) => {
    c.beginPath(); c.moveTo(8, 56); c.lineTo(80, 56); c.quadraticCurveTo(72, 76, 52, 78); c.lineTo(24, 78); c.quadraticCurveTo(12, 72, 8, 56);
    c.fillStyle = '#b98a58'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
    for (const [x, top, w] of [[26, 8, 20], [48, 2, 24], [68, 18, 14]]) {
      c.beginPath(); c.moveTo(x, 56); c.lineTo(x, top); c.lineWidth = 1.4; c.stroke();
      c.beginPath(); c.moveTo(x - w / 2, top + 6); c.quadraticCurveTo(x, top + 24, x + w / 2, top + 6);
      c.lineTo(x + w / 2, top + 30); c.quadraticCurveTo(x, top + 38, x - w / 2, top + 30); c.closePath();
      c.fillStyle = '#fbf6e6'; c.fill(); c.lineWidth = 1.1; c.stroke();
    }
    c.strokeStyle = SOFT; c.lineWidth = 1;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(4 + i * 4, 82 - i); c.quadraticCurveTo(44, 90, 84 - i * 4, 82 - i); c.stroke(); }
  });
}

export function buildEngravedSprites() {
  return {
    broad: [tree('#a9c58a', '#7fa468'), tree('#b9cf92', '#8aaa6c'), tree('#c9c07a', '#a39a52'), tree('#d6a56a', '#b27c44')],
    pine: [tree('#8fb48a', '#5f8a66', true), tree('#9bbb8e', '#6a9470', true)],
    palm: [palm()],
    bush: [bush()],
    dune: [dune()],
    field: [parcels('#e3dc9c', '#b9ad62'), parcels('#c9dba0', '#97ad66'), parcels('#e8cfa0', '#c29a62')],
    tuft: [tuft()],
    hill: [hills()],
    ship: [galleon()],
  };
}

// ---------- relief : collines hachurées ----------
export function drawHill(c, x, y, w, snow) {
  const h = w * 0.62;
  c.beginPath();
  c.moveTo(x - w / 2, y + h / 2);
  c.quadraticCurveTo(x - w * 0.08, y - h * 0.85, x + w * 0.04, y - h / 2);
  c.quadraticCurveTo(x + w * 0.22, y - h * 0.6, x + w / 2, y + h / 2);
  c.closePath();
  c.fillStyle = snow ? '#f1ece0' : '#e8d9b4';
  c.fill();
  c.lineWidth = 1.1; c.strokeStyle = INK; c.stroke();
  if (w < 5) return;
  c.lineWidth = 0.9; c.strokeStyle = 'rgba(61,44,28,0.6)';
  const n = Math.max(3, Math.round(w / 3));
  c.beginPath();
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1);
    const x0 = x + w * 0.02 + t * w * 0.46;
    c.moveTo(x0 - w * 0.03, y - h * 0.4 + t * h * 0.55);
    c.lineTo(x0, y + h / 2 - 1);
  }
  c.stroke();
}

// ---------- bâtiments ----------
function house(c, x, y, w, h, roof) {
  // façade + toit en pente + pignon
  c.beginPath(); c.rect(x - w / 2, y - h, w, h); c.fillStyle = WALL; c.fill();
  c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
  c.beginPath();
  c.moveTo(x - w * 0.6, y - h); c.lineTo(x - w * 0.1, y - h * 1.75); c.lineTo(x + w * 0.7, y - h * 1.75); c.lineTo(x + w * 0.6, y - h); c.closePath();
  c.fillStyle = roof; c.fill(); c.stroke();
  c.lineWidth = 0.6; c.strokeStyle = 'rgba(61,44,28,0.5)';
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x - w * 0.5 + i * w * 0.2, y - h * 1.02); c.lineTo(x - w * 0.05 + i * w * 0.2, y - h * 1.72); c.stroke(); }
}

function spire(c, x, y, w, h, roof) {
  c.beginPath(); c.rect(x - w / 2, y - h, w, h); c.fillStyle = WALL; c.fill();
  c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.moveTo(x - w * 0.62, y - h); c.lineTo(x, y - h - w * 2.3); c.lineTo(x + w * 0.62, y - h); c.closePath();
  c.fillStyle = roof; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x, y - h - w * 2.3); c.lineTo(x, y - h - w * 3); c.stroke();
  c.beginPath(); c.moveTo(x - w * 0.25, y - h - w * 2.7); c.lineTo(x + w * 0.25, y - h - w * 2.7); c.stroke();
}

function dome(c, x, y, w, h) {
  c.beginPath(); c.rect(x - w / 2, y - h, w, h); c.fillStyle = WALL; c.fill(); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.arc(x, y - h, w * 0.58, Math.PI, 0); c.closePath(); c.fillStyle = '#e8c870'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x, y - h - w * 0.58); c.lineTo(x, y - h - w * 0.95); c.stroke();
}

function star(c, cx, cy, r, points, inner, fill, lw) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.62;
    if (i) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
}

function wall(c, cx, cy, rx, ry, towers, lw) {
  c.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const k = 1 + 0.07 * Math.sin(a * 3 + 1);
    const px = cx + Math.cos(a) * rx * k, py = cy + Math.sin(a) * ry * k;
    if (i) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.fillStyle = 'rgba(247,239,219,0.65)'; c.fill();
  c.lineWidth = lw * 1.6; c.strokeStyle = INK; c.stroke();
  for (let i = 0; i < towers; i++) {
    const a = (i / towers) * Math.PI * 2 + 0.3;
    const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
    c.beginPath(); c.arc(px, py, rx * 0.075, 0, Math.PI * 2); c.fillStyle = '#efe3c4'; c.fill(); c.lineWidth = lw; c.stroke();
  }
}

function water(c, cx, cy, rx, ry) {
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = '#bcd6e2'; c.fill();
  c.lineWidth = 0.8; c.strokeStyle = 'rgba(61,44,28,0.7)'; c.stroke();
  c.strokeStyle = 'rgba(70,110,150,0.6)';
  for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(cx - rx * 0.6, cy + i * ry * 0.4); c.lineTo(cx + rx * 0.6, cy + i * ry * 0.4); c.stroke(); }
}

function shipSmall(c, x, y, s) {
  c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.1); c.lineTo(x + s * 0.5, y - s * 0.1);
  c.quadraticCurveTo(x + s * 0.4, y + s * 0.14, x + s * 0.15, y + s * 0.15); c.lineTo(x - s * 0.2, y + s * 0.15); c.closePath();
  c.fillStyle = '#b98a58'; c.fill(); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
  for (const dx of [-0.15, 0.15]) {
    c.beginPath(); c.moveTo(x + dx * s, y - s * 0.1); c.lineTo(x + dx * s, y - s * 0.62); c.stroke();
    c.beginPath(); c.moveTo(x + dx * s, y - s * 0.58); c.quadraticCurveTo(x + dx * s + s * 0.2, y - s * 0.35, x + dx * s, y - s * 0.14); c.closePath();
    c.fillStyle = '#fbf6e6'; c.fill(); c.stroke();
  }
}

function miniTree(c, x, y, r) {
  c.beginPath(); c.arc(x, y - r * 1.3, r, 0, Math.PI * 2); c.fillStyle = GREEN[Math.abs(Math.round(x * 7 + y * 3)) % 3]; c.fill();
  c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.moveTo(x, y - r * 0.3); c.lineTo(x, y); c.stroke();
}

function parcel(c, x, y, w, h, a, b, lw) {
  const k = w * 0.25;
  const pts = [[x - w / 2, y], [x - w / 2 + k, y - h], [x + w / 2, y - h], [x + w / 2 - k, y]];
  c.save();
  c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath();
  c.fillStyle = a; c.fill(); c.clip();
  c.strokeStyle = b; c.lineWidth = Math.max(0.6, w * 0.03);
  for (let i = -8; i < 16; i++) { c.beginPath(); c.moveTo(x - w / 2 + i * w * 0.08, y); c.lineTo(x - w / 2 + k + i * w * 0.08, y - h); c.stroke(); }
  c.restore();
  line(c, pts, true, null, lw);
}

function hash(n) { const r = mulberry32(n * 9973 + 11); return r; }

const ENGRAVED = {
  none(c, S, lw) {
    house(c, -S * 0.1, S * 0.3, S * 0.14, S * 0.09, ROOFS[0]);
    house(c, S * 0.14, S * 0.34, S * 0.12, S * 0.08, ROOFS[1]);
  },
  village(c, S, lw, seed) {
    const r = hash(seed);
    const pos = [[-0.28, 0.26], [0.0, 0.2], [0.26, 0.28], [-0.14, 0.38], [0.14, 0.4]];
    pos.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => house(c, S * x, S * y, S * (0.15 + r() * 0.04), S * (0.09 + r() * 0.03), ROOFS[i % 4]));
    miniTree(c, -S * 0.42, S * 0.34, S * 0.05);
    miniTree(c, S * 0.42, S * 0.36, S * 0.05);
  },
  town(c, S, lw, seed) {
    const r = hash(seed);
    const rows = [[-0.34, 0.2], [-0.12, 0.17], [0.3, 0.2], [-0.4, 0.34], [-0.2, 0.32], [0.02, 0.3], [0.22, 0.34], [0.4, 0.34], [-0.06, 0.44], [0.16, 0.46]];
    spire(c, S * 0.1, S * 0.25, S * 0.07, S * 0.14, ROOFS[0]);
    rows.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => house(c, S * x, S * y, S * (0.13 + r() * 0.03), S * (0.08 + r() * 0.03), ROOFS[i % 4]));
  },
  city(c, S, lw, seed) {
    const r = hash(seed);
    wall(c, 0, S * 0.26, S * 0.5, S * 0.26, 9, lw);
    spire(c, -S * 0.2, S * 0.24, S * 0.06, S * 0.14, ROOFS[0]);
    dome(c, S * 0.12, S * 0.24, S * 0.1, S * 0.14);
    const rows = [[-0.38, 0.22], [-0.04, 0.2], [0.34, 0.23], [-0.3, 0.32], [-0.08, 0.3], [0.22, 0.32], [0.4, 0.34], [-0.4, 0.38], [-0.18, 0.4], [0.06, 0.4], [0.28, 0.42]];
    rows.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => house(c, S * x, S * y, S * (0.11 + r() * 0.03), S * (0.07 + r() * 0.03), ROOFS[i % 4]));
  },
  fort(c, S, lw) {
    star(c, 0, S * 0.26, S * 0.3, 4, 0.62, '#efe3c4', lw * 1.4);
    star(c, 0, S * 0.26, S * 0.18, 4, 0.7, '#e1d3ab', lw);
    house(c, 0, S * 0.3, S * 0.14, S * 0.09, ROOFS[1]);
  },
  fortress(c, S, lw) {
    star(c, 0, S * 0.26, S * 0.46, 6, 0.6, 'rgba(188,214,226,0.9)', lw * 1.2);
    star(c, 0, S * 0.26, S * 0.38, 6, 0.6, '#efe3c4', lw * 1.5);
    star(c, 0, S * 0.26, S * 0.26, 6, 0.68, '#e1d3ab', lw);
    house(c, -S * 0.06, S * 0.26, S * 0.12, S * 0.08, ROOFS[0]);
    spire(c, S * 0.1, S * 0.3, S * 0.05, S * 0.1, ROOFS[2]);
  },
  tradingPost(c, S, lw) {
    house(c, -S * 0.08, S * 0.32, S * 0.3, S * 0.1, ROOFS[3]);
    house(c, S * 0.24, S * 0.36, S * 0.14, S * 0.08, ROOFS[1]);
    for (const [x, y] of [[-0.34, 0.38], [-0.28, 0.42]]) { c.beginPath(); c.rect(S * x, S * y - S * 0.05, S * 0.06, S * 0.05); c.fillStyle = '#c9a56a'; c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke(); }
  },
  port(c, S, lw) {
    water(c, S * 0.1, S * 0.4, S * 0.4, S * 0.12);
    house(c, -S * 0.28, S * 0.24, S * 0.16, S * 0.09, ROOFS[0]);
    house(c, -S * 0.06, S * 0.2, S * 0.14, S * 0.08, ROOFS[1]);
    spire(c, S * 0.2, S * 0.22, S * 0.05, S * 0.1, ROOFS[2]);
    shipSmall(c, S * 0.1, S * 0.42, S * 0.44);
  },
  pont(c, S, lw) {
    water(c, 0, S * 0.3, S * 0.5, S * 0.14);
    c.beginPath(); c.moveTo(-S * 0.46, S * 0.2); c.quadraticCurveTo(0, S * 0.04, S * 0.46, S * 0.2); c.lineTo(S * 0.46, S * 0.3); c.lineTo(-S * 0.46, S * 0.3); c.closePath();
    c.fillStyle = '#efe3c4'; c.fill(); c.lineWidth = lw * 1.3; c.strokeStyle = INK; c.stroke();
    for (const x of [-0.24, 0, 0.24]) { c.beginPath(); c.arc(S * x, S * 0.3, S * 0.09, Math.PI, 0); c.fillStyle = '#9fc0d4'; c.fill(); c.lineWidth = lw; c.stroke(); }
  },
  ferme(c, S, lw, seed, level) {
    parcel(c, -S * 0.18, S * 0.22, S * 0.44, S * 0.18, '#e3dc9c', '#b9ad62', lw);
    parcel(c, S * 0.18, S * 0.36, S * 0.5, S * 0.18, '#c9dba0', '#97ad66', lw);
    parcel(c, S * 0.2, S * 0.08, S * 0.34, S * 0.14, '#e8cfa0', '#c29a62', lw);
    house(c, -S * 0.34, S * 0.04, S * 0.14, S * 0.08, ROOFS[0]);
    if (level > 1) house(c, S * 0.4, S * 0.2, S * 0.12, S * 0.07, ROOFS[2]);
  },
  plantation(c, S, lw, seed, level) {
    for (let row = 0; row < (level > 1 ? 3 : 2); row++) for (let i = 0; i < 5; i++) miniTree(c, -S * 0.34 + i * S * 0.17 + (row % 2) * S * 0.08, S * (0.2 + row * 0.12), S * 0.055);
    house(c, S * 0.4, S * 0.3, S * 0.14, S * 0.08, ROOFS[1]);
  },
  mine(c, S, lw, seed, level) {
    drawHill(c, 0, S * 0.2, S * 0.9, false);
    c.beginPath(); c.moveTo(-S * 0.08, S * 0.38); c.lineTo(-S * 0.08, S * 0.24); c.quadraticCurveTo(0, S * 0.14, S * 0.08, S * 0.24); c.lineTo(S * 0.08, S * 0.38); c.closePath();
    c.fillStyle = '#3a2c1e'; c.fill();
    if (level > 1) house(c, -S * 0.36, S * 0.38, S * 0.12, S * 0.07, ROOFS[0]);
  },
  saline(c, S, lw, seed, level) {
    parcel(c, -S * 0.2, S * 0.2, S * 0.42, S * 0.13, '#f4f6f2', '#9fb8c4', lw);
    parcel(c, S * 0.2, S * 0.2, S * 0.42, S * 0.13, '#f4f6f2', '#9fb8c4', lw);
    parcel(c, 0, S * 0.38, S * 0.52, S * 0.14, '#f4f6f2', '#9fb8c4', lw);
    house(c, -S * 0.4, S * 0.1, S * 0.12, S * 0.07, ROOFS[1]);
  },
  perles(c, S, lw, seed, level) {
    water(c, 0, S * 0.3, S * 0.48, S * 0.18);
    shipSmall(c, 0, S * 0.32, S * 0.4);
    for (const [x, y] of [[-0.32, 0.28], [0.3, 0.24], [0.22, 0.38]]) { c.beginPath(); c.arc(S * x, S * y, S * 0.025, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke(); }
  },
  foret(c, S, lw, seed, level) {
    const t = [[-0.3, 0.3], [-0.08, 0.24], [0.2, 0.3], [0.38, 0.34], [-0.22, 0.42], [0.06, 0.42], [0.28, 0.44]];
    t.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => miniTree(c, S * x, S * y, S * 0.085));
    if (level > 1) house(c, S * 0.04, S * 0.12, S * 0.13, S * 0.07, ROOFS[2]);
  },
};

let seedCounter = 0;
export function drawEngravedScene(c, key, S, level = 1, seed = 0) {
  const lw = Math.max(0.7, S * 0.016);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.ellipse(0, S * 0.4, S * 0.46, S * 0.08, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(61,44,28,0.12)'; c.fill();
  (ENGRAVED[key] || ENGRAVED.none)(c, S, lw, seed || ++seedCounter, level);
}

export function drawEngravedFlag(c, x, y, h, color) {
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
  const w = h * 0.55;
  c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + w * 0.5, y - h - h * 0.06, x + w, y - h + h * 0.08);
  c.lineTo(x + w * 0.78, y - h + h * 0.2); c.lineTo(x + w, y - h + h * 0.32);
  c.quadraticCurveTo(x + w * 0.5, y - h + h * 0.22, x, y - h + h * 0.3); c.closePath();
  c.fillStyle = color; c.fill(); c.lineWidth = 0.9; c.strokeStyle = INK; c.stroke();
}
