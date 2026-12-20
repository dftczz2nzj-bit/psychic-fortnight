// Ce qu'on peut construire sur un emplacement.
// Civil : revenu élevé, peu d'influence. Militaire : grande influence et défense, mais entretien.
// Commerce : profite des spécialités locales. Rural : exploitation des ressources.

export const BUILDINGS = {
  none:        { id: 'none',        cat: null,       name: 'Emplacement vide', cost: 0,   income: 0,  defense: 0, radius: 0.45, rank: 0 },
  village:     { id: 'village',     cat: 'civil',    name: 'Village',          cost: 50,  income: 3,  defense: 0, radius: 1.2,  rank: 1 },
  town:        { id: 'town',        cat: 'civil',    name: 'Ville',            cost: 120, income: 8,  defense: 1, radius: 1.7,  rank: 2 },
  city:        { id: 'city',        cat: 'civil',    name: 'Grande ville',     cost: 250, income: 18, defense: 2, radius: 2.4,  rank: 3 },
  tradingPost: { id: 'tradingPost', cat: 'trade',    name: 'Comptoir',         cost: 80,  income: 6,  defense: 0, radius: 1.0,  rank: 1, trade: true },
  port:        { id: 'port',        cat: 'trade',    name: 'Port',             cost: 150, income: 12, defense: 0, radius: 1.4,  rank: 2, trade: true },
  fort:        { id: 'fort',        cat: 'military', name: 'Fort',             cost: 100, income: -2, defense: 3, radius: 1.9,  rank: 2 },
  fortress:    { id: 'fortress',    cat: 'military', name: 'Forteresse',       cost: 220, income: -5, defense: 6, radius: 2.6,  rank: 3 },
  rural1:      { id: 'rural1',      cat: 'rural',    name: 'Exploitation',     cost: 40,  income: 4,  defense: 0, radius: 0.9,  rank: 1, trade: true },
  rural2:      { id: 'rural2',      cat: 'rural',    name: 'Grand domaine',    cost: 110, income: 9,  defense: 0, radius: 1.3,  rank: 2, trade: true },
};

export const CATEGORY_NAMES = { civil: 'Civil', trade: 'Commerce', military: 'Militaire', rural: 'Rural' };

// Types de lieux : libellés et noms des exploitations selon le type.
export const KINDS = {
  ville:      { name: 'Ville',               empty: 'Emplacement vide',     rural: false },
  mer:        { name: 'Point de navigation', empty: 'Point de navigation', rural: false },
  pont:       { name: 'Pont stratégique',    empty: 'Pont stratégique',     rural: false },
  ferme:      { name: 'Terres agricoles',    empty: 'Terres agricoles',     rural: true, b1: 'Exploitation agricole',  b2: 'Grand domaine' },
  plantation: { name: 'Terres à plantation', empty: 'Terres à plantation',  rural: true, b1: 'Plantation',             b2: 'Grande plantation' },
  mine:       { name: 'Gisement',            empty: 'Gisement',             rural: true, b1: 'Mine',                   b2: 'Grande mine' },
  saline:     { name: 'Marais salants',      empty: 'Marais salants',       rural: true, b1: 'Saline',                 b2: 'Grandes salines' },
  perles:     { name: 'Bancs de perles',     empty: 'Bancs de perles',      rural: true, b1: 'Pêcherie de perles',     b2: 'Grande pêcherie' },
  foret:      { name: 'Forêt',               empty: 'Forêt',                rural: true, b1: 'Camp forestier',         b2: 'Grande exploitation' },
};

export const SPECIALTIES = {
  sp: { name: 'Épices', bonus: 4 },   cn: { name: 'Cannelle', bonus: 4 },     pe: { name: 'Perles', bonus: 4 },
  ge: { name: 'Gemmes', bonus: 4 },   sf: { name: 'Safran', bonus: 4 },       co: { name: 'Coton', bonus: 3 },
  si: { name: 'Soie', bonus: 3 },     sa: { name: 'Salpêtre', bonus: 3 },     in: { name: 'Indigo', bonus: 3 },
  cs: { name: 'Canne à sucre', bonus: 3 }, op: { name: 'Opium', bonus: 3 },   me: { name: 'Métaux', bonus: 3 },
  te: { name: 'Teck', bonus: 3 },     el: { name: 'Éléphants', bonus: 3 },    sl: { name: 'Sel', bonus: 3 },
  ri: { name: 'Riz', bonus: 2 },      ho: { name: 'Chevaux', bonus: 2 },
  th: { name: 'Thé', bonus: 3 },      po: { name: 'Porcelaine', bonus: 4 }, ca: { name: 'Café', bonus: 3 },
  ja: { name: 'Jade', bonus: 4 },      fu: { name: 'Fourrures', bonus: 3 },   en: { name: 'Encens', bonus: 4 },
  nm: { name: 'Noix muscade', bonus: 4 }, cl: { name: 'Girofle', bonus: 4 },    sw: { name: 'Bois de santal', bonus: 3 },
};

export function buildingName(site, buildingId = site.building) {
  const kind = KINDS[site.kind];
  if (buildingId === 'none') return kind.empty;
  if (buildingId === 'rural1') return kind.b1;
  if (buildingId === 'rural2') return kind.b2;
  return BUILDINGS[buildingId].name;
}

/** Constructions possibles depuis l'état actuel du site. */
export function upgradesFor(site) {
  const rural = KINDS[site.kind].rural;
  if (site.kind === 'pont') {
    return { none: ['fort'], fort: ['fortress'] }[site.building] || [];
  }
  switch (site.building) {
    case 'none':
      return rural
        ? ['rural1', 'fort']
        : ['village', 'tradingPost', 'fort', ...(site.coastal ? ['port'] : [])];
    case 'village': return ['town'];
    case 'town': return ['city'];
    case 'tradingPost': return site.coastal ? ['port'] : [];
    case 'fort': return ['fortress'];
    case 'rural1': return ['rural2'];
    default: return [];
  }
}

export function siteIncome(site) {
  const b = BUILDINGS[site.building];
  let total = b.income;
  if (b.trade && site.spec) total += SPECIALTIES[site.spec].bonus;
  return total;
}
