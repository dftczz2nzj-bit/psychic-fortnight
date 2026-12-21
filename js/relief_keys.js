// Choix des sprites de relief par région : chaînes de montagnes, collines par climat, déserts par désert.
const box = (lat, lon, a, b, c, d) => lat >= a && lat <= b && lon >= c && lon <= d;

/** Sprite d'une montagne (clé de d_<clé>[_2..4]) ou null pour garder le sprite par défaut. */
export function reliefKey(m, i) {
  const { lat, lon, snow, s } = m, h = (i * 37) % 10;
  if (snow && box(lat, lon, 26, 40, 68, 102)) return 'chaine_himalaya';
  if (s > 1.05 || snow) {
    if (box(lat, lon, 30, 46, 128, 146) || (lat < 8 && lon >= 95 && lon <= 126) || box(lat, lon, 8, 16, 120, 126)) return 'chaine_volcanique';
    if (box(lat, lon, 20, 31, 100, 113) || box(lat, lon, 17, 24, 102, 108)) return 'chaine_karst';
    if (box(lat, lon, 12, 38, 34, 68)) return 'chaine_aride';
    if (box(lat, lon, 36, 54, 58, 122)) return 'chaine_steppe';
    return 'chaine_forestiere';
  }
  if (h < 3) return null;                                  // 3 sur 10 gardent la montagne ronde
  if (lat > 55 || (lat > 46 && lon > 100)) return 'colline_boreale';
  if (box(lat, lon, 38, 54, 45, 120)) return 'colline_steppe';
  if (box(lat, lon, 12, 38, 34, 75)) return 'colline_aride';
  if (box(lat, lon, 28, 46, 26, 50)) return 'colline_mediterraneenne';
  if (box(lat, lon, 18, 34, 98, 125) && h < 6) return 'colline_rizieres';
  if (lat < 24) return 'colline_tropicale';
  if (box(lat, lon, 28, 46, 100, 146)) return 'colline_tempere';
  return 'colline';
}

/** Sprite de désert d'une dune selon le désert où elle se trouve, ou null. */
export function desertKey(lat, lon) {
  if (box(lat, lon, 36, 42, 76, 92)) return 'desert_taklamakan';
  if (box(lat, lon, 39, 47, 95, 118)) return 'desert_gobi';
  if (box(lat, lon, 23, 30, 68, 76)) return 'desert_thar';
  if (box(lat, lon, 33, 35.6, 52, 57)) return 'desert_sel';
  if (box(lat, lon, 27, 37, 52, 63)) return 'desert_iranien';
  if (box(lat, lon, 16, 24, 44, 56) || box(lat, lon, 26, 30, 38, 43) || box(lat, lon, 37, 45, 55, 66)) return 'desert_erg';
  if (box(lat, lon, 30, 35, 36, 44)) return 'desert_hamada';
  if (box(lat, lon, 22, 33, 31, 40)) return 'desert_rocheux';
  return null;
}
