// Réseaux marchands transnationaux (data/reseaux.js) : communautés dans les villes, opinion de chaque royaume, charte, taxe spéciale, expulsion, prêts et nouvelles.
import { NETS } from '../data/reseaux.js';
import { POLITIES } from '../data/polities.js';
import { ERAS } from '../data/eras.js';
import { clamp } from './util.js';

export const NETPOL = { charte: ['Charte', 60], tol: ['Tolérance', 10], taxe: ['Taxe spéciale', -50] };
export const NET_BAN = 120, LOAN_MONTHS = 24;
const GOLD = { charte: 0.9, tol: 1.2, taxe: 3 }, SEIZE = 40;

export const networks = {
  initNets() {
    this.nets = {}; this.netHold = {}; this.netInv = []; this.quarts = {}; const by = new Map(); for (const s of this.sites) if (!by.has(s.name)) by.set(s.name, s);
    for (const [k, N] of Object.entries(NETS)) { const n = (this.nets[k] = { com: {}, op: {}, ban: {}, pol: {}, loan: null }); for (const [name, size, era] of N.ports) { const s = by.get(name); if (s && this.era >= era) n.com[s.index] = size; } }
    this._np = null;
  },
  netOp(k, pid) { return this.nets[k].op[pid] ?? 0; },
  netPol(k, pid) { return this.nets[k].pol[pid] || 'tol'; },
  netBanned(k, pid) { return (this.nets[k].ban[pid] ?? -1) > this.t; },
  shiftOp(k, pid, d) { this.nets[k].op[pid] = clamp(this.netOp(k, pid) + d, -100, 100); },
  /** Taille totale de chaque réseau dans chaque royaume ; refait à chaque calcul du commerce. */
  netSizes() { const o = {}; for (const k in NETS) for (const i in this.nets[k].com) { const p = this.sites[i].owner; if (p) (o[p] ||= {})[k] = (o[p][k] || 0) + this.nets[k].com[i]; } return (this._np = o); },
  netIn(k, pid) { return (this._np || this.netSizes())[pid]?.[k] || 0; },
  /** Une ville marchande n'a qu'un quartier, tenu par une seule confrérie : celle que le souverain a désignée, sinon la mieux implantée. Les autres y sont seulement présentes. */
  /** Place marchande : port, ou ville caravanière de l'intérieur. */
  isHub(s) { return s.lv.port > 0 || s.lv.urb >= 2; },
  portHolder(i) {
    const s = this.sites[i]; if (!s.owner || !this.isHub(s)) return null; const L = this.netsAt(i).sort((a, b) => b[1] - a[1]), h = this.netHold?.[i]; if (h && h.by === s.owner && this.nets[h.k].com[i]) return h.k; return L.length ? L[0][0] : null;
  },
  /** Niveau du quartier, de 1 à 3 selon son activité moyenne ; 0 sans confrérie. */
  quartLv(i) { if (!this.portHolder(i)) return 0; const s = this.sites[i], b = this.quarts?.[i] ?? this.cityBusy(s); return b >= 110 && s.lv.urb >= 3 ? 3 : b >= 45 && s.lv.urb >= 2 ? 2 : 1; },
  /** Activité marchande d'une ville, en or par mois : marchandises de passage, taille de la ville et du port, produits du réseau qui la tient. */
  cityBusy(s) { const k = this.portHolder(s.index); return ((this.traffic?.get(s.index) || 0) + 6 * s.lv.urb + 8 * s.lv.port) * (k && NETS[k].res.includes(s.res) ? 1.25 : 1); },
  holdCost(k, i) { return 80 + 40 * (this.nets[k].com[i] || 0); },
  canHold(k, i, pid = this.player) {
    const s = this.sites[i]; if (s.owner !== pid || !this.isHub(s)) return 'Il faut un port ou une grande ville à vous'; if (!this.nets[k].com[i]) return 'Elle n’est pas dans cette ville'; if (this.portHolder(i) === k) return 'Elle tient déjà le quartier'; if (this.netPol(k, pid) === 'taxe' || this.netOp(k, pid) < 0) return 'Elle ne vous fait pas confiance';
    const w = 24 - (this.t - (this.netHold?.[i]?.t ?? -99)); if (w > 0) return `Quartier confié récemment : encore ${w} mois`; return this.polities[pid].gold < this.holdCost(k, i) ? `Or insuffisant (${this.holdCost(k, i)})` : null;
  },
  /** Confier un port : la confrérie choisie s'y renforce, les autres quartiers s'en plaignent. */
  giveHold(k, i, pid = this.player) {
    const w = this.canHold(k, i, pid); if (w) return { ok: false, reason: w }; const old = this.portHolder(i); this.polities[pid].gold -= this.holdCost(k, i); (this.netHold ||= {})[i] = { k, by: pid, t: this.t }; this.shiftOp(k, pid, 12); for (const [o] of this.netsAt(i)) if (o !== k) this.shiftOp(o, pid, o === old ? -15 : -6);
    if (this.nets[k].com[i] < 5) this.nets[k].com[i]++; this._np = null; this.recompute(); this.emit(false); return { ok: true };
  },
  /** Ce que vaut la confrérie du port d'arrivée ou de départ pour une route de pid. */
  holdRoute(pid, a, b) { let v = 0; for (const i of [a, b]) { const k = this.portHolder(i); if (!k) continue; const o = this.netOp(k, pid); v += o < -30 ? -0.2 : o >= 0 ? 0.05 + 0.1 * (o / 100) + (this.netPol(k, pid) === 'charte' ? 0.03 : 0) : 0; } return v; },
  /** Commissions laissées au souverain par les confréries qui tiennent ses ports. */
  holdGold(pid) { let g = 0; for (const s of this.sites) if (s.owner === pid && this.isHub(s)) { const k = this.portHolder(s.index); if (k && this.netPol(k, pid) !== 'taxe' && this.netOp(k, pid) >= 0) g += 2 * this.quartLv(s.index); } return g; },
  netsAt(i) { return Object.keys(NETS).filter((k) => this.nets[k].com[i]).map((k) => [k, this.nets[k].com[i]]); },
  /** Route vers un autre royaume : bonus des réseaux présents aux deux bouts, malus si un réseau maltraité y est installé. */
  netRoute(pid, q) {
    if (!q || q === pid) return 0; let b = 0; for (const k in NETS) { if (!this.netIn(k, q)) continue; const o = this.netOp(k, pid), pol = this.netPol(k, pid); if (o < -30) b -= 0.08; else if (this.netIn(k, pid)) b += pol === 'charte' ? 0.12 : pol === 'tol' ? 0.04 : 0; } return clamp(b, -0.3, 0.35);
  },
  /** Droits payés chaque mois par les communautés. */
  netGold(pid) { let g = 0; for (const k in NETS) g += this.netIn(k, pid) * GOLD[this.netPol(k, pid)]; return g + this.holdGold(pid); },
  /** Achats à l'étranger moins chers quand un réseau ami vend ce produit et tient aussi les places du vendeur. */
  netDeal(pid, q, res) { return Object.keys(NETS).some((k) => NETS[k].res.includes(res) && this.netPol(k, pid) === 'charte' && this.netIn(k, pid) && this.netIn(k, q)) ? 0.7 : 1; },
  netLoyal(pid, fam) { for (const k in NETS) if (NETS[k].fac.includes(fam)) return this.netOp(k, pid) / 8; return 0; },

  /** Taille permise par la ville et son port. */
  quartMax(s) { return Math.min(5, 1 + s.lv.port + s.lv.urb); },
  /** Activité d'un quartier, en or par mois : sa part des marchandises qui passent, plus la richesse de la ville ; ses propres produits comptent davantage. */
  quartBusy(k, s) { const L = this.netsAt(s.index), T = L.reduce((a, [, z]) => a + z, 0) || 1, mine = this.nets[k].com[s.index] || 0; return ((this.traffic?.get(s.index) || 0) * (NETS[k].res.includes(s.res) ? 1.4 : 1) + 4 * s.lv.urb + 6 * s.lv.port) * (mine / T); },
  // ---------- décisions ----------
  charterCost(k, pid) { return 50 + 15 * this.netIn(k, pid); },
  canNetPol(k, pol, pid = this.player) {
    if (this.netPol(k, pid) === pol) return 'Déjà en vigueur'; if (this.netBanned(k, pid) && pol !== 'charte') return 'Expulsés : offrez-leur une charte pour les faire revenir'; const w = 12 - (this.t - (this.nets[k].at?.[pid] ?? -99)); if (w > 0) return `Statut changé récemment : encore ${w} mois`;
    if (pol === 'taxe' && !this.netIn(k, pid)) return 'Aucune communauté chez vous'; const c = this.charterCost(k, pid); return pol === 'charte' && this.polities[pid].gold < c ? `Or insuffisant (${c})` : null;
  },
  setNetPol(k, pol, pid = this.player) {
    const w = this.canNetPol(k, pol, pid); if (w) return { ok: false, reason: w }; const n = this.nets[k], old = this.netPol(k, pid); if (pol === 'charte') { this.polities[pid].gold -= this.charterCost(k, pid); delete n.ban[pid]; }
    this.shiftOp(k, pid, { charte: 15, tol: old === 'charte' ? -20 : 5, taxe: old === 'charte' ? -35 : -15 }[pol]); if (pol === 'tol') delete n.pol[pid]; else n.pol[pid] = pol; (n.at ||= {})[pid] = this.t; this.recompute(); this.emit(false); return { ok: true };
  },
  seizeGold(k, pid) { return SEIZE * this.netIn(k, pid); },
  // ---------- invitations ----------
  /** Distance, en degrés, de la communauté la plus proche. */
  netNear(k, i) { const s = this.sites[i]; let d = 999; for (const j in this.nets[k].com) { const x = this.sites[j]; d = Math.min(d, Math.hypot(x.x - s.x, x.y - s.y)); } return d; },
  inviteCost(k, i) { return Math.round(120 + 8 * Math.min(40, this.netNear(k, i))); },
  /** Un réseau ne vient que là où il a de bonnes raisons d'aller : un port pour les marins, une route proche pour les caravaniers, des affaires à faire. */
  canInvite(k, i, pid = this.player) {
    const s = this.sites[i], N = NETS[k]; if (s.owner !== pid || !this.isHub(s)) return 'Il faut un port ou une grande ville à vous'; if (this.nets[k].com[i]) return 'Déjà présents'; if ((this.netInv || []).some((x) => x.i === i)) return 'Une confrérie est déjà en route';
    if (N.sea && !s.lv.port) return 'Ils ne s’installent que dans un port'; const d = this.netNear(k, i); if (d > (N.land ? 16 : 32)) return 'Trop loin de leurs routes'; if (this.netBanned(k, pid)) return 'Vous les avez expulsés'; if (this.netPol(k, pid) === 'taxe' || this.netOp(k, pid) < -5) return 'Ils se méfient de vous';
    if (this.netsAt(i).length >= 3) return 'Trois confréries sont déjà là'; if (this.cityBusy(s) < 14) return 'Trop peu d’affaires ici'; const c = this.inviteCost(k, i); return this.polities[pid].gold < c ? `Or insuffisant (${c})` : null;
  },
  invite(k, i, pid = this.player) { const w = this.canInvite(k, i, pid); if (w) return { ok: false, reason: w }; this.polities[pid].gold -= this.inviteCost(k, i); (this.netInv ||= []).push({ k, i, by: pid, left: 6 }); this.shiftOp(k, pid, 4); this.emit(false); return { ok: true }; },
  inviteMonth(notes) {
    this.netInv = (this.netInv || []).filter((x) => { if (--x.left > 0) return true; const s = this.sites[x.i]; if (s.owner === x.by && !s.siege && !this.netBanned(x.k, x.by)) { this.nets[x.k].com[x.i] = Math.max(1, this.nets[x.k].com[x.i] || 0); if (x.by === this.player) notes.push({ type: 'gold', site: x.i, text: `À votre invitation, des marchands (${NETS[x.k].name}) s’installent à ${s.name}` }); } return false; });
  },
  /** Où partent les exilés : de préférence chez qui le réseau estime, dans une ville marchande proche. */
  refuge4(k, i, not) {
    const s = this.sites[i], n = this.nets[k]; let b = null, v = -1e9; for (const x of this.sites) { const q = x.owner; if (!q || q === not || x.lv.urb < 1 || x.siege || (NETS[k].sea && !x.lv.port) || this.netBanned(k, q) || (n.com[x.index] || 0) >= 5) continue; const a = this.netOp(k, q) * 0.3 + (NETS[k].land ? 0 : 6) * x.lv.port + 3 * x.lv.urb + (n.com[x.index] ? 30 : NETS[k].ports.some((y) => y[0] === x.name) ? 22 : 0) + (this.netPol(k, q) === 'charte' ? 25 : 0) - Math.hypot(x.x - s.x, x.y - s.y); if (a > v) { v = a; b = x; } } return b;
  },
  moveCom(k, i, size, not) { const x = this.refuge4(k, i, not), n = this.nets[k]; n.com[i] -= size; if (n.com[i] <= 0) delete n.com[i]; if (x) n.com[x.index] = Math.min(5, (n.com[x.index] || 0) + size); this._np = null; return x; },
  /** Expulsion : biens saisis une fois ; en échange, dix ans sans eux, un boycott, et la crainte des autres réseaux. */
  expelNet(k, pid = this.player, notes = this.pendingNotes) {
    const n = this.nets[k], T = this.netIn(k, pid); if (!T) return { ok: false, reason: 'Aucune communauté chez vous' }; const g = this.seizeGold(k, pid), p = this.polities[pid], to = {}; p.gold += g; p.rep = clamp(p.rep - 6, 0, 100); if (n.loan && pid === this.player) n.loan = null;
    for (const i of Object.keys(n.com)) if (this.sites[i].owner === pid) { const z = n.com[i], s = this.sites[i]; s.content = Math.max(0, s.content - 4 - 2 * z); const x = this.moveCom(k, i, z, pid); if (x) to[x.owner] = (to[x.owner] || 0) + z; }
    n.op[pid] = -90; n.ban[pid] = this.t + NET_BAN; delete n.pol[pid]; (n.at ||= {})[pid] = -99; for (const o in NETS) if (o !== k) this.shiftOp(o, pid, -12); for (const q in to) this.shiftOp(k, q, 8); this.netX = (this.netX || 0) + 1;
    const L = Object.keys(to).sort((a, b) => to[b] - to[a]).slice(0, 3); if (notes) { if (pid === this.player) notes.push({ type: 'gold', p: [pid], text: `${NETS[k].name} expulsés : ${g} or saisis. Les exilés rejoignent ${L.map((q) => this.polityName(q)).join(', ') || 'd’autres rivages'}` }); else if (to[this.player]) notes.push({ type: 'gold', p: [pid, this.player], text: `Chassés par ${this.polityName(pid)}, des marchands (${NETS[k].name}) trouvent refuge dans vos villes` }); }
    this.recompute(); this.emit(false); return { ok: true, gold: g, to: L };
  },
  // ---------- prêts ----------
  loanMax(k, pid = this.player) { let T = 0; for (const z of Object.values(this.nets[k].com)) T += z; return Math.round((60 * this.netIn(k, pid) + 15 * T) / 50) * 50; },
  canLoan(k, pid = this.player) { const n = this.nets[k]; if (n.loan) return 'Prêt en cours'; if (this.netPol(k, pid) !== 'charte') return 'Il faut une charte'; if (!this.netIn(k, pid)) return 'Aucune communauté chez vous'; return this.netOp(k, pid) < 25 ? 'Confiance insuffisante (25 requise)' : null; },
  takeLoan(k, pid = this.player) { const w = this.canLoan(k, pid); if (w) return { ok: false, reason: w }; const a = this.loanMax(k, pid); this.polities[pid].gold += a; this.nets[k].loan = { left: LOAN_MONTHS, pay: Math.ceil((a * 1.12) / LOAN_MONTHS) }; this.emit(false); return { ok: true, gold: a }; },
  dropLoan(k, pid = this.player) { if (!this.nets[k].loan) return false; this.nets[k].loan = null; this.shiftOp(k, pid, -45); for (const o in NETS) if (o !== k) this.shiftOp(o, pid, -10); this.emit(false); return true; },

  // ---------- mois ----------
  netMonth(notes) {
    this.netSizes(); const me = this.player;
    for (const k in NETS) {
      const n = this.nets[k], N = NETS[k], live = new Set(); for (const i in n.com) { const o = this.sites[i].owner; if (o) live.add(o); }
      for (const pid of new Set([...live, ...Object.keys(n.op)])) if (this.polities[pid]?.alive) { const aim = this.netBanned(k, pid) ? -80 : NETPOL[this.netPol(k, pid)][1]; n.op[pid] = Math.round((this.netOp(k, pid) + (aim - this.netOp(k, pid)) * 0.02) * 100) / 100; }
      for (const i of Object.keys(n.com)) {
        const s = this.sites[i], q = s.owner, o = q ? this.netOp(k, q) : 0; if (!q) continue;
        if (o < -35 && this.rand() < 0.03) { const x = this.moveCom(k, i, 1, q); if (x && (q === me || x.owner === me)) notes.push({ type: 'gold', site: q === me ? s.index : x.index, text: q === me ? `Des marchands (${N.name}) quittent ${s.name} pour ${x.name}` : `Des marchands (${N.name}) s’installent à ${x.name}` }); }
        else if (o >= 0 && n.com[i] < this.quartMax(s) && this.rand() < 0.003 * Math.min(2, this.quartBusy(k, s) / 40) * (this.netPol(k, q) === 'charte' ? 2 : this.netPol(k, q) === 'taxe' ? 0 : 1)) n.com[i]++;
        else if (n.com[i] > 1 && this.quartBusy(k, s) < 5 * n.com[i] && this.rand() < 0.006) n.com[i]--;   // peu d'affaires : la communauté se réduit
      }
      // implantations historiques : une communauté apparaît là et quand elle est attestée, si le maître des lieux n'est pas hostile
      if (this.t % 12 === 7) for (const [name, , era] of N.ports) { const E = ERAS[era - 1]; if (era <= this.era || this.date.year < E.start || this.rand() > 0.05) continue; const x = this.sites.find((y) => y.name === name); if (!x?.owner || n.com[x.index] || x.lv.urb < 1 || this.netOp(k, x.owner) < -10 || this.netBanned(k, x.owner)) continue; n.com[x.index] = 1; if (x.owner === me) notes.push({ type: 'gold', site: x.index, text: `Des marchands (${N.name}) s’installent à ${x.name}` }); }
      if (n.loan) { const p = this.polities[me]; if (p.gold >= n.loan.pay) { p.gold -= n.loan.pay; if (--n.loan.left <= 0) { n.loan = null; this.shiftOp(k, me, 8); notes.push({ type: 'gold', text: `Prêt remboursé (${N.name}) : leur confiance grandit` }); } } else { this.shiftOp(k, me, -6); notes.push({ type: 'gold', text: `Échéance manquée (${N.name}) : ${n.loan.pay} or` }); } }
    }
    this.pleaMonth(notes); this.inviteMonth(notes); for (const x of this.sites) if (this.portHolder(x.index)) { const v = this.cityBusy(x); this.quarts[x.index] = Math.round(((this.quarts[x.index] ?? v) * 0.92 + v * 0.08) * 10) / 10; } else delete this.quarts[x.index];
    this._np = null; if (this.t % 12 === 5) for (const pid of Object.keys(this.polities)) if (this.polities[pid].alive && pid !== me) this.aiNets(pid, notes); this.netSizes();
  },
  // ---------- appel à un protecteur ----------
  netPower(k) { let T = 0; for (const i in this.nets[k].com) if (this.sites[i].owner) T += this.nets[k].com[i]; return T; },
  pleaGold(k) { return Math.round(clamp(20 * this.netPower(k), 200, 1200) / 10) * 10; },
  /** Grief assez lourd pour financer une guerre : bannis, ou écrasés d'exactions, et sans charte réparatrice. */
  netWronged(k, pid) { return !!this.polities[pid]?.alive && this.netPol(k, pid) !== 'charte' && this.netOp(k, pid) <= -48 && (this.netBanned(k, pid) || this.netIn(k, pid) > 0); },
  /** Royaumes que le réseau peut appeler à l'aide, du plus prometteur au moins bon. */
  protectors(k, foe) {
    const pw = this.power(foe) || 1, L = []; for (const q of Object.keys(this.polities)) { if (q === foe || !this.polities[q].alive || this.netOp(k, q) < 0 || this.netPol(k, q) === 'taxe' || this.canDeclare(q, foe) || this.pair(q, foe).truce > 0 || this.warsOf(q).length > 2) continue; const r = this.power(q) / pw; if (r < 0.15 || !(this.adjacentPolities(q, foe) || this.canReach(q, foe))) continue; L.push([q, this.netOp(k, q) + (this.netIn(k, q) ? 15 : 0) + 60 * Math.min(2, r) - this.pair(q, foe).rel / 4, r]); } return L.sort((a, b) => b[1] - a[1]);
  },
  /** Les réseaux puissants (même règle pour les onze) réunissent un an des fonds contre le royaume qui les a chassés ou écrasés, puis paient un royaume ami pour l'attaquer. Une charte met fin à l'affaire. */
  pleaMonth(notes) {
    const me = this.player;
    for (const k in NETS) {
      const n = this.nets[k], N = NETS[k], c = n.pact;
      if (c) { n.pact = c.filter((z) => { if (this.t - z.t >= 12 || !this.polities[z.foe]?.alive || !this.polities[z.by]?.alive) return false; if (this.pair(z.by, z.foe).war) return true; this.shiftOp(k, z.by, -40); if (z.by === me) notes.push({ type: 'diplo', p: [me, z.foe], text: `Paix signée trop tôt : les marchands (${N.name}) s’estiment trompés` }); return false; }); if (!n.pact.length) delete n.pact; }
      const x = n.plea;
      if (!x) {
        if (this.t < (n.cool || 0) || this.netPower(k) < 12 || this.rand() > 0.12) continue; const F = Object.keys(this.polities).filter((q) => this.netWronged(k, q)).sort((a, b) => this.netOp(k, a) - this.netOp(k, b)); if (!F.length) continue;
        n.plea = { foe: F[0], due: this.t + 12, no: [] }; if (F[0] === me) notes.push({ type: 'diplo', p: [me], text: `Les marchands que vous avez maltraités (${N.name}) réunissent des fonds pour payer un royaume contre vous. Une charte les apaiserait` }); continue;
      }
      if (!this.netWronged(k, x.foe)) { if (x.foe === me) notes.push({ type: 'diplo', p: [me], text: `Apaisés, les marchands (${N.name}) renoncent à payer une guerre contre vous` }); delete n.plea; n.cool = this.t + 24; continue; }
      if (this.t < x.due || (x.foe === me && this.warsOf(me).length > 1)) continue; if (this.t > x.due + 24) { delete n.plea; n.cool = this.t + 36; continue; }
      if (x.ask) { if (this.t >= x.ask) { x.no.push(me); delete x.ask; } else continue; }
      // un seul grand royaume suffit ; sinon la bourse se partage entre trois alliés au plus, dont les forces réunies pèsent assez lourd
      const L = this.protectors(k, x.foe).filter(([q]) => !x.no.includes(q)), team = []; let sum = 0; for (const p of L) { if (sum >= 0.8 || team.length > 2) break; team.push(p); sum += p[2]; } if (sum < 0.5) continue; const go = [];
      for (const [q, , r] of team) {
        if (go.length && q === me) continue; if (q === me) { x.ask = this.t + 4; notes.push({ type: 'diplo', p: [me, x.foe], text: `Les marchands (${N.name}) maltraités par ${this.polityName(x.foe)} vous offrent ${this.pleaGold(k)} or pour lui faire la guerre. Répondez dans Royaume, Commerce` }); break; }
        if (this.rand() > (r > 1 ? 0.5 : 0.35)) continue; go.push([q, r]);
      }
      const T = go.reduce((a, [, r]) => a + r, 0); if (!x.ask && T >= 0.35) for (const [q, r] of go) this.fundWar(k, q, notes, r / T, x.foe);
    }
  },
  fundWar(k, q, notes = this.pendingNotes || [], part = 1, foe = this.nets[k].plea?.foe) {
    const n = this.nets[k]; if (!foe || this.canDeclare(q, foe)) return { ok: false, reason: (foe && this.canDeclare(q, foe)) || 'L’offre n’est plus valable' }; const g = Math.round(this.pleaGold(k) * part); this.pair(q, foe).plead = { by: q, t: this.t, k }; if (!this.declareWar(q, foe, notes)) return { ok: false, reason: 'Guerre impossible' };
    this.polities[q].gold += g; this.polities[q].mobil = this.t + 24; this.shiftOp(k, q, 15); (n.pact ||= []).push({ by: q, foe, t: this.t }); delete n.plea; n.cool = this.t + 72; this.netW = (this.netW || 0) + 1; notes.push({ type: 'diplo', p: [q, foe], text: `Les marchands (${NETS[k].name}) versent ${g} or à ${this.polityName(q)} pour sa guerre contre ${this.polityName(foe)}` }); this.emit(false); return { ok: true, gold: g };
  },
  refusePlea(k) { const x = this.nets[k].plea; if (!x?.ask) return false; x.no.push(this.player); delete x.ask; this.shiftOp(k, this.player, -4); this.emit(false); return true; },
  aiNets(pid, notes) {
    // un prince marchand confie parfois un quartier au réseau qui fait commerce de ce que la ville produit
    if (POLITIES[pid].profile === 'marchand' && this.rand() < 0.3) { const L = this.sites.filter((s) => s.owner === pid && this.isHub(s)).flatMap((s) => this.netsAt(s.index).filter(([k]) => NETS[k].res.includes(s.res) && !this.canHold(k, s.index, pid)).map(([k]) => [k, s.index])); if (L.length) this.giveHold(...L[Math.floor(this.rand() * L.length)], pid); }
    const p = this.polities[pid], prof = POLITIES[pid].profile; for (const k in this._np?.[pid] || this.netSizes()[pid] || {}) {
      const r = this.rand(), pol = this.netPol(k, pid);
      if (p.gold < 100 && p.net < 0 && prof !== 'marchand' && r < 0.05) this.expelNet(k, pid, notes);
      else if (prof === 'religieux' && this.netOp(k, pid) < -15 && r < 0.02) this.expelNet(k, pid, notes);
      else if (prof !== 'marchand' && pol !== 'charte' && this.netOp(k, pid) < 25 && r < 0.006) this.expelNet(k, pid, notes);   // crise de cour, bouc émissaire : rare, et toujours une mauvaise affaire
      else if (p.gold < 200 && p.net < 5 && pol !== 'taxe' && r < 0.12) this.setNetPol(k, 'taxe', pid);
      else if (pol === 'taxe' && p.gold > 600) this.setNetPol(k, 'tol', pid);
      else if (prof === 'marchand' && pol === 'charte' && p.gold > 1500 && r < 0.08) { const L = this.sites.filter((x) => x.owner === pid && !this.canInvite(k, x.index, pid)); if (L.length) this.invite(k, L.sort((a, b) => this.cityBusy(b) - this.cityBusy(a))[0].index, pid); }
      else if (pol === 'tol' && p.gold > 6 * this.charterCost(k, pid) && r < (prof === 'marchand' ? 0.25 : 0.06)) this.setNetPol(k, 'charte', pid);
    }
  },
  /** Les villes où vit un réseau ami vous sont connues. */
  netEyes(pid) { const L = []; for (const k in NETS) if (this.netPol(k, pid) === 'charte' && this.netOp(k, pid) > 0 && this.netIn(k, pid)) for (const i in this.nets[k].com) L.push(+i); return L; },
};
