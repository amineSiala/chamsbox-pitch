// Photos libres de droits de la présentation ChamsBox (Unsplash ou Pexels).
// Les fichiers optimisés sont dans src/assets/photos/<cle>.webp (générés par `npm run images`).
// Crédits complets : CREDITS.md à la racine du dossier.

export type PhotoKey = 'plage' | 'jardin' | 'camping' | 'batterie' | 'soleil' | 'desert' | 'boissons' | 'touristes' | 'hotel';

export interface PhotoMeta {
  key: PhotoKey;
  subject: string;      // sujet repris de la section 16 du contexte
  alt: string;          // texte alternatif en français qui décrit ce que montre la photo
  author: string;       // nom du photographe
  authorUrl: string;    // profil du photographe
  url: string;          // page de la photo
  source: 'Unsplash' | 'Pexels';
  license: string;      // 'Licence Unsplash' ou 'Licence Pexels'
  licenseUrl: string;   // https://unsplash.com/license ou https://www.pexels.com/license/
  focus: string;        // object-position conseillé
  missing?: boolean;
}

const UNSPLASH_LICENSE = { license: 'Licence Unsplash', licenseUrl: 'https://unsplash.com/license' } as const;
const PEXELS_LICENSE = { license: 'Licence Pexels', licenseUrl: 'https://www.pexels.com/license/' } as const;

export const PHOTOS: Record<PhotoKey, PhotoMeta> = {
  plage: {
    key: 'plage',
    subject: 'Plage tunisienne en été, avec du monde',
    alt: 'La plage de Hammamet en été, avec des baigneurs, des parasols colorés et la ville au fond.',
    author: 'Halima Bouchouicha',
    authorUrl: 'https://unsplash.com/@halimaart',
    url: 'https://unsplash.com/photos/a-beach-with-a-lot-of-people-on-it-0cf4YmS3M3M',
    source: 'Unsplash',
    ...UNSPLASH_LICENSE,
    focus: '62% 62%',
  },
  jardin: {
    key: 'jardin',
    subject: 'Personne qui travaille sur un ordinateur portable dans un parc',
    alt: 'Un homme travaille sur un ordinateur portable, assis sur un banc dans une allée de parc ensoleillée.',
    author: 'Andrea Piacquadio',
    authorUrl: 'https://www.pexels.com/@olly/',
    url: 'https://www.pexels.com/photo/man-in-grey-suit-sitting-on-park-bench-using-laptop-3755506/',
    source: 'Pexels',
    ...PEXELS_LICENSE,
    focus: '42% 55%',
  },
  camping: {
    key: 'camping',
    subject: 'Tentes sous les pins, camping en forêt',
    alt: 'Une tente plantée sous de grands conifères, dans une forêt traversée par le soleil.',
    author: 'Elijah Austin',
    authorUrl: 'https://unsplash.com/@elijahjaustin',
    url: 'https://unsplash.com/photos/a-tent-in-the-middle-of-a-forest-FhDyEDf2mLo',
    source: 'Unsplash',
    ...UNSPLASH_LICENSE,
    focus: '42% 70%',
  },
  batterie: {
    key: 'batterie',
    subject: 'Téléphone en main, dehors, batterie faible',
    alt: "Une main tient un smartphone dont l'écran affiche une batterie presque vide, dehors, au-dessus d'un sol de forêt.",
    author: 'Ron Lach',
    authorUrl: 'https://www.pexels.com/@ron-lach/',
    url: 'https://www.pexels.com/photo/teenage-boys-hand-holding-smart-phone-with-low-battery-in-forest-10366316/',
    source: 'Pexels',
    ...PEXELS_LICENSE,
    focus: '53% 53%',
  },
  soleil: {
    key: 'soleil',
    subject: 'Panneaux solaires en plein soleil',
    alt: 'Des panneaux solaires sous un ciel bleu ensoleillé.',
    author: 'Bernd Dittrich',
    authorUrl: 'https://unsplash.com/@hdbernd',
    url: 'https://unsplash.com/photos/a-close-up-of-a-solar-panel-CDA62CsGDDM',
    source: 'Unsplash',
    ...UNSPLASH_LICENSE,
    focus: '50% 80%',
  },
  desert: {
    key: 'desert',
    subject: 'Campement dans le désert tunisien',
    alt: "Un campement de tentes dans le désert du Sahara, avec un coin salon à l'ombre et des dunes au fond.",
    author: 'Raúl Mermans García',
    authorUrl: 'https://unsplash.com/@raulmermans',
    url: 'https://unsplash.com/photos/desert-camp-with-tents-and-seating-area-tB9gEnNy1pg',
    source: 'Unsplash',
    ...UNSPLASH_LICENSE,
    focus: '45% 55%',
  },
  boissons: {
    key: 'boissons',
    subject: 'Boissons fraîches avec condensation',
    alt: "Des bouteilles en verre remplies d'eau fraîche, couvertes de condensation.",
    author: 'Greg Rosenke',
    authorUrl: 'https://unsplash.com/@greg_rosenke',
    url: 'https://unsplash.com/photos/water-droplets-on-glass-bottle-B_8AakaXD48',
    source: 'Unsplash',
    ...UNSPLASH_LICENSE,
    focus: '60% 50%',
  },
  touristes: {
    key: 'touristes',
    subject: 'Touristes en Tunisie, sac à dos',
    alt: 'Sidi Bou Said vu d’en haut : maisons blanches aux portes bleues, quelques visiteurs et la mer au fond.',
    author: 'Christian Gabi',
    authorUrl: 'https://unsplash.com/@christian80gabi',
    url: 'https://unsplash.com/photos/RRHmfYRIXXo',
    source: 'Unsplash',
    ...UNSPLASH_LICENSE,
    focus: '45% 62%',
  },
  hotel: {
    key: 'hotel',
    subject: "Plage privée d'un hôtel : transats et parasols, sans logo",
    alt: 'Deux transats blancs et un parasol de paille sur une plage de sable de Djerba, face à la mer.',
    author: 'Aleksandr Sali',
    authorUrl: 'https://unsplash.com/@trustnoone',
    url: 'https://unsplash.com/photos/brown-beach-umbrellas-on-beach-during-daytime-uXJnf0DsCvk',
    source: 'Unsplash',
    ...UNSPLASH_LICENSE,
    focus: '32% 62%',
  },
};

export const PHOTO_ORDER: PhotoKey[] = ['plage', 'jardin', 'camping', 'hotel', 'boissons', 'desert', 'touristes', 'soleil', 'batterie'];
