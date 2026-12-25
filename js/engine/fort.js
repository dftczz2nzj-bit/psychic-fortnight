// Fortifications : les royaumes bâtissent des forteresses aux verrous de leur territoire (cols, ponts, carrefours, frontières, capitale).
import { STRATEGIE } from '../data/strategie.js';
export const fort = {
  /** Intérêt de fortifier un lieu : passage obligé + frontière dangereuse + capitale + pont. */
  fortValue(pid, s) {
    let v = (STRATEGIE[s.id] || 0) * 0.45, border = 0; const mine = this.power(pid);
    for (const e of this.adj[s.index]) {
      if (e.kind !== 'land') continue; const o = this.sites[e.to].owner; if (!o || o === pid || this.friendly(pid, o)) continue;
      border = Math.max(border, this.atWar(pid, o) ? 3 : this.power(o) > mine * 0.6 ? 2 : 1);
    }
    v += border; if (this.polities[pid].capital === s.index) v += 3; if (s.kind === 'pont') v += 0.8; if (s.fort) v += 1;
    return v;
  },
  aiFortify(pid, owned) {
    const p = this.polities[pid]; if (p.gold < 350 + p.upkeep * 2 || this.rand() > 0.6) return;
    let budget = (p.gold - 250 - p.upkeep) * 0.45, n = 1 + Math.min(3, Math.floor(p.gold / 5000));
    // au plus une forteresse pour sept lieux : on choisit les vrais verrous, puis on les renforce
    const max = 2 + Math.floor(owned.length / 7); let forts = 0; for (const s of owned) if (s.fort) forts++;
    const L = []; for (const s of owned) { if (s.queue.length >= 2 || (s.lv.def >= 5 && s.wall >= 3)) continue; if (!s.fort && forts >= max) continue; const v = this.fortValue(pid, s); if (v >= 3.6 || s.fort) L.push([v / (1 + 0.35 * s.lv.def + 0.2 * s.wall), s]); }
    L.sort((a, b) => b[0] - a[0]);
    for (const [, s] of L.slice(0, 8)) {
      if (!n) break;
      for (const cat of s.lv.def > s.wall + 1 ? ['wall', 'def'] : ['def', 'wall']) {
        const c = this.canBuild(s.index, cat, (cat === 'wall' ? s.wall : s.lv.def) + 1, pid);
        if (c.ok && c.cost <= budget && this.build(s.index, cat, pid)) { budget -= c.cost; s.fort = true; n--; break; }
      }
    }
  },
};
