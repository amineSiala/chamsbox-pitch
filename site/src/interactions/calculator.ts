// Calculateur de rentabilité (diapo 14) : un vrai <input type="range">, résultat et remboursement animés.
import gsap from 'gsap';
import { CALC_MARKS, CALC_MAX, CALC_MIN, computeCalc, fmtInt } from '../content/numbers';
import { S14 } from '../content/screens';
import { h } from '../dom';

export interface Calculator {
  el: HTMLElement;
  input: HTMLInputElement;
  set(sales: number, animate: boolean): void;
}

export function createCalculator(opts: { initial: number; reduced: boolean; onChange(sales: number): void }): Calculator {
  const pct = (v: number) => ((v - CALC_MIN) / (CALC_MAX - CALC_MIN)) * 100;

  const salesOut = h('b.calc-sales.tnum', null, String(opts.initial));
  const input = h('input.calc-range', {
    type: 'range', min: CALC_MIN, max: CALC_MAX, step: 1, value: opts.initial,
    'aria-label': S14.sliderLabel, 'data-no-advance': '',
  }) as HTMLInputElement;

  const marks = h('div.calc-marks', { 'aria-hidden': 'true' },
    h('span.calc-end.calc-end-min.tnum', { style: 'left:0%' }, String(CALC_MIN)),
    h('span.calc-end.calc-end-max.tnum', { style: 'left:100%' }, String(CALC_MAX)),
    ...CALC_MARKS.map((m, i) =>
      h(`span.calc-mark${i === 2 ? '.is-low' : ''}`, { style: `left:${pct(m.sales)}%`, 'data-sales': m.sales },
        h('i.calc-tick'),
        h('b.calc-mark-num.tnum', null, String(m.sales)),
        h('span.calc-mark-label', null, m.label),
      ),
    ),
  );

  const resultNum = h('span.tnum');
  const resultOut = h('p.calc-big', { 'aria-live': 'polite' }, resultNum, ' DT');
  const paybackOut = h('p.calc-big', { 'aria-live': 'polite' });

  const el = h('div.calc', null,
    h('p.calc-label', null, S14.sliderLabel, ' : ', salesOut),
    h('div.calc-track-wrap', null, input, marks),
    h('div.calc-results', null,
      h('div.calc-result', null, h('p.calc-result-label', null, S14.resultLabel), resultOut),
      h('div.calc-result', null, h('p.calc-result-label', null, S14.paybackLabel), paybackOut),
    ),
    h('p.calc-reminder', null, S14.reminder),
  );

  const shown = { monthly: computeCalc(opts.initial).monthly, months: computeCalc(opts.initial).months ?? 0 };
  const paint = (monthly: number, months: number, text: string, profitable: boolean, long: boolean) => {
    resultNum.textContent = fmtInt(monthly);
    resultOut.classList.toggle('is-negative', monthly < 0);
    if (!profitable) paybackOut.textContent = text;
    else if (long) paybackOut.textContent = text;
    else paybackOut.textContent = `${Math.round(months)} mois`;
    paybackOut.classList.toggle('is-text', !profitable || long);
  };

  const set = (sales: number, animate: boolean) => {
    const r = computeCalc(sales);
    input.value = String(r.sales);
    salesOut.textContent = String(r.sales);
    input.style.setProperty('--fill', `${pct(r.sales)}%`);
    marks.querySelectorAll<HTMLElement>('.calc-mark').forEach((m) => m.classList.toggle('is-current', Number(m.dataset.sales) === r.sales));
    const long = r.paybackText === 'Plus de 10 ans';
    gsap.killTweensOf(shown);
    if (animate && !opts.reduced) {
      gsap.to(shown, {
        monthly: r.monthlyRounded,
        months: r.months ?? 0,
        duration: 0.35,
        ease: 'power2.out',
        onUpdate: () => paint(shown.monthly, shown.months, r.paybackText, r.profitable, long),
        onComplete: () => paint(r.monthlyRounded, r.months ?? 0, r.paybackText, r.profitable, long),
      });
    } else {
      shown.monthly = r.monthlyRounded;
      shown.months = r.months ?? 0;
      paint(r.monthlyRounded, r.months ?? 0, r.paybackText, r.profitable, long);
    }
  };

  input.addEventListener('input', () => opts.onChange(Number(input.value)));
  // La flèche droite ou gauche bouge le curseur seulement quand il a le focus : la navigation ne doit pas partir.
  input.addEventListener('keydown', (e) => e.stopPropagation());
  input.addEventListener('click', (e) => e.stopPropagation());
  input.addEventListener('pointerdown', (e) => e.stopPropagation());

  set(opts.initial, false);
  return { el, input, set };
}
