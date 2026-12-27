// Contrôles contextuels : sondage (diapo 1), points de la boîte (7), saison (10), calculateur (14).
// Ils reflètent l'état reçu de l'écran principal. Une valeur que l'on vient de changer ici reste
// affichée HOLD_MS, pour qu'un état plus ancien encore en route ne la fasse pas revenir en arrière.
import { DECK } from '../content/deck';
import { CALC_MARKS, CALC_MAX, CALC_MIN, computeCalc, fmtDT, nbsp } from '../content/numbers';
import type { HotspotId, Season } from '../three/api';
import { clamp, h, setAttr, setText } from './dom';
import type { Command, DeckState } from './protocol';

export type ContextKind = 'poll' | 'hotspots' | 'season' | 'calc';

const CONTEXT_BY_ID: Record<string, ContextKind> = { '1': 'poll', '7': 'hotspots', '10': 'season', '14': 'calc' };

export function contextFor(index: number): ContextKind | null {
  return CONTEXT_BY_ID[DECK[index]?.id ?? ''] ?? null;
}

const HOLD_MS = 700;
/** Taille de classe maximale saisie ici (l'écran principal borne aussi). */
const CLASS_MAX = 500;

type Poll = DeckState['poll'];
type PollKey = 'a' | 'b';

const POLL_ROWS: ReadonlyArray<{ key: PollKey; letter: string; label: string }> = [
  { key: 'a', letter: 'A', label: 'À la plage, téléphone à 2 %' },
  { key: 'b', letter: 'B', label: 'Au jardin public, ni prise ni WiFi' },
];

const HOTSPOT_BUTTONS: ReadonlyArray<{ id: HotspotId | null; label: string }> = [
  { id: 'panneaux', label: 'Panneaux' },
  { id: 'antenne', label: 'Antenne' },
  { id: 'casiers', label: 'Casiers' },
  { id: 'ecran', label: 'Écran' },
  { id: 'frigo', label: 'Frigo' },
  { id: null, label: 'Vue d\'ensemble' },
];

const SEASON_BUTTONS: ReadonlyArray<{ id: Season; label: string }> = [
  { id: 'ete', label: 'Été' },
  { id: 'hiver', label: 'Hiver' },
];

export interface Controls {
  readonly el: HTMLElement;
  update(state: DeckState): void;
  /** Touches 1 et 2 (Maj pour retirer). */
  pollAdd(key: PollKey, delta: number): void;
  /** Touche 0. */
  pollReset(): void;
}

interface Held<T> {
  value: T;
  until: number;
}

