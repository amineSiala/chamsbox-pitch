// ═══════════════════════════════════════════════════════════════════════
//  CONTRAT entre la présentation (main.ts, diapos) et le module 3D.
//  Implémenté dans src/three/index.ts (fonction createThree).
//  Ne pas modifier ce fichier sans prévenir l'orchestrateur.
// ═══════════════════════════════════════════════════════════════════════

/** Ce que la 3D doit montrer. */
export type ThreeView =
  | { kind: 'none' }
  /** Diapo 7 : révélation, rotation lente (un tour en 40 s), points cliquables. */
  | { kind: 'reveal' }
  /**
   * Diapo 8 : la boîte à droite. Les étapes s'additionnent :
   * 0 = rien d'éclairé, 1 = casiers (points lumineux qui pulsent),
   * 2 = + antenne, 3 = + frigo (lumière intérieure), 4 = tout reste éclairé.
   */
  | { kind: 'services'; step: number }
  /** Diapo 10 : flux d'énergie, corps transparent, saison été ou hiver. */
  | { kind: 'energy'; season: Season };

export type Season = 'ete' | 'hiver';

export type HotspotId = 'panneaux' | 'antenne' | 'casiers' | 'ecran' | 'frigo';

/** Position en coordonnées de la scène (1920 × 1080, origine en haut à gauche). */
export interface StagePoint {
  x: number;
  y: number;
  /** false si le point est caché (face arrière, hors champ) : le bouton doit s'effacer. */
  visible: boolean;
}

export type EnergyAnchor = 'soleil' | 'production' | 'consommation' | 'batterie';

export interface SetViewOptions {
  /** Sans transition (mouvement réduit, QA). */
  instant?: boolean;
  /** Diapo 7 : jouer l'arrivée (caméra de haut et de loin vers le trois quarts face, 1,6 s). */
  intro?: boolean;
}

export interface ThreeController {
  /** false = pas de WebGL : mode secours (images PNG de assets/renders/). */
  readonly webgl: boolean;

  /** Appelé à chaque changement de diapo ou d'étape. Gère aussi l'apparition et la disparition du canvas (fondu de 400 ms, instantané en mouvement réduit). */
  setView(view: ThreeView, opts?: SetViewOptions): void;

  /** Diapo 7 : approche la caméra d'une partie ; null = retour à la vue d'ensemble (la rotation reprend). */
  focusHotspot(id: HotspotId | null): void;
  /** Partie actuellement approchée (null = vue d'ensemble). */
  readonly focused: HotspotId | null;

  /** Position à l'écran des 5 points cliquables (mise à jour à chaque image). */
  getHotspotPoints(): Record<HotspotId, StagePoint>;

  /** Diapo 10 : ancres des chiffres affichés en HTML par-dessus la 3D. */
  getEnergyAnchors(): Record<EnergyAnchor, StagePoint>;

  /** Rectangle de la scène à l'écran (px CSS). Le canvas doit le recouvrir exactement. */
  resize(rect: { left: number; top: number; width: number; height: number }): void;

  /** Diapo 7 : rotation à la souris, dx et dy en px de scène. Angles verticaux limités, pas de zoom. */
  dragBy(dx: number, dy: number): void;

  /** Rappel à chaque image rendue (pour replacer les éléments HTML). Renvoie une fonction de désabonnement. */
  onFrame(cb: () => void): () => void;

  /** Mouvement réduit : pas de rotation automatique, flèches fixes au lieu des particules. */
  setReducedMotion(on: boolean): void;

  /** QA et captures : fige le temps (rotation remise à la pose de référence, particules figées). */
  setFrozen(on: boolean): void;

  /** QA : rend une image et renvoie le PNG du canvas (fond transparent), ou null en mode secours. */
  capture(): Promise<string | null>;

  dispose(): void;
}

export interface ThreeInitOptions {
  /** Canvas unique, placé derrière les diapos (main.ts le positionne sur la scène). */
  canvas: HTMLCanvasElement;
  /** Conteneur où placer l'image de secours (même position que le canvas). */
  fallbackHost: HTMLElement;
  reducedMotion: boolean;
  /** ?nogl dans l'adresse : force le mode secours. */
  forceFallback: boolean;
  /** ?fps dans l'adresse : affiche un compteur d'images. */
  showFps: boolean;
}

/** Noms des rendus de secours, capturés par la QA dans src/assets/renders/<nom>.png */
export const RENDER_NAMES = ['revelation', 'services-1', 'services-2', 'services-3', 'energie-ete', 'energie-hiver'] as const;
export type RenderName = (typeof RENDER_NAMES)[number];
