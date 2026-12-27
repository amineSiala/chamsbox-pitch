// Polices intégrées (Fontsource, licence OFL) : chargées avec l'API FontFace pour marcher en file://.
import bricolageUrl from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2?url';
import instrumentUrl from '@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2?url';

export const FONT_TITRE = 'Bricolage Grotesque Variable';
export const FONT_TEXTE = 'Instrument Sans Variable';

let ready: Promise<boolean> | null = null;

/** Charge les deux polices une seule fois. Renvoie true si tout est chargé. */
export function loadFonts(): Promise<boolean> {
  if (ready) return ready;
  const faces = [
    new FontFace(FONT_TITRE, `url(${bricolageUrl}) format('woff2')`, { weight: '200 800', style: 'normal', display: 'block' }),
    new FontFace(FONT_TEXTE, `url(${instrumentUrl}) format('woff2')`, { weight: '400 700', style: 'normal', display: 'block' }),
  ];
  ready = Promise.all(
    faces.map(async (face) => {
      const loaded = await face.load();
      document.fonts.add(loaded);
    }),
  ).then(
    () => true,
    () => false,
  );
  return ready;
}

/** Vérification utilisée par la QA. */
export function fontsOk(): boolean {
  return document.fonts.check(`700 88px "${FONT_TITRE}"`) && document.fonts.check(`400 30px "${FONT_TEXTE}"`);
}
