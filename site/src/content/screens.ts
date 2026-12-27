// Textes à l'écran : repris de la section 12 de CONTEXTE_CHAMSBOX.md (et des sections citées par elle).
// Une phrase peut être coupée pour la mise en page, sans changer son sens.
import type { HotspotId } from '../three/api';

export const S1 = {
  title: 'Ça vous est déjà arrivé ?',
  a: 'À la plage, votre téléphone tombe à 2 %.',
  b: 'Au jardin public, vous voulez travailler, mais il n\'y a ni prise ni WiFi.',
  notAlone: 'Vous n\'êtes pas les seuls.',
};

export const S2 = {
  hello: 'Bonjour les requins.',
  brand: 'ChamsBox',
  ask: 'Nous demandons 20 000 DT pour 15 % de ChamsBox.',
};

export const S3 = {
  title: 'Plan',
  items: ['La problématique', 'La solution proposée : ChamsBox', 'Le modèle économique', 'Les chiffres et notre demande'],
};

export const S4 = {
  title: 'Là où on passe nos meilleurs moments, il n\'y a ni prise ni WiFi.',
  photos: [
    { key: 'plage', place: 'Plage', text: 'la batterie lâche en plein après-midi' },
    { key: 'jardin', place: 'Jardin public', text: 'impossible de travailler' },
    { key: 'camping', place: 'Camping', text: 'pas d\'électricité sur les emplacements' },
  ],
  statBig: 'Plus de 11 millions',
  statRest: 'de touristes en Tunisie en 2025',
};

export type Mark = 'oui' | 'non' | 'nuance';
export const S5 = {
  title: 'Aujourd\'hui, aucune solution ne coche tout.',
  head: ['Solution actuelle', 'Électricité', 'Internet', 'Boisson fraîche', 'En pleine nature'],
  rows: [
    { name: 'Batterie externe', cells: [['nuance', 'Une seule recharge'], ['non', 'Non'], ['non', 'Non'], ['oui', 'Oui']] },
    { name: 'Forfait 4G du téléphone', cells: [['non', 'Non'], ['nuance', 'Si forfait et réseau'], ['non', 'Non'], ['nuance', 'Réseau souvent faible']] },
    { name: 'Café', cells: [['oui', 'Oui'], ['oui', 'Oui'], ['oui', 'Oui'], ['non', 'Non, en ville']] },
    { name: 'Abri solaire de Jendouba', cells: [['nuance', '8 ports USB gratuits'], ['non', 'Non'], ['non', 'Non'], ['non', 'Non, arrêt de bus en ville']] },
  ] as Array<{ name: string; cells: Array<[Mark, string]> }>,
  chams: { name: 'ChamsBox', cells: [['oui', 'Oui, casiers fermés'], ['oui', 'Oui, 4G'], ['oui', 'Oui'], ['oui', 'Oui']] as Array<[Mark, string]> },
};

export const S6 = {
  question: 'Comment offrir de l\'électricité, internet et des boissons fraîches, de façon autonome et rentable, là où il n\'y a ni prise ni WiFi ?',
};

export const S7 = {
  brand: 'ChamsBox',
  tagline: 'Chargé, connecté et au frais, même en pleine nature.',
  hotspots: [
    { id: 'panneaux', label: '2 panneaux solaires, 900 Wc', text: 'Toit solaire : 2 panneaux de 450 Wc (900 Wc au total), légèrement inclinés. Le toit fait aussi de l\'ombre aux utilisateurs.' },
    { id: 'antenne', label: 'Antenne 4G sur mât', text: 'Mât avec antenne 4G extérieure, au-dessus du toit : elle capte mieux qu\'un téléphone dans une tente.' },
    { id: 'casiers', label: '8 casiers de recharge fermés', text: '6 casiers téléphone (câbles USB-C, Lightning et micro-USB intégrés) et 2 grands casiers PC avec prise 220 V.' },
    { id: 'ecran', label: 'Écran tactile', text: 'On y tape son code prépayé, puis le crédit restant s\'affiche.' },
    { id: 'frigo', label: 'Frigo 12 V à pesée', text: 'Un frigo 12 V à compresseur d\'environ 60 boissons, plus un compartiment sec (chips, biscuits, câbles, écouteurs, mouchoirs).' },
  ] as Array<{ id: HotspotId; label: string; text: string }>,
};

export const S8 = {
  title: 'Trois services, un seul code.',
  services: [
    { name: 'Recharge sécurisée', text: '1 DT les 2 heures, dans un casier fermé. PC : 2 DT.' },
    { name: 'WiFi 4G', text: '1 DT l\'heure, jusqu\'à 400 Mo.' },
    { name: 'Distributeur frais', text: 'Boisson fraîche 2,5 DT, snack 2 DT, câbles et écouteurs.' },
  ],
  codes: ['2 DT', '5 DT', '10 DT'],
  codesText: 'Codes prépayés de 2, 5 ou 10 DT. Pas de pièces, donc pas d\'argent dans la boîte.',
};

