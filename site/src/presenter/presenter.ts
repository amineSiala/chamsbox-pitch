// ═══════════════════════════════════════════════════════════════════════
//  Fenêtre présentateur : le même fichier que la présentation, ouvert avec ?presenter.
//  Diapo actuelle et suivante, notes orales, chronomètres, contrôles de la diapo, écran noir,
//  panneau « Questions des requins ». L'écran principal reste la seule source de vérité :
//  ici, on affiche l'état reçu et on envoie des commandes (link.ts, protocol.ts).
// ═══════════════════════════════════════════════════════════════════════
import '../styles/tokens.css';
import '../styles/presenter.css';
import { DECK, MAIN_COUNT, PARTS, TOTAL_SECONDS, notesFor, slideNumberLabel, speakerName } from '../content/deck';
import { CALC_START, nbsp } from '../content/numbers';
import { loadFonts } from '../fonts';
import { createClock, fmtClock } from './clock';
import { contextFor, createControls } from './controls';
import { h, setAttr, setText } from './dom';
import { keyIntent, type KeyIntent } from './keys';
import { createPresenterLink } from './link';
import type { Command, DeckState, PresenterLink } from './protocol';
import { createQuestions } from './questions';
import { createThumb, type ThumbState } from './thumbs';

const INITIAL_STATE: DeckState = {
  index: 0,
  step: 0,
  poll: { a: 0, b: 0, size: 30 },
  calc: { sales: CALC_START },
  season: 'ete',
  black: false,
  hotspot: null,
};

/** Retard toléré sur une diapo (s) : ambre jusque-là, rouge au-delà. */
const LATE_GRACE_S = 15;
const TICK_MS = 250;

const LOGO_SVG =
  '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">'
  + '<rect x="14" y="26" width="36" height="32" rx="5" fill="#0E5A45"/>'
  + '<rect x="8" y="18" width="48" height="6" rx="3" fill="#15221C"/>'
  + '<circle cx="32" cy="9" r="6" fill="#F0A10A"/></svg>';

interface NextView {
  index: number;
  step: number;
  kind: 'step' | 'slide';
}

/** Ce que montre le prochain clic : l'étape suivante de la même diapo, sinon la diapo suivante. */
function nextOf(s: DeckState): NextView | null {
  const d = DECK[s.index];
  if (s.step < d.steps) return { index: s.index, step: s.step + 1, kind: 'step' };
  if (s.index + 1 < DECK.length) return { index: s.index + 1, step: 0, kind: 'slide' };
  return null;
}

