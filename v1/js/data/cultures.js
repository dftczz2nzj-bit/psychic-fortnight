// Les 6 cultures (religion fusionnée) : noms de troupes par palier, bâtiments religieux, navires.
export const CULTURES = {
  eu: { name: 'Européenne', short: 'Europe', color: '#3b5fa8' },
  mu: { name: 'Musulmane', short: 'Islam', color: '#2f7d4f' },
  hi: { name: 'Hindoue', short: 'Hindou', color: '#d9772b' },
  bu: { name: 'Bouddhiste', short: 'Bouddh.', color: '#b8892b' },
  sk: { name: 'Sikhe', short: 'Sikh', color: '#2b6fb8' },
  tr: { name: 'Tribale', short: 'Tribal', color: '#7a5c3a' },
};

export const TROOP_NAMES = {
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

export const REL_NAMES = {
  eu: ['Chapelle', 'Église', 'Cathédrale', 'Collège', 'Académie des sciences'],
  mu: ['Mosquée de quartier', 'Mosquée', 'Madrasa', 'Grande mosquée-université', 'Observatoire'],
  hi: ['Sanctuaire', 'Temple', 'Grand temple', 'Math (université)', 'Ville sainte'],
  bu: ['Stupa', 'Monastère', 'Grand monastère', 'Université monastique', 'Siège patriarcal'],
  sk: ['Gurdwara', 'Grand gurdwara', 'Temple d’Or', 'Collège khalsa', 'Akal Takht'],
  tr: ['Autel sacré', 'Cercle sacré', 'Grand sanctuaire', 'Conseil des anciens', 'Lieu des ancêtres'],
};

export const tierOf = (tech) => Math.min(4, Math.floor((Math.max(1, tech) - 1) / 10));

const EU_SITES = new Set(['pulicat', 'goa', 'diu', 'daman', 'bombaim', 'nagapattinam', 'tuticorin', 'quilon', 'cranganore', 'kayalpatnam', 'bassein', 'chaul', 'cochin', 'colombo', 'cannanore', 'negapatam', 'masulipatnam_nl', 'madras', 'calcutta', 'sao_tome', 'pondichery', 'tranquebar', 'bombay']);
const SIKH_SITES = new Set(['amritsar', 'jalandhar', 'ludhiana', 'sirhind', 'bhatinda', 'batala', 'lahore', 'sialkot', 'dipalpur']);
const TRIBAL = new Set(['lashkar_gah', 'quetta', 'kalat', 'sibi', 'turbat', 'dera_ghazi_khan', 'panjshir', 'jalalabad', 'logar', 'bamiyan', 'gilgit', 'imphal', 'dimapur', 'garhgaon', 'sadiya', 'tezpur', 'lakhimpur', 'tinsukia', 'jagdalpur', 'chhindwara', 'mandla', 'ratanpur', 'garha', 'chanda', 'nagpur', 'goalpara', 'agartala', 'dambulla', 'badulla', 'sar_e_sang', 'faizabad', 'garhwal']);
const BUDDH = new Set(['leh', 'skardu', 'katmandou', 'bhaktapur', 'bamiyan']);
const MUSLIM = new Set(['ahmedabad', 'cambay', 'champaner', 'mandu', 'patan', 'burhanpur', 'jaunpur', 'delhi', 'agra', 'lucknow', 'bareilly', 'sambhal', 'meerut', 'ajmer', 'gaur', 'pandua', 'rajmahal', 'sonargaon', 'dacca', 'chittagong', 'sylhet', 'hyderabad', 'golconda', 'bidar', 'bijapur', 'gulbarga', 'ahmednagar', 'daulatabad', 'raichur', 'kurnool', 'srinagar', 'baramulla', 'anantnag', 'pampore', 'larkana', 'thatta', 'badin', 'hyderabad_sind', 'multan', 'uch', 'bahawalpur', 'bhakkar', 'jhang', 'attock', 'peshawar', 'kandahar', 'kaboul', 'ghazni', 'herat']);

/** Culture de la population d'un lieu (statique, sauf le Pendjab sikh à partir de l'époque 3). */
export function cultureOf(site, era = 1) {
  const id = site.id;
  if (EU_SITES.has(id)) return 'eu';
  if (era >= 3 && SIKH_SITES.has(id) && site.lat >= 30.5) return 'sk';
  if (TRIBAL.has(id)) return 'tr';
  if (BUDDH.has(id)) return 'bu';
  if (MUSLIM.has(id)) return 'mu';
  if (site.lon < 66.5 || site.lat > 34.5) return 'mu';
  if (site.lat < 9.6 && site.lon > 79.6) return site.lat > 8.8 ? 'hi' : 'bu';
  return 'hi';
}
