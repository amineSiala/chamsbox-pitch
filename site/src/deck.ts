// Moteur de la présentation : état, navigation, transitions, clavier, 3D, fenêtre présentateur, API de QA.
import { DECK, MAIN_COUNT, PITCH_SECONDS, indexOfId } from './content/deck';
import { h, clamp } from './dom';
import { fontsOk, loadFonts } from './fonts';
import type { Command, DeckState, MainLink, MainLinkOptions } from './presenter/protocol';
import { footer, updateFooter } from './slides/common';
import { DEFAULT_STATE, FACTORIES, renderSlideStatic } from './slides/registry';
import type { SlideActions, SlideInstance } from './slides/types';
import { mountStage, onStageResize, stageRect } from './stage';
import type { HotspotId, Season, ThreeController, ThreeInitOptions, ThreeView } from './three/api';
import { createHelp } from './ui/help';
import { createOverview } from './ui/overview';

type ThreeModule = { createThree(o: ThreeInitOptions): Promise<ThreeController> };
type LinkModule = { createMainLink(o: MainLinkOptions): MainLink };
// Modules écrits par les agents 3D et présentateur : chargés s'ils existent (le build reste possible sans eux).
const threeMods = import.meta.glob<ThreeModule>('./three/index.ts', { eager: true });
const linkMods = import.meta.glob<LinkModule>('./presenter/link.ts', { eager: true });

