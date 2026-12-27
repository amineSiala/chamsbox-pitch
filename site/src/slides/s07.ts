// Diapo 7 : ChamsBox, révélation en 3D (points cliquables = vrais boutons accrochés à des points 3D).
import { S7 } from '../content/screens';
import { applySteps, h } from '../dom';
import type { DeckState } from '../presenter/protocol';
import { stageScale } from '../stage';
import type { HotspotId } from '../three/api';
import { shell, static3D } from './common';
import type { SlideFactory } from './types';

export const slide07: SlideFactory = (ctx) => {
  const el = shell(ctx, 'has-3d');
  const panelLabel = h('p.s7-panel-label');
  const panelText = h('p.s7-panel-text');
  const panel = h('div.s7-panel', { 'aria-live': 'polite' }, panelLabel, panelText, h('p.s7-panel-hint', null, 'Échap : vue d\'ensemble'));
  const drag = h('div.s7-drag', { 'data-no-advance': '', 'aria-hidden': 'true' });
  const layer = h('div.s7-hotspots');

  let current: DeckState = ctx.state;
  const buttons = new Map<HotspotId, HTMLElement>();
  for (const hs of S7.hotspots) {
    const b = h('button.hs', {
      type: 'button',
      'data-id': hs.id,
      'data-no-advance': '',
      'aria-pressed': 'false',
      onclick: (e: Event) => {
        e.stopPropagation();
        ctx.actions.setHotspot(current.hotspot === hs.id ? null : hs.id);
      },
    }, h('span.hs-dot', { 'aria-hidden': 'true' }), h('span.hs-label', null, hs.label));
    buttons.set(hs.id, b);
    layer.appendChild(b);
  }

  el.append(
    h('div.s7-text', null,
      h('h1.t-geant.s7-brand', null, S7.brand),
      h('p.t-sous.s7-tagline', null, S7.tagline),
    ),
    panel,
  );
  if (ctx.isStatic) el.prepend(static3D('revelation'));
  else if (ctx.three) el.append(drag, layer);

  // Place les boutons sur les points 3D à chaque image.
  const place = () => {
    if (!ctx.three) return;
    const pts = ctx.three.getHotspotPoints();
    for (const [id, b] of buttons) {
      const p = pts[id];
      b.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      b.classList.toggle('is-hidden', !p.visible);
      b.classList.toggle('label-left', p.x > 1540);
      b.tabIndex = p.visible ? 0 : -1;
    }
  };

  // Rotation à la souris (aucun zoom à la molette).
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  drag.addEventListener('pointerdown', (e) => {
    if (!ctx.three || current.hotspot) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    drag.setPointerCapture(e.pointerId);
    drag.classList.add('is-dragging');
  });
  drag.addEventListener('pointermove', (e) => {
    if (!dragging || !ctx.three) return;
    const s = stageScale() || 1;
    ctx.three.dragBy((e.clientX - lastX) / s, (e.clientY - lastY) / s);
    lastX = e.clientX;
    lastY = e.clientY;
  });
  const stop = (e: PointerEvent) => {
    dragging = false;
    drag.classList.remove('is-dragging');
    if (drag.hasPointerCapture(e.pointerId)) drag.releasePointerCapture(e.pointerId);
  };
  drag.addEventListener('pointerup', stop);
  drag.addEventListener('pointercancel', stop);

  const render = (state: DeckState) => {
    const id = state.hotspot;
    const hs = S7.hotspots.find((x) => x.id === id);
    panel.classList.toggle('is-on', !!hs);
    el.classList.toggle('is-focused', !!hs);
    panelLabel.textContent = hs?.label ?? '';
    panelText.textContent = hs?.text ?? '';
    for (const [bid, b] of buttons) {
      b.setAttribute('aria-pressed', String(bid === id));
      b.classList.toggle('is-active', bid === id);
    }
  };
  render(ctx.state);

  let unsub: (() => void) | null = null;
  return {
    el,
    setStep: (s, a) => applySteps(el, s, a),
    update: (state) => { current = state; render(state); },
    enter: () => {
      if (ctx.three && !unsub) unsub = ctx.three.onFrame(place);
      place();
    },
    leave: () => { unsub?.(); unsub = null; },
    onKey: (e) => {
      if (e.key === 'Escape' && current.hotspot) {
        ctx.actions.setHotspot(null);
        return true;
      }
      return false;
    },
  };
};
