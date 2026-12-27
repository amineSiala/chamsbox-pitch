// Diapo 9 : comment ça marche (4 étapes numérotées, une par clic).
import { S9 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell } from './common';
import type { SlideFactory } from './types';

export const slide09: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('h1.t-titre.s9-title', null, S9.title),
    h('ol.s9-list', null, ...S9.steps.map((s, i) =>
      h('li.s9-step', { 'data-step': i + 1 },
        h('span.s9-num.tnum', { 'aria-hidden': 'true' }, String(i + 1)),
        h('div.s9-body', null,
          h('p.s9-main', null, s.main),
          s.detail ? h('p.s9-detail', null, s.detail) : null,
        ),
      ),
    )),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
