// Les 5 époques : royaumes présents et propriétaires de départ.
// Époque 1 : propriétaires fournis par les données des lieux. Époques 2 à 5 : graines (capitales et places fortes)
// d'où chaque royaume s'étend par les routes terrestres, dans la limite de son rayon.
export const ERAS = [
  { id: 1, start: 1536, name: 'Aube des comptoirs', span: '1498-1600' },
  { id: 2, start: 1600, name: 'Les compagnies', span: '1600-1700' },
  { id: 3, start: 1700, name: 'Le déclin moghol', span: '1700-1763' },
  { id: 4, start: 1763, name: 'Expansion britannique', span: '1763-1857' },
  { id: 5, start: 1857, name: 'Raj et Grand Jeu', span: '1857-1907' },
];

// own : lieux possédés d'office. seeds : graines. w : poids (plus il est grand, plus le royaume s'étend). r : rayon maximal (unités de carte, ≈111 km).
const P = (w, r, seeds, own = []) => ({ w, r, seeds, own });
export const ERA_SETUP = {
  2: {
    mu: P(1.4, 9, ['delhi', 'agra', 'lahore', 'kaboul', 'kandahar', 'srinagar', 'ahmedabad', 'patna', 'lucknow', 'dacca', 'cuttack', 'thatta', 'multan', 'ujjain', 'burhanpur', 'jaunpur']),
    ra: P(0.9, 1.8, ['chittor', 'kumbhalgarh', 'dungarpur', 'sirohi']),
    de: P(1.0, 3.2, ['bijapur', 'golconda', 'bidar', 'gulbarga', 'ahmednagar']),
    vi: P(1.0, 3.0, ['vellore', 'chandragiri', 'penukonda', 'gingee', 'tanjore', 'madurai']),
    ke: P(0.8, 1.6, ['calicut', 'cannanore', 'trivandrum', 'kottayam']),
    la: P(0.9, 1.6, ['kandy', 'badulla', 'batticaloa']),
    as: P(1.0, 2.5, ['garhgaon', 'gauhati', 'sadiya', 'tezpur']),
    ne: P(1.0, 1.0, ['katmandou', 'bhaktapur']),
    go: P(1.0, 1.8, ['garha', 'mandla', 'chanda']),
    sa: P(1.0, 3.0, ['herat', 'mashhad', 'nichapour', 'sarakhs', 'farah']),
    uz: P(1.0, 4.0, ['boukhara', 'samarcande', 'balkh', 'khiva', 'tachkent']),
    nl: P(0.4, 0.4, [], ['pulicat', 'masulipatnam']),
    gb: P(0.4, 0.4, [], ['surat']),
    pt: P(0.6, 0.5, [], ['goa', 'diu', 'daman', 'bassein', 'chaul', 'bombaim', 'cochin', 'colombo', 'galle', 'mannar', 'negombo', 'quilon', 'honavar', 'cannanore', 'sao_tome', 'jaffna', 'cranganore']),
  },
  3: {
    mu: P(1.5, 9, ['delhi', 'agra', 'lahore', 'kaboul', 'peshawar', 'lucknow', 'patna', 'dacca', 'cuttack', 'ahmedabad', 'burhanpur', 'daulatabad', 'bijapur', 'golconda', 'bidar', 'gulbarga', 'hyderabad', 'multan', 'srinagar', 'thatta', 'ujjain', 'gingee', 'vellore']),
    ma: P(0.9, 2.6, ['satara', 'kolhapur', 'pune', 'sholapur', 'parenda']),
    ra: P(0.9, 2.2, ['chittor', 'jodhpur', 'amber', 'bikaner', 'bundi', 'kumbhalgarh']),
    sa: P(1.0, 3.0, ['herat', 'mashhad', 'kandahar', 'farah', 'nichapour']),
    uz: P(1.0, 4.0, ['boukhara', 'samarcande', 'balkh', 'khiva', 'tachkent']),
    my: P(0.8, 1.2, ['seringapatam', 'mysore', 'hassan']),
    ke: P(0.8, 1.4, ['calicut', 'trivandrum', 'kottayam']),
    tv: P(0.8, 1.0, ['kanyakumari', 'trivandrum']),
    la: P(0.9, 1.6, ['kandy', 'badulla', 'batticaloa', 'dambulla']),
    as: P(1.0, 2.5, ['garhgaon', 'gauhati', 'sadiya', 'tezpur']),
    ne: P(1.0, 1.0, ['katmandou', 'bhaktapur']),
    go: P(1.0, 1.4, ['garha', 'mandla', 'chanda']),
    pt: P(0.6, 0.5, [], ['goa', 'diu', 'daman', 'bassein', 'chaul']),
    nl: P(0.6, 0.5, [], ['colombo', 'galle', 'jaffna', 'mannar', 'negombo', 'matara', 'chilaw', 'kalpitiya', 'cochin', 'cranganore', 'quilon', 'cannanore', 'tuticorin', 'nagapattinam', 'pulicat', 'chinsurah']),
    fr: P(0.6, 0.5, [], ['pondichery', 'karaikal', 'mahe', 'chandernagor', 'yanam']),
    gb: P(0.6, 0.5, [], ['bombay', 'madras', 'calcutta', 'cuddalore']),
  },
  4: {
    gb: P(1.3, 3.0, ['calcutta', 'burdwan', 'midnapore', 'chittagong', 'madras', 'chingleput', 'bombay', 'kalyan', 'cuddalore', 'masulipatnam']),
    be: P(1.0, 3.5, ['kasimbazar', 'rajmahal', 'dacca', 'patna', 'nadia']),
    aw: P(1.0, 2.5, ['lucknow', 'ayodhya', 'benares', 'gorakhpur', 'bahraich', 'kara']),
    mu: P(0.9, 1.0, ['delhi', 'meerut']),
    ma: P(1.2, 5.0, ['pune', 'satara', 'nagpur', 'ujjain', 'dhar', 'baroda', 'gwalior', 'kolhapur']),
    ni: P(1.0, 3.0, ['hyderabad', 'golconda', 'bidar', 'daulatabad', 'warangal', 'raichur']),
    pr: P(0.8, 1.4, ['vellore', 'tanjore', 'trichinopoly']),
    my: P(1.1, 3.0, ['seringapatam', 'bangalore', 'chitradurga', 'kolar', 'bednur', 'calicut']),
    sk: P(1.0, 2.6, ['amritsar', 'lahore', 'jalandhar', 'sirhind', 'batala']),
    ra: P(0.9, 2.2, ['jodhpur', 'amber', 'chittor', 'bikaner', 'bundi']),
    af: P(1.1, 5.0, ['kaboul', 'kandahar', 'herat', 'peshawar', 'ghazni', 'multan', 'srinagar', 'attock']),
    sa: P(0.9, 2.0, ['mashhad', 'nichapour', 'sarakhs']),
    uz: P(1.0, 4.0, ['boukhara', 'samarcande', 'balkh', 'khiva', 'tachkent']),
    si: P(0.9, 2.2, ['thatta', 'hyderabad_sind', 'larkana', 'bhakkar']),
    tv: P(0.8, 1.2, ['trivandrum', 'kanyakumari', 'quilon']),
    la: P(0.9, 1.6, ['kandy', 'badulla', 'batticaloa', 'dambulla']),
    as: P(1.0, 2.5, ['garhgaon', 'gauhati', 'sadiya', 'tezpur']),
    ne: P(1.0, 1.8, ['katmandou', 'bhaktapur', 'pokhara']),
    pt: P(0.6, 0.5, [], ['goa', 'diu', 'daman']),
    nl: P(0.6, 0.5, [], ['colombo', 'galle', 'jaffna', 'mannar', 'negombo', 'matara', 'chilaw', 'kalpitiya', 'cochin', 'cranganore', 'cannanore', 'tuticorin', 'nagapattinam', 'pulicat', 'chinsurah']),
    fr: P(0.6, 0.5, [], ['pondichery', 'karaikal', 'mahe', 'chandernagor', 'yanam']),
  },
  5: {
    gb: P(1.6, 9, ['calcutta', 'patna', 'benares', 'delhi', 'lahore', 'madras', 'bombay', 'pune', 'cuttack', 'nagpur', 'gauhati', 'peshawar', 'multan', 'lucknow', 'thatta', 'colombo', 'seringapatam', 'vizagapatam', 'trichinopoly', 'kandy', 'hyderabad_sind', 'agra', 'kanpur', 'dacca', 'chittagong', 'sambalpur', 'raipur']),
    ni: P(1.0, 3.0, ['hyderabad', 'golconda', 'bidar', 'daulatabad', 'warangal', 'raichur']),
    ma: P(1.0, 2.0, ['gwalior', 'baroda', 'dhar', 'kolhapur', 'jhansi']),
    ra: P(1.0, 2.6, ['jodhpur', 'amber', 'chittor', 'bikaner', 'bundi', 'alwar', 'jaisalmer']),
    ka: P(1.0, 3.5, ['srinagar', 'jammu', 'leh', 'skardu']),
    tv: P(0.9, 1.4, ['trivandrum', 'kanyakumari', 'quilon', 'cochin']),
    ne: P(1.0, 2.5, ['katmandou', 'bhaktapur', 'pokhara', 'almora']),
    mu: P(0.7, 0.4, ['delhi']),
    af: P(1.0, 3.5, ['kaboul', 'kandahar', 'ghazni', 'jalalabad']),
    sa: P(1.0, 2.6, ['herat', 'mashhad', 'nichapour', 'sarakhs']),
    uz: P(1.0, 3.5, ['boukhara', 'samarcande', 'balkh', 'khiva']),
    ru: P(1.0, 1.4, ['tachkent']),
    fr: P(0.6, 0.5, [], ['pondichery', 'karaikal', 'mahe', 'chandernagor', 'yanam']),
    pt: P(0.6, 0.5, [], ['goa', 'diu', 'daman']),
    as: P(0.9, 1.0, [], ['garhgaon']),
  },
};

