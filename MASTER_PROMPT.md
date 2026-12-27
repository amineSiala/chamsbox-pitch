# Master prompt : présentation interactive ChamsBox

> Mode d'emploi : ouvre Claude Code dans le dossier `C:\Users\amine\Desktop\bmc pres` (ce fichier et `CONTEXTE_CHAMSBOX.md` y sont déjà), puis colle tout le texte sous la ligne ci-dessous. Avant de lancer, remplace `[Membre 1]`, `[Membre 2]` et `[Membre 3]` par vos prénoms dans `CONTEXTE_CHAMSBOX.md`.

---

## Ta mission

Tu es directeur artistique et développeur front-end senior. Tu construis le **site de présentation interactif de ChamsBox** : un pitch de 15 minutes façon Shark Tank, présenté par 3 étudiants devant leur classe (les camarades jouent les « requins »), pour la matière Entrepreneuriat.

ChamsBox est une borne autonome, 100 % solaire, qui offre recharge sécurisée, WiFi 4G et boissons fraîches là où il n'y a ni prise ni WiFi.

**Avant d'écrire la moindre ligne de code, lis `CONTEXTE_CHAMSBOX.md` en entier.** C'est la source de vérité : les textes, l'ordre des diapositives, les durées, les notes orales, les chiffres, les sources et les réponses aux questions viennent de là.

Travaille de façon autonome. Ne pose une question que si tu es vraiment bloqué (par exemple, Node.js absent). Sinon, décide et note tes choix dans `DECISIONS.md`. Si les skills `frontend-design` ou `webapp-testing` sont disponibles, utilise-les.

---

## Règles absolues

1. **Aucun chiffre inventé.** Chaque nombre affiché vient de `CONTEXTE_CHAMSBOX.md`. Une information absente apparaît comme « [à compléter] ».
2. **Textes à l'écran et notes orales repris de la section 12 du contexte**, au mot près. Tu peux couper une phrase trop longue pour la mise en page, mais sans changer son sens.
3. **Tout fonctionne sans internet** : aucune ressource sur un CDN. Polices, bibliothèques, photos et modèles 3D sont inclus dans le build.
4. **Le livrable final s'ouvre par un double-clic** : un seul fichier `ChamsBox-pitch.html` à la racine du dossier, qui marche en `file://` dans Chrome et Edge sous Windows.
5. **Format 16:9** : une scène fixe de 1920 × 1080 px mise à l'échelle de la fenêtre, avec des bandes de couleur `--chaux` si le ratio diffère.
6. **Pas de marque Shark Tank** : ni logo, ni musique, ni image de l'émission. On garde seulement l'esprit (« les requins », la demande chiffrée, « deal ? »).
7. **Photos libres de droits uniquement** (Unsplash ou Pexels), avec crédits.
8. **Langue** : français. Pas d'emoji, pas de lorem ipsum, pas de faux témoignages, pas de son automatique.
9. **Windows** : le dossier contient un espace (`bmc pres`). Mets les chemins entre guillemets et passe par les scripts npm.

---

## Pile technique

- Node.js 18 ou plus récent (vérifie avec `node -v`).
- **Vite + TypeScript**, sans framework (pas de React).
- **Three.js** pour la 3D, **GSAP** (cœur seulement) pour les animations.
- **vite-plugin-singlefile** pour produire un seul fichier HTML ; mets `build.assetsInlineLimit` assez haut pour tout intégrer.
- Polices via Fontsource (`@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/instrument-sans`). Si un paquet n'existe pas, télécharge les fichiers de Google Fonts et sers-les en local.
- **sharp** pour compresser les photos, **Playwright** pour les tests et les captures.

Organisation du projet, dans `./site/` :

```
site/
  index.html
  src/
    main.ts              démarrage, navigation, clavier
    stage.ts             scène 1920 × 1080 mise à l'échelle
    content/             textes, notes, durées, Q&R, équipe (repris du contexte)
    slides/              un module par diapositive (rendu, étapes, entrée, sortie)
    three/               scène, modèle ChamsBox, flux d'énergie, caméra, points cliquables
    interactions/        sondage, calculateur
    presenter/           fenêtre présentateur et synchronisation
    styles/              tokens.css, base.css, slides.css
    assets/photos/       photos WebP
    assets/renders/      rendus PNG de secours de la 3D
  scripts/               optimize-images.mjs, qa.mjs, make-pdf.mjs
```

