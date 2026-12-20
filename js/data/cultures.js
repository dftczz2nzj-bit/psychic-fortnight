// Les 6 cultures (religion fusionnée) : noms de troupes par palier, bâtiments religieux, navires.
import { CULTURES2, TROOP_NAMES2, REL_NAMES2 } from './cultures2.js';
import { OWNERS2, NATIVE2, EUROPEAN_FORTS } from './owners2.js';
import { POLITIES2 } from './polities2.js';
const CULTURES_V1 = {
  eu: { name: 'Européenne', short: 'Europe', color: '#3b5fa8' },
  mu: { name: 'Musulmane', short: 'Islam', color: '#2f7d4f' },
  hi: { name: 'Hindoue', short: 'Hindou', color: '#d9772b' },
  bu: { name: 'Bouddhiste', short: 'Bouddh.', color: '#b8892b' },
  sk: { name: 'Sikhe', short: 'Sikh', color: '#2b6fb8' },
  tr: { name: 'Tribale', short: 'Tribal', color: '#7a5c3a' },
};

const TROOP_NAMES_V1 = {
  eu: { inf: ['Piquiers', 'Mousquetaires', 'Fusiliers de ligne', 'Infanterie à baïonnette', 'Fusiliers modernes'],
        cav: ['Cavaliers', 'Reîtres', 'Dragons', 'Hussards', 'Cavalerie légère'], spe: 'Fusiliers de marine' },
  mu: { inf: ['Archers et piquiers', 'Banduqchis', 'Infanterie de ligne', 'Infanterie régulière', 'Infanterie moderne'],
        cav: ['Sowars', 'Cavalerie mogole', 'Cavalerie lourde', 'Lanciers', 'Cavalerie régulière'], spe: 'Cuirassiers' },
  hi: { inf: ['Paiks', 'Mousquetaires', 'Cipayes', 'Cipayes disciplinés', 'Infanterie indigène'],
        cav: ['Cavaliers rajputs', 'Cavaliers marathes', 'Cavalerie marathe', 'Cavalerie légère', 'Lanciers du Bengale'], spe: 'Éléphants de guerre' },
  bu: { inf: ['Lanciers', 'Arquebusiers', 'Mousquetaires', 'Fusiliers', 'Infanterie moderne'],
        cav: ['Cavaliers', 'Cavaliers', 'Cavalerie légère', 'Lanciers', 'Cavalerie régulière'], spe: 'Moines-guerriers' },
  sk: { inf: ['Fantassins khalsa', 'Mousquetaires', 'Infanterie de ligne', 'Fauj-i-Khas', 'Infanterie régulière'],
        cav: ['Cavaliers', 'Cavaliers sikhs', 'Cavalerie sikhe', 'Lanciers', 'Cavalerie régulière'], spe: 'Akalis' },
  tr: { inf: ['Guerriers', 'Tireurs de jezail', 'Tireurs de montagne', 'Fusiliers de montagne', 'Tirailleurs'],
        cav: ['Cavaliers', 'Cavaliers', 'Cavaliers', 'Cavaliers', 'Cavaliers'], spe: 'Guerriers de montagne' },
};
export const ART_NAMES = ['Bombarde', 'Canon de siège', 'Canon de campagne', 'Artillerie rayée', 'Artillerie à tir rapide'];
export const SHIP_NAMES = ['Caraque', 'Galion', 'Vaisseau de ligne', 'Frégate', 'Navire à vapeur'];
export const CLASS_NAMES = { inf: 'Infanterie', cav: 'Cavalerie', art: 'Artillerie', spe: 'Spécialité', ship: 'Navire' };

const REL_NAMES_V1 = {
  eu: ['Chapelle', 'Église', 'Cathédrale', 'Collège', 'Académie des sciences'],
  mu: ['Mosquée de quartier', 'Mosquée', 'Madrasa', 'Grande mosquée-université', 'Observatoire'],
  hi: ['Sanctuaire', 'Temple', 'Grand temple', 'Math (université)', 'Ville sainte'],
  bu: ['Stupa', 'Monastère', 'Grand monastère', 'Université monastique', 'Siège patriarcal'],
  sk: ['Gurdwara', 'Grand gurdwara', 'Temple d’Or', 'Collège khalsa', 'Akal Takht'],
  tr: ['Autel sacré', 'Cercle sacré', 'Grand sanctuaire', 'Conseil des anciens', 'Lieu des ancêtres'],
};

export const tierOf = (tech) => Math.min(4, Math.floor((Math.max(1, tech) - 1) / 10));

export const CULTURES = { ...CULTURES_V1, ...CULTURES2 };
export const TROOP_NAMES = { ...TROOP_NAMES_V1, ...TROOP_NAMES2 };
export const REL_NAMES = { ...REL_NAMES_V1, ...REL_NAMES2 };

/** Culture de la population d'un lieu : celle de sa puissance « native » (frontières vers 1500), européenne pour les comptoirs tenus par des Européens à l'époque choisie. */
export function cultureOf(site, era = 1) {
  const owner = (OWNERS2[era] || OWNERS2[1])[site.id];
  if (owner && EUROPEAN_FORTS.has(site.id) && POLITIES2[owner] && POLITIES2[owner].culture === 'eu') return 'eu';
  const nat = NATIVE2[site.id];
  return (nat && POLITIES2[nat] && POLITIES2[nat].culture) || 'ar';
}
