// v2 Orient : les 5 époques. Propriétaires de départ tirés de js/data/owners2.js (frontières historiques + comptoirs).
import { OWNERS2 } from './owners2.js';

export const ERAS = [
  { id: 1, start: 1515, name: 'Aube des comptoirs', span: '1498-1600' },
  { id: 2, start: 1610, name: 'Les compagnies', span: '1600-1700' },
  { id: 3, start: 1700, name: 'Le siècle des empires', span: '1700-1783' },
  { id: 4, start: 1783, name: 'Expansion européenne', span: '1783-1880' },
  { id: 5, start: 1880, name: 'Le Grand Jeu', span: '1880-1914' },
];

export function eraPolities(sites, eraId) {
  const owners = OWNERS2[eraId] || OWNERS2[1];
  return [...new Set(sites.map((s) => owners[s.id]).filter(Boolean))];
}

/** Propriétaire de départ de chaque lieu pour une époque : tableau indexé comme `sites`. Les ponts suivent leurs deux rives quand elles ont le même maître. */
export function assignOwners(eraId, sites, roads) {
  const owners = OWNERS2[eraId] || OWNERS2[1];
  const owner = sites.map((s) => (s.kind === 'pont' || s.kind === 'mer' ? null : owners[s.id] || null));
  const adj = sites.map(() => []);
  for (const [a, b, kind] of roads) if (kind === 'land') { adj[a].push(b); adj[b].push(a); }
  sites.forEach((s, i) => {
    if (s.kind !== 'pont') return;
    const ns = adj[i].map((v) => owner[v]);
    owner[i] = ns.length && ns.every((o) => o === ns[0]) ? ns[0] : null;
  });
  return owner;
}
