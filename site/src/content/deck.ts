// Déroulé de la présentation : repris de la section 12 de CONTEXTE_CHAMSBOX.md.
// Les notes orales (« On dit ») sont reprises au mot près. {m1}, {m2}, {m3} = prénoms (voir team.ts).
import { TEAM, withNames, type MemberId } from './team';

export type PartId = 'ouverture' | 'p1' | 'p2' | 'p3' | 'p4' | 'questions' | 'annexes';

export interface PartMeta {
  id: PartId;
  /** Texte du pied de diapo, à gauche. */
  footer: string;
  /** Segment de la barre de progression (0 à 3), ou -1 si hors des 4 parties. */
  segment: number;
}

export const PARTS: Record<PartId, PartMeta> = {
  ouverture: { id: 'ouverture', footer: 'Ouverture', segment: -1 },
  p1: { id: 'p1', footer: 'Partie 1 : la problématique', segment: 0 },
  p2: { id: 'p2', footer: 'Partie 2 : la solution proposée', segment: 1 },
  p3: { id: 'p3', footer: 'Partie 3 : le modèle économique', segment: 2 },
  p4: { id: 'p4', footer: 'Partie 4 : les chiffres et la demande', segment: 3 },
  questions: { id: 'questions', footer: 'Questions', segment: -1 },
  annexes: { id: 'annexes', footer: 'Annexes', segment: -1 },
};

export type Speaker = MemberId | 'trois';

export interface SlideMeta {
  /** '1' à '19', puis 'A' à 'E' pour les annexes. Sert aussi d'ancre d'adresse (#12, #A). */
  id: string;
  /** Nom court (section 12), pour la vue d'ensemble et la fenêtre présentateur. */
  name: string;
  part: PartId;
  speaker: Speaker;
  /** Durée prévue en secondes (0 = hors chrono). */
  duration: number;
  /** Nombre d'étapes au clic après l'état initial (0 = aucune). */
  steps: number;
  /** Ce que révèle chaque étape (longueur = steps), pour la fenêtre présentateur. */
  stepLabels: string[];
  /** La diapo montre la boîte 3D. */
  three: boolean;
  /** Notes orales (« On dit »), avec les jetons {m1}, {m2}, {m3}. */
  notes: string;
  /** Indication de jeu, en plus des notes (facultatif). */
  cue?: string;
}