Scripts npm attendus : `dev`, `build` (copie aussi le fichier final vers `../ChamsBox-pitch.html`), `present` (`vite preview --open`), `qa`, `pdf`, `images`.

Les prénoms de l'équipe sont définis **à un seul endroit** (`src/content/team.ts`), pour être changés en 10 secondes.

---

## Direction artistique

Le client a choisi : **clair premium, crème, vert et ambre**, dans la continuité de son Business Model Canvas. Respecte ce choix et rends-le propre à ChamsBox : la chaux des murs tunisiens, le vert des pins d'Alep d'Aïn Draham, l'ambre du soleil.

### Couleurs

| Token | Hex | Rôle |
| --- | --- | --- |
| `--chaux` | `#F4F2EB` | Fond principal |
| `--lin` | `#FBFAF6` | Surfaces : tableaux, panneaux |
| `--encre` | `#15221C` | Texte principal (contraste 14,7:1) |
| `--olive` | `#56625B` | Texte secondaire, légendes, sources (5,7:1) |
| `--pin` | `#0E5A45` | Vert pin : la marque ChamsBox, les éléments actifs (7,3:1) |
| `--menthe` | `#DCEBE3` | Fond de mise en avant : ligne ChamsBox d'un tableau, état actif |
| `--ambre` | `#F0A10A` | **Énergie uniquement** : soleil, particules, barres d'énergie. Jamais pour du texte sur fond clair (1,9:1) |
| `--ambre-fonce` | `#9A5B00` | Chiffres d'énergie écrits en texte, sur `--chaux` ou `--lin` seulement (4,8:1) |
| `--filet` | `#D9D4C7` | Filets et bordures |

### Typographie

- **Titres : Bricolage Grotesque** (variable), graisses 600 à 800. C'est la voix de ChamsBox : directe et sûre d'elle, comme un pitch.
- **Texte : Instrument Sans** (variable), graisses 400 à 600.
- Chiffres : `font-variant-numeric: tabular-nums` pour les compteurs et le calculateur.

| Niveau | Taille / interligne | Usage |
| --- | --- | --- |
| Géant | 184 px / 0,92, Bricolage 800, approche −0,035 em | « 20 000 DT pour 15 % », le nom ChamsBox à la révélation |
| Titre | 88 px / 1,0, Bricolage 700, approche −0,02 em | La phrase-titre de chaque diapo |
| Sous-titre | 44 px / 1,15, Bricolage 600 | Phrases secondaires |
| Texte | 30 px / 1,4, Instrument Sans 400-500 | Corps de texte |
| Petit | 22 px / 1,35, Instrument Sans 500 | Légendes, sources, pied de diapo (jamais en dessous de 20 px) |

Lignes de 60 caractères au maximum. Texte aligné à gauche, sauf la diapo de la demande (18), centrée pour l'effet.

### Mise en page

- Scène de 1920 × 1080, marges de 128 px, grille de 12 colonnes, gouttières de 32 px.
- Pied de diapo discret sur 64 px : à gauche la partie (« Partie 2 : la solution proposée »), à droite le numéro (« 7 / 19 »). Tout en bas, une barre de progression de 4 px en `--pin`, découpée en 4 segments (un par partie).
- Rayons selon la hiérarchie : photos 20 px, panneaux 12 px, boutons et pastilles arrondis.

Diapo 1, le sondage :

```
┌────────────────────────────────────────────────────────────────┐
│ Ça vous est déjà arrivé ?                                      │
│                                                                │
│ ┌─────────────────────────┐   ┌─────────────────────────┐      │
│ │      photo plage        │   │   photo jardin public   │      │
│ └─────────────────────────┘   └─────────────────────────┘      │
│ À la plage, votre              Au jardin public, vous           │
│ téléphone tombe à 2 %.         voulez travailler, mais…         │
│ ██████████░░░░  12 sur 30      ██████░░░░░░░░  8 sur 30         │
│ Ouverture                                               1 / 19 │
└────────────────────────────────────────────────────────────────┘
```

