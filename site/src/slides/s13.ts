// Diapo 13 : deux façons de gagner de l'argent.
import { S13 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell } from './common';
import type { SlideFactory } from './types';

function way(w: { label: string; figure: string; figureNote: string; text: string }, cls: string, step?: number): HTMLElement {
  return h(`article.s13-way.${cls}`, step ? { 'data-step': step } : null,
    h('h2.s13-label', null, w.label),
    h('p.s13-figure', null, h('b.tnum', null, w.figure), h('span.s13-note', null, w.figureNote)),
    h('p.s13-text', null, w.text),
  );
}

export const slide13: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('h1.t-titre.s13-title', null, S13.title),
    h('div.s13-ways', null, way(S13.usage, 's13-usage'), way(S13.rent, 's13-rent', 1)),
    h('p.s13-later', { 'data-step': 2 }, S13.later),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
