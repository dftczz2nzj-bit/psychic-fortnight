// Intrigues galantes (mode DEV) : une femme adulte est engagée pour une seule affaire, puis repart avec sa paie. Elle n'appartient ni à la cour ni à une faction.
export const LURES = {
  vizir: { name: 'Piéger le grand vizir', cost: 220, p: -0.05, job: 'chanteuse et joueuse d’oud', text: 'il est surpris avec elle, perd son poste un an et sa loyauté chute', pre: 'Une rencontre arrangée, un souverain prévenu au bon moment.' },
  poesie: { name: 'Une nuit de vin et de poésie', cost: 140, p: 0.08, job: 'chanteuse et poétesse', text: 'un ministre bavard : vous voyez son trésor et ses armées pendant 18 mois', pre: 'Il récite des vers, elle remplit la coupe, et retient tout.' },
  decret: { name: 'La danseuse du durbar', cost: 180, p: 0.03, job: 'danseuse et chanteuse de kathak', text: 'un décret en votre faveur : relation +10, routes vers ce pays +15 % pendant 3 ans', pre: 'Le prince ne lui refuse rien, surtout après minuit.' },
  troupe: { name: 'Offrir une soirée de danse', cost: 160, p: 0.12, job: 'maîtresse de danse', text: 'relation +20, et des nouvelles de sa cour pendant 9 mois', pre: 'La troupe repart au matin, sauf elle.' },
  beaute: { name: 'Le stratagème de la beauté', cost: 260, p: -0.08, job: 'musicienne de Suzhou', text: 'le souverain oublie l’État : loyauté de sa cour −12, contentement de la capitale −12', pre: 'La légende de Xi Shi dit qu’un royaume est tombé ainsi.' },
  oiran: { name: 'La maison des plaisirs', cost: 170, p: 0.05, job: 'courtisane de haut rang', text: 'son meilleur général se ruine : loyauté −30, plus facile à débaucher', pre: 'Trois visites avant qu’elle ne lui sourie, et chacune se paie.' },
  banquet: { name: 'Le banquet sur la falaise', cost: 300, p: -0.12, job: 'musicienne de Jinju', text: 'un général ennemi meurt, et elle avec lui', pre: 'En souvenir de Nongae, qui entraîna un officier dans la rivière en 1593.' },
  gouverneur: { name: 'Séduire un haut dignitaire', cost: 240, p: -0.05, job: 'danseuse', text: 'gouverneur ou ministre, il quitte son maître et rejoint votre cour', pre: 'Il lui a promis de tout quitter. Elle l’a pris au mot.' },
  souper: { name: 'Souper galant', cost: 200, p: 0, job: 'actrice et aventurière', text: 'un ambassadeur retourné : 18 mois de secrets, et son hôte se fâche avec son pays', pre: 'Bougies, vin de Champagne, et une lettre oubliée sur la table.' },
};
const INDE = new Set(['mu', 'be', 'gu', 'su', 'de', 'ka', 'si', 'my', 'ni', 'aw']), BY = { ar: 'vizir', af: 'vizir', pe: 'poesie', hi: 'troupe', sk: 'troupe', zh: 'beaute', no: 'beaute', ja: 'oiran', ko: 'banquet', bu: 'gouverneur', ma: 'gouverneur', eu: 'souper' };
/** Intrigue que sait mener un royaume, selon SA culture : c'est lui qui envoie la femme. */
export const lureOf = (pid, culture) => (INDE.has(pid) ? 'decret' : BY[culture] || 'souper');
/** Métiers propres à une culture quand celui de l'intrigue ne convient pas. */
export const JOBS = { af: 'chanteuse de cour', no: 'joueuse de vièle', ma: 'danseuse javanaise', bu: 'danseuse royale' };
export const LURE_NAMES = {
  ar: ['Gülnar', 'Şirin', 'Mihriban', 'Nazlı', 'Zümrüt', 'Dilara'], af: ['Tsehay', 'Almaz', 'Makeda', 'Desta', 'Zahra', 'Mwana'], pe: ['Parvaneh', 'Golnaz', 'Shirin', 'Mahin', 'Laleh', 'Firouzeh'], in: ['Champa', 'Gulab', 'Moti', 'Heera', 'Chandni', 'Noor'], hi: ['Kamala', 'Malati', 'Padma', 'Rukmini', 'Lalita', 'Chitra'], sk: ['Bano', 'Gulbahar', 'Heer', 'Zeenat', 'Roop', 'Chanan'],
  zh: ['Lan Xin', 'Yu Rong', 'Mei Xiang', 'Su Qing', 'Hong Yan', 'Bai Lu'], no: ['Sarnai', 'Altan', 'Oyuun', 'Pema', 'Dolma', 'Tuya'], ja: ['Takao', 'Hanamurasaki', 'Usugumo', 'Komurasaki', 'Tamagiku', 'Kaoru'], ko: ['Wolhyang', 'Seolmae', 'Sowol', 'Okran', 'Maehwa', 'Hongryeon'], bu: ['Bopha', 'Kesor', 'Thida', 'Mali', 'Chanthou', 'Hnin'], ma: ['Sekar', 'Melati', 'Ratih', 'Kenanga', 'Wulan', 'Intan'], eu: ['Coralie', 'Fiammetta', 'Leonor', 'Angélique', 'Kitty', 'Marianne'],
};
export const LURE_KIND = [['Débutante audacieuse', 0.7, [3, 5], [2, 4]], ['Femme d’expérience', 1, [6, 7], [5, 7]], ['Légende de la ville', 1.8, [8, 9], [6, 9]]];
export const lureName = (m, culture) => (m === 'vizir' && !['ar', 'pe'].includes(culture) ? 'Piéger le premier ministre' : LURES[m].name);
export const isInde = (pid) => INDE.has(pid);
