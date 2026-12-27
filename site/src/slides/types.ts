import type { DeckState } from '../presenter/protocol';
import type { HotspotId, Season, ThreeController } from '../three/api';

export interface SlideActions {
  setPoll(p: { a?: number; b?: number; size?: number }): void;
  setCalc(sales: number): void;
  setSeason(s: Season): void;
  setHotspot(id: HotspotId | null): void;
}

export interface SlideContext {
  /** Index 0-based dans DECK. */
  index: number;
  /** null pour les miniatures (vue d'ensemble, présentateur, PDF). */
  three: ThreeController | null;
  /** État partagé au moment de la création. */
  state: DeckState;
  /** Mouvement réduit. */
  reduced: boolean;
  /** Miniature : aucune animation, aucun écouteur global. */
  isStatic: boolean;
  actions: SlideActions;
}

export interface SlideInstance {
  el: HTMLElement;
  /** Applique l'étape (0 à steps). */
  setStep(step: number, animate: boolean): void;
  /** L'état partagé a changé (sondage, calculateur, saison, point de la boîte). */
  update?(state: DeckState, animate: boolean): void;
  /** La diapo devient active (après la transition d'entrée). */
  enter?(dir: 1 | -1): void;
  /** La diapo quitte l'écran. */
  leave?(): void;
  /** Touche propre à la diapo ; renvoie true si elle est traitée. */
  onKey?(e: KeyboardEvent): boolean;
}

export type SlideFactory = (ctx: SlideContext) => SlideInstance;
