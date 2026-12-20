// Généraux et gouverneurs historiques, rattachés à un royaume. Aucune limite d'époque ; les dates sont indicatives.
// [id, nom, royaume, niveau, tactique, siège, marche, charisme, trait, dates]
const G = [
  ['almeida', 'Francisco de Almeida', 'pt', 6, 6, 5, 6, 6, 'Maître des mers', '1450-1510'],
  ['albuquerque', 'Afonso de Albuquerque', 'pt', 8, 7, 9, 6, 8, 'Briseur de murs', '1453-1515'],
  ['castro', 'João de Castro', 'pt', 5, 5, 6, 5, 6, 'Défenseur', '1500-1548'],
  ['goens', 'Rijcklof van Goens', 'nl', 6, 6, 6, 5, 5, 'Marchand armé', '1619-1682'],
  ['labourdonnais', 'La Bourdonnais', 'fr', 7, 6, 5, 7, 7, 'Marin', '1699-1753'],
  ['dupleix', 'Joseph Dupleix', 'fr', 7, 6, 6, 5, 8, 'Stratège politique', '1697-1763'],
  ['bussy', 'Charles de Bussy', 'fr', 7, 7, 5, 8, 6, 'Marcheur infatigable', '1718-1785'],
  ['lally', 'Comte de Lally', 'fr', 5, 6, 6, 5, 3, 'Colérique', '1702-1766'],
  ['clive', 'Robert Clive', 'gb', 8, 9, 6, 7, 8, 'Maître de la bataille', '1725-1774'],
  ['coote', 'Eyre Coote', 'gb', 7, 8, 7, 6, 6, 'Vétéran', '1726-1783'],
  ['cornwallis', 'Lord Cornwallis', 'gb', 7, 7, 7, 6, 8, 'Sapeur', '1738-1805'],
  ['lake', 'Gerard Lake', 'gb', 7, 8, 5, 8, 7, 'Maître de cavalerie', '1744-1808'],
  ['wellesley', 'Arthur Wellesley', 'gb', 9, 9, 8, 8, 9, 'Défenseur', '1769-1852'],
  ['napier', 'Charles Napier', 'gb', 7, 8, 6, 8, 6, 'Marche forcée', '1782-1853'],
  ['campbell', 'Colin Campbell', 'gb', 7, 7, 7, 6, 7, 'Défenseur', '1792-1863'],
  ['rose', 'Hugh Rose', 'gb', 7, 8, 8, 7, 6, 'Briseur de murs', '1801-1885'],
  ['roberts', 'Frederick Roberts', 'gb', 8, 8, 6, 9, 8, 'Marche forcée', '1832-1914'],
  ['babur', 'Babur', 'mu', 8, 9, 6, 8, 8, 'Maître de l’artillerie', '1483-1530'],
  ['humayun', 'Humayun', 'mu', 5, 5, 5, 5, 6, 'Exilé', '1508-1556'],
  ['sher_shah', 'Sher Shah Suri', 'su', 8, 8, 8, 8, 7, 'Bâtisseur de routes', '1486-1545'],
  ['bairam', 'Bairam Khan', 'mu', 7, 8, 6, 6, 6, 'Régent', '1501-1561'],
  ['akbar', 'Akbar', 'mu', 9, 8, 9, 7, 10, 'Empereur bâtisseur', '1542-1605'],
  ['man_singh', 'Man Singh I', 'mu', 7, 7, 6, 8, 7, 'Cavalier rajput', '1550-1614'],
  ['mir_jumla', 'Mir Jumla', 'mu', 6, 6, 7, 6, 6, 'Marchand-général', '1591-1663'],
  ['aurangzeb', 'Aurangzeb', 'mu', 8, 7, 9, 7, 6, 'Briseur de murs', '1618-1707'],
  ['nadir', 'Nadir Shah', 'sa', 9, 10, 7, 9, 8, 'Conquérant', '1688-1747'],
  ['ahmad_shah', 'Ahmad Shah Durrani', 'af', 9, 9, 6, 9, 8, 'Cavalier afghan', '1722-1772'],
  ['dost', 'Dost Mohammad', 'af', 6, 6, 6, 6, 6, 'Émir', '1793-1863'],
  ['akbar_khan', 'Wazir Akbar Khan', 'af', 7, 8, 5, 8, 7, 'Guerrier de montagne', '1816-1847'],
  ['hyder', 'Hyder Ali', 'my', 8, 8, 7, 9, 8, 'Cavalier maître', '1720-1782'],
  ['tipu', 'Tipu Sultan', 'my', 7, 7, 8, 7, 8, 'Roquettes', '1750-1799'],
  ['purnaiya', 'Purnaiya', 'my', 4, 4, 6, 4, 5, 'Administrateur', '1746-1812'],
  ['krishnadevaraya', 'Krishnadevaraya', 'vi', 9, 9, 8, 7, 9, 'Empereur', '1471-1529'],
  ['rama_raya', 'Rama Raya', 'vi', 6, 6, 5, 5, 7, 'Régent', '1484-1565'],
  ['pratap', 'Rana Pratap', 'ra', 7, 8, 5, 7, 9, 'Défenseur', '1540-1597'],
  ['jai_singh', 'Jai Singh II', 'ra', 6, 5, 6, 5, 6, 'Astronome', '1688-1743'],
  ['shivaji', 'Shivaji', 'ma', 9, 9, 7, 10, 9, 'Guérilla', '1630-1680'],
  ['sambhaji', 'Sambhaji', 'ma', 6, 7, 6, 8, 5, 'Audacieux', '1657-1689'],
  ['angre', 'Kanhoji Angre', 'ma', 7, 7, 6, 7, 7, 'Amiral', '1669-1729'],
  ['baji_rao', 'Baji Rao I', 'ma', 9, 9, 5, 10, 8, 'Cavalerie éclair', '1700-1740'],
  ['scindia', 'Mahadji Scindia', 'ma', 8, 7, 7, 7, 8, 'Réformateur', '1730-1794'],
  ['holkar', 'Yashwantrao Holkar', 'ma', 7, 8, 5, 8, 7, 'Pillard', '1776-1811'],
  ['tantia', 'Tantia Tope', 'ma', 7, 8, 5, 9, 7, 'Guérilla', '1814-1859'],
  ['lakshmibai', 'Rani Lakshmibai', 'ma', 7, 8, 7, 8, 9, 'Défenseur', '1828-1858'],
  ['nizam', 'Asaf Jah I', 'ni', 7, 6, 6, 6, 7, 'Fondateur', '1671-1748'],
  ['safdar', 'Safdar Jang', 'aw', 6, 6, 6, 6, 6, 'Nawab', '1708-1754'],
  ['shuja', 'Shuja-ud-Daula', 'aw', 6, 7, 5, 6, 6, 'Nawab', '1732-1775'],
  ['ranjit', 'Ranjit Singh', 'sk', 9, 8, 7, 8, 10, 'Maharaja', '1780-1839'],
  ['nalwa', 'Hari Singh Nalwa', 'sk', 8, 8, 8, 8, 8, 'Terreur des frontières', '1791-1837'],
  ['jassa', 'Jassa Singh Ahluwalia', 'sk', 6, 7, 5, 7, 8, 'Chef de misl', '1718-1783'],
  ['sham_singh', 'Sham Singh Attariwala', 'sk', 6, 7, 5, 6, 8, 'Martyr', '1785-1846'],
  ['durgavati', 'Rani Durgavati', 'go', 6, 8, 5, 6, 9, 'Défenseur', '1524-1564'],
  ['lachit', 'Lachit Borphukan', 'as', 7, 8, 6, 6, 8, 'Maître des fleuves', '1622-1672'],
  ['rajasinha', 'Rajasinha II', 'la', 7, 7, 7, 6, 7, 'Guerrier de la jungle', '1608-1687'],
  ['prithvi', 'Prithvi Narayan Shah', 'ne', 7, 7, 6, 7, 7, 'Unificateur', '1723-1775'],
  ['marthanda', 'Marthanda Varma', 'tv', 7, 7, 6, 6, 7, 'Défenseur', '1706-1758'],
  ['zamorin', 'Le Zamorin', 'ke', 5, 5, 5, 5, 6, 'Seigneur des mers', '1500-1550'],
  ['abdullah', 'Abdullah Khan Uzbek', 'uz', 6, 6, 6, 6, 6, 'Khan', '1533-1598'],
  ['abbas', 'Shah Abbas', 'sa', 8, 8, 8, 7, 8, 'Réformateur', '1571-1629'],
  ['khushal', 'Khushal Khan Khattak', 'af', 5, 6, 4, 7, 6, 'Chef pachtoune', '1613-1689'],
];
const GENERALS_V1 = G.map(([id, name, k, lvl, tact, siege, march, cha, trait, dates]) => ({ id, name, k, lvl, tact, siege, march, cha, trait, dates }));

