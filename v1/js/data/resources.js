// Ressources : une par lieu. Avantage local = production du bâtiment ; avantage national = effet distinct, partagé par le commerce.
export const RESOURCES = {
  riz:           { name: 'Riz', cat: 1, food: true, noun: 'Rizière', nat: { popGrowth: 5 }, text: 'Croissance +5 %' },
  millet:        { name: 'Millet', cat: 1, food: true, noun: 'Champs de millet', nat: { popGrowth: 5 }, text: 'Croissance +5 %' },
  ble:           { name: 'Blé', cat: 1, food: true, noun: 'Champs de blé', nat: { popGrowth: 5 }, text: 'Croissance +5 %' },
  legumineuses:  { name: 'Légumineuses', cat: 1, food: true, noun: 'Cultures de légumineuses', nat: { popGrowth: 5 }, text: 'Croissance +5 %' },
  coton:         { name: 'Coton', cat: 1, noun: 'Cotonnerie', nat: { buildCost: -5 }, text: 'Construction −5 %' },
  indigo:        { name: 'Indigo', cat: 1, noun: 'Indigoterie', nat: { trade: 5 }, text: 'Commerce +5 %' },
  sel:           { name: 'Sel', cat: 1, noun: 'Saline', nat: { provisions: -10 }, text: 'Provisions des armées −10 %' },
  teck:          { name: 'Teck', cat: 1, noun: 'Chantier de teck', nat: { shipCost: -10 }, text: 'Navires −10 %' },
  canne:         { name: 'Canne à sucre', cat: 1, noun: 'Plantation de canne', nat: { content: 3 }, text: 'Contentement +3' },
  poivre:        { name: 'Poivre', cat: 2, noun: 'Plantation de poivre', nat: { trade: 10 }, text: 'Commerce +10 %' },
  cardamome:     { name: 'Cardamome', cat: 2, noun: 'Plantation de cardamome', nat: { cityGold: 5 }, text: 'Or des villes +5 %' },
  soie:          { name: 'Soie', cat: 2, noun: 'Sériciculture', nat: { cityGold: 10 }, text: 'Or des villes +10 %' },
  opium:         { name: 'Opium', cat: 2, noun: 'Champs de pavot', nat: { cityGold: 8, content: -2 }, text: 'Or des villes +8 %, contentement −2' },
  salpetre:      { name: 'Salpêtre', cat: 2, noun: 'Salpêtrière', nat: { artCost: -20 }, text: 'Artillerie −20 %' },
  chevaux:       { name: 'Chevaux de guerre', cat: 2, noun: 'Haras', nat: { cavCost: -20 }, text: 'Cavalerie −20 %' },
  elephants:     { name: 'Éléphants', cat: 2, noun: 'Élevage d’éléphants', nat: { elephants: 1 }, text: 'Éléphants de guerre disponibles' },
  santal:        { name: 'Santal', cat: 2, noun: 'Forêt de santal', nat: { techPts: 10 }, text: 'Points de technologie +10 %' },
  cafe:          { name: 'Café', cat: 2, noun: 'Plantation de café', minEra: 3, nat: { techPts: 5, content: 2 }, text: 'Technologie +5 %, contentement +2' },
  the:           { name: 'Thé', cat: 2, noun: 'Plantation de thé', minEra: 4, nat: { upkeep: -5 }, text: 'Entretien des armées −5 %' },
  diamants:      { name: 'Diamants', cat: 3, noun: 'Mine de diamants', nat: { buildCost: -25 }, text: 'Construction −25 %' },
  perles:        { name: 'Perles', cat: 3, noun: 'Banc de perles', nat: { trade: 25 }, text: 'Commerce +25 %' },
  cannelle:      { name: 'Cannelle', cat: 3, noun: 'Plantation de cannelle', nat: { portGold: 25 }, text: 'Revenu des ports +25 %' },
  safran:        { name: 'Safran', cat: 3, noun: 'Champs de safran', nat: { content: 10 }, text: 'Contentement +10' },
  wootz:         { name: 'Acier wootz', cat: 3, noun: 'Forge de wootz', nat: { infPower: 10 }, text: 'Infanterie +10 %' },
  rubis:         { name: 'Rubis et saphirs', cat: 3, noun: 'Mine de rubis', nat: { mercCost: -25 }, text: 'Mercenaires ×1,5 au lieu de ×2' },
};
export const FOOD_PROD = [0, 4, 8, 14, 22, 32];
export const GOLD_MULT = { 1: 2, 2: 6, 3: 16 };
export const NAT_CAP = { popGrowth: 15 };

