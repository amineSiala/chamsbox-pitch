// Éléments partagés par les diapos.
import { DECK, PARTS, MAIN_COUNT, slideNumberLabel } from '../content/deck';
import { src } from '../content/sources';
import { h } from '../dom';
import { RENDER_NAMES } from '../three/api';
import type { SlideContext } from './types';

/** Coque d'une diapo : <section class="slide s-<id>">. */
export function shell(ctx: SlideContext, ...extra: string[]): HTMLElement {
  const d = DECK[ctx.index];
  const el = h('section.slide', {
    class: [`s-${d.id.toLowerCase()}`, ...extra].join(' '),
    'data-index': ctx.index,
    'aria-roledescription': 'diapositive',
    'aria-label': `${slideNumberLabel(ctx.index)} : ${d.name}`,
  });
  if (ctx.isStatic) el.classList.add('is-static');
  return el;
}

/** Pied de diapo (partie, numéro) et barre de progression en 4 segments. */
export function footer(index: number): HTMLElement {
  const el = h('footer.foot', { 'aria-hidden': 'true' },
    h('span.foot-part'),
    h('span.foot-num'),
    h('div.foot-bar', null, ...[0, 1, 2, 3].map(() => h('span.foot-seg', null, h('i')))),
  );
  updateFooter(el, index);
  return el;
}

export function updateFooter(el: HTMLElement, index: number): void {
  const d = DECK[index];
  if (!d) return;
  const part = PARTS[d.part];
  (el.querySelector('.foot-part') as HTMLElement).textContent = part.footer;
  (el.querySelector('.foot-num') as HTMLElement).textContent = slideNumberLabel(index);
  const segs = el.querySelectorAll<HTMLElement>('.foot-seg i');
  // Remplissage : parties terminées pleines, partie en cours au prorata des diapos vues.
  const partOrder = ['p1', 'p2', 'p3', 'p4'] as const;
  segs.forEach((seg, i) => {
    const pid = partOrder[i];
    const slides = DECK.slice(0, MAIN_COUNT).map((s, k) => ({ s, k })).filter((x) => x.s.part === pid);
    const first = slides[0].k;
    const last = slides[slides.length - 1].k;
    let fill = 0;
    if (index > last) fill = 1;
    else if (index >= first) fill = (index - first + 1) / slides.length;
    seg.style.transform = `scaleX(${fill})`;
  });
  el.dataset.part = d.part;
}

/** Marque ChamsBox dessinée : boîte vert pin, toit solaire, mât, soleil ambre. */
export function brandMark(cls = ''): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 240 240');
  svg.setAttribute('class', `brand-mark ${cls}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <circle cx="186" cy="46" r="22" fill="#F0A10A"/>
    <line x1="120" y1="88" x2="120" y2="30" stroke="#15221C" stroke-width="5" stroke-linecap="round"/>
    <rect x="113" y="22" width="14" height="20" rx="4" fill="#15221C"/>
    <path d="M30 96 L210 80" stroke="#15221C" stroke-width="12" stroke-linecap="round"/>
    <rect x="64" y="102" width="112" height="118" rx="12" fill="#0E5A45"/>
    <rect x="78" y="118" width="20" height="16" rx="3" fill="#DCEBE3"/>
    <rect x="78" y="140" width="20" height="16" rx="3" fill="#DCEBE3"/>
    <rect x="78" y="162" width="20" height="32" rx="3" fill="#DCEBE3"/>
    <rect x="106" y="118" width="22" height="30" rx="3" fill="#15221C"/>
    <rect x="136" y="118" width="26" height="56" rx="4" fill="#DCEBE3" opacity=".85"/>
    <rect x="52" y="220" width="136" height="10" rx="5" fill="#D9D4C7"/>
  `;
  return svg;
}

/** Ligne de sources en petit : « Source : … ». */
export function sourceLine(ids: string[], cls = ''): HTMLElement {
  const items = ids.map((id) => src(id).short);
  const label = items.length > 1 ? 'Sources : ' : 'Source : ';
  return h(`p.source${cls ? '.' + cls : ''}`, null, label + items.join(' ; ') + '.');
}

const renders = import.meta.glob<string>('../assets/renders/*.png', { eager: true, query: '?url', import: 'default' });

/** Miniatures : rendu PNG de la 3D s'il existe, sinon un cadre sobre. */
export function static3D(name: (typeof RENDER_NAMES)[number]): HTMLElement {
  const entry = Object.entries(renders).find(([p]) => p.endsWith(`/${name}.png`));
  if (entry) return h('img.static-3d', { src: entry[1], alt: '', draggable: 'false' });
  return h('div.static-3d.static-3d-empty', null, h('span', null, 'Boîte 3D'));
}

export { MAIN_COUNT };