Diapo 7, la révélation 3D (texte sur 5 colonnes, 3D sur 7) :

```
┌────────────────────────────────────────────────────────────────┐
│ ChamsBox                                     ○ panneaux        │
│ Chargé, connecté et au frais,          ┌──────────────┐        │
│ même en pleine nature.          ○ mât  │  BOÎTE 3D    │        │
│                                        │  qui tourne  │ ○ frigo │
│                              ○ casiers └──────────────┘        │
│                                          ombre douce           │
└────────────────────────────────────────────────────────────────┘
```

Diapo 14, le calculateur :

```
┌────────────────────────────────────────────────────────────────┐
│ Combien de ventes pour être rentable ?                         │
│                                                                │
│ Ventes par jour : 25                                           │
│ ●────────────────────────────────○──────────────────────       │
│ 0     8 équilibre   15 prudent   22  25 réaliste          60   │
│                                                                │
│ Résultat par mois            Boîte remboursée en               │
│ 493 DT                       19 mois                           │
│                                                                │
│ Une boîte : 9 500 DT. Coûts fixes : 205 DT par mois.           │
└────────────────────────────────────────────────────────────────┘
```

Diapo 18, la demande :

```
┌────────────────────────────────────────────────────────────────┐
│                                                                │
│                     20 000 DT pour 15 %                        │
│                Valorisation : environ 133 000 DT               │
│                                                                │
│        19 000 DT : 2 boîtes pilotes                            │
│        1 000 DT : enquête, devis et premier stock              │
│                                                                │
│                 Alors, les requins : deal ?                    │
└────────────────────────────────────────────────────────────────┘
```

### Principes

1. **Une idée par diapo.** Le titre est une phrase qui dit le point, jamais « Introduction » ou « Analyse ».
2. **L'ambre veut dire énergie**, partout et seulement : soleil, particules, kWh. **Le vert pin veut dire ChamsBox.**
3. **La boîte 3D est le seul moment spectaculaire.** Autour, tout reste calme, net et typographique. La demande (diapo 18) est le seul autre moment fort, et il reste sobre.
4. **Chaque chiffre est sourcé** par une petite ligne de source quand il vient de l'extérieur.
5. **Lisible au projecteur d'une salle de classe** : contraste fort, rien sous 20 px, pas de graisse fine pour le texte.

### À éviter (signes d'un design générique)

- Une étiquette en capitales espacées au-dessus de chaque titre.
- Des numéros « 01 / 02 / 03 » sur un contenu qui n'est pas une suite. Le plan, le parcours client et la feuille de route sont de vraies suites : là, la numérotation a du sens.
- Des chaînes du type « A · B · C » et des « → » ajoutés au texte des boutons.
- Des grilles de cartes identiques avec la même ombre grise, des dégradés décoratifs.
- Un seul mot coloré ou en italique dans un titre.
- Une animation d'apparition (fondu qui monte) sur chaque élément.

Avant de coder, écris dans `PLAN.md` ton plan de design (tokens, mise en page de chaque diapo, idée de mouvement). Relis-le en te demandant ce qui ressemble à un modèle générique, corrige ces points, et note ce que tu as changé.

---

## Mouvement

- Transition entre diapos : fondu de 400 ms avec un glissement de 16 px. Rien de plus.
- Les listes et les tableaux se construisent **au clic du présentateur** (étapes), jamais tout seuls.
- Diapo 18 : la scène s'assombrit légèrement autour d'une lumière chaude au centre, le montant compte de 0 à 20 000 DT en 1,2 s, puis « pour 15 % » se pose. « Alors, les requins : deal ? » arrive au clic suivant.
- `prefers-reduced-motion` : transitions instantanées, pas de rotation automatique, flux d'énergie remplacé par des flèches fixes.

---

## La 3D

Un seul `WebGLRenderer`, un seul canvas derrière les diapos. La boucle de rendu ne tourne que sur les diapos qui montrent la 3D (7, 8 et 10) et s'arrête ailleurs.

### Le modèle ChamsBox (construit en code, sans modèle externe)

Proportions en mètres :