export const DECK: SlideMeta[] = [
  {
    id: '1', name: 'Ça vous est déjà arrivé ?', part: 'ouverture', speaker: 'm1', duration: 50, three: false,
    steps: 1, stepLabels: ['« Vous n\'êtes pas les seuls. »'],
    notes: 'Avant de commencer, levez la main si ça vous est déjà arrivé : vous êtes à la plage, et votre téléphone tombe à 2 %. (Compter.) Et maintenant : vous vouliez travailler dehors, dans un jardin public, mais pas de prise et pas de WiFi. (Compter.) Vous n\'êtes pas les seuls. C\'est exactement ce problème que nous voulons résoudre.',
    cue: 'Touches 1 et 2 : une main de plus pour A ou B. Maj+1, Maj+2 : une de moins. 0 : remise à zéro.',
  },
  {
    id: '2', name: 'Bonjour les requins', part: 'ouverture', speaker: 'm1', duration: 35, three: false,
    steps: 0, stepLabels: [],
    notes: 'Bonjour les requins ! Nous sommes ChamsBox : {m1}, {m2} et {m3}. Nous demandons 20 000 dinars pour 15 % de notre société. Dans 13 minutes, vous allez comprendre pourquoi c\'est une bonne affaire.',
  },
  {
    id: '3', name: 'Plan', part: 'ouverture', speaker: 'm1', duration: 15, three: false,
    steps: 0, stepLabels: [],
    notes: 'Notre présentation suit 4 parties : la problématique, notre solution, notre modèle économique, puis les chiffres et notre demande.',
  },
  {
    id: '4', name: 'Le constat', part: 'p1', speaker: 'm1', duration: 50, three: false,
    steps: 1, stepLabels: ['Plus de 11 millions de touristes en 2025'],
    notes: 'En Tunisie, on passe nos week-ends et nos vacances dehors : à la plage, dans les jardins publics, en camping. Mais là-bas, il n\'y a ni prise, ni WiFi, ni boisson fraîche. Et ce n\'est pas que nous : la Tunisie a accueilli plus de 11 millions de touristes en 2025, et beaucoup n\'ont même pas de carte SIM tunisienne.',
  },
  {
    id: '5', name: 'Aucune solution ne coche tout', part: 'p1', speaker: 'm1', duration: 45, three: false,
    steps: 1, stepLabels: ['La ligne ChamsBox'],
    notes: 'Aujourd\'hui, on se débrouille. La batterie externe se vide après une recharge. Le forfait 4G s\'épuise, ou le réseau est faible. Le café est en ville. À Jendouba, un abri solaire offre 8 ports USB gratuits : c\'est bien, mais c\'est un arrêt de bus en ville. Personne ne réunit les quatre besoins au même endroit.',
  },
  {
    id: '6', name: 'La problématique', part: 'p1', speaker: 'm1', duration: 20, three: false,
    steps: 0, stepLabels: [],
    notes: 'D\'où notre problématique : (lire la question). Je passe la parole à {m2} pour notre solution.',
  },
  {
    id: '7', name: 'ChamsBox, révélation en 3D', part: 'p2', speaker: 'm2', duration: 60, three: true,
    steps: 0, stepLabels: [],
    notes: 'Voici ChamsBox, une borne autonome et 100 % solaire. (Cliquer les points.) Sur le toit, 2 panneaux solaires. Ici, une antenne 4G sur un mât : elle capte mieux qu\'un téléphone dans une tente. Devant, 8 casiers fermés pour recharger téléphones et PC, un écran tactile, et un frigo pour les boissons fraîches. On l\'installe là où il n\'y a rien.',
    cue: 'Cliquer les points sur la boîte. Échap : retour à la vue d\'ensemble.',
  },
  {
    id: '8', name: 'Trois services, un seul code', part: 'p2', speaker: 'm2', duration: 50, three: true,
    steps: 4, stepLabels: ['Recharge sécurisée (les casiers s\'éclairent)', 'WiFi 4G (l\'antenne s\'éclaire)', 'Distributeur frais (le frigo s\'allume)', 'Codes prépayés, pas de pièces'],
    notes: 'ChamsBox offre trois services. La recharge : 1 dinar pour 2 heures, dans un casier fermé, donc vous pouvez aller nager tranquilles. Le WiFi : 1 dinar l\'heure. Et le distributeur : boissons fraîches, snacks, câbles. Tout se paie avec un seul code prépayé. Pas de pièces : les touristes peuvent payer, et il n\'y a pas d\'argent à voler.',
  },
  {
    id: '9', name: 'Comment ça marche', part: 'p2', speaker: 'm2', duration: 45, three: false,
    steps: 4, stepLabels: ['1. J\'achète un code', '2. Je le tape', '3. Le casier s\'ouvre ou le WiFi démarre', '4. Mon crédit restant s\'affiche'],
    notes: 'Concrètement, en quatre étapes : j\'achète un code, je le tape, le casier s\'ouvre ou le WiFi démarre, et mon crédit restant s\'affiche. Si le WiFi ne marche pas, le crédit revient tout seul : impossible avec des pièces.',
  },
  {
    id: '10', name: '100 % solaire', part: 'p2', speaker: 'm2', duration: 60, three: true,
    steps: 1, stepLabels: ['La règle des 30 %'],
    notes: 'Toute l\'énergie vient du soleil : 2 panneaux de 450 watts-crête et une batterie lithium de 2,56 kWh. En été, on produit 4,7 kWh par jour pour 1,4 consommés, frigo compris. En hiver, la batterie tient plus de 3 jours sans soleil. Et sous 30 % de batterie, la boîte coupe d\'abord les PC, pour garder le WiFi et le frigo.',
    cue: 'Touche H : bascule été et hiver.',
  },
  {
    id: '11', name: 'Pour qui ?', part: 'p2', speaker: 'm2', duration: 40, three: false,
    steps: 2, stepLabels: ['Notre client préféré : l\'hôtel avec plage privée', 'Ensuite : plages, aires de repos, campus, désert'],
    notes: 'Nos premiers clients : les campeurs. Ils restent plus d\'une journée, sans prise. Le gérant du camping devient notre partenaire et vend nos codes. Et notre client préféré, c\'est l\'hôtel qui veut la boîte sur sa plage privée, pour ses clients : il la loue au mois. Ensuite viendront les plages, les aires de repos et les campus. Je laisse {m3} vous présenter notre modèle économique.',
  },
  {
    id: '12', name: 'Notre Business Model Canvas', part: 'p3', speaker: 'm3', duration: 80, three: false,
    steps: 9, stepLabels: ['Segments de clientèle', 'Proposition de valeur', 'Canaux', 'Relation client', 'Sources de revenus', 'Ressources clés', 'Activités clés', 'Partenaires clés', 'Structure de coûts'],
    notes: 'Voici notre Business Model Canvas, dans sa version améliorée. Nos clients : les campeurs, puis les sites, avec notre client préféré : les hôtels à plage privée. Notre promesse : chargé, connecté et au frais. Nos canaux : l\'accueil du camping et la vente en ligne. Nos revenus : les codes et la location. Et notre partenaire clé : un opérateur télécom, parce que la loi l\'exige pour vendre du WiFi.',
  },
  {
    id: '13', name: 'Deux façons de gagner de l\'argent', part: 'p3', speaker: 'm3', duration: 35, three: false,
    steps: 2, stepLabels: ['En location', 'Plus tard : la publicité'],
    notes: 'Nous gagnons de l\'argent de deux façons. À l\'usage, avec les codes ; le camping touche 10 % de ceux qu\'il vend. Et en location : un hôtel, notre client préféré, paie 500 dinars par mois pour offrir le service aux clients de sa plage, et le distributeur nous rapporte en plus.',
  },
  {
    id: '14', name: 'Combien de ventes pour être rentable ?', part: 'p4', speaker: 'm3', duration: 65, three: false,
    steps: 0, stepLabels: [],
    notes: 'Une boîte coûte environ 9 500 dinars. Chaque vente nous laisse en moyenne 0,93 dinar de marge. Avec 8 ventes par jour, on couvre nos coûts fixes. (Bouger le curseur.) À 25 ventes par jour en moyenne, notre scénario réaliste, la boîte est remboursée en 19 mois. Et si les ventes sont 40 % plus faibles, en 44 mois.',
    cue: 'Curseur : flèches du clavier, souris, ou fenêtre présentateur.',
  },
  {
    id: '15', name: 'Le besoin existe, la place est libre', part: 'p4', speaker: 'm3', duration: 40, three: false,
    steps: 1, stepLabels: ['La place est libre : pourquoi maintenant, notre avance'],
    notes: 'Le besoin existe : à Jendouba, un abri solaire offre déjà des ports USB gratuits, et en France, des bancs solaires connectés existent pour l\'espace public. En Tunisie, les briques sont prêtes : paiement par QR code, batteries lithium, routeurs 4G pas chers. Notre avance : les campings partenaires, l\'accord opérateur et notre plateforme.',
  },
  {
    id: '16', name: 'Risques et réponses', part: 'p4', speaker: 'm3', duration: 40, three: false,
    steps: 5, stepLabels: ['Réponse : internet réglementé', 'Réponse : vol et vandalisme', 'Réponse : nuages et hiver', 'Réponse : chaleur à 40 °C', 'Réponse : saisonnalité'],
    notes: 'Nous connaissons nos risques. Vendre internet est réglementé : nous passons par un partenaire autorisé. Le vol : il n\'y a pas d\'argent dans la boîte, et elle est suivie par GPS. Les nuages : plus de 3 jours d\'autonomie. La chaleur : un vrai frigo à compresseur. Et la saison creuse : la location aux sites.',
  },
  {
    id: '17', name: 'Feuille de route', part: 'p4', speaker: 'm3', duration: 25, three: false,
    steps: 3, stepLabels: ['Printemps 2027', 'Été 2027', 'Automne 2027'],
    notes: 'Cet hiver : l\'enquête et les devis. Au printemps : le banc de test, puis la boîte pilote. L\'été : la saison pilote. À l\'automne : le bilan, une 2e boîte et les premiers contrats de location, d\'abord avec des hôtels.',
  },
  {
    id: '18', name: 'La demande', part: 'p4', speaker: 'trois', duration: 40, three: false,
    steps: 2, stepLabels: ['Valorisation et utilisation des fonds', '« Alors, les requins : deal ? »'],
    notes: 'Nous revenons vers vous, les requins. Nous demandons 20 000 dinars pour 15 % de ChamsBox : 19 000 pour fabriquer 2 boîtes pilotes, et 1 000 pour l\'enquête, les devis et le premier stock. Avec 2 boîtes, notre scénario réaliste donne environ 12 000 dinars de résultat par an. Alors, les requins : deal ?',
  },
  {
    id: '19', name: 'Merci', part: 'questions', speaker: 'trois', duration: 0, three: false,
    steps: 0, stepLabels: [],
    notes: 'Pendant les questions : ouvrir le panneau « Questions des requins » (touche Q). Les annexes A à E sont dans la vue d\'ensemble (touche G).',
  },
  {
    id: 'A', name: 'Annexe A : coût d\'une boîte', part: 'annexes', speaker: 'trois', duration: 0, three: false,
    steps: 0, stepLabels: [], notes: 'Annexe pour les questions sur le coût d\'une boîte (9 497 DT, arrondi à 9 500 DT).',
  },
  {
    id: 'B', name: 'Annexe B : l\'énergie en chiffres', part: 'annexes', speaker: 'trois', duration: 0, three: false,
    steps: 0, stepLabels: [], notes: 'Annexe pour les questions sur l\'énergie, la capacité des casiers et la règle des 30 %.',
  },
  {
    id: 'C', name: 'Annexe C : le cadre légal', part: 'annexes', speaker: 'trois', duration: 0, three: false,
    steps: 0, stepLabels: [], notes: 'Annexe pour les questions sur le droit de vendre de l\'internet (décret n° 2014-4773, cahier des charges du WiFi extérieur de 2018).',
  },
  {
    id: 'D', name: 'Annexe D : les sources', part: 'annexes', speaker: 'trois', duration: 0, three: false,
    steps: 0, stepLabels: [], notes: 'Toutes les sources des chiffres extérieurs.',
  },
  {
    id: 'E', name: 'Annexe E : les crédits photos', part: 'annexes', speaker: 'trois', duration: 0, three: false,
    steps: 0, stepLabels: [], notes: 'Les photographes et les licences des photos.',
  },
];

/** Nombre de diapos du pitch (hors annexes). */
export const MAIN_COUNT = 19;

/** Durée prévue du pitch (diapos 1 à 18), en secondes : 13 min 15 s. */
export const PITCH_SECONDS = DECK.slice(0, 18).reduce((s, d) => s + d.duration, 0);

/** Chronomètre total de la fenêtre présentateur : 15 minutes. */
export const TOTAL_SECONDS = 15 * 60;

export function speakerName(s: Speaker): string {
  return s === 'trois' ? 'Les trois' : TEAM[s].name;
}

export function notesFor(i: number): string {
  return withNames(DECK[i]?.notes ?? '');
}

/** « 7 / 19 » pour le pitch, « Annexe A » pour les annexes. */
export function slideNumberLabel(i: number): string {
  const d = DECK[i];
  if (!d) return '';
  return d.part === 'annexes' ? `Annexe ${d.id}` : `${d.id} / ${MAIN_COUNT}`;
}

export function indexOfId(id: string): number {
  return DECK.findIndex((d) => d.id.toLowerCase() === id.toLowerCase());
}
