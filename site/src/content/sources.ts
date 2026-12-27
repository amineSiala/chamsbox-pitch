// Sources : section 14 de CONTEXTE_CHAMSBOX.md.

export interface Source {
  id: string;
  /** Mention courte pour le bas d'une diapo. */
  short: string;
  /** Référence complète (annexe D). */
  full: string;
  url: string;
}

export const SOURCES: Source[] = [
  {
    id: 'forfaits',
    short: 'L\'Économiste Maghrébin, 17 février 2025',
    full: 'L\'Économiste Maghrébin, « 5G en Tunisie : zoom sur les forfaits des trois opérateurs », 17 février 2025',
    url: 'https://www.leconomistemaghrebin.com/?p=610090',
  },
  {
    id: 'sim',
    short: 'eSIM.net, guide des cartes SIM en Tunisie (2026)',
    full: 'eSIM.net, guide des cartes SIM en Tunisie (2026)',
    url: 'https://www.esim.net/fr/guides/tunisia-sim-card-guide',
  },
  {
    id: 'tourisme',
    short: 'Tunisie Numérique, 7 janvier 2026',
    full: 'Tunisie Numérique, « Tourisme en Tunisie : 2025 signe une année record avec plus de 11 millions de visiteurs », 7 janvier 2026',
    url: 'https://www.tunisienumerique.com/tourisme-en-tunisie-2025-signe-une-annee-record-avec-plus-de-11-millions-de-visiteurs/',
  },
  {
    id: 'jendouba',
    short: 'Tunisie Numérique, 3 juin 2025',
    full: 'Tunisie Numérique, abri solaire de Jendouba, 3 juin 2025',
    url: 'https://www.tunisienumerique.com/jendouba-une-premiere-borne-dabri-solaire-installee-face-a-lhopital-regional-photos/',
  },
  {
    id: 'decret',
    short: 'Décret n° 2014-4773',
    full: 'Décret n° 2014-4773 (fournisseurs de services internet)',
    url: 'https://legislation-securite.tn/latest-laws/decret-n-2014-4773-du-26-decembre-2014-fixant-les-conditions-et-les-procedures-doctroi-dautorisation-pour-lactivite-de-fournisseur-de-services-internet/',
  },
  {
    id: 'wifi',
    short: 'THD.tn, 25 septembre 2018',
    full: 'THD.tn, « Wifi Outdoor en Tunisie : autorisé sous conditions », 25 septembre 2018',
    url: 'https://www.thd.tn/wifi-outdoor-en-tunisie-autorise-sous-conditions/',
  },
  {
    id: 'd17',
    short: 'UIT, prix SMSI (D17)',
    full: 'UIT, prix SMSI, D17 (paiement mobile de La Poste)',
    url: 'https://www.itu.int/net4/wsis/stocktaking/Prizes/2026/Details/16420145975511582',
  },
  {
    id: 'ubuy',
    short: 'Ubuy Tunisie (batterie)',
    full: 'Ubuy Tunisie, batterie LiFePO4 12 V 200 Ah',
    url: 'https://www.ubuy.tn/fr/productuk/ML41FIF58-lifepo-4-battery-12v-200ah',
  },
  {
    id: 'spacenet',
    short: 'Spacenet (routeur à 189 DT)',
    full: 'Spacenet, routeurs (D-Link DWR-M920 à 189 DT)',
    url: 'https://spacenet.tn/681-routeur',
  },
  {
    id: 'wattway',
    short: 'Colas, fiche Wattway, septembre 2020',
    full: 'Colas, fiche Wattway Pack banc connecté (septembre 2020)',
    url: 'https://www.wattwaybycolas.com/media/documents/documents-en-francais/20200922_fiche-ww-pack_banc-connecte-fr.pdf',
  },
];

export function src(id: string): Source {
  const s = SOURCES.find((x) => x.id === id);
  if (!s) throw new Error(`Source inconnue : ${id}`);
  return s;
}
