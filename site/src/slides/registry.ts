// Registre des diapos, dans l'ordre de DECK (19 diapos, puis les annexes A à E).
import { DECK } from '../content/deck';
import type { DeckState } from '../presenter/protocol';
import { annexA, annexB, annexC, annexD, annexE } from './annexes';
import { footer } from './common';
import { slide01 } from './s01';
import { slide02 } from './s02';
import { slide03 } from './s03';
import { slide04 } from './s04';
import { slide05 } from './s05';
import { slide06 } from './s06';
import { slide07 } from './s07';
import { slide08 } from './s08';
import { slide09 } from './s09';
import { slide10 } from './s10';
import { slide11 } from './s11';
import { slide12 } from './s12';
import { slide13 } from './s13';
import { slide14 } from './s14';
import { slide15 } from './s15';
import { slide16 } from './s16';
import { slide17 } from './s17';
import { slide18 } from './s18';
import { slide19 } from './s19';
import type { SlideFactory } from './types';

export const FACTORIES: SlideFactory[] = [
  slide01, slide02, slide03, slide04, slide05, slide06, slide07, slide08, slide09, slide10,
  slide11, slide12, slide13, slide14, slide15, slide16, slide17, slide18, slide19,
  annexA, annexB, annexC, annexD, annexE,
];

if (FACTORIES.length !== DECK.length) {
  throw new Error(`Registre incomplet : ${FACTORIES.length} diapos pour ${DECK.length} entrées dans DECK`);
}

export const DEFAULT_STATE: DeckState = {
  index: 0,
  step: 0,
  poll: { a: 0, b: 0, size: 30 },
  calc: { sales: 25 },
  season: 'ete',
  black: false,
  hotspot: null,
};

const noop = () => {};

/**
 * Rend la diapo `index` à l'étape `step`, sans animation, dans un élément de 1920 × 1080 px,
 * avec son pied de diapo. L'appelant le met à l'échelle (transform: scale, origine 0 0).
 */
export function renderSlideStatic(index: number, step: number, state?: Partial<DeckState>): HTMLElement {
  const i = Math.max(0, Math.min(DECK.length - 1, index));
  const st: DeckState = { ...DEFAULT_STATE, ...state, index: i, step };
  const inst = FACTORIES[i]({
    index: i,
    three: null,
    state: st,
    reduced: true,
    isStatic: true,
    actions: { setPoll: noop, setCalc: noop, setSeason: noop, setHotspot: noop },
  });
  inst.setStep(Math.max(0, Math.min(DECK[i].steps, step)), false);
  inst.update?.(st, false);
  inst.enter?.(1);
  const frame = document.createElement('div');
  frame.className = 'slide-frame is-static';
  frame.style.width = '1920px';
  frame.style.height = '1080px';
  frame.append(inst.el, footer(i));
  return frame;
}
