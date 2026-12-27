# Plan de design : présentation ChamsBox

## Intention

Un pitch de classe qui doit se lire au fond d'une salle, au projecteur. Clair premium, dans la continuité du BMC : la chaux des murs tunisiens pour le fond, le vert des pins d'Aïn Draham pour la marque, l'ambre du soleil pour l'énergie, et rien d'autre.

Tout reste calme, net et typographique. Il y a un seul moment spectaculaire, la boîte en 3D (diapos 7, 8 et 10), et un seul autre moment fort, la demande (diapo 18), qui reste sobre.

## Jetons

| Rôle | Jeton | Valeur |
| --- | --- | --- |
| Fond, bandes de format | `--chaux` | #F4F2EB |
| Surfaces (tableaux, panneaux) | `--lin` | #FBFAF6 |
| Texte | `--encre` | #15221C |
| Texte secondaire, sources | `--olive` | #56625B |
| Marque, actif | `--pin` | #0E5A45 |
| Mise en avant (ligne ChamsBox, client préféré) | `--menthe` | #DCEBE3 |
| Énergie seulement (soleil, particules, barres) | `--ambre` | #F0A10A |
| Chiffres d'énergie écrits | `--ambre-fonce` | #9A5B00 |
| Filets | `--filet` | #D9D4C7 |
| Barres secondaires de l'annexe A | `--gris-chaud` | #BDB6A6 |