export async function bootDeck(app: HTMLElement): Promise<void> {
  const params = new URLSearchParams(location.search);
  const reduced = params.has('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('reduced', reduced);
  document.body.classList.add('mode-deck');

  // ── Structure ────────────────────────────────────────────
  const canvas = h('canvas#gl', { 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const fallback = h('div#gl-fallback', { 'aria-hidden': 'true' });
  const slidesLayer = h('div.slides', { 'aria-live': 'off' });
  const foot = footer(0);
  const overview = createOverview({ onPick: (i) => { closeOverlays(); go(i, 0, i >= state.index ? 1 : -1); } });
  const help = createHelp();
  const stage = h('div#stage', { role: 'region', 'aria-label': 'Présentation ChamsBox' }, slidesLayer, foot, overview.el, help.el);
  const black = h('div#black', { 'aria-hidden': 'true' });
  app.append(canvas, fallback, stage, black);
  mountStage(stage, [canvas, fallback]);

  await loadFonts();

  // ── 3D ───────────────────────────────────────────────────
  let three: ThreeController | null = null;
  const threeModule = Object.values(threeMods)[0];
  if (threeModule) {
    three = await threeModule.createThree({
      canvas,
      fallbackHost: fallback,
      reducedMotion: reduced,
      forceFallback: params.has('nogl'),
      showFps: params.has('fps'),
    });
    three.resize(stageRect());
    onStageResize((r) => three?.resize(r));
  }

  // ── État ─────────────────────────────────────────────────
  let state: DeckState = { ...DEFAULT_STATE, poll: { ...DEFAULT_STATE.poll }, calc: { ...DEFAULT_STATE.calc } };
  let current: { index: number; inst: SlideInstance } | null = null;
  let lastView: ThreeView = { kind: 'none' };

  const actions: SlideActions = {
    setPoll: (p) => setPoll(p),
    setCalc: (v) => setCalc(v),
    setSeason: (s) => setSeason(s),
    setHotspot: (id) => setHotspot(id),
  };

  // ── Fenêtre présentateur ─────────────────────────────────
  const linkModule = Object.values(linkMods)[0];
  const link: MainLink | null = linkModule
    ? linkModule.createMainLink({ getState: () => state, onCommand: (c) => handleCommand(c) })
    : null;
  const publish = () => link?.publish(state);

  // ── 3D : quelle vue pour quelle diapo ────────────────────
  const viewFor = (index: number, step: number): ThreeView => {
    const id = DECK[index]?.id;
    if (id === '7') return { kind: 'reveal' };
    if (id === '8') return { kind: 'services', step };
    if (id === '10') return { kind: 'energy', season: state.season };
    return { kind: 'none' };
  };
  const syncThree = (instant: boolean) => {
    if (!three) return;
    const view = viewFor(state.index, state.step);
    const intro = view.kind === 'reveal' && lastView.kind === 'none';
    three.setView(view, { instant: instant || reduced, intro: intro && !instant && !reduced });
    lastView = view;
  };

  // ── Navigation ───────────────────────────────────────────
  function show(index: number, step: number, dir: 1 | -1, animate: boolean): void {
    const prev = current;
    if (prev && prev.index === index) {
      setStepTo(step, animate);
      return;
    }
    if (prev && DECK[prev.index].id === '7' && state.hotspot) {
      state = { ...state, hotspot: null };
      three?.focusHotspot(null);
    }
    state = { ...state, index, step };
    const inst = FACTORIES[index]({ index, three, state, reduced, isStatic: false, actions });
    inst.setStep(step, false);
    inst.update?.(state, false);
    const el = inst.el;
    el.classList.add('slide-live');
    const instant = !animate || reduced;
    if (!instant) el.classList.add(dir > 0 ? 'enter-right' : 'enter-left');
    slidesLayer.appendChild(el);
    if (prev) {
      prev.inst.leave?.();
      const pel = prev.inst.el;
      pel.setAttribute('aria-hidden', 'true');
      pel.classList.add('is-leaving');
      if (instant) pel.remove();
      else {
        pel.classList.add(dir > 0 ? 'exit-left' : 'exit-right');
        window.setTimeout(() => pel.remove(), 460);
      }
    }
    // Retire toute diapo restée en sortie (navigation très rapide).
    slidesLayer.querySelectorAll('.slide-live.is-leaving').forEach((n) => { if (instant && n !== el) n.remove(); });
    if (!instant) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('enter-right', 'enter-left')));
    current = { index, inst };
    updateFooter(foot, index);
    syncThree(instant);
    inst.enter?.(dir);
    const id = DECK[index].id;
    if (location.hash.slice(1) !== id) history.replaceState(null, '', `#${id}`);
    publish();
  }

  function setStepTo(step: number, animate: boolean): void {
    if (!current) return;
    const max = DECK[current.index].steps;
    const s = clamp(step, 0, max);
    state = { ...state, step: s };
    current.inst.setStep(s, animate && !reduced);
    if (DECK[current.index].three) syncThree(!animate);
    publish();
  }

  function go(index: number, step = 0, dir: 1 | -1 = 1, animate = true): void {
    const i = clamp(Math.round(index), 0, DECK.length - 1);
    show(i, clamp(step, 0, DECK[i].steps), dir, animate);
  }

  function next(): void {
    if (state.black) { setBlack(false); return; }
    const d = DECK[state.index];
    if (state.step < d.steps) setStepTo(state.step + 1, true);
    else if (state.index < DECK.length - 1) go(state.index + 1, 0, 1);
  }

  function prev(): void {
    if (state.black) { setBlack(false); return; }
    if (state.step > 0) setStepTo(state.step - 1, true);
    else if (state.index > 0) go(state.index - 1, DECK[state.index - 1].steps, -1);
  }

  // ── État partagé ─────────────────────────────────────────
  function refresh(): void {
    current?.inst.update?.(state, true);
    publish();
  }
  function setPoll(p: { a?: number; b?: number; size?: number }): void {
    const size = clamp(Math.round(p.size ?? state.poll.size), 1, 500);
    const a = clamp(Math.round(p.a ?? state.poll.a), 0, size);
    const b = clamp(Math.round(p.b ?? state.poll.b), 0, size);
    state = { ...state, poll: { a, b, size } };
    refresh();
  }
  function setCalc(v: number): void {
    state = { ...state, calc: { sales: clamp(Math.round(v), 0, 60) } };
    refresh();
  }
  function setSeason(s: Season): void {
    if (s === state.season) return;
    state = { ...state, season: s };
    if (DECK[state.index].id === '10') syncThree(false);
    refresh();
  }
  function setHotspot(id: HotspotId | null): void {
    const target = DECK[state.index].id === '7' ? id : null;
    if (target === state.hotspot) return;
    state = { ...state, hotspot: target };
    three?.focusHotspot(target);
    refresh();
  }
  function setBlack(on: boolean): void {
    state = { ...state, black: on };
    black.classList.toggle('is-on', on);
    publish();
  }

  function handleCommand(c: Command): void {
    switch (c.cmd) {
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'goto': go(c.index, c.step ?? 0, c.index >= state.index ? 1 : -1); break;
      case 'poll':
        if (c.reset) setPoll({ a: 0, b: 0 });
        else setPoll({ a: c.a, b: c.b, size: c.size });
        break;
      case 'calc': setCalc(c.sales); break;
      case 'season': setSeason(c.season); break;
      case 'black': setBlack(c.on); break;
      case 'hotspot': setHotspot(c.id); break;
    }
  }

  // ── Calques : vue d'ensemble, aide ───────────────────────
  function closeOverlays(): boolean {
    const was = overview.isOpen() || help.isOpen();
    overview.close();
    help.close();
    return was;
  }

  async function toggleFullscreen(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* plein écran refusé par le navigateur : on ignore */
    }
  }

  // ── Clavier ──────────────────────────────────────────────
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    const inField = !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
    if (state.black) {
      if (e.key !== 'Shift') { setBlack(false); e.preventDefault(); }
      return;
    }
    if (overview.isOpen() || help.isOpen()) {
      if (e.key === 'Escape' || e.key === 'g' || e.key === 'G' || e.key === '?') { closeOverlays(); e.preventDefault(); }
      return;
    }
    if (inField && e.key !== 'Escape') return;
    if (current?.inst.onKey?.(e)) { e.preventDefault(); return; }
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ': case 'Spacebar': next(); break;
      case 'ArrowLeft': case 'PageUp': prev(); break;
      case 'Home': go(0, 0, -1); break;
      case 'End': go(MAIN_COUNT - 1, 0, 1); break;
      case 'f': case 'F': void toggleFullscreen(); break;
      case 'n': case 'N': setBlack(true); break;
      case 'g': case 'G': overview.open(state.index); break;
      case 'p': case 'P': link?.openPresenter(); break;
      case 'q': case 'Q': link?.toggleQuestions(); break;
      case 'h': case 'H': setSeason(state.season === 'ete' ? 'hiver' : 'ete'); break;
      case '?': help.open(); break;
      case 'Escape': closeOverlays(); break;
      default: return;
    }
    e.preventDefault();
  });

  // ── Clic : étape suivante (sauf sur un élément interactif) ──
  app.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (state.black) { setBlack(false); return; }
    if (t.closest('button, a, input, select, textarea, label, [data-no-advance], .overlay')) return;
    if (e.button !== 0) return;
    next();
  });

  // ── Adresse : #12 garde la diapo en cours ────────────────
  window.addEventListener('hashchange', () => {
    const i = indexOfId(decodeURIComponent(location.hash.slice(1)));
    if (i >= 0 && i !== state.index) go(i, 0, i > state.index ? 1 : -1);
  });

  const startIndex = indexOfId(decodeURIComponent(location.hash.slice(1)));
  go(startIndex >= 0 ? startIndex : 0, 0, 1, false);

  // ── API de contrôle qualité (scripts/qa.mjs, make-pdf.mjs) ──
  (window as unknown as { __chamsbox: unknown }).__chamsbox = {
    ready: true,
    deck: DECK.map((d) => ({ id: d.id, name: d.name, steps: d.steps, duration: d.duration, three: d.three, part: d.part })),
    pitchSeconds: PITCH_SECONDS,
    goto: (index: number, step = 0) => go(index, step, index >= state.index ? 1 : -1, false),
    next,
    prev,
    state: () => JSON.parse(JSON.stringify(state)) as DeckState,
    setCalc,
    setPoll,
    setSeason,
    setHotspot,
    setBlack,
    command: handleCommand,
    three,
    webgl: three?.webgl ?? false,
    fontsOk,
    reduced,
    overflow: () => checkOverflow(slidesLayer),
    renderStatic: renderSlideStatic,
  };
  document.documentElement.dataset.ready = 'true';
}

