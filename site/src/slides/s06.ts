// Diapo 6 : la problématique.
import { S6 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell } from './common';
import type { SlideFactory } from './types';

export const slide06: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(h('div.s6-wrap', null, h('h1.s6-question', null, S6.question)));
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