/** « Annexe A : coût d'une boîte » → « Coût d'une boîte » (le numéro est affiché à côté). */
function shortName(index: number): string {
  const d = DECK[index];
  if (!d) return '';
  if (d.part !== 'annexes') return d.name;
  const rest = d.name.replace(/^Annexe\s+[A-Z]\s*:\s*/, '');
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** Notes orales : les indications entre parenthèses, « (Compter.) », sont atténuées. */
function paintNotes(el: HTMLElement, text: string): void {
  const parts: Node[] = [];
  let at = 0;
  for (const m of text.matchAll(/\([^()]*\)/g)) {
    const start = m.index ?? 0;
    if (start > at) parts.push(document.createTextNode(text.slice(at, start)));
    parts.push(h('span', { class: 'pr-dir' }, m[0]));
    at = start + m[0].length;
  }
  if (at < text.length) parts.push(document.createTextNode(text.slice(at)));
  el.replaceChildren(...parts);
}

function buildGoto(): HTMLSelectElement {
  const select = h('select', { name: 'goto', class: 'pr-goto', 'aria-label': 'Aller à une diapo' },
    h('option', { value: '' }, 'Aller à…'));
  const pitch = h('optgroup', { label: 'Pitch' });
  const annexes = h('optgroup', { label: 'Annexes' });
  DECK.forEach((d, i) => {
    const isAnnex = d.part === 'annexes';
    const label = isAnnex ? `${slideNumberLabel(i)} · ${shortName(i)}` : `${d.id}. ${d.name}`;
    (isAnnex ? annexes : pitch).append(h('option', { value: i }, label));
  });
  select.append(pitch, annexes);
  return select;
}

export function bootPresenter(root: HTMLElement): void {
  void loadFonts();
  document.documentElement.classList.add('pr-mode');
  document.title = 'ChamsBox, fenêtre présentateur';

  let state: DeckState = INITIAL_STATE;
  let hasState = false;
  let connected = false;
  let everConnected = false;
  let link: PresenterLink | null = null;
  const clock = createClock();
  const send = (command: Command): void => link?.send(command);

  // ── Barre du haut ────────────────────────────────────────────────────
  const logo = h('span', { class: 'pr-logo' });
  logo.innerHTML = LOGO_SVG;
  const connText = h('span', { class: 'pr-conn-text' }, 'En attente de l\'écran principal');
  const conn = h('p', { class: 'pr-conn', role: 'status', 'data-connected': 'false' },
    h('span', { class: 'pr-conn-dot', 'aria-hidden': 'true' }), connText);
  const blackLabel = h('span', {}, 'Écran noir');
  const blackBtn = h('button', {
    type: 'button', class: 'pr-btn pr-btn-black', 'data-pr-action': 'black', 'aria-pressed': 'false',
  }, blackLabel, h('kbd', {}, 'N'));
  const qaBtn = h('button', {
    type: 'button', class: 'pr-btn pr-btn-qa', 'data-pr-action': 'questions', 'aria-expanded': 'false',
    'aria-controls': 'pr-questions',
  }, 'Questions des requins', h('kbd', {}, 'Q'));
  const top = h('header', { class: 'pr-top' },
    h('div', { class: 'pr-brand' }, logo, h('span', { class: 'pr-brand-name' }, 'ChamsBox'),
      h('span', { class: 'pr-brand-sub' }, 'Fenêtre présentateur')),
    conn, blackBtn, qaBtn);

  // ── Bandeau quand la liaison manque ──────────────────────────────────
  const bannerTitle = h('strong', {});
  const bannerText = h('span', {});
  const banner = h('div', { class: 'pr-banner', role: 'note' }, bannerTitle, bannerText);

  // ── Colonne des diapos ───────────────────────────────────────────────
  const curNum = h('span', { class: 'pr-num' });
  const curStepsText = h('span', {});
  const curPips = h('span', { class: 'pr-pips', 'aria-hidden': 'true' });
  const curSteps = h('span', { class: 'pr-steps' }, curStepsText, curPips);
  const curThumb = createThumb('pr-thumb-current');
  const curName = h('p', { class: 'pr-name' });
  const nextThumb = createThumb('pr-thumb-next');
  const nextTitle = h('p', { class: 'pr-next-title' });
  const nextLabel = h('p', { class: 'pr-next-label' });
  const nextSpeaker = h('p', { class: 'pr-next-speaker' });
  const slidesCol = h('section', { class: 'pr-slides', 'aria-label': 'Diapos' },
    h('div', { class: 'pr-meta' }, h('span', { class: 'pr-eyebrow' }, 'À l\'écran'), curNum, curSteps),
    curThumb.el,
    curName,
    h('div', { class: 'pr-next' },
      nextThumb.el,
      h('div', { class: 'pr-next-info' },
        h('span', { class: 'pr-eyebrow' }, 'Au prochain clic'), nextTitle, nextLabel, nextSpeaker)));

  // ── Colonne des notes ────────────────────────────────────────────────
  const speaker = h('span', { class: 'pr-speaker' });
  const part = h('span', { class: 'pr-part' });
  const notes = h('div', { class: 'pr-notes' });
  const cue = h('p', { class: 'pr-cue' });
  const controls = createControls(state, send);
  const talkCol = h('section', { class: 'pr-talk', 'aria-label': 'Notes orales' },
    h('div', { class: 'pr-who' }, h('span', { class: 'pr-eyebrow' }, 'Parle'), speaker, part),
    notes, cue, controls.el);

  // ── Questions des requins (par-dessus les deux colonnes) ─────────────
  const questions = createQuestions((open) => {
    qaBtn.setAttribute('aria-expanded', String(open));
    app.classList.toggle('is-questions', open);
  });
  const main = h('main', { class: 'pr-main' }, slidesCol, talkCol, questions.el);

  // ── Barre du bas : chronomètres et navigation ────────────────────────
  const totalTime = h('span', { class: 'pr-total-time' }, fmtClock(TOTAL_SECONDS));
  const totalState = h('span', { class: 'pr-total-state' });
  const timerBtn = h('button', { type: 'button', class: 'pr-btn pr-btn-timer', 'data-pr-action': 'timer-toggle' }, 'Démarrer');
  const resetBtn = h('button', { type: 'button', class: 'pr-btn pr-btn-quiet', 'data-pr-action': 'timer-reset' }, 'Remise à zéro');
  const totalBox = h('div', {
    class: 'pr-total', role: 'timer', 'aria-label': 'Chronomètre total', 'data-state': 'idle', 'data-over': 'false',
  },
  h('div', { class: 'pr-total-read' }, h('span', { class: 'pr-eyebrow' }, 'Chrono total'), totalTime, totalState),
  h('div', { class: 'pr-total-btns' }, timerBtn, resetBtn));

  const slideTime = h('span', { class: 'pr-slidetime-time' });
  const slidePlan = h('span', { class: 'pr-slidetime-plan' });
  const slideDetail = h('span', { class: 'pr-slidetime-detail' });
  const barFill = h('span', { class: 'pr-bar-fill' });
  const barTick = h('span', { class: 'pr-bar-tick' });
  const bar = h('span', { class: 'pr-bar', 'aria-hidden': 'true' }, barFill, barTick);
  const slideBox = h('div', { class: 'pr-slidetime', 'data-status': 'neutral' },
    h('div', { class: 'pr-slidetime-row' },
      h('span', { class: 'pr-eyebrow' }, 'Sur cette diapo'), slideTime, slidePlan, slideDetail),
    bar);

  const gotoSelect = buildGoto();
  const prevBtn = h('button', { type: 'button', class: 'pr-btn pr-btn-nav', 'data-pr-action': 'prev' }, 'Précédent');
  const nextBtn = h('button', { type: 'button', class: 'pr-btn pr-btn-nav pr-btn-primary', 'data-pr-action': 'next' }, 'Suivant');
  const bottom = h('footer', { class: 'pr-bottom' },
    totalBox, slideBox, h('div', { class: 'pr-navzone' }, gotoSelect, prevBtn, nextBtn));

  const app = h('div', { class: 'pr-app' }, top, banner, main, bottom);
  root.replaceChildren(app);

  // ── Actions ──────────────────────────────────────────────────────────
  const navigate = (command: Command): void => {
    send(command);
    // Le chrono total démarre à la première commande de navigation.
    if (connected && !clock.started) clock.start();
    tick();
  };

  app.addEventListener('mousedown', (e) => {
    const button = (e.target as Element | null)?.closest('button');
    if (!button) return;
    // Un clic ne donne pas le focus au bouton : Espace et les flèches continuent de piloter les diapos.
    e.preventDefault();
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && active.type === 'number') active.blur();
  });

  app.addEventListener('click', (e) => {
    const button = (e.target as Element | null)?.closest<HTMLButtonElement>('button[data-pr-action]');
    if (!button) return;
    switch (button.dataset.prAction) {
      case 'next':
        navigate({ cmd: 'next' });
        break;
      case 'prev':
        navigate({ cmd: 'prev' });
        break;
      case 'black':
        send({ cmd: 'black', on: !state.black });
        break;
      case 'questions':
        questions.toggle();
        break;
      case 'close-questions':
        questions.close();
        break;
      case 'timer-toggle':
        if (clock.running) clock.pause();
        else clock.start();
        tick();
        break;
      case 'timer-reset':
        clock.reset();
        tick();
        break;
    }
  });

  gotoSelect.addEventListener('change', () => {
    const index = Number.parseInt(gotoSelect.value, 10);
    gotoSelect.value = '';
    gotoSelect.blur();
    if (Number.isInteger(index)) navigate({ cmd: 'goto', index, step: 0 });
  });

  function runIntent(intent: KeyIntent): boolean {
    const ctx = contextFor(state.index);
    switch (intent) {
      case 'next':
        navigate({ cmd: 'next' });
        return true;
      case 'prev':
        navigate({ cmd: 'prev' });
        return true;
      case 'first':
        navigate({ cmd: 'goto', index: 0, step: 0 });
        return true;
      case 'last':
        navigate({ cmd: 'goto', index: MAIN_COUNT - 1, step: 0 });
        return true;
      case 'questions':
        questions.toggle();
        return true;
      case 'black':
        send({ cmd: 'black', on: !state.black });
        return true;
      case 'season':
        if (ctx !== 'season') return false;
        send({ cmd: 'season', season: state.season === 'ete' ? 'hiver' : 'ete' });
        return true;
      case 'escape': {
        if (questions.isOpen) {
          questions.close();
          return true;
        }
        if (ctx === 'hotspots' && state.hotspot !== null) {
          send({ cmd: 'hotspot', id: null });
          return true;
        }
        const active = document.activeElement;
        if (active instanceof HTMLElement && active !== document.body) {
          active.blur();
          return true;
        }
        return false;
      }
      case 'poll-a-add':
      case 'poll-a-remove':
      case 'poll-b-add':
      case 'poll-b-remove':
        if (ctx !== 'poll') return false;
        controls.pollAdd(intent.startsWith('poll-a') ? 'a' : 'b', intent.endsWith('add') ? 1 : -1);
        return true;
      case 'poll-reset':
        if (ctx !== 'poll') return false;
        controls.pollReset();
        return true;
    }
  }

  window.addEventListener('keydown', (e) => {
    const intent = keyIntent(e);
    if (intent && runIntent(intent)) e.preventDefault();
  });

  // ── Affichage ────────────────────────────────────────────────────────
  let notesIndex = -1;
  let thumbsKey = '';
  let thumbsFrame = 0;

  /** Miniatures reconstruites à chaque changement d'état (une fois par image au plus). */
  function scheduleThumbs(): void {
    if (thumbsFrame) return;
    thumbsFrame = requestAnimationFrame(() => {
      thumbsFrame = 0;
      const shared: ThumbState = { poll: state.poll, calc: state.calc, season: state.season, hotspot: state.hotspot };
      const key = JSON.stringify([state.index, state.step, shared]);
      if (key === thumbsKey) return;
      thumbsKey = key;
      curThumb.show(state.index, state.step, shared,
        `Diapo à l'écran : ${slideNumberLabel(state.index)}, ${shortName(state.index)}`);
      const nx = nextOf(state);
      if (nx) {
        nextThumb.show(nx.index, nx.step, shared,
          `Au prochain clic : ${slideNumberLabel(nx.index)}, ${shortName(nx.index)}`);
      } else {
        nextThumb.empty('Fin de la présentation');
      }
    });
  }

  function render(): void {
    const d = DECK[state.index];
    setText(curNum, slideNumberLabel(state.index));
    curSteps.hidden = d.steps === 0;
    if (d.steps > 0) {
      setText(curStepsText, `étape ${state.step} sur ${d.steps}`);
      if (curPips.childElementCount !== d.steps) {
        curPips.replaceChildren(...Array.from({ length: d.steps }, () => h('i', {})));
      }
      Array.from(curPips.children).forEach((pip, i) => pip.classList.toggle('is-on', i < state.step));
    }
    setText(curName, shortName(state.index));

    const nx = nextOf(state);
    if (!nx) {
      setText(nextTitle, 'Fin');
      setText(nextLabel, 'C\'est la dernière diapo.');
    } else if (nx.kind === 'step') {
      setText(nextTitle, `Étape ${nx.step} sur ${d.steps}`);
      setText(nextLabel, nbsp(d.stepLabels[nx.step - 1] ?? ''));
    } else {
      setText(nextTitle, slideNumberLabel(nx.index));
      setText(nextLabel, shortName(nx.index));
    }
    const nextSlide = nx && nx.kind === 'slide' ? DECK[nx.index] : null;
    const handoff = nextSlide && nextSlide.speaker !== d.speaker ? `Relais : ${speakerName(nextSlide.speaker)}` : '';
    setText(nextSpeaker, handoff);
    nextSpeaker.hidden = handoff === '';

    setText(speaker, speakerName(d.speaker));
    setText(part, PARTS[d.part].footer);
    if (notesIndex !== state.index) {
      notesIndex = state.index;
      paintNotes(notes, nbsp(notesFor(state.index)));
      notes.scrollTop = 0;
      const cueText = d.cue ? nbsp(d.cue) : '';
      setText(cue, cueText);
      cue.hidden = cueText === '';
    }

    setAttr(blackBtn, 'aria-pressed', String(state.black));
    setText(blackLabel, state.black ? 'Écran noir activé' : 'Écran noir');
    curThumb.el.classList.toggle('is-black', state.black);
    controls.update(state);
    scheduleThumbs();
    tick();
  }

  function tick(): void {
    const totalMs = TOTAL_SECONDS * 1000;
    const elapsed = clock.elapsedMs();
    const over = elapsed >= totalMs;
    setText(totalTime, over ? `+${fmtClock((elapsed - totalMs) / 1000)}` : fmtClock(Math.ceil((totalMs - elapsed) / 1000)));
    const mode = clock.running ? 'running' : clock.started ? 'paused' : 'idle';
    setAttr(totalBox, 'data-state', mode);
    setAttr(totalBox, 'data-over', String(over));
    setText(totalState, over ? 'Temps dépassé' : mode === 'running' ? 'En cours' : mode === 'paused' ? 'En pause' : 'Prêt');
    setText(timerBtn, mode === 'running' ? 'Pause' : mode === 'paused' ? 'Reprendre' : 'Démarrer');

    const d = DECK[state.index];
    const sec = Math.floor(clock.slideMs() / 1000);
    setText(slideTime, fmtClock(sec));
    if (d.duration <= 0) {
      setAttr(slideBox, 'data-status', 'neutral');
      setText(slidePlan, 'hors chrono');
      setText(slideDetail, '');
      bar.hidden = true;
      return;
    }
    const late = sec - d.duration;
    setAttr(slideBox, 'data-status', late <= 0 ? 'ok' : late <= LATE_GRACE_S ? 'late' : 'over');
    setText(slidePlan, `prévu ${fmtClock(d.duration)}`);
    setText(slideDetail, late > 0 ? `+${fmtClock(late)} de retard` : `reste ${fmtClock(-late)}`);
    bar.hidden = false;
    const span = d.duration + LATE_GRACE_S;
    barFill.style.width = `${Math.min(100, (sec / span) * 100)}%`;
    barTick.style.left = `${(d.duration / span) * 100}%`;
  }

  // ── Liaison avec l'écran principal ───────────────────────────────────
  function onState(next: DeckState): void {
    const moved = hasState && (next.index !== state.index || next.step !== state.step);
    hasState = true;
    state = next;
    // Navigation faite sur l'écran principal : elle démarre aussi le chrono.
    if (moved && !clock.started) clock.start();
    clock.enterSlide(next.index);
    render();
  }

  function onConnection(on: boolean): void {
    connected = on;
    if (on) everConnected = true;
    setAttr(conn, 'data-connected', String(on));
    setText(connText, on ? 'Connecté à l\'écran principal' : 'En attente de l\'écran principal');
    banner.hidden = on;
    setText(bannerTitle, everConnected ? 'Liaison interrompue.' : 'Pas encore de liaison.');
    setText(bannerText, everConnected
      ? 'Elle se rétablit toute seule dès que la présentation répond.'
      : 'Ouvrez la présentation, puis appuyez sur P : cette fenêtre s\'y relie toute seule.');
  }

  render();
  window.setInterval(tick, TICK_MS);
  if (new URLSearchParams(location.search).has('questions')) questions.open();
  link = createPresenterLink({ onState, onToggleQuestions: () => questions.toggle(), onConnection });

  // Crochet de test (contrôle qualité) : lecture seule.
  window.__chamsboxPresenter = {
    state: () => (hasState ? state : null),
    connected: () => connected,
    questionsOpen: () => questions.isOpen,
  };
}

declare global {
  interface Window {
    __chamsboxPresenter?: {
      /** Dernier état reçu de l'écran principal, ou null. */
      state(): DeckState | null;
      connected(): boolean;
      questionsOpen(): boolean;
    };
  }
}