export function eraPolities(sites, eraId) {
  if (eraId === 1) return [...new Set(sites.map((s) => s.polity).filter(Boolean))];
  return Object.keys(ERA_SETUP[eraId]);
}

/** Propriétaire de départ de chaque lieu pour une époque : tableau indexé comme `sites`. */
export function assignOwners(eraId, sites, roads) {
  if (eraId === 1) return sites.map((s) => (s.kind === 'pont' ? null : s.polity || null));
  const setup = ERA_SETUP[eraId];
  const n = sites.length;
  const byId = new Map(sites.map((s, i) => [s.id, i]));
  const adj = sites.map(() => []);
  for (const [a, b, kind, len] of roads) if (kind === 'land') { adj[a].push([b, len]); adj[b].push([a, len]); }
  const best = new Array(n).fill(Infinity);
  const owner = new Array(n).fill(null);
  for (const [pid, cfg] of Object.entries(setup)) {
    const dist = new Array(n).fill(Infinity);
    const queue = [];
    for (const id of cfg.seeds) { const i = byId.get(id); if (i != null) { dist[i] = 0; queue.push(i); } }
    while (queue.length) {
      queue.sort((a, b) => dist[a] - dist[b]);
      const u = queue.shift();
      if (dist[u] > cfg.r) continue;
      for (const [v, len] of adj[u]) {
        if (dist[u] + len < dist[v] && dist[u] + len <= cfg.r) { dist[v] = dist[u] + len; queue.push(v); }
      }
    }
    for (let i = 0; i < n; i++) {
      if (dist[i] === Infinity) continue;
      const score = dist[i] / cfg.w;
      if (score < best[i]) { best[i] = score; owner[i] = pid; }
    }
  }
  for (const [pid, cfg] of Object.entries(setup)) for (const id of cfg.own) { const i = byId.get(id); if (i != null) owner[i] = pid; }
  // les ponts suivent le propriétaire d'un voisin quand les deux rives sont au même royaume
  sites.forEach((s, i) => {
    if (s.kind !== 'pont') return;
    const ns = adj[i].map(([v]) => owner[v]);
    owner[i] = ns.length && ns.every((o) => o === ns[0]) ? ns[0] : null;
  });
  return owner;
}