// [id, nom, royaume, niveau, administration, bâtisseur, ordre, trait, dates]
const V = [
  ['gv_albuquerque', 'Afonso de Albuquerque', 'pt', 6, 6, 6, 5, 'Père des forts', '1453-1515'],
  ['gv_castro', 'João de Castro', 'pt', 4, 5, 6, 4, 'Bâtisseur de forts', '1500-1548'],
  ['gv_todar', 'Raja Todar Mal', 'mu', 9, 10, 6, 7, 'Cadastre', '1500-1589'],
  ['gv_abul', 'Abul Fazl', 'mu', 7, 8, 5, 8, 'Chroniqueur', '1551-1602'],
  ['gv_jumla', 'Mir Jumla', 'mu', 5, 6, 6, 5, 'Marchand', '1591-1663'],
  ['gv_sher', 'Sher Shah Suri', 'su', 8, 8, 9, 8, 'Bâtisseur de routes', '1486-1545'],
  ['gv_nana', 'Nana Phadnavis', 'ma', 7, 8, 5, 7, 'Trésorier', '1742-1800'],
  ['gv_purnaiya', 'Purnaiya', 'my', 6, 8, 6, 6, 'Administrateur', '1746-1812'],
  ['gv_dupleix', 'Joseph Dupleix', 'fr', 6, 6, 6, 5, 'Marchand', '1697-1763'],
  ['gv_hastings', 'Warren Hastings', 'gb', 8, 9, 6, 7, 'Réformateur', '1732-1818'],
  ['gv_cornwallis', 'Lord Cornwallis', 'gb', 7, 8, 6, 8, 'Bâtisseur de lois', '1738-1805'],
  ['gv_munro', 'Thomas Munro', 'gb', 7, 8, 5, 7, 'Ryotwari', '1761-1827'],
  ['gv_elphinstone', 'Mountstuart Elphinstone', 'gb', 7, 7, 7, 8, 'Équitable', '1779-1859'],
  ['gv_dalhousie', 'Lord Dalhousie', 'gb', 8, 8, 10, 6, 'Rails et télégraphe', '1812-1860'],
  ['gv_goens', 'Rijcklof van Goens', 'nl', 5, 6, 5, 5, 'Marchand', '1619-1682'],
  ['gv_krishna', 'Krishnadevaraya', 'vi', 7, 8, 8, 7, 'Bâtisseur de temples', '1471-1529'],
  ['gv_ranjit', 'Ranjit Singh', 'sk', 7, 7, 6, 8, 'Maharaja', '1780-1839'],
  ['gv_nizam', 'Mir Qamar-ud-Din', 'ni', 5, 6, 5, 6, 'Administrateur', '1671-1748'],
  ['gv_safdar', 'Safdar Jang', 'aw', 5, 6, 5, 5, 'Nawab', '1708-1754'],
  ['gv_marthanda', 'Marthanda Varma', 'tv', 6, 6, 7, 6, 'Bâtisseur', '1706-1758'],
  ['gv_prithvi', 'Prithvi Narayan Shah', 'ne', 5, 6, 5, 6, 'Unificateur', '1723-1775'],
  ['gv_rajasinha', 'Rajasinha II', 'la', 5, 5, 6, 6, 'Protecteur du sangha', '1608-1687'],
];
const GOVERNORS_V1 = V.map(([id, name, k, lvl, admin, build, order, trait, dates]) => ({ id, name, k, lvl, admin, build, order, trait, dates }));