export function createControls(initial: DeckState, send: (command: Command) => void): Controls {
  let state = initial;

  // ── Sondage ──────────────────────────────────────────────────────────
  let pollHeld: Held<Poll> | null = null;
  let pollTimer = 0;
  const pollNow = (): Poll => (pollHeld && Date.now() < pollHeld.until ? pollHeld.value : state.poll);
  const holdPoll = (value: Poll): void => {
    pollHeld = { value, until: Date.now() + HOLD_MS };
    window.clearTimeout(pollTimer);
    pollTimer = window.setTimeout(renderPoll, HOLD_MS + 30);
    renderPoll();
  };
  const setPoll = (patch: Partial<Poll>): void => {
    holdPoll({ ...pollNow(), ...patch });
    send({ cmd: 'poll', ...patch });
  };

  const numberInput = (name: string, label: string, max: number): HTMLInputElement =>
    h('input', {
      type: 'number', name, class: 'pr-number', min: 0, max, step: 1, inputmode: 'numeric',
      autocomplete: 'off', 'aria-label': label,
    });

  /** Validation à Entrée ou à la sortie du champ ; Échap annule la saisie. */
  const bindNumber = (input: HTMLInputElement, min: number, max: () => number, current: () => number,
    apply: (v: number) => void): void => {
    input.addEventListener('change', () => {
      const v = Number.parseInt(input.value, 10);
      const next = Number.isFinite(v) ? clamp(v, min, max()) : current();
      input.value = String(next);
      if (next !== current()) apply(next);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        input.blur();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        input.value = String(current());
        input.blur();
      }
    });
  };

  const pollRows = POLL_ROWS.map(({ key, letter, label }) => {
    const input = numberInput(`poll-${key}`, `Mains levées pour ${letter}`, CLASS_MAX);
    const minus = h('button', {
      type: 'button', class: 'pr-btn pr-btn-round', 'data-pr-poll': `${key}-`, 'aria-label': `Une main de moins pour ${letter}`,
    }, '−');
    const plus = h('button', {
      type: 'button', class: 'pr-btn pr-btn-round', 'data-pr-poll': `${key}+`, 'aria-label': `Une main de plus pour ${letter}`,
    }, '+');
    const share = h('span', { class: 'pr-poll-share' });
    const fill = h('span', { class: 'pr-poll-fill' });
    minus.addEventListener('click', () => api.pollAdd(key, -1));
    plus.addEventListener('click', () => api.pollAdd(key, 1));
    bindNumber(input, 0, () => pollNow().size, () => pollNow()[key], (v) => setPoll(key === 'a' ? { a: v } : { b: v }));
    const row = h('div', { class: 'pr-poll-row', 'data-pr-key': key },
      h('span', { class: 'pr-poll-letter', 'aria-hidden': 'true' }, letter),
      h('span', { class: 'pr-poll-text' },
        h('span', { class: 'pr-poll-label' }, label),
        h('span', { class: 'pr-poll-bar', 'aria-hidden': 'true' }, fill)),
      h('span', { class: 'pr-stepper' }, minus, input, plus),
      share);
    return { key, input, share, fill, row };
  });

  const sizeInput = numberInput('poll-size', 'Nombre de personnes dans la classe', CLASS_MAX);
  sizeInput.min = '1';
  bindNumber(sizeInput, 1, () => CLASS_MAX, () => pollNow().size, (v) => setPoll({ size: v }));
  const resetBtn = h('button', { type: 'button', class: 'pr-btn pr-btn-quiet', 'data-pr-poll': 'reset' },
    'Remise à zéro', h('kbd', {}, '0'));
  resetBtn.addEventListener('click', () => api.pollReset());

  const pollBody = h('div', { class: 'pr-poll' }, ...pollRows.map((r) => r.row));
  const pollAside = h('div', { class: 'pr-poll-foot' },
    h('label', { class: 'pr-poll-size' }, h('span', {}, 'Classe'), sizeInput, h('span', {}, 'personnes')),
    resetBtn);

  function renderPoll(): void {
    const p = pollNow();
    for (const r of pollRows) {
      const v = p[r.key];
      if (document.activeElement !== r.input) r.input.value = String(v);
      setText(r.share, `${v} sur ${p.size}`);
      r.fill.style.width = `${Math.min(100, (v / Math.max(1, p.size)) * 100)}%`;
    }
    if (document.activeElement !== sizeInput) sizeInput.value = String(p.size);
  }

  // ── Points de la boîte (diapo 7) ─────────────────────────────────────
  const hotspotBtns = HOTSPOT_BUTTONS.map(({ id, label }) => {
    const b = h('button', {
      type: 'button', class: 'pr-btn', 'data-pr-hotspot': id ?? 'vue', 'aria-pressed': 'false',
    }, label);
    b.addEventListener('click', () => send({ cmd: 'hotspot', id }));
    return { id, b };
  });

  // ── Saison (diapo 10) ────────────────────────────────────────────────
  const seasonBtns = SEASON_BUTTONS.map(({ id, label }) => {
    const b = h('button', { type: 'button', class: 'pr-btn', 'data-pr-season': id, 'aria-pressed': 'false' }, label);
    b.addEventListener('click', () => send({ cmd: 'season', season: id }));
    return { id, b };
  });

  // ── Calculateur (diapo 14) ───────────────────────────────────────────
  const range = h('input', {
    type: 'range', name: 'calc-sales', class: 'pr-range', min: CALC_MIN, max: CALC_MAX, step: 1,
    'aria-label': 'Ventes par jour',
  });
  const salesOut = h('output', { class: 'pr-calc-sales' });
  const monthlyOut = h('strong', { class: 'pr-calc-num' });
  const paybackOut = h('strong', { class: 'pr-calc-num' });
  let calcHeld: Held<number> | null = null;
  let calcTimer = 0;
  let dragging = false;
  const calcNow = (): number => {
    if (dragging) return range.valueAsNumber;
    return calcHeld && Date.now() < calcHeld.until ? calcHeld.value : state.calc.sales;
  };
  const setCalc = (v: number): void => {
    const sales = clamp(Math.round(v), CALC_MIN, CALC_MAX);
    calcHeld = { value: sales, until: Date.now() + HOLD_MS };
    window.clearTimeout(calcTimer);
    calcTimer = window.setTimeout(renderCalc, HOLD_MS + 30);
    renderCalc();
    send({ cmd: 'calc', sales });
  };
  range.addEventListener('input', () => setCalc(range.valueAsNumber));
  range.addEventListener('pointerdown', () => {
    dragging = true;
  });
  const endDrag = (): void => {
    if (!dragging) return;
    dragging = false;
    // Le curseur rend le focus : → et Page suivante reviennent à la navigation.
    range.blur();
    renderCalc();
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  const markBtns = CALC_MARKS.map(({ sales, label }) => {
    const b = h('button', { type: 'button', class: 'pr-btn pr-chip', 'data-pr-calc': sales, 'aria-pressed': 'false' },
      h('b', {}, String(sales)), label);
    b.addEventListener('click', () => setCalc(sales));
    return { sales, b };
  });

  const calcBody = h('div', { class: 'pr-calc' },
    h('div', { class: 'pr-calc-row' },
      h('span', { class: 'pr-calc-label' }, 'Ventes par jour'), range, salesOut),
    h('div', { class: 'pr-calc-marks' }, ...markBtns.map((m) => m.b)));
  const calcAside = h('p', { class: 'pr-calc-result', 'aria-live': 'polite' },
    h('span', {}, 'Résultat mensuel', monthlyOut),
    h('span', {}, 'Remboursement', paybackOut));

  function renderCalc(): void {
    const v = calcNow();
    if (!dragging && range.valueAsNumber !== v) range.value = String(v);
    setText(salesOut, String(v));
    const r = computeCalc(v);
    setText(monthlyOut, fmtDT(r.monthlyRounded));
    setText(paybackOut, nbsp(r.paybackText));
    for (const m of markBtns) setAttr(m.b, 'aria-pressed', String(m.sales === v));
  }

  // ── Assemblage ───────────────────────────────────────────────────────
  /** Titre et, à droite, ce qui tient sur la même ligne (taille de la classe, résultat du calcul). */
  const group = (kind: ContextKind, title: string, body: HTMLElement, aside?: HTMLElement): HTMLElement =>
    h('div', { class: 'pr-ctx-group', 'data-pr-ctx': kind },
      h('div', { class: 'pr-ctx-head' }, h('h3', { class: 'pr-ctx-title' }, title), aside ?? null),
      body);

  const groups: Record<ContextKind, HTMLElement> = {
    poll: group('poll', 'Sondage', pollBody, pollAside),
    hotspots: group('hotspots', 'Points de la boîte', h('div', { class: 'pr-seg' }, ...hotspotBtns.map((x) => x.b))),
    season: group('season', 'Saison', h('div', { class: 'pr-seg' }, ...seasonBtns.map((x) => x.b))),
    calc: group('calc', 'Calculateur', calcBody, calcAside),
  };
  const el = h('section', { class: 'pr-ctx', 'aria-label': 'Contrôles de la diapo' }, ...Object.values(groups));

  const api: Controls = {
    el,
    update(next: DeckState): void {
      state = next;
      const kind = contextFor(next.index);
      el.hidden = kind === null;
      for (const [k, g] of Object.entries(groups)) g.hidden = k !== kind;
      if (pollHeld) {
        const p = pollHeld.value;
        if (p.a === next.poll.a && p.b === next.poll.b && p.size === next.poll.size) pollHeld = null;
      }
      if (calcHeld && calcHeld.value === next.calc.sales) calcHeld = null;
      renderPoll();
      renderCalc();
      for (const s of seasonBtns) setAttr(s.b, 'aria-pressed', String(s.id === next.season));
      for (const x of hotspotBtns) setAttr(x.b, 'aria-pressed', String(x.id === next.hotspot));
    },
    pollAdd(key: PollKey, delta: number): void {
      const p = pollNow();
      const v = clamp(p[key] + delta, 0, p.size);
      if (v !== p[key]) setPoll(key === 'a' ? { a: v } : { b: v });
    },
    pollReset(): void {
      holdPoll({ ...pollNow(), a: 0, b: 0 });
      send({ cmd: 'poll', reset: true });
    },
  };
  api.update(initial);
  return api;
}
