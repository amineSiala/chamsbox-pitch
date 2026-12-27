// Diapo 14 : combien de ventes pour être rentable ? (calculateur)
import { S14 } from '../content/screens';
import { applySteps, h } from '../dom';
import { createCalculator } from '../interactions/calculator';
import { shell } from './common';
import type { SlideFactory } from './types';

export const slide14: SlideFactory = (ctx) => {
  const el = shell(ctx);
  const calc = createCalculator({
    initial: ctx.state.calc.sales,
    reduced: ctx.reduced || ctx.isStatic,
    onChange: (v) => ctx.actions.setCalc(v),
  });
  if (ctx.isStatic) calc.input.tabIndex = -1;
  el.append(h('h1.t-titre.s14-title', null, S14.title), calc.el);
  let sales = ctx.state.calc.sales;
  return {
    el,
    setStep: (s, a) => applySteps(el, s, a),
    update: (state, animate) => {
      if (state.calc.sales !== sales) {
        sales = state.calc.sales;
        calc.set(sales, animate);
      }
    },
    onKey: (e) => {
      // Flèches haut et bas : le curseur bouge sans quitter la diapo (Maj : de 5 en 5).
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return false;
      const delta = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 5 : 1);
      ctx.actions.setCalc(Math.min(60, Math.max(0, sales + delta)));
      return true;
    },
  };
};