const SPEC = { sp: 'poivre', cn: 'cannelle', pe: 'perles', ge: 'diamants', sf: 'safran', co: 'coton', si: 'soie', sa: 'salpetre', in: 'indigo', cs: 'canne', op: 'opium', me: 'wootz', te: 'teck', el: 'elephants', sl: 'sel', ri: 'riz', ho: 'chevaux' };
const FORCED = {
  golconda: 'diamants', panna: 'diamants', ratnapura: 'rubis', faizabad: 'rubis',
  mannar: 'perles', tuticorin: 'perles', galle: 'cannelle', negombo: 'cannelle',
  pampore: 'safran', baramulla: 'safran', salem: 'wootz', warangal: 'wootz',
  mysore: 'santal', seringapatam: 'santal', hassan: 'santal', shimoga: 'santal',
  madikeri: 'cafe', chikmagalur: 'cafe', wayanad: 'cafe', nilgiris: 'cafe',
  darjeeling: 'the', tinsukia: 'the', lakhimpur: 'the', idukki: 'the',
  patna: 'opium', benares: 'opium', ghazipur: 'opium', hajipur: 'opium',
  chapra: 'salpetre', purnia: 'salpetre', bayana: 'indigo', nadia: 'indigo', jessore: 'indigo',
  goalpara: 'elephants', sylhet: 'elephants', garhgaon: 'elephants',
  calicut: 'poivre', cochin: 'poivre', quilon: 'poivre', cannanore: 'poivre', kasaragod: 'poivre',
  kottayam: 'cardamome', alleppey: 'cardamome', trichur: 'cardamome', cranganore: 'cardamome', ponnani: 'cardamome',
};
const CAP = { perles: 2, diamants: 2, cannelle: 2, safran: 2, wootz: 2, rubis: 2, poivre: 5, cardamome: 5, soie: 5, opium: 5, salpetre: 5, chevaux: 5, elephants: 5, santal: 5, cafe: 5, the: 5 };

function food(site) {
  const { lat, lon } = site;
  if (lat > 27 && lon < 82) return 'ble';
  if (lon > 82 && lat < 28) return 'riz';
  if (lat < 12.5) return 'riz';
  if (lat > 14 && lat < 24 && lon > 72 && lon < 82) return 'millet';
  if (lat >= 24) return 'ble';
  return (site.index % 2) ? 'legumineuses' : 'riz';
}
function byKind(site) {
  if (site.kind === 'ferme' || site.kind === 'ville') return food(site);
  if (site.kind === 'plantation') return ['canne', 'coton', 'indigo'][site.index % 3];
  if (site.kind === 'mine') return 'sel';
  if (site.kind === 'saline') return 'sel';
  if (site.kind === 'perles') return 'canne';
  if (site.kind === 'foret') return 'teck';
  return food(site);
}

/** Ressource de chaque lieu (les ponts n'en ont pas) : { siteId: resourceId }. */
export function assignResources(sites) {
  const out = {}; const count = {};
  const take = (id, r) => {
    if (CAP[r] != null && (count[r] || 0) >= CAP[r]) r = byKind(sites.find((s) => s.id === id));
    count[r] = (count[r] || 0) + 1; out[id] = r;
  };
  for (const s of sites) if (FORCED[s.id] && s.kind !== 'pont') take(s.id, FORCED[s.id]);
  for (const s of sites) {
    if (s.kind === 'pont' || out[s.id]) continue;
    take(s.id, s.spec && SPEC[s.spec] ? SPEC[s.spec] : byKind(s));
  }
  return out;
}

/** Avant son époque d'apparition, le café et le thé sont remplacés par une culture vivrière. */
export function activeResource(site, resId, era) {
  const r = RESOURCES[resId];
  if (r && r.minEra && era < r.minEra) return site.lat > 24 ? 'ble' : 'riz';
  return resId;
}
