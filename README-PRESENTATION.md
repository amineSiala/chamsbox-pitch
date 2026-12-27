# Présenter ChamsBox : mode d'emploi

## Ouvrir la présentation

1. Double-cliquez sur **`ChamsBox-pitch.html`**. Elle s'ouvre dans Chrome ou Edge, **sans internet** : tout est dans ce seul fichier.
2. Appuyez sur **F** pour passer en plein écran.
3. Avancez avec **→**, **Espace**, **Page suivante** ou un clic. Une télécommande de présentation marche aussi.

Si l'ordinateur de la salle n'affiche pas la boîte en 3D, la présentation montre automatiquement des images fixes à la place. En dernier recours, ouvrez **`ChamsBox-pitch-secours.pdf`** (une page par diapo).

## Deux écrans : la présentation au projecteur, les notes sur l'ordinateur

1. Branchez le projecteur, puis appuyez sur **Windows + P** et choisissez **« Étendre »**.
2. Ouvrez `ChamsBox-pitch.html` et appuyez sur **P** : la **fenêtre présentateur** s'ouvre.
3. Glissez la fenêtre de la présentation sur l'écran du projecteur, cliquez dedans et appuyez sur **F** (plein écran).
4. Gardez la fenêtre présentateur sur l'écran de l'ordinateur. Elle montre :
   - la diapo actuelle et la suivante ;
   - les notes orales en grand, avec le prénom de celui qui parle et la partie ;
   - le chronomètre total (il décompte 15:00 et démarre au premier passage à la diapo suivante) ;
   - le temps passé sur la diapo : vert dans les temps, ambre jusqu'à 15 s de retard, rouge au-delà ;
   - les commandes du sondage, du calculateur, de la saison (été ou hiver) et des points de la boîte 3D ;
   - l'écran noir et un menu « Aller à… » pour sauter à une diapo ou à une annexe.
5. Les deux fenêtres restent synchronisées : vous pouvez avancer depuis l'une ou l'autre. Si l'une des deux est rechargée, le lien se rétablit tout seul.

Important : ouvrez toujours la fenêtre présentateur avec la touche **P**. Si vous tapez vous-même `?presenter` dans la barre d'adresse, elle ne sera pas reliée à la présentation.

## Raccourcis

| Touche | Action |
| --- | --- |
| → , Espace, Page suivante, clic | Étape suivante, puis diapo suivante |
| ← , Page précédente | Retour |
| Début, Fin | Première diapo, dernière diapo (19) |
| F | Plein écran |
| N | Écran noir (pause) ; n'importe quelle touche pour revenir |
| G | Vue d'ensemble de toutes les diapos et des annexes A à E |
| P | Fenêtre présentateur |
| Q | Questions des requins (35 réponses, avec recherche) |
| H | Été ou hiver (diapo 10) |
| 1 , 2 | Diapo 1 : une main levée de plus pour la photo A ou B |
| Maj + 1 , Maj + 2 | Diapo 1 : une main levée de moins |
| 0 | Diapo 1 : remise à zéro du sondage |
| ↑ , ↓ | Diapo 14 : bouger le curseur des ventes (Maj : de 5 en 5) |
| Échap | Diapo 7 : retour à la vue d'ensemble de la boîte ; ferme les fenêtres |
| ? | Aide des raccourcis |

L'adresse garde la diapo en cours (`#12`, par exemple) : après un rechargement, on reprend au même endroit.

## Les moments interactifs

- **Diapo 1, le sondage.** Demandez à la classe de lever la main, comptez, puis tapez le nombre : touches 1 et 2 sur l'écran principal, ou champs + et − dans la fenêtre présentateur. La taille de la classe (30 par défaut) se règle dans la fenêtre présentateur.
- **Diapo 7, la boîte en 3D.** Cliquez sur les points (panneaux, antenne, casiers, écran, frigo) : la caméra s'approche et une ligne d'explication s'affiche. **Échap** revient à la vue d'ensemble. On peut faire tourner la boîte à la souris.
- **Diapo 10, l'énergie.** **H** bascule entre l'été et l'hiver : le soleil faiblit, le flux ralentit, les chiffres changent.
- **Diapo 14, le calculateur.** Bougez le curseur (souris, flèches ↑ ↓, ou fenêtre présentateur). À 25 ventes par jour : 493 DT par mois, boîte remboursée en 19 mois.
- **Après la diapo 19.** Pendant les questions, appuyez sur **Q** pour le panneau « Questions des requins », et sur **G** pour sauter aux annexes (coûts, énergie, cadre légal, sources, crédits photos).

## Mettre vos prénoms

Les prénoms sont définis à un seul endroit : `site/src/content/team.ts`.

1. Ouvrez ce fichier et remplacez `[Membre 1]`, `[Membre 2]` et `[Membre 3]`.
2. Dans un terminal ouvert dans le dossier `site`, lancez `npm run build`.
3. Le nouveau `ChamsBox-pitch.html` est copié à la racine du dossier. Relancez `npm run pdf` pour mettre à jour le PDF de secours.

## La veille et le jour J

- [ ] Prénoms remplacés, présentation reconstruite et relue en entier.
- [ ] Répétition chronométrée avec la fenêtre présentateur : 13 min 15 s prévues, 15 min au maximum.
- [ ] Test sur le projecteur de la salle **la veille** : Windows + P, « Étendre », plein écran, 3D affichée.
- [ ] Ordinateur chargé à 100 %, chargeur dans le sac.
- [ ] Notifications coupées (Windows : « Ne pas déranger »), applications de messagerie fermées.
- [ ] `ChamsBox-pitch.html` **et** `ChamsBox-pitch-secours.pdf` copiés sur une **clé USB**.
- [ ] Une télécommande de présentation, ou une personne près du clavier.
- [ ] Chacun connaît ses diapos et les réponses aux questions de sa partie (panneau Q).

## Pour modifier la présentation (développeurs)

Le code source est dans `site/` (Vite, TypeScript, Three.js, GSAP). Depuis `site/` :

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Construit le fichier unique et le copie vers `../ChamsBox-pitch.html` |
| `npm run present` | Sert la version construite (http) et l'ouvre |
| `npm run qa` | Contrôle qualité complet (captures dans `site/qa/`, rapport dans `site/qa/rapport.md`) |
| `npm run pdf` | PDF de secours `../ChamsBox-pitch-secours.pdf` |
| `npm run images` | Recompresse les photos de `site/photos-src/` |

Tous les textes, chiffres, notes orales et réponses viennent de `CONTEXTE_CHAMSBOX.md` et sont transcrits dans `site/src/content/`.
