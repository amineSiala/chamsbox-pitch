// « Questions des requins » : réponses préparées, reprises de la section 13 de CONTEXTE_CHAMSBOX.md.
// 35 réponses : les 33 d'origine, plus 1.4 et 1.5 (l'hôtel, notre client préféré).
// {m1}, {m2}, {m3} = prénoms (voir team.ts).

export interface QA {
  /** Numéro tel qu'il apparaît dans le contexte : '1.1', 'B.2', 'R.4'… */
  id: string;
  /** Groupe (premier caractère du numéro). */
  group: string;
  question: string;
  answer: string;
}

/** Les numéros suivent l'ordre des 9 blocs du BMC, puis la concurrence (B) et la demande (R). */
export const QA_GROUPS: Record<string, string> = {
  '1': 'Segments de clientèle',
  '2': 'Proposition de valeur',
  '3': 'Canaux',
  '4': 'Relation client',
  '5': 'Sources de revenus',
  '6': 'Ressources clés',
  '7': 'Activités clés',
  '8': 'Partenaires clés',
  '9': 'Structure de coûts',
  B: 'Concurrence',
  R: 'La demande, les risques et l\'équipe',
};

const RAW: Array<[string, string, string]> = [
  ['1.1', 'Quel segment viser au lancement ?',
    'Les campeurs et les familles en camping. Ils restent souvent plus d\'une journée, donc ils rechargent, se connectent et achètent à boire plusieurs fois. Le gérant devient notre partenaire et notre point de vente. Étudiants et voyageurs viendront ensuite, avec les plages et les aires de repos.'],
  ['1.2', 'Pourquoi un étudiant qui a la 4G paierait-il 1 DT pour le WiFi ?',
    'Souvent, il ne le fera pas, et notre modèle n\'en dépend pas. Un forfait courant coûte environ 1,2 DT le Go, donc il garde sa 4G. Il paiera la recharge et une boisson. Le WiFi sert surtout à ceux qui n\'ont plus de data, aux PC et tablettes sans SIM, et aux touristes sans SIM tunisienne.'],
  ['1.3', 'Combien de vrais clients avez-vous interrogés ?',
    'Pas encore : c\'est notre première étape avant le pilote. Nous interrogerons 50 campeurs et 5 gérants avec une question clé : « Paieriez-vous 1 DT pour 2 heures de recharge dans un casier fermé ? ». Nous lançons le pilote seulement si au moins 6 personnes sur 10 répondent oui.'],
  ['1.4', 'Pourquoi l\'hôtel est-il votre client préféré ?',
    'Il veut la boîte sur sa plage privée, réservée à ses clients, et il la loue 500 DT par mois : un revenu fixe, qui ne dépend pas du nombre de ventes. Il offre la recharge et le WiFi à ses clients, et le distributeur reste payant. Sur la plage, ses clients sont loin des prises et du WiFi de l\'hôtel, et beaucoup sont des touristes sans carte SIM tunisienne. Sur une plage réservée à ses clients, la boîte est aussi moins exposée au vol. Pour l\'hôtel, c\'est un service en plus, sans investissement, avec la maintenance incluse.'],
  ['1.5', 'Si l\'hôtel est votre client préféré, pourquoi commencer par un camping ?',
    'Parce que le pilote doit d\'abord mesurer les vraies ventes : au camping, le gérant vend nos codes dès la première saison, sans contrat de location. Avec les chiffres du pilote, nous proposons la location aux hôtels dès l\'automne 2027.'],
  ['2.1', 'Si le client a déjà la 4G, à qui sert le WiFi ?',
    'À quatre types de clients : ceux qui ont épuisé leur data, les PC et tablettes sans SIM, les touristes étrangers, et les zones où le réseau est faible. Pour un touriste, une SIM tunisienne demande un passeport et un comptoir d\'opérateur, pour environ 15 à 27 DT ; pour un week-end, 1 DT l\'heure est plus simple. Et notre antenne sur mât capte mieux qu\'un téléphone dans une tente.'],
  ['2.2', 'Si vous ne gardiez qu\'un service, lequel ?',
    'La recharge sécurisée. Tout le monde en a besoin, elle ne dépend pas de la 4G, et le soleil la fournit presque gratuitement. Sur 1 DT de recharge, il nous reste 0,90 DT, contre environ 0,68 DT pour 1 heure de WiFi.'],
  ['2.3', 'Le client doit-il rester 2 heures à côté de la boîte ?',
    'Non. Il met son téléphone dans un casier fermé avec un câble intégré, puis il repart. Il le récupère en retapant son code. Les PC ont 2 grands casiers avec prise 220 V.'],
  ['3.1', 'Comment un touriste remarque-t-il la boîte et comprend-il comment l\'utiliser ?',
    'Elle est près de l\'accueil ou des sanitaires, là où tout le monde passe. Un panneau visible de loin, un mode d\'emploi en 3 étapes en arabe, français et anglais, et un QR code vers les prix. L\'accueil présente le service à chaque arrivée.'],
  ['3.2', 'Où sera installée la première boîte ?',
    'Dans un camping du nord-ouest, par exemple vers Aïn Draham, Tabarka ou Nefza, choisi après avoir rencontré 3 gérants selon 4 critères : ouvert toute l\'année, pas d\'électricité sur les emplacements, signal 4G captable, gérant prêt à vendre nos codes.'],
  ['3.3', 'Pourquoi le propriétaire dirait-il oui ?',
    'La boîte ne lui coûte rien et attire les campeurs. Nous l\'installons et l\'entretenons, et il touche 10 % des codes vendus à son accueil, à la place d\'un loyer. S\'il préfère offrir le service à ses clients, il peut la louer au mois.'],
  ['4.1', 'Quel est le parcours du client ?',
    'Il achète un code (accueil ou en ligne, reçu par SMS), le tape sur l\'écran ou sur la page WiFi, le casier s\'ouvre ou le WiFi démarre, et son crédit restant s\'affiche.'],
  ['4.2', 'Un client paie et le WiFi ne marche pas : que se passe-t-il ?',
    'Le crédit est géré en ligne : la boîte le rend automatiquement si la session échoue. Un casier bloqué ? Le client écrit sur WhatsApp et nous recréditons son code à distance. Avec des pièces, ce serait impossible.'],
  ['4.3', 'Un campeur fidèle a-t-il un avantage ?',
    'Oui : un code de 10 DT donne 11 DT de crédit. Le camping peut aussi inclure un code dans ses formules week-end.'],
  ['5.1', 'Combien coûtent 400 Mo de data, et que reste-t-il sur 1 DT ?',
    'Les gros forfaits coûtent de 0,50 DT le Go (200 Go pour 100 DT) à 0,72 DT le Go (100 Go pour 72 DT). Donc 400 Mo coûtent au plus 0,20 à 0,29 DT. Après les 10 % du camping, il reste 0,60 à 0,70 DT par heure vendue.'],
  ['5.2', 'Comment paient les touristes sans pièces tunisiennes ?',
    'Avec les codes, il n\'y a plus de pièces. Le touriste achète son code à l\'accueil, avec les moyens de paiement du camping, ou en ligne. Et la boîte ne contient pas d\'argent.'],
  ['5.3', 'Combien de clients par jour pour être rentable ?',
    'Une vente rapporte en moyenne 0,93 DT de marge. Il faut environ 7,4 ventes par jour, donc 8 en pratique, pour couvrir les coûts fixes, et environ 22 par jour pour rembourser la boîte en 24 mois. Scénario réaliste : 25 ventes par jour en moyenne, remboursement en 19 mois. Prudent : 15 par jour, 44 mois.'],
  ['6.1', 'Quelle puissance, quelle batterie, combien de recharges ?',
    '2 panneaux de 450 Wc et une batterie LiFePO4 de 12,8 V et 200 Ah. En été : 1,4 kWh consommés pour 4,7 produits ; en hiver : 0,7 pour 2. La batterie tient 3,3 jours sans soleil en hiver. La limite, ce sont les casiers : environ 42 recharges de téléphone et 14 de PC par jour.'],
  ['6.2', 'Qui fait quoi dans l\'équipe, et avez-vous un prototype ?',
    '{m1} : énergie et électronique. {m2} : logiciel et réseau. {m3} : partenariats et gestion. Le prototype est la prochaine étape : un banc de test, puis la boîte pilote.'],
  ['6.3', 'À 40 °C, comment garder les boissons fraîches ?',
    'Un frigo 12 V à compresseur, à l\'ombre du toit solaire, garde environ 60 boissons au frais pour environ 0,5 kWh par jour, déjà compté. Le code déverrouille la porte, et des capteurs de poids débitent ce que le client prend.'],
  ['7.1', 'Une boîte tombe en panne à Douz : qui y va ?',
    'D\'abord un diagnostic et un redémarrage à distance par la 4G. Si une pièce est cassée, un technicien partenaire de la région la remplace : les pièces sont modulaires. Objectif : réparation en moins de 48 heures.'],
  ['7.2', 'Tous les combien faut-il passer ?',
    'Il n\'y a plus de pièces à vider. En été, réapprovisionnement 2 fois par semaine, et nettoyage des panneaux chaque mois (chaque semaine dans le désert). Avec le suivi à distance, une personne peut gérer 10 à 15 boîtes dans une région.'],
  ['7.3', 'La boîte envoie-t-elle son état à distance ?',
    'Oui, toutes les 15 minutes : batterie, production solaire, data, température du frigo, stock, pannes et ouvertures de porte. Alerte SMS et tableau de bord avec carte GPS.'],
  ['8.1', 'Pourquoi un opérateur travaillerait-il avec vous ?',
    'Nous lui apportons des lieux qu\'il ne couvre pas en WiFi et des clients qui consomment sa data. Le WiFi extérieur est réservé aux opérateurs et aux fournisseurs d\'internet : il fournit la connexion et l\'autorisation, nous fournissons la boîte, l\'énergie et les sites, et nous partageons les revenus du WiFi.'],
  ['8.2', 'Qui fabrique la boîte ?',
    'Un atelier de tôlerie local pour la structure ; les panneaux, la batterie et l\'électronique viennent de revendeurs tunisiens ou d\'import. Prochaine étape : 3 devis par composant.'],
  ['8.3', 'Avez-vous le droit de revendre de l\'internet ?',
    'Seuls, non : il faut une autorisation du ministère, un capital d\'au moins 1 million de dinars et 150 000 DT de redevance. Le WiFi passe donc par un partenaire autorisé. Les utilisateurs sont identifiés par un code SMS et acceptent des conditions d\'utilisation.'],
  ['9.1', 'Combien coûte une boîte ?',
    'Environ 9 500 DT, dont 10 % d\'imprévus. Les plus gros postes : le distributeur (2 200 DT) et la structure (1 800 DT).'],
  ['9.2', 'Combien par mois, et quand est-elle remboursée ?',
    '205 DT de coûts fixes par mois. Remboursement en 19 mois dans le scénario réaliste.'],
  ['9.3', 'Si la boîte est volée ou cassée, qui paie ?',
    'Elle ne contient pas d\'argent, donc elle attire moins les voleurs. Elle est ancrée dans le béton, avec alarme, capteur d\'ouverture et GPS, près de l\'accueil, et assurée contre le vol et le vandalisme.'],
  ['B.1', 'À Jendouba, la recharge est gratuite : pourquoi payer chez vous ?',
    'C\'est un arrêt de bus en ville avec 8 ports USB. Nous allons là où il n\'y a ni électricité ni abri, avec des casiers fermés, des prises 220 V, le WiFi et des boissons fraîches. Et ce projet montre que les acteurs publics financent ce genre d\'équipement : des clients pour notre location.'],
  ['B.2', 'Si personne ne le fait en Tunisie, n\'est-ce pas parce que ce n\'est pas rentable ?',
    'L\'idée existe ailleurs (banc solaire connecté en France). En Tunisie, les briques sont maintenant prêtes : paiement par QR code, batteries lithium, routeurs 4G à moins de 200 DT. Et nous ne supposons pas la rentabilité : le pilote la mesure pendant une saison.'],
  ['R.1', 'Pourquoi une valorisation de 133 000 DT ?',
    'Avec 2 boîtes, le scénario réaliste donne environ 12 000 DT de résultat par an. Notre objectif est un réseau de boîtes, avec la location aux hôtels et aux sites ; 15 % donnent une part de tout ce réseau, pas d\'une seule boîte.'],
  ['R.2', 'Et si aucun opérateur n\'accepte ?',
    'Le WiFi ne fait qu\'environ 21 % de la marge annuelle. La recharge (environ 30 %) et le distributeur (environ 49 %) marchent sans WiFi : on lance sans, et on l\'ajoute dès l\'accord signé.'],
  ['R.3', 'Qu\'est-ce qui vous protège d\'un copieur ?',
    'Les emplacements sous contrat avec les campings, l\'accord avec l\'opérateur, notre plateforme de codes et de suivi, et les données du pilote.'],
  ['R.4', 'Pourquoi vous ?',
    'Trois profils complémentaires : énergie et électronique, logiciel et réseau, partenariats et gestion. Et nous avons déjà fait le travail : BMC amélioré, chiffres, cadre légal.'],
];

export const QAS: QA[] = RAW.map(([id, question, answer]) => ({ id, group: id.split('.')[0], question, answer }));
