// Petits pictogrammes blancs dessinés au tracé (aucune police d'icônes nécessaire).
// Chaque fonction dessine centrée en (0,0) pour une unité u (≈ 60 % du rayon du marqueur).

function house(c, u, ox = 0, oy = 0, s = 1) {
  c.beginPath();
  c.moveTo(ox - 0.8 * u * s, oy + 0.7 * u * s);
  c.lineTo(ox - 0.8 * u * s, oy - 0.1 * u * s);
  c.lineTo(ox, oy - 0.85 * u * s);
  c.lineTo(ox + 0.8 * u * s, oy - 0.1 * u * s);
  c.lineTo(ox + 0.8 * u * s, oy + 0.7 * u * s);
  c.closePath();
  c.fill();
}

function pine(c, u, cx, cy, s) {
  c.beginPath();
  c.moveTo(cx, cy - 0.85 * u * s);
  c.lineTo(cx + 0.5 * u * s, cy + 0.3 * u * s);
  c.lineTo(cx - 0.5 * u * s, cy + 0.3 * u * s);
  c.closePath();
  c.fill();
  c.fillRect(cx - 0.07 * u * s, cy + 0.3 * u * s, 0.14 * u * s, 0.4 * u * s);
}

function diamond(c, cx, cy, r) {
  c.beginPath();
  c.moveTo(cx, cy - r);
  c.lineTo(cx + r, cy);
  c.lineTo(cx, cy + r);
  c.lineTo(cx - r, cy);
  c.closePath();
  c.fill();
}

export const GLYPHS = {
  pont(c, u) {
    c.lineWidth = Math.max(1, u * 0.28);
    c.beginPath(); c.moveTo(-1.0 * u, -0.1 * u); c.lineTo(1.0 * u, -0.1 * u); c.stroke();
    c.beginPath(); c.arc(-0.5 * u, -0.1 * u, 0.45 * u, 0, Math.PI); c.stroke();
    c.beginPath(); c.arc(0.5 * u, -0.1 * u, 0.45 * u, 0, Math.PI); c.stroke();
  },
  none(c, u) { c.beginPath(); c.arc(0, 0, u * 0.22, 0, Math.PI * 2); c.fill(); },
  village(c, u) { house(c, u, 0, 0.05 * u, 1); },
  town(c, u) {
    house(c, u, -0.78 * u, 0.28 * u, 0.55);
    house(c, u, 0.78 * u, 0.28 * u, 0.55);
    house(c, u, 0, 0.0, 0.85);
  },
  city(c, u) {
    c.beginPath(); c.arc(0, -0.05 * u, 0.62 * u, Math.PI, 0); c.closePath(); c.fill();
    c.fillRect(-0.9 * u, 0.62 * u, 1.8 * u, 0.22 * u);
    for (const x of [-0.6, -0.1, 0.4]) c.fillRect(x * u, 0.0, 0.2 * u, 0.62 * u);
    c.fillRect(-0.04 * u, -0.95 * u, 0.08 * u, 0.3 * u);
  },
  fort(c, u) {
    c.fillRect(-0.55 * u, -0.2 * u, 1.1 * u, 1.0 * u);
    for (const x of [-0.55, -0.12, 0.3]) c.fillRect(x * u, -0.62 * u, 0.25 * u, 0.42 * u);
  },
  fortress(c, u) {
    c.fillRect(-0.9 * u, 0.0, 1.8 * u, 0.82 * u);
    for (const x of [-0.9, 0.5]) {
      c.fillRect(x * u, -0.45 * u, 0.4 * u, 1.27 * u);
      c.fillRect(x * u - 0.04 * u, -0.7 * u, 0.12 * u, 0.28 * u);
      c.fillRect(x * u + 0.32 * u, -0.7 * u, 0.12 * u, 0.28 * u);
    }
    for (const x of [-0.35, -0.05, 0.25]) c.fillRect(x * u, -0.25 * u, 0.15 * u, 0.25 * u);
  },
  tradingPost(c, u) {
    c.lineWidth = Math.max(1, u * 0.22);
    c.strokeRect(-0.65 * u, -0.55 * u, 1.3 * u, 1.2 * u);
    c.beginPath();
    c.moveTo(-0.65 * u, -0.55 * u); c.lineTo(0.65 * u, 0.65 * u);
    c.moveTo(0.65 * u, -0.55 * u); c.lineTo(-0.65 * u, 0.65 * u);
    c.stroke();
  },
  port(c, u) {
    c.lineWidth = Math.max(1, u * 0.22);
    c.lineCap = 'round';
    c.beginPath(); c.arc(0, -0.62 * u, 0.2 * u, 0, Math.PI * 2); c.stroke();
    c.beginPath();
    c.moveTo(0, -0.42 * u); c.lineTo(0, 0.75 * u);
    c.moveTo(-0.42 * u, -0.12 * u); c.lineTo(0.42 * u, -0.12 * u);
    c.stroke();
    c.beginPath(); c.arc(0, 0.12 * u, 0.62 * u, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
  },
  // lieux ruraux
  ferme(c, u) {
    c.lineWidth = Math.max(1, u * 0.2);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 0.8 * u); c.lineTo(0, -0.75 * u);
    for (const y of [0.35, -0.05, -0.45]) {
      c.moveTo(0, y * u); c.lineTo(-0.48 * u, (y - 0.38) * u);
      c.moveTo(0, y * u); c.lineTo(0.48 * u, (y - 0.38) * u);
    }
    c.stroke();
  },
  plantation(c, u) {
    c.beginPath(); c.arc(0, -0.25 * u, 0.58 * u, 0, Math.PI * 2); c.fill();
    c.fillRect(-0.09 * u, 0.2 * u, 0.18 * u, 0.62 * u);
  },
  mine(c, u) {
    c.lineWidth = Math.max(1, u * 0.24);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-0.55 * u, 0.75 * u); c.lineTo(0.45 * u, -0.45 * u);
    c.moveTo(-0.75 * u, -0.15 * u); c.quadraticCurveTo(-0.05 * u, -0.95 * u, 0.85 * u, -0.1 * u);
    c.stroke();
  },
  saline(c, u) {
    diamond(c, -0.5 * u, 0.3 * u, 0.4 * u);
    diamond(c, 0.5 * u, 0.3 * u, 0.4 * u);
    diamond(c, 0, -0.35 * u, 0.4 * u);
  },
  perles(c, u) {
    c.lineWidth = Math.max(1, u * 0.2);
    c.beginPath(); c.arc(0, 0, 0.62 * u, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(-0.1 * u, -0.1 * u, 0.2 * u, 0, Math.PI * 2); c.fill();
  },
  foret(c, u) {
    pine(c, u, -0.42 * u, 0.1 * u, 0.85);
    pine(c, u, 0.42 * u, 0.1 * u, 0.85);
    pine(c, u, 0, -0.1 * u, 1.1);
  },
};