/** QA : éléments qui sortent de la scène, textes coupés, contenu qui empiète sur le pied de diapo. */
function checkOverflow(layer: HTMLElement): string[] {
  const issues: string[] = [];
  const slide = layer.querySelector<HTMLElement>('.slide-live:not(.is-leaving)');
  if (!slide) return ['aucune diapo active'];
  const r0 = slide.getBoundingClientRect();
  const scale = r0.width / 1920 || 1;
  const describe = (el: Element) => {
    const cls = typeof el.className === 'string' ? el.className.split(' ').filter(Boolean).slice(0, 2).join('.') : '';
    const txt = (el.textContent ?? '').trim().slice(0, 40);
    return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''} « ${txt} »`;
  };
  slide.querySelectorAll<HTMLElement>('*').forEach((el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    if (el.closest('.s7-hotspots, .s10-overlays, .sr-only, .static-3d')) return; // positionnés sur la 3D ou invisibles
    // Bloc qui coupe son contenu (overflow: hidden), photos exceptées.
    if ((cs.overflow === 'hidden' || cs.overflowY === 'hidden') && !el.classList.contains('photo') && (el.textContent ?? '').trim()
      && el.scrollHeight > el.clientHeight + 2) {
      issues.push(`contenu coupé : ${describe(el)} (${el.scrollHeight - el.clientHeight} px de trop)`);
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    const x1 = (r.left - r0.left) / scale;
    const y1 = (r.top - r0.top) / scale;
    const x2 = (r.right - r0.left) / scale;
    const y2 = (r.bottom - r0.top) / scale;
    if (x1 < -1 || y1 < -1 || x2 > 1921 || y2 > 1081) issues.push(`hors de la scène : ${describe(el)} (${Math.round(x1)}, ${Math.round(y1)}, ${Math.round(x2)}, ${Math.round(y2)})`);
    const hasText = Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim().length > 0);
    if (hasText && y2 > 1006) issues.push(`texte sur le pied de diapo : ${describe(el)} (bas à ${Math.round(y2)} px)`);
    if (hasText && (cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) {
      issues.push(`texte coupé : ${describe(el)}`);
    }
  });
  // Chevauchements entre blocs de texte « feuilles » (aucun bloc de texte à l'intérieur).
  const candidates = Array.from(slide.querySelectorAll<HTMLElement>('p, h1, h2, li, td, th, figcaption, .hs-label'))
    .filter((el) => (el.textContent ?? '').trim() && !el.closest('.sr-only, .s7-hotspots, .s10-overlays'))
    .filter((el) => getComputedStyle(el).visibility !== 'hidden');
  const leaves = candidates.filter((el) => !candidates.some((c) => c !== el && el.contains(c)));
  const rects = leaves.map((el) => el.getBoundingClientRect());
  for (let i = 0; i < leaves.length; i++) {
    for (let j = i + 1; j < leaves.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 4 * scale && oy > 4 * scale) issues.push(`chevauchement : ${describe(leaves[i])} / ${describe(leaves[j])}`);
    }
  }
  return issues;
}
