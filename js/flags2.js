// Pavillons des nations, dessinés en code à partir de la spécification de js/data/polities2.js.
// Format : "motif:c1,c2,…|charge:couleur[,couleur2]"
// motifs : solid h2 h3 v2 v3 cross saltire — charges : crescent star sun disc stripes mountain yinyang dragon
function parse(spec) {
  const [a, b] = spec.split('|');
  const [pat, cols] = a.split(':');
  const out = { pat, cols: cols.split(','), charge: null };
  if (b) { const [n, c] = b.split(':'); out.charge = { n, cols: c.split(',') }; }
  return out;
}

function star(c, cx, cy, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r;
    c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  c.closePath(); c.fill();
}

function charge(c, ch, w, h, bg) {
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.28;
  c.fillStyle = ch.cols[0]; c.strokeStyle = ch.cols[0];
  switch (ch.n) {
    case 'disc': c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill(); break;
    case 'sun':
      c.beginPath(); c.arc(cx, cy, r * 0.62, 0, Math.PI * 2); c.fill();
      c.lineWidth = Math.max(1, h * 0.05);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); c.lineTo(cx + Math.cos(a) * r * 1.15, cy + Math.sin(a) * r * 1.15); c.stroke(); }
      break;
    case 'crescent': {
      c.beginPath(); c.arc(cx - r * 0.1, cy, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = bg;
      c.beginPath(); c.arc(cx + r * 0.3, cy, r * 0.82, 0, Math.PI * 2); c.fill();
      c.fillStyle = ch.cols[0];
      star(c, cx + r * 0.75, cy, r * 0.32);
      break;
    }
    case 'star': star(c, cx, cy, r * 1.15); break;
    case 'wheel':
      c.lineWidth = Math.max(1.2, r * 0.2); c.beginPath(); c.arc(cx, cy, r * 0.9, 0, Math.PI * 2); c.stroke();
      c.lineWidth = Math.max(0.8, r * 0.12); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, X = Math.cos(a) * r * 0.9, Y = Math.sin(a) * r * 0.9; c.beginPath(); c.moveTo(cx - X, cy - Y); c.lineTo(cx + X, cy + Y); c.stroke(); }
      c.beginPath(); c.arc(cx, cy, r * 0.24, 0, Math.PI * 2); c.fill(); break;
    case 'lotus':
      for (const a of [-1.15, -0.6, 0, 0.6, 1.15]) { c.save(); c.translate(cx, cy + r * 0.7); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-r * 0.42, -r * 0.75, 0, -r * (a ? 1.35 : 1.6)); c.quadraticCurveTo(r * 0.42, -r * 0.75, 0, 0); c.fill(); c.lineWidth = Math.max(0.5, r * 0.06); c.strokeStyle = bg; c.stroke(); c.restore(); }
      break;
    case 'stripes':
      c.lineWidth = Math.max(1, h * 0.08);
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(cx - r + i * r * 0.4, cy + r); c.lineTo(cx - r * 0.2 + i * r * 0.4, cy - r); c.stroke(); }
      break;
    case 'mountain':
      c.beginPath(); c.moveTo(cx - r * 1.2, cy + r * 0.8); c.lineTo(cx - r * 0.3, cy - r * 0.6); c.lineTo(cx + r * 0.1, cy + r * 0.1); c.lineTo(cx + r * 0.5, cy - r * 0.9); c.lineTo(cx + r * 1.3, cy + r * 0.8); c.closePath(); c.fill();
      break;
    case 'yinyang':
      c.beginPath(); c.arc(cx, cy, r, Math.PI, 0); c.fillStyle = ch.cols[0]; c.fill();
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI); c.fillStyle = ch.cols[1] || ch.cols[0]; c.fill();
      c.beginPath(); c.arc(cx - r / 2, cy, r / 2, 0, Math.PI * 2); c.fillStyle = ch.cols[0]; c.fill();
      c.beginPath(); c.arc(cx + r / 2, cy, r / 2, 0, Math.PI * 2); c.fillStyle = ch.cols[1] || ch.cols[0]; c.fill();
      break;
    case 'dragon':
      c.lineWidth = Math.max(1.5, h * 0.09); c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - r * 1.3, cy + r * 0.4);
      c.bezierCurveTo(cx - r * 0.7, cy - r * 1.1, cx - r * 0.1, cy + r * 1.1, cx + r * 0.5, cy - r * 0.2);
      c.bezierCurveTo(cx + r * 0.8, cy - r * 0.8, cx + r * 1.1, cy - r * 0.4, cx + r * 1.3, cy - r * 0.8); c.stroke();
      c.beginPath(); c.arc(cx + r * 1.3, cy - r * 0.8, r * 0.18, 0, Math.PI * 2); c.fill();
      break;
  }
}

/** Dessine le drapeau d'une spécification dans le rectangle (x, y, w, h). */
export function drawFlagSpec(c, spec, x, y, w, h) {
  const f = parse(spec);
  c.save(); c.translate(x, y);
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  const C = f.cols;
  const fill = (col, a, b, ww, hh) => { c.fillStyle = col; c.fillRect(a, b, ww, hh); };
  switch (f.pat) {
    case 'h2': fill(C[0], 0, 0, w, h / 2); fill(C[1], 0, h / 2, w, h / 2); break;
    case 'h3': for (let i = 0; i < 3; i++) fill(C[i], 0, i * h / 3, w, h / 3 + 0.5); break;
    case 'v2': fill(C[0], 0, 0, w / 2, h); fill(C[1], w / 2, 0, w / 2, h); break;
    case 'v3': for (let i = 0; i < 3; i++) fill(C[i], i * w / 3, 0, w / 3 + 0.5, h); break;
    case 'cross': fill(C[0], 0, 0, w, h); fill(C[1], w * 0.4 - h * 0.1, 0, h * 0.2, h); fill(C[1], 0, h * 0.4, w, h * 0.2); break;
    case 'bord': fill(C[1] || C[0], 0, 0, w, h); fill(C[0], h * 0.14, h * 0.14, w - h * 0.28, h * 0.72); break;
    case 'saltire': fill(C[0], 0, 0, w, h); c.strokeStyle = C[1]; c.lineWidth = h * 0.22; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); break;
    default: fill(C[0], 0, 0, w, h);
  }
  if (f.charge) charge(c, f.charge, w, h, C[0]);
  c.restore();
  c.strokeStyle = 'rgba(40,28,16,0.85)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

/** Pavillon flottant (légère ondulation) pour la carte. */
export function drawFlagWaving(c, spec, x, y, w, h, t = 0) {
  const off = document.createElement('canvas'); off.width = Math.ceil(w); off.height = Math.ceil(h);
  drawFlagSpec(off.getContext('2d'), spec, 0, 0, off.width, off.height);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const sx = (i * off.width) / n, sw = off.width / n;
    const dy = Math.sin(t * 2 + i * 0.7) * h * 0.06 * (i / n);
    c.drawImage(off, sx, 0, sw + 0.5, off.height, x + sx, y + dy, sw + 0.5, h);
  }
}
