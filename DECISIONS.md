# Décisions prises pendant la construction

## Correction « hôtel » (avant l'exécution)

- Demande : « on vise aussi l'hôtel qui veut notre boîte sur sa plage réservée à ses clients (notre client préféré) ».
- Interprétation : l'hôtel avec plage privée devient **notre client préféré**, en **location** (le modèle à 500 DT par mois existait déjà : le site offre la recharge et le WiFi, le distributeur reste payant). Le camping reste le site pilote et la demande aux requins ne change pas. **Aucun nouveau chiffre.**
- `CONTEXTE_CHAMSBOX.md` mis à jour (l'original est gardé hors du projet) :
  - résumé (6 lignes au lieu de 5) ; section 4 (paragraphe « Notre client préféré ») ;
  - BMC version 2 : segments, proposition de valeur, canaux, relation client, revenus, activités ;
  - section 6, location : « un hôtel avec plage privée (notre client préféré), un camping ou une municipalité » ;
  - feuille de route : « premiers contrats de location, d'abord avec des hôtels à plage privée » ;
  - diapos 11, 12, 13 et 17 (écran et notes orales) ;
  - deux réponses aux requins : 1.4 « Pourquoi l'hôtel est-il votre client préféré ? » et 1.5 « Si l'hôtel est votre client préféré, pourquoi commencer par un camping ? » (35 réponses au lieu de 33). **Ces deux réponses sont une proposition de l'équipe technique : à relire et à ajuster par l'équipe.**
  - R.1 : « la location aux hôtels et aux sites » ; photos : `hotel.webp` ajoutée.
- Les durées ne changent pas : le pitch fait toujours 13 min 15 s.

## Organisation du travail

- Orchestrateur : fondations (contrats, contenu, navigation), toutes les diapos, intégration, QA et livrables.
- Agents en parallèle : photos (recherche, licences, compression, crédits), 3D (modèle, caméras, flux d'énergie), fenêtre présentateur (synchronisation, chronomètre, questions).
- Les contrats d'interface sont dans `site/src/three/api.ts` et `site/src/presenter/protocol.ts`.
- Recherche de photos : l'API interne d'Unsplash a été refusée par les permissions ; l'agent passe par la recherche web et les pages publiques des photos.

## Choix techniques

- Vite 7 (Rollup) plutôt que Vite 8 (Rolldown, très récent) : vite-plugin-singlefile est éprouvé avec Rollup. TypeScript 5.9 pour la vérification de types.
- Polices : fichiers Fontsource (latin, OFL) chargés par l'API FontFace ; Bricolage Grotesque en version « opsz » (axe d'optique + graisse) pour la coupe affiche des grands titres.
- Playwright pilote Microsoft Edge (installé sur Windows) au lieu de télécharger Chromium.
- Calculateur : calcul en entiers (millièmes de dinar) pour éviter les erreurs d'arrondi à 15 et 25 ventes.
- Sondage au clavier : touches lues par position (`event.code`), car le clavier de l'équipe est probablement AZERTY (sur AZERTY, le chiffre 1 demande la touche Maj).

## Choix de présentation

- Étapes au clic : 1 (sondage), 4 (constat), 5 (tableau), 8 (4 services), 9 (4 étapes), 10 (règle des 30 %), 11 (client préféré, puis la suite), 12 (9 blocs), 13 (location, puis publicité), 15 (la place est libre), 16 (5 réponses), 17 (3 saisons), 18 (valorisation, puis « deal ? »). Le plan (diapo 3), très court, s'affiche d'un coup.
- Diapo 18 : une étape intermédiaire affiche la valorisation et l'utilisation des fonds avant « Alors, les requins : deal ? », pour suivre l'ordre du texte oral.
- Touche Fin : va à la diapo 19 (dernière diapo du pitch) ; les annexes restent accessibles par la vue d'ensemble et par la flèche après la diapo 19.
- Questions des requins : groupées dans l'ordre des 9 blocs du BMC (la numérotation 1 à 9 du contexte suit ce même ordre), puis B (concurrence) et R (la demande).
- Le BMC de la diapo 12 abrège certaines phrases pour tenir en 9 blocs lisibles (jamais sous 20 px), sans en changer le sens. Colonnes rééquilibrées (les blocs coupés en deux, activités/ressources et relation/canaux, sont plus larges) ; pas de numéros sur les blocs (ce n'est pas une suite).
- Diapo 5 : pas de légende des icônes, chaque case dit déjà « Oui », « Non » ou la nuance en toutes lettres ; la légende chevauchait le tableau.
- Diapo 8 : la vignette de boissons a été retirée (illisible à cette taille) ; c'est la boîte 3D, avec son frigo, qui illustre le distributeur.
- Photos intégrées au fichier final : seulement celles qui sont affichées (plage, jardin, camping, hôtel). Les autres (boissons, désert, touristes, soleil, batterie) restent en réserve dans `site/src/assets/photos/` et dans `CREDITS.md`, sans alourdir le fichier.
- Photo du camping : le nom du fabricant imprimé sur la tente est flouté (aucun logo visible), ce que la licence Unsplash permet.
- Diapo 10 : titre en 70 px au lieu de 88 px, pour tenir dans les 5 colonnes laissées libres par la 3D.
- Diapo 7 : « ChamsBox » reste en 184 px (taille « géant » demandée) ; le mot déborde un peu des 5 colonnes, donc la boîte 3D est cadrée plus à droite.
- Annexe A : gris chaud foncé (#8F887A, contraste d'au moins 3:1 sur le fond) pour rester lisible au projecteur ; valeurs au bout des barres, origine du prix écrite quand ce n'est pas une estimation, détail complet en infobulle.
- Contrôle qualité : en plus des débordements, la QA détecte les blocs dont le contenu est coupé et les chevauchements entre textes.
- 3D, diapo 8 : à l'étape « recharge », les voyants seuls étaient trop discrets au projecteur ; les portes des casiers se teintent maintenant de vert pin, avec un liseré autour du bloc, au rythme des voyants.
- Fenêtre présentateur : boutons « Précédent » et « Suivant » sans flèches (règle de la direction artistique) ; les chronomètres survivent au rechargement de la fenêtre présentateur.
- Rendus de secours : figés en pose de référence (scène figée, puis vue sans transition, puis capture), comme le recommande le module 3D.
