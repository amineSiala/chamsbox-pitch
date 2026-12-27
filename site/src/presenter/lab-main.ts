// Banc de test hors build (presenter-lab.html). Sans paramètre : fausse fenêtre principale minimale,
// qui passe par createMainLink, affiche l'état et applique les commandes comme src/deck.ts.
// Avec ?presenter : la vraie fenêtre présentateur. Avec ?nobc : postMessage seul.
import '../styles/tokens.css';
import { DECK, MAIN_COUNT, slideNumberLabel } from '../content/deck';
import { CALC_START } from '../content/numbers';
import { loadFonts } from '../fonts';
import { clamp, h, setAttr, setText } from './dom';
import { createMainLink, isPresenterWindow, isSyncMessage } from './link';
import { bootPresenter } from './presenter';
import type { Command, DeckState } from './protocol';

// Mêmes feuilles que main.ts (si elles existent), pour des miniatures fidèles.
import.meta.glob(['../styles/base.css', '../styles/slides.css', '../styles/three.css'], { eager: true });

interface Lab {
  isSyncMessage: typeof isSyncMessage;
  getState?: () => DeckState;
  apply?: (command: Command) => void;
  connected?: () => boolean;
}

declare global {
  interface Window {
    __lab?: Lab;
  }
}

function bootFakeMain(root: HTMLElement): void {
  void loadFonts();
  document.title = 'Banc de test : fausse fenêtre principale';

  let state: DeckState = {
    index: 0,
    step: 0,
    poll: { a: 0, b: 0, size: 30 },
    calc: { sales: CALC_START },
    season: 'ete',
    black: false,
    hotspot: null,
  };

  const title = h('h1', { class: 'lab-title' });
  const conn = h('p', { class: 'lab-conn', 'data-on': 'false' });
  const view = h('pre', { class: 'lab-state' });
  const button = (label: string, run: () => void): HTMLButtonElement => {
    const b = h('button', { type: 'button', class: 'lab-btn' }, label);
    b.addEventListener('click', run);
    return b;
  };
  root.replaceChildren(h('div', { class: 'lab' },
    h('p', { class: 'lab-eyebrow' }, 'Banc de test : fausse fenêtre principale'),
    title,
    conn,
    h('div', { class: 'lab-actions' },
      button('Ouvrir le présentateur (P)', () => link.openPresenter()),
      button('Questions des requins (Q)', () => link.toggleQuestions()),
      button('Précédent (←)', () => apply({ cmd: 'prev' })),
      button('Suivant (→)', () => apply({ cmd: 'next' }))),
    view));

  const render = (): void => {
    const d = DECK[state.index];
    const steps = d.steps > 0 ? ` · étape ${state.step} sur ${d.steps}` : '';
    setText(title, `${slideNumberLabel(state.index)} · ${d.name}${steps}`);
    setText(view, JSON.stringify(state, null, 2));
  };
  const set = (next: DeckState): void => {
    state = next;
    render();
    link.publish(state);
  };

  // Mêmes règles que src/deck.ts (handleCommand, next, prev, setPoll…).
  function apply(c: Command): void {
    const s = state;
    const d = DECK[s.index];
    switch (c.cmd) {
      case 'next':
        if (s.black) set({ ...s, black: false });
        else if (s.step < d.steps) set({ ...s, step: s.step + 1 });
        else if (s.index < DECK.length - 1) set({ ...s, index: s.index + 1, step: 0, hotspot: null });
        break;
      case 'prev':
        if (s.black) set({ ...s, black: false });
        else if (s.step > 0) set({ ...s, step: s.step - 1 });
        else if (s.index > 0) set({ ...s, index: s.index - 1, step: DECK[s.index - 1].steps, hotspot: null });
        break;
      case 'goto':
        set({ ...s, index: c.index, step: c.step ?? 0, hotspot: null });
        break;
      case 'poll': {
        if (c.reset) {
          set({ ...s, poll: { ...s.poll, a: 0, b: 0 } });
          break;
        }
        const size = clamp(c.size ?? s.poll.size, 1, 500);
        set({ ...s, poll: { size, a: clamp(c.a ?? s.poll.a, 0, size), b: clamp(c.b ?? s.poll.b, 0, size) } });
        break;
      }
      case 'calc':
        set({ ...s, calc: { sales: c.sales } });
        break;
      case 'season':
        set({ ...s, season: c.season });
        break;
      case 'black':
        set({ ...s, black: c.on });
        break;
      case 'hotspot':
        set({ ...s, hotspot: d.id === '7' ? c.id : null });
        break;
    }
  }

  const link = createMainLink({ getState: () => state, onCommand: (c) => apply(c) });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case 'p':
      case 'P':
        link.openPresenter();
        break;
      case 'q':
      case 'Q':
        link.toggleQuestions();
        break;
      case 'ArrowRight':
      case 'PageDown':
      case ' ':
        apply({ cmd: 'next' });
        break;
      case 'ArrowLeft':
      case 'PageUp':
        apply({ cmd: 'prev' });
        break;
      case 'Home':
        apply({ cmd: 'goto', index: 0 });
        break;
      case 'End':
        apply({ cmd: 'goto', index: MAIN_COUNT - 1 });
        break;
      case 'n':
      case 'N':
        apply({ cmd: 'black', on: !state.black });
        break;
      default:
        return;
    }
    e.preventDefault();
  });

  window.setInterval(() => {
    const on = link.connected;
    setAttr(conn, 'data-on', String(on));
    setText(conn, on ? 'Fenêtre présentateur : connectée' : 'Fenêtre présentateur : non connectée');
  }, 500);

  render();
  link.publish(state);
  window.__lab = { isSyncMessage, getState: () => state, apply, connected: () => link.connected };
}

const root = document.getElementById('app');
if (root) {
  if (isPresenterWindow()) {
    bootPresenter(root);
    window.__lab = { isSyncMessage };
  } else {
    bootFakeMain(root);
  }
}