- **Dalle de béton** : 1,6 × 1,0 × 0,1, gris clair chaud.
- **Corps** : 1,2 de large × 0,6 de profondeur × 1,6 de haut ; couleur `--lin` avec des bandes `--pin` ; arêtes légèrement arrondies.
- **Toit solaire** : 2 panneaux d'environ 1,76 × 1,13 côte à côte, à environ 2,3 m de haut, inclinés de 15°. Cellules bleu nuit (`#1E2B36`) dessinées par une texture de grille, cadre aluminium fin. Ce toit fait de l'ombre devant la boîte.
- **Mât** : tube aluminium fin qui monte jusqu'à environ 3,2 m, avec une petite antenne à son sommet.
- **Face avant** : à gauche, 8 portes de casiers (6 petites, 2 grandes en bas), chacune avec un point lumineux (vert pin = libre, ambre = en charge) ; au centre, un écran tactile sombre qui affiche « Entrez votre code » ; à droite, le frigo avec une porte vitrée (verre légèrement teinté, 6 à 9 bouteilles visibles) et un compartiment sec en dessous.
- **Sur le côté** : le nom « ChamsBox » en relief discret.
- **À l'intérieur**, visible seulement en mode transparent : la batterie (un bloc) et le routeur.

Rendu : `MeshStandardMaterial` (et `MeshPhysicalMaterial` pour le verre), environnement `RoomEnvironment` à faible intensité, lumière hémisphérique douce plus une lumière directionnelle chaude venant du haut à gauche. Ombre de contact douce et pré-calculée (plan avec texture radiale floue) plutôt que des ombres en temps réel. Style minimal et premium : formes nettes, matières mates, aucun effet tape-à-l'œil.

### États de caméra par diapo

- **Diapo 7, révélation** : la caméra part de haut et de loin, puis se rapproche en 1,6 s vers une vue de trois quarts face. Ensuite, rotation lente (un tour en 40 s). On peut faire tourner la boîte à la souris, avec des angles limités ; la molette ne zoome pas.
- **Points cliquables** (diapo 7) : 5 vrais `<button>` HTML accrochés à des points 3D : « 2 panneaux solaires, 900 Wc », « Antenne 4G sur mât », « 8 casiers de recharge fermés », « Écran tactile », « Frigo 12 V à pesée ». Un clic approche la caméra de la partie et affiche une ligne d'explication ; Échap revient à la vue d'ensemble.
- **Diapo 8, trois services** : la boîte se place à droite. À chaque étape, la partie concernée s'éclaire : les casiers (leurs points lumineux pulsent), puis l'antenne, puis le frigo (lumière intérieure allumée).
- **Diapo 10, flux d'énergie** : la caméra recule pour montrer le soleil en haut à gauche. Le corps devient transparent (opacité d'environ 0,25) et laisse voir la batterie. Environ 400 particules ambre suivent des courbes : soleil → panneaux → batterie, puis la batterie se divise vers les casiers, le routeur et le frigo. Les chiffres s'affichent en surimpression HTML (« 4,7 kWh produits par jour », « 1,4 kWh consommés »). La touche **H** bascule été et hiver : le soleil faiblit, le flux ralentit d'environ 55 %, et les chiffres passent à 2 kWh, 0,7 kWh et « 3,3 jours d'autonomie ».

### Performance et secours

- Objectif : 60 images par seconde sur un ordinateur portable d'étudiant (carte graphique intégrée). `pixelRatio` limité à 1,5, géométries fusionnées, aucun post-traitement lourd.
- Paramètre `?fps` pour afficher un compteur d'images pendant les tests.
- Si WebGL n'est pas disponible, affiche les rendus PNG de secours (`assets/renders/`), capturés automatiquement par le script de QA (révélation, les 3 services, énergie en été et en hiver).

---

## Les interactions

### Sondage d'ouverture (diapo 1)

