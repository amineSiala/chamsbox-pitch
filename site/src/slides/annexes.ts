// Annexes A à E (après la diapo 19, pour répondre aux questions).
import { COST_ITEMS, BOX_COST_EXACT, fmtInt } from '../content/numbers';
import { ANNEX, S10 } from '../content/screens';
import { SOURCES } from '../content/sources';
import { applySteps, h } from '../dom';
import { PHOTO_KEYS, PHOTO_META, photoUrl } from '../photos';
import { shell, sourceLine } from './common';
import type { SlideFactory } from './types';

/** A : barres horizontales des 10 postes (2 premiers en vert pin, valeurs au bout des barres). */
export const annexA: SlideFactory = (ctx) => {
  const el = shell(ctx, 'annex');
  const max = Math.max(...COST_ITEMS.map((c) => c.dt));
  // Origine affichée au bout de la barre (abrégée) ; l'origine complète est dans l'infobulle.
  const shortOrigin: Record<string, string> = {
    'Prix relevé (Ubuy Tunisie, hors livraison et douane)': 'prix relevé (Ubuy Tunisie)',
    Calcul: 'calcul',
    'Routeur à 189 DT (Spacenet) + antenne estimée': 'routeur à 189 DT (Spacenet), antenne estimée',
  };
  const rows = COST_ITEMS.map((c, i) => {
    const share = Math.round((c.dt / BOX_COST_EXACT) * 100);
    const origin = shortOrigin[c.origin] ?? '';
    return h(`tr.ann-bar-row${i < 2 ? '.is-key' : ''}`, { title: `${c.label} : ${fmtInt(c.dt)} DT, soit ${share} % de la boîte. Origine : ${c.origin}.` },
      h('th.ann-bar-label', { scope: 'row' }, c.label),
      h('td.ann-bar-cell', null,
        h('div.ann-bar-track', null,
          h('span.ann-bar', { style: `width:${((c.dt / max) * 62).toFixed(2)}%`, 'aria-hidden': 'true' }),
          h('span.ann-bar-value.tnum', null, `${fmtInt(c.dt)} DT`),
          origin ? h('span.ann-bar-origin', null, origin) : null,
        ),
      ),
    );
  });
  el.append(
    h('h1.ann-title', null, ANNEX.A.title),
    h('table.ann-bars', null,
      h('caption.sr-only', null, 'Coût d\'une boîte, poste par poste, en dinars'),
      h('tbody', null, ...rows),
    ),
    h('p.ann-note', null, ANNEX.A.total, ' ', ANNEX.A.note),
    sourceLine(['ubuy', 'spacenet']),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};

/** B : l'énergie en chiffres. */
export const annexB: SlideFactory = (ctx) => {
  const el = shell(ctx, 'annex');
  el.append(
    h('h1.ann-title', null, ANNEX.B.title),
    h('div.annb-grid', null,
      h('table.annb-table', null,
        h('thead', null, h('tr', null, h('th', null, ''), h('th', { scope: 'col' }, 'Été'), h('th', { scope: 'col' }, 'Hiver'))),
        h('tbody', null, ...S10.rows.map((r) =>
          h('tr', null, h('th', { scope: 'row' }, r.label),
            h('td.energy-num.tnum', null, `${r.ete} ${r.unit}`),
            h('td.energy-num.tnum', null, `${r.hiver} ${r.unit}`)),
        )),
      ),
      h('ul.annb-facts', null,
        h('li', null, h('b', null, ANNEX.B.capacity)),
        h('li', null, ANNEX.B.battery),
        h('li', null, ANNEX.B.fridge),
        h('li', null, ANNEX.B.rule),
      ),
    ),
    h('p.ann-note', null, ANNEX.B.hypotheses),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};

/** C : le cadre légal. */
export const annexC: SlideFactory = (ctx) => {
  const el = shell(ctx, 'annex');
  el.append(
    h('h1.ann-title', null, ANNEX.C.title),
    h('div.annc-blocks', null, ...ANNEX.C.blocks.map((b, i) =>
      h(`section.annc-block${i === 2 ? '.is-ours' : ''}`, null,
        h('h2.annc-label', null, b.label),
        h('p.annc-text', null, b.text),
        b.source ? sourceLine([b.source]) : null,
      ),
    )),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};

/** D : les sources. */
export const annexD: SlideFactory = (ctx) => {
  const el = shell(ctx, 'annex');
  el.append(
    h('h1.ann-title', null, ANNEX.D.title),
    h('ol.annd-list', null, ...SOURCES.map((s) =>
      h('li', null, h('p.annd-ref', null, s.full), h('p.annd-url', null, s.url)),
    )),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};

/** E : les crédits photos. */
export const annexE: SlideFactory = (ctx) => {
  const el = shell(ctx, 'annex');
  const keys = PHOTO_KEYS.filter((k) => PHOTO_META[k] && !PHOTO_META[k].missing && photoUrl(k));
  el.append(
    h('h1.ann-title', null, ANNEX.E.title),
    h('table.anne-table', null,
      h('thead', null, h('tr', null, ...['Photo', 'Sujet', 'Photographe', 'Source et licence'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, ...keys.map((k) => {
        const m = PHOTO_META[k];
        return h('tr', null,
          h('td.anne-file', null, `${k}.webp`),
          h('td', null, m.subject),
          h('td', null, m.author),
          h('td', null, `${m.source}, ${m.license}`),
        );
      })),
    ),
    h('p.ann-note', null, ANNEX.E.note, ' Liens complets dans CREDITS.md.'),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
