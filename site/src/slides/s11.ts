// Diapo 11 : pour qui ? On commence par les campings ; notre client préféré : l'hôtel avec plage privée.
import { S11 } from '../content/screens';
import { applySteps, h } from '../dom';
import { photo } from '../photos';
import { shell } from './common';
import type { SlideFactory } from './types';

function block(label: string, text: string, cls = '', step?: number): HTMLElement {
  return h(`div.s11-block${cls ? '.' + cls : ''}`, step ? { 'data-step': step } : null,
    h('p.s11-label', null, label),
    h('p.s11-text', null, text),
  );
}

export const slide11: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('h1.t-titre.s11-title', null, S11.title),
    h('div.s11-grid', null,
      photo('camping', 's11-photo'),
      h('div.s11-col', null,
        block(S11.first.label, S11.first.text, 's11-first'),
        block(S11.also.label, S11.also.text, 's11-also'),
        block(S11.pilot.label, S11.pilot.text, 's11-pilot'),
        h('div.s11-hotel', { 'data-step': 1 },
          photo('hotel', 's11-hotel-photo'),
          h('div.s11-hotel-text', null,
            h('p.s11-label', null, S11.hotel.label),
            h('p.s11-hotel-title', null, S11.hotel.title),
            h('p.s11-text', null, S11.hotel.text),
            h('p.s11-others', null, S11.hotel.others),
          ),
        ),
        block(S11.next.label, S11.next.text, 's11-next', 2),
      ),
    ),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
