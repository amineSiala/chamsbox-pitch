// Petits outils DOM, sans framework.
import { nbsp } from './content/numbers';

type Child = Node | string | number | null | undefined | false | Child[];
type Attrs = Record<string, string | number | boolean | null | undefined | ((e: Event) => void)>;

/** Crée un élément : h('div.classe#id', { attr: 'x', onclick: fn }, enfants…). Les textes passent par nbsp(). */
export function h<K extends keyof HTMLElementTagNameMap>(sel: K | string, attrs?: Attrs | null, ...children: Child[]): HTMLElement {
  const m = /^([a-z0-9-]+)?((?:[.#][\w-]+)*)$/i.exec(sel);
  const tag = (m?.[1] || 'div') as K;
  const el = document.createElement(tag);
  const rest = m?.[2] ?? '';
  for (const part of rest.match(/[.#][\w-]+/g) ?? []) {
    if (part[0] === '.') el.classList.add(part.slice(1));
    else el.id = part.slice(1);
  }
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (typeof v === 'function' && k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
      else if (k === 'class') el.className += (el.className ? ' ' : '') + String(v);
      else if (k === 'style') el.setAttribute('style', String(v));
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  append(el, children);
  return el;
}

function append(el: HTMLElement, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else if (c instanceof Node) el.appendChild(c);
    else el.appendChild(document.createTextNode(nbsp(String(c))));
  }
}

/** Texte typographié (espaces insécables français). */
export function t(text: string): string {
  return nbsp(text);
}

/**
 * Étapes : tout élément [data-step="n"] est visible quand step >= n.
 * [data-step-only="n"] n'est visible qu'à l'étape n exactement.
 */
export function applySteps(root: HTMLElement, step: number, animate: boolean): void {
  root.classList.toggle('no-anim', !animate);
  root.querySelectorAll<HTMLElement>('[data-step]').forEach((el) => {
    const n = Number(el.dataset.step);
    el.classList.toggle('is-on', step >= n);
  });
  root.querySelectorAll<HTMLElement>('[data-step-only]').forEach((el) => {
    const n = Number(el.dataset.stepOnly);
    el.classList.toggle('is-on', step === n);
  });
  root.dataset.currentStep = String(step);
}

export function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

/** Petite icône SVG (coche, tiret, nuance, flèche de flux). */
export function icon(name: 'check' | 'dash' | 'half' | 'star', cls = ''): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `ico ico-${name} ${cls}`.trim());
  const path = document.createElementNS(ns, 'path');
  if (name === 'check') {
    path.setAttribute('d', 'M5 12.5l4.2 4.2L19 7');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.6');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
  } else if (name === 'dash') {
    path.setAttribute('d', 'M7 12h10');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.4');
    path.setAttribute('stroke-linecap', 'round');
  } else if (name === 'half') {
    path.setAttribute('d', 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zm0 2.2v11.6a5.8 5.8 0 0 1 0-11.6z');
    path.setAttribute('fill', 'currentColor');
    path.setAttribute('fill-rule', 'evenodd');
  } else {
    path.setAttribute('d', 'M12 6.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11z');
    path.setAttribute('fill', 'currentColor');
  }
  svg.appendChild(path);
  return svg;
}
