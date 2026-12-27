// Diapo 8 : trois services, un seul code (chaque étape éclaire la partie de la boîte).
import { S8 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell, static3D } from './common';
import type { SlideFactory } from './types';

export const slide08: SlideFactory = (ctx) => {
  const el = shell(ctx, 'has-3d');
  const rows = S8.services.map((s, i) =>
    h('li.s8-row', { 'data-step': i + 1 },
      h('div.s8-row-text', null,
        h('h2.s8-name', null, s.name),
        h('p.s8-text', null, s.text),
      ),
    ),
  );
  el.append(
    h('div.s8-col', null,
      h('h1.t-titre.s8-title', null, S8.title),
      h('ul.s8-list', null, ...rows),
      h('div.s8-codes', { 'data-step': 4 },
        h('div.s8-chips', null, ...S8.codes.map((c) => h('span.s8-chip', null, c))),
        h('p.s8-codes-text', null, S8.codesText),
      ),
    ),
  );
  let staticImg: HTMLElement | null = null;
  const setStatic = (step: number) => {
    if (!ctx.isStatic) return;
    staticImg?.remove();
    staticImg = static3D(step >= 3 ? 'services-3' : step === 2 ? 'services-2' : 'services-1');
    el.prepend(staticImg);
  };
  setStatic(0);
  return {
    el,
    setStep: (s, a) => { applySteps(el, s, a); setStatic(s); },
  };
};
