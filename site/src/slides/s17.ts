// Diapo 17 : la suite, saison par saison (frise ; chaque clic allume la saison suivante).
import { S17 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell } from './common';
import type { SlideFactory } from './types';

export const slide17: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('h1.t-titre.s17-title', null, S17.title),
    h('ol.s17-line', null, ...S17.items.map((it, i) =>
      h('li.s17-item', i === 0 ? { class: 'is-first' } : { 'data-step': i },
        h('span.s17-dot', { 'aria-hidden': 'true' }),
        h('p.s17-when', null, h('span.s17-n.tnum', null, `${i + 1}.`), ' ', it.when),
        h('p.s17-text', null, it.text),
      ),
    )),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