import { GENERALS2, GOVERNORS2, fictional2 } from './people2.js';
const FIRST = {
  eu: ['Antonio', 'Pieter', 'Jean', 'William', 'Henri', 'Alvaro', 'Hendrik', 'James', 'Charles', 'Louis'],
  mu: ['Mirza', 'Khan', 'Nawab', 'Sultan', 'Ali', 'Hassan', 'Rustam', 'Zafar', 'Ibrahim', 'Yusuf'],
  hi: ['Raja', 'Rao', 'Pratap', 'Govind', 'Ram', 'Malhar', 'Bhairav', 'Vikram', 'Harihar', 'Narayan'],
  bu: ['Tenzin', 'Sonam', 'Dorje', 'Rajasinha', 'Vijaya', 'Bandula', 'Kyaw', 'Dhamma', 'Pema', 'Lobsang'],
  sk: ['Singh', 'Gurbaksh', 'Sardar', 'Jassa', 'Charat', 'Nihal', 'Hari', 'Sham', 'Bhagat', 'Tej'],
  tr: ['Dev', 'Rangat', 'Bhim', 'Siddi', 'Kesu', 'Mahar', 'Tanda', 'Lalung', 'Naga', 'Ahom'],
};
const LAST = ['le Hardi', 'le Sage', 'de la Frontière', 'du Fleuve', 'des Montagnes', 'le Juste', 'le Prudent', 'du Levant', 'le Vétéran', 'de la Côte'];
/** Général ou gouverneur fictif, déterministe selon une graine (pour les royaumes sans figure libre). */
// prénoms féminins : une personne sur quatre est une femme
const FEM = {
  eu: ['Isabel', 'Marguerite', 'Catherine', 'Anne', 'Maria'], ar: ['Fatima', 'Zaynab', 'Khadija', 'Aisha', 'Hurrem'],
  pe: ['Shirin', 'Mahin', 'Roxana', 'Pari', 'Gulnar'], mu: ['Nur', 'Mumtaz', 'Chand', 'Gulbadan', 'Razia'],
  hi: ['Rani', 'Durgavati', 'Ahilya', 'Padmini', 'Tarabai'], sk: ['Jind', 'Sada', 'Mai', 'Raj', 'Sharan'],
  zh: ['Mei', 'Lan', 'Xiu', 'Ling', 'Yun'], ja: ['Tomoe', 'Masako', 'Hōjō', 'Ichi', 'Kaguya'], ko: ['Min', 'Soo', 'Hye', 'Yeon', 'Jin'],
  no: ['Khutulun', 'Orghana', 'Sorghaghtani', 'Manduhai', 'Börte'], bu: ['Shin', 'Mae', 'Suriyothai', 'Phra Nang', 'Thida'],
  ma: ['Ratu', 'Cut', 'Tun Fatimah', 'Nyai', 'Dewi'], af: ['Mentewab', 'Eleni', 'Sabla', 'Zewditu', 'Amina'], tr: ['Rani', 'Naga', 'Mahar', 'Lalung', 'Dev'],
};
export function fictional(kind, culture, seed) {
  const f = fictionalBase(kind, culture, seed);
  if (seed % 4 === 0) {
    const fl = FEM[culture] || FEM.hi; f.female = true;
    f.name = `${fl[seed % fl.length]} ${f.name.split(' ').slice(1).join(' ')}`.trim();
  }
  return f;
}
function fictionalBase(kind, culture, seed) {
  if (!FIRST[culture] || culture === 'tr') return fictional2(kind, culture, seed);
  const f = FIRST[culture] || FIRST.hi;
  const name = `${f[seed % f.length]} ${LAST[(seed * 7 + 3) % LAST.length]}`;
  const r = (k) => 3 + ((seed * (k + 3)) % 3);
  return kind === 'general'
    ? { id: `fg${seed}`, name, k: null, lvl: 2, tact: r(1), siege: r(2), march: r(3), cha: r(4), trait: 'Officier', dates: '', fictional: true }
    : { id: `fv${seed}`, name, k: null, lvl: 2, admin: r(1), build: r(2), order: r(3), trait: 'Intendant', dates: '', fictional: true };
}

export const GENERALS = [...GENERALS_V1, ...GENERALS2];
export const GOVERNORS = [...GOVERNORS_V1, ...GOVERNORS2];
