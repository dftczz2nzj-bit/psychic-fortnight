// Chaque lieu est dessiné comme une petite scène (village, fort, plantation, mine…) avec son drapeau.
let OUT = '#33281a';
let WOOD = '#8a5a30';
let ROOF = '#a8442e';
let WALL = '#e8dab4';
let STONE = '#cfc6b0';
export function setPalette(st) { OUT = st.ink; WOOD = st.wood; ROOF = st.roof; WALL = st.wall; STONE = st.stone; }

function stroke(c, w = 1) { c.lineWidth = Math.max(0.7, w); c.strokeStyle = OUT; c.stroke(); }

function rect(c, x, y, w, h, fill, lw) {
  c.fillStyle = fill; c.fillRect(x, y, w, h);
  c.lineWidth = Math.max(0.7, lw); c.strokeStyle = OUT; c.strokeRect(x, y, w, h);
}

function hut(c, x, y, w, h, roof = ROOF, wall = WALL, lw = 1) {
  rect(c, x - w / 2, y - h, w, h, wall, lw);
  c.beginPath();
  c.moveTo(x - w * 0.62, y - h); c.lineTo(x, y - h - h * 0.8); c.lineTo(x + w * 0.62, y - h); c.closePath();
  c.fillStyle = roof; c.fill(); stroke(c, lw);
}

function tower(c, x, y, w, h, roof, lw) {
  rect(c, x - w / 2, y - h, w, h, STONE, lw);
  c.beginPath();
  c.moveTo(x - w * 0.62, y - h); c.lineTo(x, y - h - w * 1.1); c.lineTo(x + w * 0.62, y - h); c.closePath();
  c.fillStyle = roof; c.fill(); stroke(c, lw);
}

function crenels(c, x, y, w, n, h, fill, lw) {
  const cw = w / (2 * n - 1);
  for (let i = 0; i < n; i++) rect(c, x + i * 2 * cw, y - h, cw, h, fill, lw * 0.8);
}

function pineTree(c, x, y, s, lw) {
  c.fillStyle = WOOD; c.fillRect(x - s * 0.06, y - s * 0.22, s * 0.12, s * 0.22);
  for (let i = 0; i < 3; i++) {
    const yy = y - s * 0.2 - i * s * 0.26;
    const w = s * (0.34 - i * 0.07);
    c.beginPath(); c.moveTo(x, yy - s * 0.3); c.lineTo(x + w, yy); c.lineTo(x - w, yy); c.closePath();
    c.fillStyle = i % 2 ? '#2f6a3a' : '#3f8450'; c.fill(); stroke(c, lw * 0.8);
  }
}

function roundTree(c, x, y, s, lw, color = '#4c8a3e') {
  c.fillStyle = WOOD; c.fillRect(x - s * 0.05, y - s * 0.3, s * 0.1, s * 0.3);
  c.beginPath(); c.arc(x, y - s * 0.46, s * 0.26, 0, Math.PI * 2);
  c.fillStyle = color; c.fill(); stroke(c, lw * 0.8);
}

function fieldPatch(c, x, y, w, h, a, b, lw) {
  const k = w * 0.28;
  c.save();
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2 + k, y - h); c.lineTo(x + w / 2, y - h); c.lineTo(x + w / 2 - k, y); c.closePath();
  c.fillStyle = a; c.fill(); c.clip();
  c.strokeStyle = b; c.lineWidth = Math.max(1, w * 0.07);
  for (let i = -6; i < 14; i++) {
    c.beginPath(); c.moveTo(x - w / 2 + i * w * 0.1, y); c.lineTo(x - w / 2 + i * w * 0.1 + k, y - h); c.stroke();
  }
  c.restore();
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2 + k, y - h); c.lineTo(x + w / 2, y - h); c.lineTo(x + w / 2 - k, y); c.closePath();
  stroke(c, lw * 0.8);
}