- Deux cartes photo : A (plage, « À la plage, votre téléphone tombe à 2 %. ») et B (jardin public, « Au jardin public, vous voulez travailler, mais il n'y a ni prise ni WiFi. »).
- La classe lève la main ; le présentateur saisit les nombres **dans la fenêtre présentateur** (champs avec boutons + et −), ou au clavier sur l'écran principal : `1` et `2` ajoutent une main à A ou B, `Maj+1` et `Maj+2` en retirent une, `0` remet à zéro.
- Taille de la classe réglable dans la fenêtre présentateur (30 par défaut). Affichage : « 12 mains levées sur 30 » et une barre qui se remplit avec une courte animation.
- Au clic suivant : « Vous n'êtes pas les seuls. »
- Les compteurs utilisent `aria-live="polite"`.

### Calculateur de rentabilité (diapo 14)

- Un vrai `<input type="range">` « Ventes par jour », de 0 à 60, pas de 1, valeur de départ 25. Contrôlable à la souris, au clavier (flèches) et depuis la fenêtre présentateur.
- Formules (section 6 du contexte) :
  - `résultat mensuel = ventes × 30 × 0,93 − 205` (en DT, arrondi à l'unité) ;
  - `remboursement = 9 497 ÷ résultat mensuel`, en mois, arrondi à l'unité (le résultat mensuel est calculé sans arrondi, puis affiché avec `Math.round`) ;
  - si le résultat est inférieur ou égal à 0 : « Pas encore rentable » ; si le remboursement dépasse 120 mois : « Plus de 10 ans ».
- Repères sous le curseur : 8 « équilibre », 15 « prudent », 22 « remboursée en 24 mois », 25 « réaliste ».
- Les chiffres changent avec une courte animation de compteur ; `aria-live="polite"`.
- Rappel en petit : « Une boîte : 9 500 DT. Coûts fixes : 205 DT par mois. Marge moyenne : 0,93 DT par vente. »

### Mode présentateur

- La touche **P** ouvre une seconde fenêtre (le même fichier avec `?presenter` à la fin de l'adresse), à garder sur l'écran de l'ordinateur pendant que la présentation passe au projecteur.
- Elle affiche : la diapo actuelle et la suivante (en miniature) ; les **notes orales** de la section 12 en grand (28 px) ; le nom de celui qui parle et la partie ; un **chronomètre total** qui décompte 15:00 ; le temps passé sur la diapo comparé à sa durée prévue (vert dans les temps, ambre jusqu'à 15 s de retard, rouge au-delà) ; des boutons précédent et suivant ; les contrôles du sondage et du calculateur.
- La touche **Q** ouvre le panneau **« Questions des requins »** : les 33 réponses de la section 13, avec un champ de recherche.
- Synchronisation dans les deux sens par `postMessage` entre la fenêtre principale et la fenêtre présentateur (cela marche aussi en `file://`), plus `BroadcastChannel` quand la page est servie en http. Vérifie la forme de chaque message reçu.

### Navigation

| Touche | Action |
| --- | --- |
| → , Espace, Page suivante, clic | Étape suivante, puis diapo suivante |
| ← , Page précédente | Retour |
| Début, Fin | Première, dernière diapo |
| F | Plein écran |
| N | Écran noir (pause) |
| G | Vue d'ensemble des diapos |
| P | Fenêtre présentateur |
| Q | Questions des requins (dans la fenêtre présentateur) |
| H | Été ou hiver (diapo 10) |
| ? | Aide des raccourcis |

- Compatible avec les télécommandes de présentation (elles envoient Page suivante et Page précédente).
- L'adresse garde la diapo en cours (`#12`), pour reprendre au bon endroit après un rechargement.
- Les annexes A à E viennent après la diapo 19 ; on peut y sauter depuis la vue d'ensemble.

---

## Le contenu

- Suis **exactement** le plan de la section 12 du contexte : 19 diapos, puis les annexes A à E, avec les textes, les étapes, les durées et les présentateurs indiqués. La durée prévue du pitch est de 13 min 15 s.
- Le BMC (diapo 12) reprend la version 2 de la section 5, en disposition classique de 9 blocs. Les blocs apparaissent au clic, dans l'ordre : segments, proposition de valeur, canaux, relation client, revenus, ressources, activités, partenaires, coûts. Les éléments marqués ★ dans le contexte portent un petit repère vert, avec la légende « nouveau depuis la version 1 ».
- Le tableau de la diapo 5 est un vrai tableau : la ligne ChamsBox apparaît en dernier, au clic, sur fond `--menthe`.
- Annexe A : graphique en barres horizontales des 10 postes de coût (section 6), titre « Le distributeur et la structure font 42 % du coût d'une boîte » ; les deux premières barres en `--pin`, les autres en gris chaud ; les valeurs écrites au bout des barres.
- Les sources (section 14) apparaissent en petit sur les diapos qui les utilisent, et en entier dans l'annexe D.

---

## Les photos

1. Cherche sur Unsplash ou Pexels les photos de la section 16 du contexte (mots-clés fournis). Vérifie la licence de chacune.
2. Télécharge-les, puis compresse-les avec sharp : WebP, 1920 px de large au maximum, qualité d'environ 72, 350 Ko au plus chacune.
3. Écris `CREDITS.md` (photographe, lien, licence) et remplis l'annexe E.
4. Pas de logo de marque visible, pas de personnalité publique, aucune image de l'émission Shark Tank.
5. Si un téléchargement est impossible, mets une image de remplacement sobre (fond `--lin` avec le nom de la photo attendue) et liste-la dans le README pour un ajout à la main.

Chaque photo a un texte alternatif qui décrit ce qu'elle montre.

---

## Étapes de travail

1. Lis `CONTEXTE_CHAMSBOX.md`. Vérifie Node.js. Crée `PLAN.md` (plan de design et relecture critique) et `DECISIONS.md`.
2. Installe le projet dans `./site/` : Vite, TypeScript, la scène 16:9, la navigation, le pied de diapo et les tokens.
3. Transcris le contenu du contexte dans `src/content/` (textes, notes, durées, Q&R, équipe).
4. Construis toutes les diapos sans 3D, avec les photos de remplacement. Vérifie la mise en page.
5. Construis la 3D : le modèle, les états de caméra, les points cliquables, puis le flux d'énergie.
6. Ajoute le sondage, le calculateur et la fenêtre présentateur avec la synchronisation.
7. Ajoute les vraies photos et les crédits.
8. Lance la QA (section suivante), corrige, et recommence jusqu'à ce que tout passe.
9. Construis le fichier unique, copie-le vers `../ChamsBox-pitch.html`, génère le PDF de secours et écris le README.

---

## Contrôle qualité (obligatoire)

Écris `scripts/qa.mjs` avec Playwright, puis lance-le :

- [ ] Une capture de chaque diapo **et de chaque étape**, en 1920 × 1080 et en 1366 × 768, dans `site/qa/`. **Regarde chaque capture toi-même** et corrige tout ce qui déborde, se chevauche, se coupe ou paraît générique.
- [ ] Aucune erreur dans la console.
- [ ] Aucun élément ne sort de la scène ; aucun texte coupé.
- [ ] Les polices sont bien chargées (`document.fonts.check`).
- [ ] Le canvas 3D n'est pas vide sur les diapos 7, 8 et 10 (lis quelques pixels).
- [ ] Calculateur : à 7 ventes, « Pas encore rentable » ; à 25 ventes, « 493 DT » et « 19 mois » ; à 15 ventes, « 214 DT » et « 44 mois ».
- [ ] Somme des durées prévues des diapos 1 à 18 : 13 min 15 s.
- [ ] La fenêtre présentateur suit la navigation dans les deux sens, et le sondage se met à jour sur l'écran principal.
- [ ] Le fichier `ChamsBox-pitch.html` s'ouvre en `file://` sans erreur, **avec le réseau coupé** dans Playwright.
- [ ] Le mode mouvement réduit fonctionne.
- [ ] Les rendus PNG de secours de la 3D sont générés.

---

## Livrables

À la racine de `bmc pres` :

- `ChamsBox-pitch.html` : la présentation complète en un seul fichier, à ouvrir par double-clic.
- `ChamsBox-pitch-secours.pdf` : une page par diapo, si l'ordinateur de la salle ne gère pas la 3D.
- `README-PRESENTATION.md` : comment ouvrir et présenter. Inclure les raccourcis, comment mettre la fenêtre présentateur sur l'ordinateur et la présentation sur le projecteur (Windows + P, puis « Étendre »), et une liste pour le jour J : ordinateur chargé, notifications coupées, test du projecteur la veille, PDF de secours sur une clé USB.
- `CREDITS.md`, `PLAN.md`, `DECISIONS.md`.
- `site/` : le code source.

Pour finir, donne un court rapport : ce qui est fait, ce qui reste à compléter (par exemple les prénoms ou une photo manquante), et les résultats de la QA.
