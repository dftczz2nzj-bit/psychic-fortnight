// v2 Orient : 12 cultures. Jeux complets : eu ar pe hi zh ja no. Variantes : ko≈zh, ma≈ar, af≈ar, sk≈hi, bu.
export const CULTURES2 = {
  eu: { name: 'Européenne', short: 'Europe', color: '#3b5fa8', set: 'eu' },
  ar: { name: 'Arabo-ottomane', short: 'Arabo-ott.', color: '#2f7d4f', set: 'ar' },
  pe: { name: 'Perso-turque', short: 'Perso-turc', color: '#1f6f8a', set: 'pe' },
  hi: { name: 'Hindoue', short: 'Hindou', color: '#d9772b', set: 'hi' },
  sk: { name: 'Sikhe', short: 'Sikh', color: '#2b6fb8', set: 'hi' },
  zh: { name: 'Chinoise', short: 'Chine', color: '#c8102e', set: 'zh' },
  ja: { name: 'Japonaise', short: 'Japon', color: '#b22a3a', set: 'ja' },
  ko: { name: 'Coréenne', short: 'Corée', color: '#3f6bb0', set: 'zh' },
  no: { name: 'Nomade des steppes', short: 'Steppes', color: '#7a5c3a', set: 'no' },
  bu: { name: 'Indochinoise bouddhiste', short: 'Indochine', color: '#b8892b', set: 'bu' },
  ma: { name: 'Insulindienne', short: 'Insulinde', color: '#a8571f', set: 'ar' },
  af: { name: 'Est-africaine', short: 'Afrique E.', color: '#6a8f3a', set: 'ar' },
};

// noms de troupes par palier (5 paliers : tech 1-10, 11-20, …)
export const TROOP_NAMES2 = {
  ar: { inf: ['Azabs', 'Janissaires', 'Infanterie de ligne', 'Nizam', 'Infanterie moderne'], cav: ['Sipahis', 'Sipahis', 'Cavalerie lourde', 'Lanciers', 'Cavalerie régulière'], spe: 'Cavaliers sur dromadaire' },
  pe: { inf: ['Tofangchis', 'Mousquetaires', 'Infanterie de ligne', 'Sarbaz', 'Infanterie moderne'], cav: ['Qizilbash', 'Qorchis', 'Cavalerie lourde', 'Lanciers', 'Cavalerie régulière'], spe: 'Cuirassiers' },
  zh: { inf: ['Fantassins', 'Arquebusiers', 'Mousquetaires', 'Armée de l’Étendard vert', 'Infanterie moderne'], cav: ['Lanciers', 'Cavalerie', 'Cavaliers mandchous', 'Cavalerie des Bannières', 'Cavalerie régulière'], spe: 'Arbalétriers' },
  ja: { inf: ['Ashigaru', 'Ashigaru à tanegashima', 'Fusiliers', 'Infanterie occidentalisée', 'Infanterie moderne'], cav: ['Samouraïs à cheval', 'Samouraïs à cheval', 'Cavalerie légère', 'Lanciers', 'Cavalerie régulière'], spe: 'Archers samouraïs' },
  ko: { inf: ['Fantassins', 'Arquebusiers', 'Mousquetaires', 'Fusiliers', 'Infanterie moderne'], cav: ['Cavaliers', 'Cavaliers', 'Cavalerie légère', 'Lanciers', 'Cavalerie régulière'], spe: 'Archers à arc composite' },
  no: { inf: ['Guerriers', 'Tireurs à pied', 'Fusiliers de la steppe', 'Fusiliers', 'Tirailleurs'], cav: ['Archers montés', 'Archers montés', 'Cavaliers à fusil', 'Cavalerie légère', 'Cavalerie cosaque'], spe: 'Cavalerie sur chameau' },
  ma: { inf: ['Guerriers au kris', 'Arquebusiers', 'Mousquetaires', 'Fusiliers', 'Infanterie coloniale'], cav: ['Cavaliers', 'Cavaliers', 'Cavalerie légère', 'Lanciers', 'Cavalerie régulière'], spe: 'Marins bugis' },
  af: { inf: ['Guerriers', 'Mousquetaires', 'Fusiliers', 'Fusiliers', 'Infanterie moderne'], cav: ['Cavaliers', 'Cavaliers', 'Cavalerie légère', 'Lanciers', 'Cavalerie régulière'], spe: 'Guerriers somalis' },
};

export const REL_NAMES2 = {
  ar: ['Petite mosquée', 'Mosquée', 'Médersa', 'Grande mosquée-université', 'Observatoire'],
  pe: ['Mosquée de quartier', 'Mosquée à iwan', 'Médersa', 'Grande mosquée-université', 'Observatoire'],
  zh: ['Sanctuaire de bord de route', 'Temple de village', 'Temple confucéen', 'Grand temple bouddho-taoïste', 'Temple impérial'],
  ja: ['Petit sanctuaire shinto', 'Sanctuaire de village', 'Temple bouddhiste', 'Grand complexe de temples', 'Grand temple-forteresse'],
  ko: ['Sanctuaire', 'Temple', 'Temple confucéen', 'Grande académie', 'Temple royal'],
  no: ['Cairn sacré', 'Temple de yourtes', 'Sanctuaire du Ciel', 'Monastère tibétain', 'Grand monastère lamaïste'],
  ma: ['Petit sanctuaire', 'Mosquée', 'Grande mosquée à toit étagé', 'Pesantren', 'Grande mosquée-université'],
  af: ['Chapelle ou petite mosquée', 'Mosquée de corail', 'Église ronde', 'Église taillée dans le roc', 'Grand monastère'],
};