function pan(c, x, y, w, h, lw) {
  const k = w * 0.22;
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2 + k, y - h); c.lineTo(x + w / 2, y - h); c.lineTo(x + w / 2 - k, y); c.closePath();
  c.fillStyle = '#f3f7f6'; c.fill();
  c.strokeStyle = '#7d6a4a'; c.lineWidth = Math.max(1.2, lw * 1.6); c.stroke();
  c.beginPath(); c.moveTo(x - w * 0.2, y - h * 0.5); c.lineTo(x + w * 0.25, y - h * 0.5);
  c.strokeStyle = '#a9c3cc'; c.lineWidth = Math.max(0.8, lw * 0.8); c.stroke();
}

export function drawFlag(c, x, y, h, color, lw = 1) {
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h);
  c.strokeStyle = OUT; c.lineWidth = Math.max(1, lw * 1.3); c.stroke();
  const fw = h * 0.5;
  const fh = h * 0.34;
  c.beginPath();
  c.moveTo(x, y - h);
  c.quadraticCurveTo(x + fw * 0.4, y - h - fh * 0.15, x + fw, y - h + fh * 0.05);
  c.lineTo(x + fw, y - h + fh);
  c.quadraticCurveTo(x + fw * 0.4, y - h + fh * 0.8, x, y - h + fh);
  c.closePath();
  c.fillStyle = color; c.fill();
  c.strokeStyle = '#fffaf0'; c.lineWidth = Math.max(0.8, lw); c.stroke();
}

function smallShip(c, x, y, s, lw) {
  c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.12); c.lineTo(x + s * 0.5, y - s * 0.12);
  c.quadraticCurveTo(x + s * 0.4, y + s * 0.14, x + s * 0.18, y + s * 0.15); c.lineTo(x - s * 0.2, y + s * 0.15);
  c.quadraticCurveTo(x - s * 0.42, y + s * 0.1, x - s * 0.5, y - s * 0.12);
  c.fillStyle = '#6e4524'; c.fill(); stroke(c, lw);
  for (const [dx, h] of [[-0.18, 0.55], [0.12, 0.65]]) {
    c.beginPath(); c.moveTo(x + dx * s, y - s * 0.12); c.lineTo(x + dx * s, y - s * h); c.stroke(); stroke(c, lw);
    c.beginPath(); c.moveTo(x + dx * s, y - s * h + s * 0.04);
    c.quadraticCurveTo(x + dx * s + s * 0.2, y - s * h * 0.55, x + dx * s, y - s * 0.17); c.closePath();
    c.fillStyle = '#fbf6e6'; c.fill(); stroke(c, lw * 0.8);
  }
}