export function glyphFor(site) {
  if (site.kind === 'pont' && site.building === 'none') return 'pont';
  if (site.kind !== 'ville' && (site.building === 'none' || site.building === 'rural1' || site.building === 'rural2')) {
    return site.kind;
  }
  return site.building;
}

export function drawMountain(c, x, y, w, snow) {
  const h = w * 0.82;
  c.beginPath();
  c.moveTo(x - w / 2, y + h / 2);
  c.lineTo(x, y - h / 2);
  c.lineTo(x + w / 2, y + h / 2);
  c.closePath();
  c.fillStyle = '#d9cba6';
  c.fill();
  // face à l'ombre
  c.beginPath();
  c.moveTo(x, y - h / 2);
  c.lineTo(x + w / 2, y + h / 2);
  c.lineTo(x + w * 0.08, y + h / 2);
  c.closePath();
  c.fillStyle = '#b7a57d';
  c.fill();
  if (snow) {
    c.beginPath();
    c.moveTo(x, y - h / 2);
    c.lineTo(x + w * 0.19, y - h * 0.12);
    c.lineTo(x + w * 0.04, y - h * 0.2);
    c.lineTo(x - w * 0.06, y - h * 0.08);
    c.lineTo(x - w * 0.19, y - h * 0.12);
    c.closePath();
    c.fillStyle = '#fbf8ee';
    c.fill();
  }
  c.beginPath();
  c.moveTo(x - w / 2, y + h / 2);
  c.lineTo(x, y - h / 2);
  c.lineTo(x + w / 2, y + h / 2);
  c.strokeStyle = 'rgba(95,75,45,0.75)';
  c.lineWidth = 0.8;
  c.stroke();
}
