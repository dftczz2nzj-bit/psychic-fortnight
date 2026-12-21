// Petits dessins pré-rendus (arbres, dunes, champs, navires…) réutilisés des milliers de fois.
import { mulberry32 } from './geo.js';

const OUT = '#33281a';

function make(w, h, draw) {
  const c = document.createElement('canvas');
  const Q = 3; c.width = w * Q; c.height = h * Q;   // 3× : reste net aux forts zooms
  const ctx = c.getContext('2d'); ctx.scale(Q, Q);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx, w, h);
  return c;
}

function blob(c, x, y, r, fill, stroke) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.4; c.stroke(); }
}

function broadleaf(dark, light, edge) {
  return make(64, 80, (c) => {
    c.fillStyle = '#6b4a2b';
    c.fillRect(29, 46, 6, 28);
    c.strokeStyle = OUT; c.lineWidth = 1.2; c.strokeRect(29, 46, 6, 28);
    blob(c, 20, 40, 15, dark, edge);
    blob(c, 44, 40, 15, dark, edge);
    blob(c, 32, 24, 19, dark, edge);
    blob(c, 28, 20, 11, light);
    blob(c, 42, 36, 7, light);
  });
}

function pine(dark, light) {
  return make(56, 84, (c) => {
    c.fillStyle = '#6b4a2b';
    c.fillRect(25, 66, 6, 14);
    for (let i = 0; i < 4; i++) {
      const y = 10 + i * 15;
      const w = 12 + i * 5;
      c.beginPath();
      c.moveTo(28, y - 6); c.lineTo(28 + w, y + 18); c.lineTo(28 - w, y + 18); c.closePath();
      c.fillStyle = i % 2 ? dark : light;
      c.fill();
      c.strokeStyle = OUT; c.lineWidth = 1.1; c.stroke();
    }
  });
}

function palm() {
  return make(72, 84, (c) => {
    c.strokeStyle = '#7a5530'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(34, 80); c.quadraticCurveTo(40, 50, 36, 28); c.stroke();
    c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
    const tips = [[6, 36], [14, 14], [36, 6], [58, 14], [66, 36], [48, 30], [24, 30]];
    for (const [x, y] of tips) {
      c.beginPath(); c.moveTo(36, 28); c.quadraticCurveTo((36 + x) / 2, Math.min(y, 28) - 12, x, y);
      c.strokeStyle = '#2f7a35'; c.lineWidth = 5; c.stroke();
      c.strokeStyle = '#5fae4a'; c.lineWidth = 2.2; c.stroke();
    }
    blob(c, 36, 30, 3.5, '#6b4a2b');
  });
}

function bush(fill, light) {
  return make(56, 40, (c) => {
    blob(c, 18, 26, 12, fill, OUT);
    blob(c, 36, 25, 13, fill, OUT);
    blob(c, 27, 18, 11, fill, OUT);
    blob(c, 24, 15, 5, light);
  });
}

function dune() {
  return make(80, 44, (c) => {
    c.beginPath();
    c.moveTo(4, 36); c.quadraticCurveTo(26, 4, 46, 20); c.quadraticCurveTo(60, 32, 76, 36); c.closePath();
    c.fillStyle = '#e9cf93'; c.fill();
    c.beginPath();
    c.moveTo(46, 20); c.quadraticCurveTo(60, 32, 76, 36); c.lineTo(40, 36); c.closePath();
    c.fillStyle = '#c9a863'; c.fill();
    c.strokeStyle = 'rgba(100,70,30,0.7)'; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(4, 36); c.quadraticCurveTo(26, 4, 46, 20); c.quadraticCurveTo(60, 32, 76, 36); c.stroke();
  });
}

function field(a, b) {
  return make(96, 56, (c) => {
    c.save();
    c.beginPath(); c.moveTo(10, 40); c.lineTo(34, 10); c.lineTo(88, 10); c.lineTo(66, 44); c.closePath();
    c.fillStyle = a; c.fill();
    c.clip();
    c.strokeStyle = b; c.lineWidth = 3;
    for (let i = -4; i < 24; i++) {
      c.beginPath(); c.moveTo(i * 5, 48); c.lineTo(i * 5 + 28, 6); c.stroke();
    }
    c.restore();
    c.beginPath(); c.moveTo(10, 40); c.lineTo(34, 10); c.lineTo(88, 10); c.lineTo(66, 44); c.closePath();
    c.strokeStyle = 'rgba(70,55,25,0.7)'; c.lineWidth = 1.4; c.stroke();
  });
}

function tuft() {
  return make(40, 30, (c) => {
    c.strokeStyle = '#8f9a54'; c.lineWidth = 2.2;
    for (const [x, h] of [[10, 14], [16, 20], [22, 16], [28, 12]]) {
      c.beginPath(); c.moveTo(x, 26); c.quadraticCurveTo(x + 1, 26 - h / 2, x + (x % 3) - 1, 26 - h); c.stroke();
    }
  });
}

export function shipSprite() {
  return make(88, 84, (c) => {
    // coque
    c.beginPath();
    c.moveTo(8, 56); c.lineTo(80, 56); c.quadraticCurveTo(72, 76, 52, 78); c.lineTo(24, 78); c.quadraticCurveTo(12, 72, 8, 56);
    c.fillStyle = '#6e4524'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = '#c8a45a'; c.fillRect(12, 60, 64, 4);
    // mâts et voiles
    c.strokeStyle = OUT; c.lineWidth = 2;
    for (const [x, top, w] of [[26, 6, 20], [48, 2, 24], [68, 18, 14]]) {
      c.beginPath(); c.moveTo(x, 56); c.lineTo(x, top); c.stroke();
      c.beginPath();
      c.moveTo(x - w / 2, top + 6); c.quadraticCurveTo(x, top + 24, x + w / 2, top + 6);
      c.lineTo(x + w / 2, top + 30); c.quadraticCurveTo(x, top + 38, x - w / 2, top + 30); c.closePath();
      c.fillStyle = '#fbf6e6'; c.fill(); c.lineWidth = 1.2; c.stroke();
    }
    // croix rouge sur la grand-voile
    c.strokeStyle = '#b4342a'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(48, 12); c.lineTo(48, 28); c.moveTo(41, 20); c.lineTo(55, 20); c.stroke();
  });
}

export function buildSprites() {
  const S = {};
  S.broad = [
    broadleaf('#3f7d3a', '#63a64c', '#27501f'),
    broadleaf('#4c8a3e', '#7bb552', '#2f5d26'),
    broadleaf('#5f9444', '#8ec35a', '#3a6a28'),
    broadleaf('#c99a2e', '#e8c459', '#7c5a14'),
    broadleaf('#c26b2c', '#e48f48', '#7c3d14'),
  ];
  S.pine = [pine('#2f6a3a', '#3f8450'), pine('#34703f', '#4a9560')];
  S.palm = [palm()];
  S.bush = [bush('#9a9a4e', '#bcbc6c'), bush('#a98d4a', '#cdb36b')];
  S.dune = [dune()];
  S.field = [field('#cbd481', '#a9b85a'), field('#d9cf86', '#b6a652'), field('#a9c777', '#82a24c')];
  S.tuft = [tuft()];
  S.ship = [shipSprite()];
  return S;
}

export { mulberry32 };
