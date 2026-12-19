// Illustrations (planches générées puis découpées) utilisées comme sprites de lieux.
const FILES = 21;

export function loadSpriteImages() {
  const imgs = [];
  return Promise.all(Array.from({ length: FILES }, (_, k) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { imgs[k] = img; resolve(); };
    img.onerror = () => resolve();
    img.src = `assets/sprites/s${String(k).padStart(2, '0')}.png`;
  }))).then(() => imgs);
}

const pick = (arr, site) => arr[(site.index * 7 + 3) % arr.length];

/** Choisit l'illustration d'un lieu selon son bâtiment ; null = on garde le dessin d'atlas. */
export function spriteFor(site, imgs) {
  const b = site.building;
  let k = null;
  let w = 1.3;
  if (site.kind === 'ville') {
    if (b === 'none') { k = pick([3, 6, 8, 11], site); w = 0.95; }
    else if (b === 'village') { k = pick([0, 5, 8, 11], site); w = 1.25; }
    else if (b === 'town') { k = pick([13, 15, 16, 0], site); w = 1.45; }
    else if (b === 'city') { k = pick([1, 10, 9], site); w = 1.8; }
    else if (b === 'tradingPost') { k = pick([15, 16], site); w = 1.3; }
    else if (b === 'fort') { k = 20; w = 0.85; }
    else if (b === 'fortress') { k = 19; w = 1.5; }
  } else if (site.kind === 'ferme') {
    k = pick([6, 8, 11], site); w = b === 'rural2' ? 1.5 : 1.15;
  } else if (site.kind === 'plantation') {
    k = pick([14, 17], site); w = b === 'rural2' ? 1.5 : 1.15;
  }
  return k != null && imgs[k] ? { img: imgs[k], w } : null;
}
