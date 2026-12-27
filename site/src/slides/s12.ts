// Diapo 12 : Business Model Canvas version 2, disposition classique en 9 blocs, remplis au clic.
import { BMC, BMC_ORDER, type BmcBlockId } from '../content/bmc';
import { S12 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell } from './common';
import type { SlideFactory } from './types';

export const slide12: SlideFactory = (ctx) => {
  const el = shell(ctx);
  const block = (id: BmcBlockId) => {
    const b = BMC[id];
    const step = BMC_ORDER.indexOf(id) + 1;
    return h(`section.bmc-block.bmc-${id}`, null,
      h('h2.bmc-title', null, b.title),
      h('div.bmc-content', { 'data-step': step },
        b.lead ? h('p.bmc-lead', null, b.lead) : null,
        h('ul.bmc-items', null, ...b.items.map((it) =>
          h(`li.bmc-item${it.isNew ? '.is-new' : ''}`, null, it.isNew ? h('span.bmc-new', { 'aria-label': 'nouveau' }) : null, it.text),
        )),
      ),
    );
  };
  el.append(
    h('header.s12-head', null,
      h('h1.s12-title', null, S12.title),
      h('p.s12-legend', null, h('span.bmc-new', { 'aria-hidden': 'true' }), S12.legend),
    ),
    h('div.bmc', null,
      block('partenaires'), block('activites'), block('ressources'), block('valeur'),
      block('relation'), block('canaux'), block('segments'), block('couts'), block('revenus'),
    ),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
