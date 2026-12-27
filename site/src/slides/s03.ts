// Diapo 3 : Plan (une vraie suite : la numérotation a du sens).
import { S3 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell } from './common';
import type { SlideFactory } from './types';

export const slide03: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('h1.t-titre', null, S3.title),
    h('ol.s3-list', null, ...S3.items.map((label, i) =>
      h('li.s3-item', null, h('span.s3-num.tnum', null, String(i + 1)), h('span.s3-label', null, label)),
    )),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
