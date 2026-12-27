// Chargement des photos (WebP intégrés au build) et de leurs métadonnées (content/photos.ts, écrit par l'agent photos).
// import.meta.glob évite toute erreur si un fichier manque : on affiche alors un remplacement sobre.
import { h } from './dom';

export interface PhotoMetaLike {
  key: string;
  subject: string;
  alt: string;
  author: string;
  authorUrl: string;
  url: string;
  source: string;
  license: string;
  licenseUrl: string;
  focus: string;
  missing?: boolean;
}

// Seules les photos affichées sont intégrées au fichier final (les photos « réserve » restent dans assets/).
const files = import.meta.glob<string>(
  ['./assets/photos/*.webp', '!./assets/photos/{batterie,soleil,desert,touristes,boissons}.webp'],
  { eager: true, query: '?url', import: 'default' },
);
const metaModules = import.meta.glob<{ PHOTOS?: Record<string, PhotoMetaLike>; PHOTO_ORDER?: string[] }>('./content/photos.ts', { eager: true });
const metaModule = Object.values(metaModules)[0];

export const PHOTO_META: Record<string, PhotoMetaLike> = metaModule?.PHOTOS ?? {};
export const PHOTO_KEYS: string[] = metaModule?.PHOTO_ORDER ?? Object.keys(PHOTO_META);

export function photoUrl(key: string): string | null {
  const entry = Object.entries(files).find(([path]) => path.endsWith(`/${key}.webp`));
  return entry ? entry[1] : null;
}

/** Photo recadrée (object-fit: cover), avec texte alternatif ; remplacement sobre si elle manque. */
export function photo(key: string, cls = '', focus?: string): HTMLElement {
  const url = photoUrl(key);
  const meta = PHOTO_META[key];
  if (!url || meta?.missing) {
    return h(`figure.photo.photo-missing${cls ? '.' + cls.split(' ').join('.') : ''}`, { role: 'img', 'aria-label': `Photo à ajouter : ${key}.webp` },
      h('span.photo-missing-name', null, `${key}.webp`));
  }
  const img = h('img', { src: url, alt: meta?.alt ?? '', decoding: 'async', draggable: 'false' }) as HTMLImageElement;
  img.style.objectPosition = focus ?? meta?.focus ?? '50% 50%';
  return h(`figure.photo${cls ? '.' + cls.split(' ').join('.') : ''}`, null, img);
}
