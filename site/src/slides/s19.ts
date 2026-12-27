// Diapo 19 : merci, place aux questions.
import { S19 } from '../content/screens';
import { teamNames } from '../content/team';
import { applySteps, h } from '../dom';
import { brandMark, shell } from './common';
import type { SlideFactory } from './types';

export const slide19: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('div.s19-text', null,
      h('h1.t-geant.s19-thanks', null, S19.thanks),
      h('p.t-sous.s19-questions', null, S19.questions),
    ),
    h('div.s19-sign', null,
      brandMark('s19-mark'),
      h('div', null, h('p.s19-brand', null, 'ChamsBox'), h('p.s19-team', null, teamNames())),
    ),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
