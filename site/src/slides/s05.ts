// Diapo 5 : aucune solution ne coche tout (un vrai tableau ; la ligne ChamsBox arrive au clic).
import { S5, type Mark } from '../content/screens';
import { applySteps, h, icon } from '../dom';
import { shell, sourceLine } from './common';
import type { SlideFactory } from './types';

function cell(mark: Mark, text: string): HTMLElement {
  const ico = mark === 'oui' ? icon('check') : mark === 'non' ? icon('dash') : icon('half');
  return h(`td.s5-cell.is-${mark}`, null, h('span.s5-mark', null, ico), h('span.s5-txt', null, text));
}

export const slide05: SlideFactory = (ctx) => {
  const el = shell(ctx);
  const table = h('table.s5-table', null,
    h('thead', null, h('tr', null, ...S5.head.map((t, i) => h(i === 0 ? 'th.s5-first' : 'th', { scope: 'col' }, t)))),
    h('tbody', null,
      ...S5.rows.map((r) => h('tr', null, h('th.s5-name', { scope: 'row' }, r.name), ...r.cells.map(([m, t]) => cell(m, t)))),
      h('tr.s5-chams', { 'data-step': 1 }, h('th.s5-name', { scope: 'row' }, S5.chams.name), ...S5.chams.cells.map(([m, t]) => cell(m, t))),
    ),
  );
  el.append(
    h('h1.t-titre.s5-title', null, S5.title),
    table,
    sourceLine(['jendouba'], 's5-source'),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
