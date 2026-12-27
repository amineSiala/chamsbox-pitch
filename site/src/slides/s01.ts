// Diapo 1 : « Ça vous est déjà arrivé ? » (sondage d'ouverture).
import gsap from 'gsap';
import { S1 } from '../content/screens';
import { applySteps, h } from '../dom';
import { photo } from '../photos';
import type { DeckState } from '../presenter/protocol';
import { shell } from './common';
import type { SlideFactory } from './types';

export const slide01: SlideFactory = (ctx) => {
  const el = shell(ctx);
  const cards = (['a', 'b'] as const).map((k) => {
    const num = h('b.s1-num.tnum', null, '0');
    const word = h('span.s1-word', null, 'main levée');
    const size = h('span.s1-size.tnum', null, String(ctx.state.poll.size));
    const fill = h('span.s1-fill');
    const card = h('article.s1-card', null,
      photo(k === 'a' ? 'plage' : 'jardin', 's1-photo'),
      h('p.s1-caption', null, k === 'a' ? S1.a : S1.b),
      h('div.s1-meter', null,
        h('div.s1-bar', { 'aria-hidden': 'true' }, fill),
        h('p.s1-count', { 'aria-live': 'polite' }, num, ' ', word, ' sur ', size),
      ),
    );
    return { k, card, num, word, size, fill, shown: { v: 0 } };
  });

  el.append(
    h('h1.t-titre.s1-title', null, S1.title),
    h('div.s1-cards', null, cards[0].card, cards[1].card),
    h('p.t-sous.s1-alone', { 'data-step': 1 }, S1.notAlone),
  );

  const render = (state: DeckState, animate: boolean) => {
    for (const c of cards) {
      const n = c.k === 'a' ? state.poll.a : state.poll.b;
      const size = Math.max(1, state.poll.size);
      c.size.textContent = String(state.poll.size);
      c.word.textContent = n > 1 ? 'mains levées' : 'main levée';
      c.fill.style.width = `${(Math.min(1, n / size) * 100).toFixed(2)}%`;
      gsap.killTweensOf(c.shown);
      if (animate && !ctx.reduced && !ctx.isStatic) {
        gsap.to(c.shown, {
          v: n, duration: 0.35, ease: 'power2.out',
          onUpdate: () => { c.num.textContent = String(Math.round(c.shown.v)); },
        });
      } else {
        c.shown.v = n;
        c.num.textContent = String(n);
      }
    }
  };
  render(ctx.state, false);

  let current = ctx.state;
  return {
    el,
    setStep: (s, a) => applySteps(el, s, a),
    update: (state, animate) => { current = state; render(state, animate); },
    onKey: (e) => {
      // Lecture par position de touche (event.code) : marche en AZERTY comme en QWERTY.
      const code = e.code;
      const isA = code === 'Digit1' || code === 'Numpad1';
      const isB = code === 'Digit2' || code === 'Numpad2';
      const isZero = code === 'Digit0' || code === 'Numpad0';
      if (!isA && !isB && !isZero) return false;
      const { a, b, size } = current.poll;
      if (isZero) ctx.actions.setPoll({ a: 0, b: 0 });
      else if (isA) ctx.actions.setPoll({ a: Math.min(size, Math.max(0, a + (e.shiftKey ? -1 : 1))) });
      else ctx.actions.setPoll({ b: Math.min(size, Math.max(0, b + (e.shiftKey ? -1 : 1))) });
      return true;
    },
  };
};
