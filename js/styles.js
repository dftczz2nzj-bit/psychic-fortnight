// Styles graphiques de la carte. « default » = illustration colorée ; les deux autres imitent des cartes anciennes.
export const STYLES = {
  default: {
    id: 'default', name: 'Illustré',
    sea: ['#c3dbe6', '#9fc4d6'], land: '#eee3c6', washAlpha: 1, noiseAlpha: 0.6, terrAlpha: 1,
    coast: '#6f5a3c', coastMode: 'halo', rhumbs: false, decorThr: 1, decorTint: 0, sceneScale: 0.98, sceneMax: 76,
    river: { bank: 'rgba(248,240,216,0.95)', water: 'rgba(92,150,196,0.97)', scale: 1 },
    ink: '#33281a', roof: '#a8442e', wall: '#e8dab4', stone: '#cfc6b0', wood: '#8a5a30',
    label: { font: "Georgia, 'Times New Roman', serif", italic: false, halo: 'rgba(247,239,216,0.92)', color: '#2c2113', major: '#2c2113' },
    vignette: 0, frame: '#d6b66a', body: '',
  },
  carte: {
    id: 'carte', name: 'Carte illustrée', engraved: true, sprites: true,
    sea: ['#dfe9e6', '#dfe9e6'], land: '#f7f0dc', washAlpha: 0.5, noiseAlpha: 0.5, terrAlpha: 0.5,
    coast: '#3d2c1c', coastMode: 'lines', rhumbs: true, decorThr: 0.85, decorTint: 0, sceneScale: 1.05, sceneMax: 96, roadScale: 0.62,
    river: { bank: 'rgba(61,44,28,0.6)', water: '#c3dbe8', scale: 0.5 },
    ink: '#3d2c1c', roof: '#b0533a', wall: '#f4ecd6', stone: '#dcd0b4', wood: '#8a5a30',
    label: { font: "Georgia, 'Times New Roman', serif", italic: false, halo: 'rgba(250,245,230,0.9)', color: '#2f2418', major: '#2f2418' },
    vignette: 0.3, frame: '#8c6a34', body: 'style-atlas',
  },
  portulan: {
    id: 'portulan', name: 'Portulan',
    sea: ['#ecdfb8', '#e4d3a2'], land: '#f3e8c6', washAlpha: 0.1, noiseAlpha: 1, terrAlpha: 0.5,
    coast: '#3b2616', coastMode: 'dots', rhumbs: true, decorThr: 0.1, decorTint: 0.6, sceneScale: 0.62, sceneMax: 50,
    river: { bank: null, water: 'rgba(52,96,130,0.9)', scale: 0.45 },
    ink: '#3b2616', roof: '#9a2d1e', wall: '#f5ead0', stone: '#e6d7ac', wood: '#7a4c24',
    label: { font: "'Palatino Linotype', Palatino, Georgia, serif", italic: true, halo: 'rgba(243,232,198,0.9)', color: '#3b2616', major: '#9a2a1e' },
    vignette: 0.55, frame: '#6b4a24', body: 'style-portulan',
  },
  atlas: {
    id: 'atlas', name: 'Atlas gravé', engraved: true,
    sea: ['#dfe9e6', '#dfe9e6'], land: '#f7f0dc', washAlpha: 0.5, noiseAlpha: 0.5, terrAlpha: 0.5,
    coast: '#3d2c1c', coastMode: 'lines', rhumbs: true, decorThr: 0.8, decorTint: 0, sceneScale: 1.05, sceneMax: 96, roadScale: 0.62,
    river: { bank: 'rgba(61,44,28,0.6)', water: '#c3dbe8', scale: 0.5 },
    ink: '#3d2c1c', roof: '#b0533a', wall: '#f4ecd6', stone: '#dcd0b4', wood: '#8a5a30',
    label: { font: "Georgia, 'Times New Roman', serif", italic: false, halo: 'rgba(250,245,230,0.9)', color: '#2f2418', major: '#2f2418' },
    vignette: 0.3, frame: '#8c6a34', body: 'style-atlas',
  },
};
export const STYLE_ORDER = ['carte', 'atlas', 'portulan', 'default'];
