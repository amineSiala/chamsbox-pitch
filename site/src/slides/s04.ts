// Diapo 4 : le constat.
import { S4 } from '../content/screens';
import { applySteps, h } from '../dom';
import { photo } from '../photos';
import { shell, sourceLine } from './common';
import type { SlideFactory } from './types';

export const slide04: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('h1.t-titre.s4-title', null, S4.title),
    h('div.s4-photos', null, ...S4.photos.map((p) =>
      h('figure.s4-item', null,
        photo(p.key, 's4-photo'),
        h('figcaption.s4-caption', null, h('b', null, p.place), ' : ', p.text),
      ),
    )),
    h('div.s4-stat', { 'data-step': 1 },
      h('p.s4-stat-line', null, h('b', null, S4.statBig), ' ', S4.statRest),
      sourceLine(['tourisme']),
    ),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
