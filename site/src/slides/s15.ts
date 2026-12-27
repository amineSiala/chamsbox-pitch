// Diapo 15 : le besoin existe déjà, la place est libre.
import { S15 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell, sourceLine } from './common';
import type { SlideFactory } from './types';

function column(c: { label: string; items: Array<{ lead: string; text: string; source: string }> }, cls: string, step?: number): HTMLElement {
  return h(`section.s15-col.${cls}`, step ? { 'data-step': step } : null,
    h('h2.s15-label', null, c.label),
    ...c.items.map((it) =>
      h('div.s15-item', null,
        h('p.s15-text', null, h('b', null, it.lead), ' : ', it.text),
        it.source ? sourceLine(it.source === 'd17' ? ['d17', 'spacenet'] : [it.source]) : null,
      ),
    ),
  );
}

export const slide15: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('h1.t-titre.s15-title', null, S15.title),
    h('div.s15-cols', null, column(S15.need, 's15-need'), column(S15.free, 's15-free', 1)),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
