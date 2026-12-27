// Vue d'ensemble (touche G) : toutes les diapos et les annexes, pour sauter directement à l'une d'elles.
import { DECK, slideNumberLabel } from '../content/deck';
import { h } from '../dom';
import { renderSlideStatic } from '../slides/registry';

/** « Annexe A : coût d'une boîte » devient « Coût d'une boîte » (la lettre est déjà affichée). */
function annexName(name: string): string {
  const m = /^Annexe [A-E] : (.*)$/.exec(name);
  if (!m) return name;
  return m[1].charAt(0).toUpperCase() + m[1].slice(1);
}

const THUMB_W = 248;
const SCALE = THUMB_W / 1920;

export function createOverview(opts: { onPick(index: number): void }) {
  const grid = h('div.ov-grid');
  const el = h('div.overlay.overview', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Vue d\'ensemble des diapos' },
    h('div.ov-head', null, h('p.ov-title', null, 'Vue d\'ensemble'), h('p.ov-hint', null, 'Cliquez sur une diapo. Échap ou G pour fermer.')),
    grid,
  );
  let built = false;
  let open = false;

  const build = () => {
    grid.replaceChildren(...DECK.map((d, i) => {
      const frame = h('div.ov-thumb', { style: `width:${THUMB_W}px;height:${Math.round(1080 * SCALE)}px` });
      const inner = renderSlideStatic(i, d.steps);
      inner.style.transform = `scale(${SCALE})`;
      inner.style.transformOrigin = '0 0';
      frame.appendChild(inner);
      return h('button.ov-item', {
        type: 'button', 'data-index': i,
        'aria-label': `${slideNumberLabel(i)} : ${d.name}`,
        onclick: (e: Event) => { e.stopPropagation(); opts.onPick(i); },
      }, frame, h('span.ov-label', null, h('b.tnum', null, `${d.id}.`), ' ', annexName(d.name)));
    }));
    built = true;
  };

  return {
    el,
    isOpen: () => open,
    open(current: number) {
      if (!built) build();
      grid.querySelectorAll('.ov-item').forEach((b, i) => b.classList.toggle('is-current', i === current));
      el.classList.add('is-open');
      open = true;
      (grid.querySelector('.ov-item.is-current') as HTMLElement | null)?.focus();
    },
    close() {
      el.classList.remove('is-open');
      open = false;
    },
  };
}
