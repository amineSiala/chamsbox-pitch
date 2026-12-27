// Diapo 18 : la demande. La scène s'assombrit autour d'une lumière chaude, le montant compte de 0 à 20 000 DT en 1,2 s.
import gsap from 'gsap';
import { fmtInt } from '../content/numbers';
import { S18 } from '../content/screens';
import { applySteps, h } from '../dom';
import { shell } from './common';
import type { SlideFactory } from './types';

export const slide18: SlideFactory = (ctx) => {
  const el = shell(ctx, 'is-centered');
  const amount = h('span.tnum.s18-amount-num', null, fmtInt(S18.amount));
  const share = h('span.s18-share', null, S18.share);
  el.append(
    h('div.s18-light', { 'aria-hidden': 'true' }),
    h('div.s18-wrap', null,
      h('h1.s18-ask', { 'aria-label': `${fmtInt(S18.amount)} DT ${S18.share}` },
        h('span.s18-amount', null, amount, ' DT'), ' ', share),
      h('div.s18-details', { 'data-step': 1 },
        h('p.s18-valuation', null, S18.valuation),
        h('ul.s18-uses', null, ...S18.uses.map((u) => h('li', null, h('b.tnum', null, u.amount), ' : ', u.text))),
      ),
      h('p.s18-deal', { 'data-step': 2 }, S18.deal),
    ),
  );

  const counter = { v: S18.amount };
  return {
    el,
    setStep: (s, a) => applySteps(el, s, a),
    enter: (dir) => {
      // Le compte n'est joué qu'en arrivant par l'avant, à l'étape 0.
      if (ctx.isStatic || ctx.reduced || dir < 0 || el.dataset.currentStep !== '0') {
        amount.textContent = fmtInt(S18.amount);
        el.classList.add('is-lit', 'share-in');
        return;
      }
      el.classList.remove('share-in');
      el.classList.add('is-lit');
      counter.v = 0;
      amount.textContent = '0';
      gsap.killTweensOf(counter);
      gsap.to(counter, {
        v: S18.amount, duration: 1.2, ease: 'power2.out',
        onUpdate: () => { amount.textContent = fmtInt(Math.round(counter.v / 100) * 100); },
        onComplete: () => { amount.textContent = fmtInt(S18.amount); el.classList.add('share-in'); },
      });
    },
    leave: () => { gsap.killTweensOf(counter); },
  };
};
