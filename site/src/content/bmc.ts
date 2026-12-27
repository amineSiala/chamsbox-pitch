// Business Model Canvas, version 2 (section 5 de CONTEXTE_CHAMSBOX.md, avec la correction « hôtel »).
// `isNew` = élément marqué ★ dans le contexte (nouveau depuis la version 1).
// Certaines phrases sont abrégées pour tenir dans 9 blocs lisibles, sans changer leur sens.

export type BmcBlockId =
  | 'partenaires' | 'activites' | 'ressources' | 'valeur' | 'relation' | 'canaux' | 'segments' | 'couts' | 'revenus';

export interface BmcItem { text: string; isNew?: boolean; }
export interface BmcBlock { id: BmcBlockId; title: string; items: BmcItem[]; lead?: string; }

export const BMC: Record<BmcBlockId, BmcBlock> = {
  segments: {
    id: 'segments', title: 'Segments de clientèle',
    items: [
      { text: 'Priorité : campeurs et familles du camping pilote', isNew: true },
      { text: 'Notre client préféré : les hôtels avec plage privée, qui louent la boîte pour leurs clients', isNew: true },
      { text: 'Touristes étrangers sans carte SIM tunisienne' },
      { text: 'Clients sans data, PC et tablettes sans carte SIM', isNew: true },
      { text: 'Autres sites en location : campings, municipalités, sociétés de transport', isNew: true },
      { text: 'Pilote : un camping du nord-ouest. Ensuite : plages, aires de repos, campus, désert' },
    ],
  },
  valeur: {
    id: 'valeur', title: 'Proposition de valeur',
    lead: '« Chargé, connecté et au frais, même en pleine nature. »',
    items: [
      { text: 'Recharge sécurisée dans des casiers fermés, câbles intégrés', isNew: true },
      { text: 'WiFi 4G qui capte là où le téléphone capte mal', isNew: true },
      { text: 'Boissons fraîches, snacks et articles utiles' },
      { text: 'Un seul code prépayé pour tout, sans pièces', isNew: true },
      { text: '100 % solaire, 24 h sur 24, en libre-service' },
      { text: 'Hôtels et sites : un service clé en main, sans investissement', isNew: true },
    ],
  },
  canaux: {
    id: 'canaux', title: 'Canaux',
    items: [
      { text: 'Accueil du camping : présente la boîte, vend les codes', isNew: true },
      { text: 'La boîte : panneau, mode d\'emploi en 3 langues, QR code' },
      { text: 'Codes achetés en ligne, reçus par SMS', isNew: true },
      { text: 'Réseaux sociaux et Google Maps' },
      { text: 'Démarchage des hôtels, campings et municipalités', isNew: true },
    ],
  },
  relation: {
    id: 'relation', title: 'Relation client',
    items: [
      { text: 'Libre-service avec un code prépayé' },
      { text: 'Remboursement automatique en cas de panne', isNew: true },
      { text: 'Support par WhatsApp' },
      { text: 'Fidélité : un code de 10 DT donne 11 DT', isNew: true },
      { text: 'Hôtels et sites : contrat, maintenance incluse', isNew: true },
    ],
  },
  revenus: {
    id: 'revenus', title: 'Sources de revenus',
    items: [
      { text: 'WiFi : 1 DT l\'heure (400 Mo au maximum)' },
      { text: 'Recharge : 1 DT les 2 heures pour un téléphone, 2 DT pour un PC' },
      { text: 'Distributeur : boisson 2,5 DT, snack 2 DT, articles utiles' },
      { text: 'Location aux hôtels et aux sites : 500 DT par mois (le distributeur reste payant)', isNew: true },
      { text: 'Codes prépayés de 2, 5 ou 10 DT. Plus tard : publicité sur la boîte' },
    ],
  },
  ressources: {
    id: 'ressources', title: 'Ressources clés',
    items: [
      { text: '2 panneaux de 450 Wc, batterie lithium 2,56 kWh' },
      { text: 'Routeur 4G, antenne sur mât', isNew: true },
      { text: '8 casiers, frigo 12 V à pesée', isNew: true },
      { text: 'Contrôleur, écran, capteurs, GPS' },
      { text: 'Plateforme : codes, page WiFi, tableau de bord', isNew: true },
      { text: 'Équipe de 3 : énergie, logiciel, partenariats' },
    ],
  },
  activites: {
    id: 'activites', title: 'Activités clés',
    items: [
      { text: 'Fabriquer et installer les boîtes' },
      { text: 'Suivi à distance : batterie, stock, pannes, alarme', isNew: true },
      { text: 'Réassort 2 fois par semaine en été, nettoyage des panneaux' },
      { text: 'Gérer les codes et la vente en ligne', isNew: true },
      { text: 'Contrats : hôtels, campings, opérateur, municipalités' },
    ],
  },
  partenaires: {
    id: 'partenaires', title: 'Partenaires clés',
    items: [
      { text: 'Opérateur ou fournisseur d\'internet autorisé : connexion et autorisation du WiFi (obligatoire)', isNew: true },
      { text: 'Campings : ils accueillent la boîte et vendent les codes contre 10 % des ventes', isNew: true },
      { text: 'Paiement mobile (D17) et envoi des codes par SMS', isNew: true },
      { text: 'Atelier de tôlerie local, fournisseurs solaires et électroniques' },
      { text: 'Un technicien partenaire par région et un assureur', isNew: true },
      { text: 'ANME et incubateurs pour le financement' },
    ],
  },
  couts: {
    id: 'couts', title: 'Structure de coûts',
    items: [
      { text: 'Investissement : environ 9 500 DT par boîte, imprévus de 10 % compris' },
      { text: 'Coûts fixes : 205 DT par mois (maintenance 150, assurance 25, serveur et SMS 30)' },
      { text: 'Coûts variables : data (0,20 à 0,30 DT par heure de WiFi), commission du camping (10 %), achat des produits' },
      { text: 'Équilibre : environ 7,4 ventes par jour, donc 8 en pratique. Remboursement : 19 mois (scénario réaliste)' },
    ],
  },
};

/** Ordre d'apparition au clic (section 12, diapo 12). */
export const BMC_ORDER: BmcBlockId[] = ['segments', 'valeur', 'canaux', 'relation', 'revenus', 'ressources', 'activites', 'partenaires', 'couts'];
