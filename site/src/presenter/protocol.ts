// ═══════════════════════════════════════════════════════════════════════
//  CONTRAT de synchronisation entre la fenêtre principale (projecteur)
//  et la fenêtre présentateur (même fichier, avec ?presenter).
//  Transport : postMessage (marche en file://) + BroadcastChannel en http.
//  Implémenté dans src/presenter/link.ts.
// ═══════════════════════════════════════════════════════════════════════
import type { HotspotId, Season } from '../three/api';

/** État complet de la présentation, envoyé par la fenêtre principale à chaque changement. */
export interface DeckState {
  /** Index 0-based dans DECK (content/deck.ts). */
  index: number;
  step: number;
  poll: { a: number; b: number; size: number };
  calc: { sales: number };
  season: Season;
  black: boolean;
  hotspot: HotspotId | null;
}

/** Commandes envoyées par la fenêtre présentateur à la fenêtre principale. */
export type Command =
  | { cmd: 'next' }
  | { cmd: 'prev' }
  | { cmd: 'goto'; index: number; step?: number }
  | { cmd: 'poll'; a?: number; b?: number; size?: number; reset?: boolean }
  | { cmd: 'calc'; sales: number }
  | { cmd: 'season'; season: Season }
  | { cmd: 'black'; on: boolean }
  | { cmd: 'hotspot'; id: HotspotId | null };

export const NS = 'chamsbox';
export const VERSION = 1;
export const CHANNEL_NAME = 'chamsbox-sync-v1';

interface Base {
  ns: typeof NS;
  v: typeof VERSION;
  /** Identifiant unique du message (pour ignorer les doublons reçus par deux canaux). */
  id: string;
}

export type SyncMessage =
  | (Base & { kind: 'state'; from: 'main'; state: DeckState })
  | (Base & { kind: 'cmd'; from: 'presenter'; command: Command })
  /** La fenêtre présentateur se signale (au démarrage, puis toutes les 2 s). */
  | (Base & { kind: 'hello'; from: 'presenter' })
  /** La fenêtre principale demande d'ouvrir ou de fermer le panneau « Questions des requins ». */
  | (Base & { kind: 'ui'; from: 'main'; action: 'toggle-questions' });

/** Côté fenêtre principale. */
export interface MainLink {
  /** Ouvre (ou ramène au premier plan) la fenêtre présentateur. À appeler depuis un geste (touche P). */
  openPresenter(opts?: { questions?: boolean }): void;
  /** Envoie l'état à la fenêtre présentateur. */
  publish(state: DeckState): void;
  /** Touche Q sur l'écran principal : ouvre la fenêtre présentateur si besoin, puis bascule le panneau. */
  toggleQuestions(): void;
  /** true si une fenêtre présentateur a répondu dans les 5 dernières secondes. */
  readonly connected: boolean;
  dispose(): void;
}

/** Côté fenêtre présentateur. */
export interface PresenterLink {
  send(command: Command): void;
  dispose(): void;
}

export interface MainLinkOptions {
  getState(): DeckState;
  onCommand(command: Command): void;
}

export interface PresenterLinkOptions {
  onState(state: DeckState): void;
  onToggleQuestions(): void;
  onConnection(connected: boolean): void;
}
