// Diapo 10 : 100 % solaire (flux d'énergie en 3D, chiffres posés par-dessus, touche H été ou hiver).
import { S10 } from '../content/screens';
import { applySteps, h } from '../dom';
import type { DeckState } from '../presenter/protocol';
import type { Season } from '../three/api';
import { shell, static3D } from './common';
import type { SlideFactory } from './types';

export const slide10: SlideFactory = (ctx) => {
  const el = shell(ctx, 'has-3d');
  const seasonBtns = (['ete', 'hiver'] as Season[]).map((s) =>
    h('button.s10-season', {
      type: 'button', 'data-season': s, 'data-no-advance': '', 'aria-pressed': 'false',
      onclick: (e: Event) => { e.stopPropagation(); ctx.actions.setSeason(s); },
    }, S10.seasons[s]),
  );
  const values = S10.rows.map((r) => {
    const v = h('b.s10-value.tnum');
    return { r, v, row: h('div.s10-row', null, h('p.s10-label', null, r.label), h('p.s10-figure', null, v, ' ', h('span.s10-unit', null, r.unit))) };
  });
  const ovProd = h('div.s10-ov.s10-ov-prod');
  const ovCons = h('div.s10-ov.s10-ov-cons');
  const ovAuto = h('div.s10-ov.s10-ov-auto');
  const overlays = h('div.s10-overlays', { 'aria-live': 'polite' }, ovProd, ovCons, ovAuto);

  el.append(
    h('div.s10-col', null,
      h('h1.t-titre.s10-title', null, S10.title),
      h('div.s10-switch', { role: 'group', 'aria-label': 'Saison' }, ...seasonBtns),
      h('div.s10-table', null, ...values.map((x) => x.row)),
      h('p.s10-rule', { 'data-step': 1 }, S10.rule),
    ),
    overlays,
  );

  let staticImg: HTMLElement | null = null;
  let season: Season = ctx.state.season;

  const render = (state: DeckState) => {
    season = state.season;
    el.dataset.season = season;
    for (const b of seasonBtns) b.setAttribute('aria-pressed', String(b.dataset.season === season));
    for (const x of values) x.v.textContent = season === 'ete' ? x.r.ete : x.r.hiver;
    const ov = S10.overlay[season];
    ovProd.textContent = ov.production;
    ovCons.textContent = ov.consommation;
    ovAuto.textContent = season === 'hiver' ? S10.overlay.hiver.autonomie : '';
    ovAuto.classList.toggle('is-empty', season !== 'hiver');
    if (ctx.isStatic) {
      staticImg?.remove();
      staticImg = static3D(season === 'ete' ? 'energie-ete' : 'energie-hiver');
      el.prepend(staticImg);
    }
    place();
  };

  // Les chiffres suivent les ancres 3D (soleil, panneaux, face avant, batterie).
  const place = () => {
    if (!ctx.three) {
      overlays.classList.add('is-static-pos');
      return;
    }
    const a = ctx.three.getEnergyAnchors();
    const set = (node: HTMLElement, p: { x: number; y: number; visible: boolean }) => {
      node.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      node.classList.toggle('is-hidden', !p.visible);
    };
    set(ovProd, a.production);
    set(ovCons, a.consommation);
    set(ovAuto, a.batterie);
  };

  render(ctx.state);
  let unsub: (() => void) | null = null;
  return {
    el,
    setStep: (s, a) => applySteps(el, s, a),
    update: (state) => { if (state.season !== season) render(state); },
    enter: () => {
      if (ctx.three && !unsub) unsub = ctx.three.onFrame(place);
      place();
    },
    leave: () => { unsub?.(); unsub = null; },
  };
};
