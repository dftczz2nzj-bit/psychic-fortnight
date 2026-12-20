// Typographie des noms de lieux par aire culturelle (polices auto-hébergées dans assets/fonts).
export const CULT_FONT = {
  eu: 'IM Fell English', ar: 'Amiri', pe: 'Aref Ruqaa', hi: 'Yatra One', sk: 'Yatra One', zh: 'Noto Serif SC',
  ja: 'Shippori Mincho', ko: 'Gowun Batang', no: 'Almendra', bu: 'Pridi', ma: 'Philosopher', af: 'Abyssinica SIL',
};
export function loadFonts(done) {
  if (!document.fonts) return;
  const fams = [...new Set(Object.values(CULT_FONT))];
  Promise.all(fams.flatMap((f) => [`500 12px "${f}"`, `700 12px "${f}"`].map((d) => document.fonts.load(d, 'Ōầéçŭ').catch(() => null)))).then(() => done && done());
}
