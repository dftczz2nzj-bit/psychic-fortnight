// Classes de troupes. effectif = hommes par unité ; k = puissance par centaine d'hommes ; entretien en or par mois.
export const CLASSES = {
  inf:  { name: 'Infanterie', cost: 40,  men: 500, k: 1.0, up: 5,  speed: 120, months: 1 },
  cav:  { name: 'Cavalerie',  cost: 80,  men: 300, k: 2.0, up: 9,  speed: 180, months: 2 },
  art:  { name: 'Artillerie', cost: 120, men: 150, k: 5.0, up: 12, speed: 70,  months: 3 },
  spe:  { name: 'Spécialité', cost: 100, men: 300, k: 2.5, up: 10, speed: 120, months: 2 },
  ship: { name: 'Navire',     cost: 150, men: 300, k: 3.0, up: 12, speed: 400, months: 3 },
};
export const CLASS_IDS = Object.keys(CLASSES);
// le triangle : l'infanterie bat la cavalerie, la cavalerie bat l'artillerie, l'artillerie bat l'infanterie
export const BEATS = { inf: 'cav', cav: 'art', art: 'inf' };
export const TECH_ART_MIN = 6;
