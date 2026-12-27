// Diapo 2 : « Bonjour les requins. »
import { S2 } from '../content/screens';
import { teamNames } from '../content/team';
import { applySteps, h } from '../dom';
import { brandMark, shell } from './common';
import type { SlideFactory } from './types';

export const slide02: SlideFactory = (ctx) => {
  const el = shell(ctx);
  el.append(
    h('div.s2-text', null,
      h('p.t-sous.s2-hello', null, S2.hello),
      h('h1.t-geant.s2-brand', null, S2.brand),
      h('p.t-texte.s2-team', null, teamNames()),
      h('p.t-sous.s2-ask', null, S2.ask),
    ),
    h('div.s2-mark', null, brandMark()),
  );
  return { el, setStep: (s, a) => applySteps(el, s, a) };
};
