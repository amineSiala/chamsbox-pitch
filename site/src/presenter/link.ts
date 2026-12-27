// ═══════════════════════════════════════════════════════════════════════
//  Liaison entre la fenêtre principale (projecteur) et la fenêtre présentateur.
//  Contrat : protocol.ts. Transport :
//   - window.postMessage, cible '*' : marche aussi en file://, où l'origine vaut « null » ;
//   - BroadcastChannel(CHANNEL_NAME) en plus, seulement quand la page est servie en http(s)
//     (désactivé par le paramètre de test ?nobc).
//  Chaque message porte un id : celui qui arrive par les deux canaux n'est traité qu'une fois.
//  Tout message reçu passe par isSyncMessage ; un message mal formé est ignoré sans erreur.
// ═══════════════════════════════════════════════════════════════════════
import { DECK } from '../content/deck';
import { CALC_MAX, CALC_MIN, CALC_START } from '../content/numbers';
import type { HotspotId, Season } from '../three/api';
import {
  CHANNEL_NAME,
  NS,
  VERSION,
  type Command,
  type DeckState,
  type MainLink,
  type MainLinkOptions,
  type PresenterLink,
  type PresenterLinkOptions,
  type SyncMessage,
} from './protocol';

/** Bornes acceptées pour le sondage : mains levées de 0 à POLL_MAX, classe de POLL_SIZE_MIN à POLL_MAX. */
export const POLL_MAX = 999;
export const POLL_SIZE_MIN = 1;

const HELLO_EVERY_MS = 2000;
const ALIVE_MS = 5000;
const CHECK_EVERY_MS = 500;
const SEEN_MAX = 512;
const ID_MAX_LENGTH = 128;
const WINDOW_NAME = 'chamsbox-presenter';
const WINDOW_FEATURES = 'popup=yes,width=1280,height=800';

// Record : le compilateur vérifie qu'aucune valeur du contrat n'est oubliée.
const SEASONS: Record<Season, true> = { ete: true, hiver: true };
const HOTSPOTS: Record<HotspotId, true> = { panneaux: true, antenne: true, casiers: true, ecran: true, frigo: true };

// ── Vérification de la forme des messages ──────────────────────────────

type Dict = Record<string, unknown>;

