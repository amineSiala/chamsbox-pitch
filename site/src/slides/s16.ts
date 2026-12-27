// Diapo 16 : nos risques, et nos réponses (chaque clic révèle une réponse).
import { S16 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell } from './common';
import type { SlideFactory } from './types';

export const slide16: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('h1.t-titre.s16-title', null, S16.title),
    h('table.s16-table', null,
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, S16.head[0]), h('th', { scope: 'col' }, S16.head[1]))),
      h('tbody', null, ...S16.rows.map(([risk, answer], i) =>
        h('tr', null,
          h('th.s16-risk', { scope: 'row' }, risk),
          h('td.s16-answer', null, h('span', { 'data-step': i + 1 }, answer)),
        ),
      )),
    ),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