- Titres : Bricolage Grotesque (axe d'optique automatique : à 88 et 184 px, on obtient la coupe « affiche »), graisses 600 à 800.
- Texte : Instrument Sans, 400 à 600.
- Échelle : géant 184/0,92, titre 88/1,0, sous-titre 44/1,15, texte 30/1,4, petit 22/1,35. Jamais sous 20 px.
- Chiffres en `tabular-nums` (sondage, calculateur, chronomètre).
- Rayons : photos 20 px, panneaux 12 px, boutons et pastilles arrondis.

## Grille

Scène fixe de 1920 × 1080 mise à l'échelle de la fenêtre. Marges de 128 px, 12 colonnes de 109,3 px, gouttières de 32 px. Pied de 64 px (partie à gauche, numéro à droite) et barre de progression de 4 px en `--pin`, découpée en 4 segments.

Le canvas 3D unique est posé exactement sur la scène, derrière les diapos ; les diapos 3D laissent les 7 colonnes de droite à la boîte.

## Diapo par diapo

1. **Ça vous est déjà arrivé ?** Deux grandes cartes photo de 6 colonnes (plage, jardin public), légende en sous-titre, barre de mains levées en `--pin` et compteur « 12 mains levées sur 30 ». Au clic : « Vous n'êtes pas les seuls. » en bas, en vert pin.
2. **Bonjour les requins.** Composition typographique alignée à gauche : la salutation, « ChamsBox » en géant, les trois prénoms, puis la demande sur un filet. À droite, la marque dessinée en traits simples (toit solaire et soleil).
3. **Plan.** Quatre lignes numérotées (une vraie suite), grands chiffres en vert pin et intitulés en sous-titre.
4. **Le constat.** Titre sur deux lignes, trois photos verticales (plage, jardin, camping) avec leurs légendes. Au clic : « Plus de 11 millions de touristes en Tunisie en 2025 », avec sa source.
5. **Aucune solution ne coche tout.** Un vrai tableau sur `--lin`, avec des coches vertes et des tirets olive ; les nuances du contexte restent écrites (« Une seule recharge », « Réseau souvent faible »). Au clic, la ligne ChamsBox arrive sur `--menthe`.
6. **La problématique.** La question seule, en grand, sur 10 colonnes, avec un filet vert à gauche.
7. **ChamsBox, révélation.** À gauche, « ChamsBox » en géant et la promesse ; à droite, la boîte qui tourne. Cinq points cliquables (vrais boutons) ; la ligne d'explication s'affiche sous la promesse.
8. **Trois services, un seul code.** Trois lignes séparées par des filets (nom du service et prix), qui arrivent au clic pendant que la partie de la boîte correspondante s'éclaire. En bas : les codes de 2, 5 ou 10 DT en pastilles.
9. **Comment ça marche ?** Frise verticale de 4 étapes numérotées ; à l'entrée, les numéros sont en `--filet`, chaque clic allume une étape.
10. **100 % solaire.** À gauche : le bouton été ou hiver, les chiffres de production et de consommation en `--ambre-fonce`, l'autonomie ; au clic, la règle des 30 %. À droite : soleil, particules et corps transparent, avec les chiffres posés sur la 3D.
11. **On commence par les campings.** Grande photo de camping sous les pins à gauche. À droite : « D'abord », « Aussi », le **client préféré : l'hôtel avec plage privée** (encadré `--menthe` avec photo), puis « Ensuite ».
12. **Business Model Canvas.** Disposition classique en 9 blocs sur `--lin` avec filets fins. Les en-têtes sont visibles dès l'entrée ; chaque clic remplit un bloc, dans l'ordre demandé. Les éléments nouveaux portent un petit repère vert, avec la légende « nouveau depuis la version 1 ».
13. **Deux façons de gagner de l'argent.** Deux colonnes : « À l'usage » (10 % pour le camping) et « En location » (500 DT par mois, hôtel en tête). Puis « Plus tard : la publicité ».
14. **Combien de ventes pour être rentable ?** Le calculateur de la maquette : curseur large, repères sous le curseur sur deux rangs (pour éviter que 22 et 25 se chevauchent), deux grands résultats en chiffres tabulaires.
15. **Le besoin existe déjà. La place est libre.** Deux colonnes éditoriales, une par phrase du titre, avec les sources en petit.
16. **Nos risques, et nos réponses.** Tableau en deux colonnes : les risques sont visibles, chaque clic révèle notre réponse.
17. **La suite, saison par saison.** Frise horizontale de 4 saisons ; chaque clic allume la suivante.
18. **La demande.** Centrée. La scène s'assombrit légèrement autour d'une lumière chaude ; « 20 000 DT » compte en 1,2 s, « pour 15 % » se pose. Clic : valorisation et utilisation des fonds. Clic : « Alors, les requins : deal ? ».
19. **Merci.** « Merci. » en géant, l'invitation aux questions, la marque et les prénoms.
A à E. **Annexes.** A : barres horizontales des 10 postes de coût (les 2 premières en vert pin, les autres en gris chaud, valeurs au bout des barres). B : l'énergie en chiffres. C : le cadre légal. D : les sources. E : les crédits photos.

## Mouvement

- Entre les diapos : fondu de 400 ms avec un glissement de 16 px. Rien de plus.
- Étapes : simple changement d'opacité (200 ms), sans montée ni rebond. Les listes ne se construisent jamais toutes seules.
- Compteurs (sondage, calculateur, demande) : courte animation de nombre.
- 3D : arrivée de caméra (1,6 s), rotation lente, approche des points, flux d'énergie.
- Mouvement réduit : tout est instantané, pas de rotation, flèches fixes au lieu des particules.

## Relecture critique : ce qui faisait « modèle générique », et ce que j'ai changé

| Première idée | Pourquoi c'est générique | Ce que j'ai fait |
| --- | --- | --- |
| Une étiquette « PARTIE 2 » en capitales espacées au-dessus de chaque titre | Tic de modèle, répète le pied de diapo | Supprimée : la partie est dans le pied, le titre dit le point |
| Trois cartes de services identiques avec icône et ombre (diapo 8) | Grille de cartes identiques | Trois lignes séparées par des filets ; c'est la boîte 3D qui illustre |
| Le BMC en 9 cartes ombrées | Même grille de cartes | Panneaux plats `--lin`, filets fins, proportions classiques du canevas |
| Des numéros « 01 / 02 » sur les diapos 13 et 15 | Ce n'est pas une suite | Numéros gardés seulement pour le plan, le parcours et la feuille de route |
| Un fondu qui monte sur chaque élément à l'entrée | Animation de modèle | Seulement la transition de diapo ; les étapes changent d'opacité, sans montée |
| Un dégradé décoratif derrière « ChamsBox » (diapo 2) | Effet sans sens | Fond chaux uni, un filet vert et la marque en traits |
| Un mot coloré dans les titres | Tic de modèle | Titres d'une seule couleur ; la couleur porte le sens (vert = ChamsBox, ambre = énergie) |
| Une diapo 18 presque noire | Trop théâtral pour un pitch de classe | Assombrissement léger autour d'une lumière chaude, texte toujours très contrasté |
| Des chaînes « A · B · C » et des flèches dans les boutons | Signes de modèle | Phrases simples, boutons sans flèche |

## La correction « hôtel » (demandée avant l'exécution)

Les hôtels avec plage privée, qui veulent la boîte pour leurs clients, sont **notre client préféré**. Ils louent la boîte (modèle de location déjà prévu : 500 DT par mois). Le camping reste le site pilote. Dans la présentation, l'hôtel apparaît : diapo 11 (encadré « Notre client préféré »), diapo 12 (segments, canaux, revenus), diapo 13 (location), diapo 17 (automne 2027), notes orales, et deux nouvelles réponses aux requins (1.4 et 1.5).
