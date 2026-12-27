// Chronomètre du pitch et temps passé sur la diapo.
// Gardé dans sessionStorage : il survit au rechargement de la fenêtre présentateur.
const STORE_KEY = 'chamsbox-presenter-clock-v1';

interface Saved {
  running: boolean;
  /** Date.now() à la dernière mise en route. */
  startedAt: number;
  /** Temps cumulé avant la dernière mise en route (ms). */
  accumulated: number;
  /** Diapo dont on mesure le temps, et temps écoulé du pitch à son arrivée (ms). */
  slideIndex: number;
  slideStart: number;
}

export interface PitchClock {
  readonly running: boolean;
  /** true dès que le chrono a tourné (en cours ou en pause). */
  readonly started: boolean;
  elapsedMs(): number;
  slideMs(): number;
  start(): void;
  pause(): void;
  reset(): void;
  /** Change de diapo : le temps de diapo repart de zéro (rien ne change si c'est la même). */
  enterSlide(index: number): void;
}

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

function load(): Saved | null {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (typeof v !== 'object' || v === null) return null;
    const s = v as Record<string, unknown>;
    if (typeof s.running !== 'boolean' || !isNum(s.startedAt) || !isNum(s.accumulated)) return null;
    if (!isNum(s.slideIndex) || !isNum(s.slideStart)) return null;
    return {
      running: s.running,
      startedAt: s.startedAt,
      accumulated: Math.max(0, s.accumulated),
      slideIndex: s.slideIndex,
      slideStart: Math.max(0, s.slideStart),
    };
  } catch {
    return null;
  }
}

export function createClock(): PitchClock {
  let s: Saved = load() ?? { running: false, startedAt: 0, accumulated: 0, slideIndex: -1, slideStart: 0 };
  const elapsed = (): number => s.accumulated + (s.running ? Math.max(0, Date.now() - s.startedAt) : 0);
  const save = (): void => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(s));
    } catch {
      // Stockage indisponible : le chrono reste en mémoire.
    }
  };
  return {
    get running() {
      return s.running;
    },
    get started() {
      return s.running || s.accumulated > 0;
    },
    elapsedMs: elapsed,
    slideMs: () => Math.max(0, elapsed() - s.slideStart),
    start() {
      if (s.running) return;
      s = { ...s, running: true, startedAt: Date.now() };
      save();
    },
    pause() {
      if (!s.running) return;
      s = { ...s, accumulated: elapsed(), running: false };
      save();
    },
    reset() {
      s = { ...s, running: false, startedAt: 0, accumulated: 0, slideStart: 0 };
      save();
    },
    enterSlide(index: number) {
      if (index === s.slideIndex) return;
      s = { ...s, slideIndex: index, slideStart: elapsed() };
      save();
    },
  };
}

/** 83 → « 1:23 ». */
export function fmtClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
