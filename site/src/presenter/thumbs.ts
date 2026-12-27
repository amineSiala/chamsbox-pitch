// Miniature d'une diapo : renderSlideStatic rend 1920 × 1080 px, mis à l'échelle du cadre.
import { DECK } from '../content/deck';
import { renderSlideStatic } from '../slides/registry';
import { h } from './dom';
import type { DeckState } from './protocol';

const STAGE_W = 1920;

/** Part de l'état qui peut changer le rendu d'une diapo (l'écran noir est montré à part). */
export type ThumbState = Pick<DeckState, 'poll' | 'calc' | 'season' | 'hotspot'>;

export interface Thumb {
  readonly el: HTMLElement;
  show(index: number, step: number, state: ThumbState, label: string): void;
  empty(text: string): void;
}

export function createThumb(className: string): Thumb {
  const stage = h('div', { class: 'pr-stage' });
  stage.inert = true;
  const el = h('div', { class: `pr-thumb ${className}`, role: 'img' }, stage);
  const fit = (): void => {
    const w = el.clientWidth;
    if (w > 0) stage.style.transform = `scale(${w / STAGE_W})`;
  };
  new ResizeObserver(fit).observe(el);

  return {
    el,
    show(index, step, state, label) {
      let slide: HTMLElement;
      try {
        slide = renderSlideStatic(index, step, state);
      } catch {
        // Un aperçu cassé ne doit pas bloquer la fenêtre : on montre le nom de la diapo.
        slide = h('div', { class: 'pr-stage-fallback' }, DECK[index]?.name ?? 'Aperçu indisponible');
      }
      stage.replaceChildren(slide);
      el.classList.remove('is-empty');
      el.removeAttribute('data-empty');
      el.setAttribute('aria-label', label);
      fit();
    },
    empty(text) {
      stage.replaceChildren();
      el.classList.add('is-empty');
      el.dataset.empty = text;
      el.setAttribute('aria-label', text);
    },
  };
}