export const S9 = {
  title: 'Comment ça marche ?',
  steps: [
    { main: 'J\'achète un code à l\'accueil du camping ou en ligne.', detail: 'Il arrive par SMS.' },
    { main: 'Je le tape sur l\'écran de la boîte ou sur la page WiFi.', detail: '' },
    { main: 'Le casier s\'ouvre, ou le WiFi démarre.', detail: '1 heure, 400 Mo au maximum. Pour le distributeur, la porte se déverrouille et des capteurs de poids débitent ce que je prends.' },
    { main: 'Mon crédit restant s\'affiche.', detail: 'En cas de panne, il est remboursé automatiquement. Un casier bloqué ? Message WhatsApp au numéro affiché, recrédit à distance.' },
  ],
};

export const S10 = {
  title: 'En été, le soleil produit plus de 3 fois ce que la boîte consomme.',
  seasons: { ete: 'Été', hiver: 'Hiver' },
  rows: [
    { label: 'Production solaire (900 Wc)', ete: '4,7', hiver: '2', unit: 'kWh par jour' },
    { label: 'Consommation, frigo compris', ete: '1,4', hiver: '0,7', unit: 'kWh par jour' },
    { label: 'Autonomie sans soleil', ete: '1,7', hiver: '3,3', unit: 'jours' },
  ],
  overlay: {
    ete: { production: '4,7 kWh produits par jour', consommation: '1,4 kWh consommés' },
    hiver: { production: '2 kWh produits par jour', consommation: '0,7 kWh consommés', autonomie: '3,3 jours d\'autonomie' },
  },
  winterNote: '3,3 jours d\'autonomie en hiver',
  rule: 'Sous 30 % de batterie, la boîte coupe d\'abord les casiers PC, puis les téléphones, et garde le WiFi et le frigo.',
  keyHint: 'Touche H : été ou hiver',
};

export const S11 = {
  title: 'On commence par les campings.',
  first: { label: 'D\'abord', text: 'Les campeurs et les familles du camping pilote. Ils restent souvent plus d\'une journée sans prise.' },
  also: { label: 'Aussi', text: 'Les touristes étrangers sans carte SIM tunisienne, les personnes qui n\'ont plus de data, les PC et tablettes sans carte SIM.' },
  pilot: { label: 'Site pilote', text: 'Un camping du nord-ouest : Aïn Draham, Tabarka ou Nefza.' },
  hotel: {
    label: 'Notre client préféré',
    title: 'L\'hôtel avec plage privée',
    text: 'Il loue la boîte pour la plage réservée à ses clients.',
    others: 'Location aussi aux campings, municipalités et sociétés de transport.',
  },
  next: { label: 'Ensuite', text: 'Plages, aires de repos, campus, sites touristiques et désert.' },
};

export const S12 = {
  title: 'Notre Business Model Canvas, version améliorée',
  legend: 'nouveau depuis la version 1',
};

export const S13 = {
  title: 'Deux façons de gagner de l\'argent.',
  usage: {
    label: 'À l\'usage',
    figure: '10 %',
    figureNote: 'pour le camping, sur les codes qu\'il vend',
    text: 'Les codes prépayés pour le WiFi, la recharge et le distributeur. Le camping touche 10 % des codes qu\'il vend.',
  },
  rent: {
    label: 'En location',
    figure: '500 DT',
    figureNote: 'par mois',
    text: 'Un hôtel, pour la plage réservée à ses clients, ou un autre site loue la boîte 500 DT par mois et offre le WiFi et la recharge à ses clients. Le distributeur reste payant.',
  },
  later: 'Plus tard : la publicité sur les faces de la boîte.',
};

export const S14 = {
  title: 'Combien de ventes pour être rentable ?',
  sliderLabel: 'Ventes par jour',
  resultLabel: 'Résultat par mois',
  paybackLabel: 'Boîte remboursée en',
  reminder: 'Une boîte : 9 500 DT. Coûts fixes : 205 DT par mois. Marge moyenne : 0,93 DT par vente.',
};

export const S15 = {
  title: 'Le besoin existe déjà. La place est libre.',
  need: {
    label: 'Le besoin existe déjà',
    items: [
      { lead: 'À Jendouba', text: 'un abri solaire avec 8 ports USB gratuits, dans un arrêt de bus en ville (juin 2025). Les acteurs publics financent ce type d\'équipement : des clients possibles pour la location.', source: 'jendouba' },
      { lead: 'En France', text: 'un banc solaire connecté avec un point WiFi et 2 ports USB est proposé pour l\'espace public (Wattway, Colas, 2020). L\'idée a déjà trouvé des clients ailleurs.', source: 'wattway' },
    ],
  },
  free: {
    label: 'La place est libre',
    items: [
      { lead: 'Pourquoi maintenant', text: 'le paiement mobile par QR code existe (D17 de La Poste : plus de 11 000 commerçants, plus de 300 000 utilisateurs actifs), les batteries lithium sont accessibles, et un routeur 4G coûte moins de 200 DT.', source: 'd17' },
      { lead: 'Notre avance', text: 'les emplacements sous contrat avec les campings, l\'accord avec un opérateur, la plateforme de codes et de suivi à distance, et les données du pilote.', source: '' },
    ],
  },
};