const isDict = (x: unknown): x is Dict => typeof x === 'object' && x !== null && !Array.isArray(x);
const isInt = (x: unknown, min: number, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
const isIndex = (x: unknown): x is number => isInt(x, 0, DECK.length - 1);
const isStepOf = (index: number, x: unknown): x is number => isInt(x, 0, DECK[index].steps);
const isCount = (x: unknown): x is number => isInt(x, 0, POLL_MAX);
const isSize = (x: unknown): x is number => isInt(x, POLL_SIZE_MIN, POLL_MAX);
const isSales = (x: unknown): x is number => isInt(x, CALC_MIN, CALC_MAX);
const has = (record: object, key: unknown): boolean =>
  typeof key === 'string' && Object.prototype.hasOwnProperty.call(record, key);
const isSeason = (x: unknown): x is Season => has(SEASONS, x);
const isHotspot = (x: unknown): x is HotspotId => has(HOTSPOTS, x);
const optional = (x: unknown, test: (v: unknown) => boolean): boolean => x === undefined || test(x);

/** État complet : index et étape dans les bornes de DECK, sondage, calculateur, saison, écran noir, point. */
export function isDeckState(x: unknown): x is DeckState {
  if (!isDict(x)) return false;
  const { index, step, poll, calc, season, black, hotspot } = x;
  if (!isIndex(index) || !isStepOf(index, step)) return false;
  if (!isDict(poll) || !isCount(poll.a) || !isCount(poll.b) || !isSize(poll.size)) return false;
  if (!isDict(calc) || !isSales(calc.sales)) return false;
  return isSeason(season) && typeof black === 'boolean' && (hotspot === null || isHotspot(hotspot));
}

/** Commande du présentateur : nom connu, champs du bon type et dans les bornes. */
export function isCommand(x: unknown): x is Command {
  if (!isDict(x)) return false;
  switch (x.cmd) {
    case 'next':
    case 'prev':
      return true;
    case 'goto': {
      const { index, step } = x;
      return isIndex(index) && optional(step, (s) => isStepOf(index, s));
    }
    case 'poll': {
      const { a, b, size, reset } = x;
      if (a === undefined && b === undefined && size === undefined && reset === undefined) return false;
      return optional(a, isCount) && optional(b, isCount) && optional(size, isSize)
        && optional(reset, (r) => typeof r === 'boolean');
    }
    case 'calc':
      return isSales(x.sales);
    case 'season':
      return isSeason(x.season);
    case 'black':
      return typeof x.on === 'boolean';
    case 'hotspot':
      return x.id === null || isHotspot(x.id);
    default:
      return false;
  }
}

/** Garde de chaque message reçu : ns, v, id, kind, from, puis le contenu (state, command, action). */
export function isSyncMessage(x: unknown): x is SyncMessage {
  if (!isDict(x) || x.ns !== NS || x.v !== VERSION) return false;
  if (typeof x.id !== 'string' || x.id.length === 0 || x.id.length > ID_MAX_LENGTH) return false;
  switch (x.kind) {
    case 'state':
      return x.from === 'main' && isDeckState(x.state);
    case 'cmd':
      return x.from === 'presenter' && isCommand(x.command);
    case 'hello':
      return x.from === 'presenter';
    case 'ui':
      return x.from === 'main' && x.action === 'toggle-questions';
    default:
      return false;
  }
}

/** true si la page est la fenêtre présentateur (?presenter dans l'adresse). */
export function isPresenterWindow(search: string = location.search): boolean {
  return new URLSearchParams(search).has('presenter');
}

// ── Outils de transport ────────────────────────────────────────────────

const ORIGIN_TAG = Math.random().toString(36).slice(2, 10);
let sequence = 0;
function newId(): string {
  sequence += 1;
  return `${ORIGIN_TAG}.${Date.now().toString(36)}.${sequence.toString(36)}`;
}

function clampInt(x: unknown, min: number, max: number, fallback: number): number {
  const n = typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : fallback;
  return Math.min(max, Math.max(min, n));
}

/** Ramène un état dans les bornes du contrat, pour que l'autre fenêtre ne le rejette jamais. */
function sanitizeState(s: DeckState): DeckState {
  const index = clampInt(s.index, 0, DECK.length - 1, 0);
  return {
    index,
    step: clampInt(s.step, 0, DECK[index].steps, 0),
    poll: {
      a: clampInt(s.poll?.a, 0, POLL_MAX, 0),
      b: clampInt(s.poll?.b, 0, POLL_MAX, 0),
      size: clampInt(s.poll?.size, POLL_SIZE_MIN, POLL_MAX, 30),
    },
    calc: { sales: clampInt(s.calc?.sales, CALC_MIN, CALC_MAX, CALC_START) },
    season: isSeason(s.season) ? s.season : 'ete',
    black: s.black === true,
    hotspot: isHotspot(s.hotspot) ? s.hotspot : null,
  };
}

function openChannel(): BroadcastChannel | null {
  if (!/^https?:$/.test(location.protocol)) return null;
  if (new URLSearchParams(location.search).has('nobc')) return null;
  if (typeof BroadcastChannel !== 'function') return null;
  try {
    return new BroadcastChannel(CHANNEL_NAME);
  } catch {
    return null;
  }
}

function channelPost(channel: BroadcastChannel | null, msg: SyncMessage): void {
  if (!channel) return;
  try {
    channel.postMessage(msg);
  } catch {
    // Canal déjà fermé : postMessage suffit.
  }
}

function isClosed(win: Window): boolean {
  try {
    return win.closed;
  } catch {
    return true;
  }
}

function postTo(win: Window | null, msg: SyncMessage): void {
  if (!win || win === window || isClosed(win)) return;
  try {
    win.postMessage(msg, '*');
  } catch {
    // Fenêtre fermée entre-temps : rien à faire.
  }
}

function focusWindow(win: Window): void {
  try {
    win.focus();
  } catch {
    // Le navigateur peut refuser de donner le focus : sans conséquence.
  }
}

type Receiver = (msg: SyncMessage, source: Window | null, duplicate: boolean) => void;

/** Écoute window (postMessage) et le canal ; vérifie la forme et repère les doublons. */
function listen(receiver: Receiver, channel: BroadcastChannel | null): () => void {
  const seen = new Set<string>();
  const order: string[] = [];
  const receive = (data: unknown, source: Window | null): void => {
    if (!isSyncMessage(data)) return;
    const duplicate = seen.has(data.id);
    if (!duplicate) {
      seen.add(data.id);
      order.push(data.id);
      if (order.length > SEEN_MAX) seen.delete(order.shift() as string);
    }
    receiver(data, source, duplicate);
  };
  const onWindow = (e: MessageEvent): void => {
    // Pour l'événement « message » de window, la source est une fenêtre (WindowProxy) ou null.
    const source = e.source as Window | null;
    receive(e.data, source && source !== window ? source : null);
  };
  const onChannel = (e: MessageEvent): void => receive(e.data, null);
  window.addEventListener('message', onWindow);
  channel?.addEventListener('message', onChannel);
  return () => {
    window.removeEventListener('message', onWindow);
    channel?.removeEventListener('message', onChannel);
  };
}

/** Adresse actuelle sans hash ni query, plus ?presenter (et &questions). */
function presenterUrl(questions: boolean): string {
  const base = location.href.split('#')[0].split('?')[0];
  const params = ['presenter'];
  if (questions) params.push('questions');
  // Paramètre de test : la fenêtre ouverte reste elle aussi sans BroadcastChannel.
  if (new URLSearchParams(location.search).has('nobc')) params.push('nobc');
  return `${base}?${params.join('&')}`;
}

// ── Côté fenêtre principale ────────────────────────────────────────────

export function createMainLink(opts: MainLinkOptions): MainLink {
  const channel = openChannel();
  const presenters = new Set<Window>();
  let latest: Window | null = null;
  let lastContact = Number.NEGATIVE_INFINITY;

  const remember = (win: Window): void => {
    presenters.add(win);
    latest = win;
  };
  const liveWindows = (): Window[] => {
    for (const win of presenters) if (isClosed(win)) presenters.delete(win);
    if (latest && isClosed(latest)) latest = null;
    return [...presenters];
  };
  const send = (msg: SyncMessage): void => {
    for (const win of liveWindows()) postTo(win, msg);
    channelPost(channel, msg);
  };
  const isConnected = (): boolean => Date.now() - lastContact < ALIVE_MS;

  const publish = (state: DeckState): void => {
    send({ ns: NS, v: VERSION, id: newId(), kind: 'state', from: 'main', state: sanitizeState(state) });
  };

  const open = (questions: boolean): void => {
    let win: Window | null = null;
    try {
      win = window.open(presenterUrl(questions), WINDOW_NAME, WINDOW_FEATURES);
    } catch {
      win = null;
    }
    if (win) remember(win);
  };

  const stop = listen((msg, source, duplicate) => {
    if (msg.from !== 'presenter') return;
    // La source est notée même pour un doublon : la copie BroadcastChannel arrive parfois la première.
    if (source) remember(source);
    lastContact = Date.now();
    if (duplicate) return;
    if (msg.kind === 'hello') publish(opts.getState());
    else opts.onCommand(msg.command);
  }, channel);

  return {
    openPresenter(o?: { questions?: boolean }): void {
      liveWindows();
      if (latest) focusWindow(latest);
      else open(o?.questions === true);
    },
    publish,
    toggleQuestions(): void {
      if (liveWindows().length > 0 || isConnected()) {
        send({ ns: NS, v: VERSION, id: newId(), kind: 'ui', from: 'main', action: 'toggle-questions' });
        if (latest) focusWindow(latest);
      } else {
        open(true);
      }
    },
    get connected(): boolean {
      return isConnected();
    },
    dispose(): void {
      stop();
      channel?.close();
      presenters.clear();
      latest = null;
    },
  };
}

// ── Côté fenêtre présentateur ──────────────────────────────────────────

export function createPresenterLink(opts: PresenterLinkOptions): PresenterLink {
  const channel = openChannel();
  let mainWindow: Window | null = null;
  let lastState = Number.NEGATIVE_INFINITY;
  let connected = false;

  const targets = (): Window[] => {
    const list: Window[] = [];
    const opener = window.opener as Window | null;
    if (opener) list.push(opener);
    if (mainWindow && mainWindow !== opener) list.push(mainWindow);
    return list;
  };
  const send = (msg: SyncMessage): void => {
    for (const win of targets()) postTo(win, msg);
    channelPost(channel, msg);
  };
  const hello = (): void => send({ ns: NS, v: VERSION, id: newId(), kind: 'hello', from: 'presenter' });
  const setConnected = (on: boolean): void => {
    if (on === connected) return;
    connected = on;
    opts.onConnection(on);
  };

  const stop = listen((msg, source, duplicate) => {
    if (msg.from !== 'main') return;
    if (source) mainWindow = source;
    if (duplicate) return;
    if (msg.kind === 'state') {
      lastState = Date.now();
      setConnected(true);
      opts.onState(msg.state);
    } else {
      opts.onToggleQuestions();
    }
  }, channel);

  opts.onConnection(false);
  hello();
  const helloTimer = window.setInterval(hello, HELLO_EVERY_MS);
  const checkTimer = window.setInterval(() => setConnected(Date.now() - lastState < ALIVE_MS), CHECK_EVERY_MS);
  // Retour sur la fenêtre : on se signale tout de suite, sans attendre le prochain « hello ».
  window.addEventListener('focus', hello);

  return {
    send(command: Command): void {
      if (!isCommand(command)) return;
      send({ ns: NS, v: VERSION, id: newId(), kind: 'cmd', from: 'presenter', command });
    },
    dispose(): void {
      stop();
      window.clearInterval(helloTimer);
      window.clearInterval(checkTimer);
      window.removeEventListener('focus', hello);
      channel?.close();
    },
  };
}