// Chaque fonction dessine centrée en (0,0) pour une taille S (largeur de la scène).
const SCENES = {
  none(c, S, color, lw) {
    // tente et drapeau planté : lieu encore vide
    c.beginPath(); c.moveTo(-S * 0.2, S * 0.28); c.lineTo(0, S * 0.02); c.lineTo(S * 0.2, S * 0.28); c.closePath();
    c.fillStyle = '#e9ddbd'; c.fill(); stroke(c, lw);
  },
  village(c, S, color, lw) {
    hut(c, -S * 0.26, S * 0.3, S * 0.26, S * 0.15, ROOF, WALL, lw);
    hut(c, S * 0.08, S * 0.18, S * 0.24, S * 0.14, '#8e5b32', WALL, lw);
    hut(c, -S * 0.02, S * 0.34, S * 0.3, S * 0.17, ROOF, WALL, lw);
  },
  town(c, S, color, lw) {
    hut(c, -S * 0.32, S * 0.2, S * 0.22, S * 0.14, ROOF, WALL, lw);
    hut(c, -S * 0.08, S * 0.16, S * 0.22, S * 0.14, '#8e5b32', WALL, lw);
    tower(c, S * 0.2, S * 0.2, S * 0.14, S * 0.3, ROOF, lw);
    hut(c, -S * 0.3, S * 0.36, S * 0.26, S * 0.15, '#8e5b32', WALL, lw);
    hut(c, 0, S * 0.36, S * 0.28, S * 0.16, ROOF, WALL, lw);
    hut(c, S * 0.28, S * 0.37, S * 0.24, S * 0.14, '#8e5b32', WALL, lw);
  },
  city(c, S, color, lw) {
    // enceinte
    rect(c, -S * 0.46, S * 0.04, S * 0.92, S * 0.3, '#d8cdb0', lw);
    crenels(c, -S * 0.46, S * 0.04, S * 0.92, 9, S * 0.05, '#d8cdb0', lw);
    for (const x of [-0.46, 0.46]) tower(c, S * x, S * 0.34, S * 0.12, S * 0.4, color, lw);
    // grand édifice à dôme
    rect(c, -S * 0.15, -S * 0.12, S * 0.3, S * 0.26, '#efe3c0', lw);
    c.beginPath(); c.arc(0, -S * 0.12, S * 0.17, Math.PI, 0); c.closePath();
    c.fillStyle = '#e0b84a'; c.fill(); stroke(c, lw);
    c.beginPath(); c.moveTo(0, -S * 0.29); c.lineTo(0, -S * 0.4); stroke(c, lw);
    hut(c, -S * 0.3, S * 0.2, S * 0.18, S * 0.1, ROOF, WALL, lw);
    hut(c, S * 0.3, S * 0.2, S * 0.18, S * 0.1, '#8e5b32', WALL, lw);
    // porte
    c.beginPath(); c.arc(0, S * 0.34, S * 0.06, Math.PI, 0); c.lineTo(S * 0.06, S * 0.34); c.lineTo(-S * 0.06, S * 0.34); c.closePath();
    c.fillStyle = '#4a3320'; c.fill();
  },
  fort(c, S, color, lw) {
    // palissade de rondins
    const x0 = -S * 0.36, w = S * 0.72, y0 = S * 0.04, h = S * 0.3;
    rect(c, x0, y0, w, h, '#b88a54', lw);
    c.strokeStyle = '#6e4a24'; c.lineWidth = Math.max(0.7, lw * 0.8);
    for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(x0 + (w * i) / 12, y0); c.lineTo(x0 + (w * i) / 12, y0 + h); c.stroke(); }
    for (let i = 0; i < 12; i++) {
      c.beginPath(); c.moveTo(x0 + (w * i) / 12, y0); c.lineTo(x0 + (w * (i + 0.5)) / 12, y0 - S * 0.05); c.lineTo(x0 + (w * (i + 1)) / 12, y0);
      c.fillStyle = '#b88a54'; c.fill(); stroke(c, lw * 0.7);
    }
    for (const x of [-0.36, 0.36]) {
      rect(c, S * x - S * 0.07, -S * 0.1, S * 0.14, S * 0.44, '#9c6e3c', lw);
      c.beginPath(); c.moveTo(S * x - S * 0.1, -S * 0.1); c.lineTo(S * x, -S * 0.22); c.lineTo(S * x + S * 0.1, -S * 0.1); c.closePath();
      c.fillStyle = ROOF; c.fill(); stroke(c, lw);
    }
    hut(c, 0, y0 + S * 0.02, S * 0.26, S * 0.16, ROOF, WALL, lw);
    c.fillStyle = '#4a3320'; c.fillRect(-S * 0.05, S * 0.2, S * 0.1, S * 0.14);
  },
  fortress(c, S, color, lw) {
    const x0 = -S * 0.4, w = S * 0.8, y0 = S * 0.02, h = S * 0.34;
    rect(c, x0, y0, w, h, STONE, lw);
    crenels(c, x0, y0, w, 8, S * 0.05, STONE, lw);
    c.strokeStyle = 'rgba(80,65,45,0.45)'; c.lineWidth = Math.max(0.6, lw * 0.6);
    for (let r = 1; r < 3; r++) { c.beginPath(); c.moveTo(x0, y0 + (h * r) / 3); c.lineTo(x0 + w, y0 + (h * r) / 3); c.stroke(); }
    for (const x of [-0.4, 0.4]) tower(c, S * x, S * 0.36, S * 0.16, S * 0.46, color, lw);
    tower(c, 0, y0 + S * 0.04, S * 0.22, S * 0.34, color, lw);
    c.beginPath(); c.arc(0, S * 0.36, S * 0.07, Math.PI, 0); c.lineTo(S * 0.07, S * 0.36); c.lineTo(-S * 0.07, S * 0.36); c.closePath();
    c.fillStyle = '#3a2a1a'; c.fill();
  },
  tradingPost(c, S, color, lw) {
    hut(c, -S * 0.08, S * 0.3, S * 0.5, S * 0.2, '#8e5b32', '#e0cfa6', lw);
    rect(c, S * 0.24, S * 0.2, S * 0.12, S * 0.12, '#c49a5a', lw);
    rect(c, S * 0.34, S * 0.26, S * 0.1, S * 0.1, '#b08648', lw);
    c.beginPath(); c.arc(-S * 0.38, S * 0.3, S * 0.06, 0, Math.PI * 2); c.fillStyle = '#8a5a30'; c.fill(); stroke(c, lw);
    c.beginPath(); c.arc(-S * 0.3, S * 0.34, S * 0.05, 0, Math.PI * 2); c.fill(); stroke(c, lw);
  },
  port(c, S, color, lw) {
    c.beginPath(); c.ellipse(0, S * 0.3, S * 0.5, S * 0.17, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(86,148,190,0.85)'; c.fill(); stroke(c, lw * 0.7);
    rect(c, -S * 0.46, S * 0.06, S * 0.92, S * 0.07, '#a87a46', lw);
    hut(c, -S * 0.26, S * 0.08, S * 0.3, S * 0.14, '#8e5b32', '#e0cfa6', lw);
    smallShip(c, S * 0.14, S * 0.34, S * 0.5, lw);
  },
  pont(c, S, color, lw) {
    c.beginPath(); c.moveTo(-S * 0.5, S * 0.12); c.quadraticCurveTo(0, S * 0.3, S * 0.5, S * 0.12);
    c.lineTo(S * 0.5, S * 0.34); c.quadraticCurveTo(0, S * 0.5, -S * 0.5, S * 0.34); c.closePath();
    c.fillStyle = 'rgba(86,148,190,0.9)'; c.fill(); stroke(c, lw * 0.7);
    for (const x of [-0.28, 0.28]) {
      rect(c, S * x - S * 0.05, S * 0.0, S * 0.1, S * 0.26, STONE, lw);
    }
    c.beginPath(); c.moveTo(-S * 0.46, S * 0.04); c.lineTo(-S * 0.3, -S * 0.06); c.lineTo(S * 0.3, -S * 0.06); c.lineTo(S * 0.46, S * 0.04);
    c.lineTo(S * 0.46, S * 0.1); c.lineTo(-S * 0.46, S * 0.1); c.closePath();
    c.fillStyle = '#c9b88e'; c.fill(); stroke(c, lw);
    for (const x of [-0.28, 0, 0.28]) {
      c.beginPath(); c.arc(S * x, S * 0.1, S * 0.1, 0, Math.PI); c.fillStyle = '#4a3320'; c.fill(); stroke(c, lw * 0.7);
    }
  },
  // lieux ruraux
  ferme(c, S, color, lw, level) {
    fieldPatch(c, -S * 0.2, S * 0.2, S * 0.44, S * 0.2, '#cbd481', '#a9b85a', lw);
    fieldPatch(c, S * 0.12, S * 0.34, S * 0.5, S * 0.2, '#d9cf86', '#b6a652', lw);
    fieldPatch(c, S * 0.16, S * 0.0, S * 0.36, S * 0.16, '#a9c777', '#82a24c', lw);
    hut(c, -S * 0.32, S * 0.0, S * 0.2, S * 0.12, ROOF, WALL, lw);
    if (level > 1) hut(c, S * 0.34, S * 0.18, S * 0.22, S * 0.14, '#8e5b32', WALL, lw);
  },
  plantation(c, S, color, lw, level) {
    const rows = level > 1 ? 3 : 2;
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < 4; i++) roundTree(c, -S * 0.3 + i * S * 0.2, S * (0.14 + r * 0.14), S * 0.34, lw, r % 2 ? '#5f9444' : '#3f7d3a');
    }
    hut(c, S * 0.38, S * 0.3, S * 0.2, S * 0.12, ROOF, WALL, lw);
  },
  mine(c, S, color, lw, level) {
    c.beginPath(); c.moveTo(-S * 0.42, S * 0.34); c.quadraticCurveTo(-S * 0.2, -S * 0.2, S * 0.05, -S * 0.12);
    c.quadraticCurveTo(S * 0.3, -S * 0.1, S * 0.44, S * 0.34); c.closePath();
    c.fillStyle = '#a79a84'; c.fill(); stroke(c, lw);
    c.beginPath(); c.moveTo(-S * 0.1, S * 0.34); c.lineTo(-S * 0.1, S * 0.14); c.quadraticCurveTo(0, S * 0.04, S * 0.1, S * 0.14); c.lineTo(S * 0.1, S * 0.34); c.closePath();
    c.fillStyle = '#2e2216'; c.fill(); stroke(c, lw);
    rect(c, S * 0.2, S * 0.28, S * 0.16, S * 0.1, '#6e4a24', lw);
    if (level > 1) hut(c, -S * 0.34, S * 0.36, S * 0.2, S * 0.12, ROOF, WALL, lw);
  },
  saline(c, S, color, lw, level) {
    pan(c, -S * 0.2, S * 0.18, S * 0.42, S * 0.15, lw);
    pan(c, S * 0.18, S * 0.18, S * 0.42, S * 0.15, lw);
    pan(c, -S * 0.04, S * 0.38, S * 0.5, S * 0.16, lw);
    c.beginPath(); c.moveTo(S * 0.36, S * 0.06); c.lineTo(S * 0.44, -S * 0.08); c.lineTo(S * 0.52, S * 0.06); c.closePath();
    c.fillStyle = '#f7f7f2'; c.fill(); stroke(c, lw * 0.8);
    if (level > 1) hut(c, -S * 0.4, S * 0.1, S * 0.18, S * 0.1, ROOF, WALL, lw);
  },
  perles(c, S, color, lw, level) {
    c.beginPath(); c.ellipse(0, S * 0.26, S * 0.48, S * 0.2, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(86,148,190,0.85)'; c.fill(); stroke(c, lw * 0.7);
    smallShip(c, -S * 0.04, S * 0.3, S * 0.46, lw);
    for (const [x, y] of [[-0.34, 0.26], [0.32, 0.22], [0.24, 0.36]]) {
      c.beginPath(); c.arc(S * x, S * y, S * 0.035, 0, Math.PI * 2); c.fillStyle = '#e6574a'; c.fill(); stroke(c, lw * 0.7);
    }
    if (level > 1) hut(c, S * 0.36, S * 0.0, S * 0.18, S * 0.1, ROOF, WALL, lw);
  },
  foret(c, S, color, lw, level) {
    pineTree(c, -S * 0.26, S * 0.3, S * 0.46, lw);
    pineTree(c, S * 0.22, S * 0.3, S * 0.46, lw);
    pineTree(c, 0, S * 0.24, S * 0.56, lw);
    rect(c, -S * 0.12, S * 0.36, S * 0.28, S * 0.05, '#8a5a30', lw);
    rect(c, -S * 0.08, S * 0.31, S * 0.2, S * 0.05, '#9c6e3c', lw);
    if (level > 1) hut(c, S * 0.4, S * 0.34, S * 0.18, S * 0.1, ROOF, WALL, lw);
  },
};

/** Dessine la scène du lieu centrée en (0,0). `key` : bâtiment ou type rural. */
export function drawScene(c, key, S, color, level = 1) {
  const lw = Math.max(0.8, S * 0.028);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // ombre au sol
  c.beginPath(); c.ellipse(0, S * 0.34, S * 0.5, S * 0.12, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(60,40,20,0.18)'; c.fill();
  (SCENES[key] || SCENES.none)(c, S, color, lw, level);
}