export const S16 = {
  title: 'Nos risques, et nos réponses.',
  head: ['Risque', 'Notre réponse'],
  rows: [
    ['Vendre l\'accès à internet est réglementé', 'Partenaire opérateur ou fournisseur d\'internet autorisé ; identification des utilisateurs par code SMS'],
    ['Vol et vandalisme', 'Pas d\'argent dans la boîte, ancrage dans le béton, alarme, GPS, installation près de l\'accueil, assurance'],
    ['Nuages et hiver', '3,3 jours d\'autonomie en hiver ; sous 30 % de batterie, on coupe d\'abord les PC'],
    ['Chaleur à 40 °C', 'Frigo 12 V à compresseur, à l\'ombre du toit solaire'],
    ['Saisonnalité', 'Location aux sites toute l\'année'],
  ] as Array<[string, string]>,
};

export const S17 = {
  title: 'La suite, saison par saison.',
  items: [
    { when: 'Hiver 2026-2027', text: 'Enquête auprès de 50 campeurs et 5 gérants de camping (on lance seulement si au moins 6 personnes sur 10 répondent oui), devis, recherche du partenaire opérateur.' },
    { when: 'Printemps 2027', text: 'Banc de test (un panneau, la batterie, le routeur, un casier), puis fabrication de la boîte pilote.' },
    { when: 'Été 2027', text: 'Saison pilote au camping.' },
    { when: 'Automne 2027', text: 'Bilan, 2e boîte, premiers contrats de location, d\'abord avec des hôtels à plage privée.' },
  ],
};

export const S18 = {
  amount: 20000,
  share: 'pour 15 %',
  valuation: 'Valorisation : environ 133 000 DT',
  uses: [
    { amount: '19 000 DT', text: '2 boîtes pilotes' },
    { amount: '1 000 DT', text: 'enquête, devis et premier stock' },
  ],
  deal: 'Alors, les requins : deal ?',
};

export const S19 = {
  thanks: 'Merci.',
  questions: 'À vous, les requins : vos questions.',
};

export const ANNEX = {
  A: {
    title: 'Le distributeur et la structure font 42 % du coût d\'une boîte',
    total: 'Total : 9 497 DT, arrondi à 9 500 DT, imprévus de 10 % compris.',
    note: 'Les postes « estimation » sont à confirmer par devis.',
  },
  B: {
    title: 'La limite n\'est pas l\'énergie, mais le nombre de casiers.',
    capacity: 'Environ 42 recharges de téléphone et 14 de PC par jour.',
    battery: 'Batterie lithium LiFePO4 12,8 V 200 Ah (2,56 kWh), 2 panneaux de 450 Wc (900 Wc).',
    fridge: 'Le frigo consomme environ 0,5 kWh par jour en été ; il est déjà compté.',
    rule: 'Sous 30 % de batterie, la boîte coupe d\'abord les casiers PC, puis les téléphones, et garde le WiFi et le frigo.',
    hypotheses: 'Hypothèses : 7 h de plein soleil par jour en été, 3 h en hiver, rendement global de 75 %.',
  },
  C: {
    title: 'Vendre du WiFi passe par un partenaire autorisé.',
    blocks: [
      { label: 'Fournisseur de services internet', text: 'Il faut une autorisation du ministre chargé des télécommunications, après avis du ministre de l\'Intérieur et de l\'INT (Instance Nationale des Télécommunications). Une société doit avoir un capital d\'au moins 1 million de dinars et payer 150 000 DT à l\'obtention (décret n° 2014-4773). Impossible pour une jeune startup.', source: 'decret' },
      { label: 'WiFi extérieur (cahier des charges, 2018)', text: 'Le déploiement est réservé aux opérateurs et aux fournisseurs d\'internet, ou à un fournisseur d\'internet lié par un accord avec un opérateur. Il faut notamment identifier les utilisateurs par un code secret envoyé par SMS.', source: 'wifi' },
      { label: 'La réponse ChamsBox', text: 'Le WiFi passe par un partenaire autorisé. Avant la première connexion, la page WiFi envoie un code par SMS au numéro du client, qui accepte des conditions d\'utilisation. Montage à faire vérifier par l\'INT et par le partenaire avant le pilote.', source: '' },
    ],
  },
  D: { title: 'Chaque chiffre venu de l\'extérieur a sa source.' },
  E: { title: 'Les photos sont libres de droits.', note: 'Photos sous licence Unsplash ou Pexels : utilisation libre, crédit apprécié.' },
};
