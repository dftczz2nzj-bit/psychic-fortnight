import { WORLD_W, WORLD_H, project, clamp } from './geo.js';

/** Caméra : centre en unités de carte, échelle en pixels par unité (≈ par degré). */
export class Camera {
  constructor() {
    this.w = 800;
    this.h = 600;
    [this.cx, this.cy] = project(21, 77);
    this.scale = 20;
    this.initialised = false;
  }

  get minScale() {
    return Math.min(this.w / WORLD_W, this.h / WORLD_H);
  }

  get maxScale() { return 280; }

  resize(w, h) {
    this.w = w;
    this.h = h;
    if (!this.initialised) {
      this.scale = clamp(Math.max(Math.min(w, h) / 15, h / WORLD_H), this.minScale, this.maxScale);
      this.initialised = true;
    }
    this.clampPosition();
  }

  toScreen(x, y) {
    return [(x - this.cx) * this.scale + this.w / 2, (y - this.cy) * this.scale + this.h / 2];
  }

  toWorld(sx, sy) {
    return [(sx - this.w / 2) / this.scale + this.cx, (sy - this.h / 2) / this.scale + this.cy];
  }

  zoomAt(sx, sy, factor) {
    const [wx, wy] = this.toWorld(sx, sy);
    this.scale = clamp(this.scale * factor, this.minScale, this.maxScale);
    // le point sous le doigt reste en place
    this.cx = wx - (sx - this.w / 2) / this.scale;
    this.cy = wy - (sy - this.h / 2) / this.scale;
    this.clampPosition();
  }

  panBy(dx, dy) {
    this.cx -= dx / this.scale;
    this.cy -= dy / this.scale;
    this.clampPosition();
  }

  focus(x, y, minScale = 0) {
    this.cx = x;
    this.cy = y;
    if (this.scale < minScale) this.scale = minScale;
    this.clampPosition();
  }

  /** La carte reste à l'écran (avec une marge pour passer sous le panneau) ; si elle est plus petite, elle est centrée. */
  clampPosition() {
    const halfW = this.w / (2 * this.scale);
    const halfH = this.h / (2 * this.scale);
    const padX = 40 / this.scale;
    const padY = 260 / this.scale;
    this.cx = WORLD_W <= 2 * halfW ? WORLD_W / 2 : clamp(this.cx, halfW - padX, WORLD_W - halfW + padX);
    this.cy = WORLD_H <= 2 * halfH ? WORLD_H / 2 : clamp(this.cy, halfH - padY, WORLD_H - halfH + padY);
  }

  /** Fait défiler la carte pour que (x,y) reste dans la zone libre entre le bandeau du haut et le panneau du bas. */
  ensureVisible(x, y, top, bottom) {
    const [, sy] = this.toScreen(x, y);
    const lo = top + 30;
    const hi = bottom - 40;
    if (sy < lo || sy > hi) {
      const target = (top + bottom) / 2;
      this.cy += (sy - target) / this.scale;
      this.clampPosition();
    }
  }
}
