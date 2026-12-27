// Banc de test de la 3D (hors build, servi par `npx vite` : /three-lab.html).
// Boutons : vues, étapes, saisons, points approchés, glisser simulé, gel, mouvement réduit, repères.
// Paramètres : ?nogl (secours), ?fps, ?reduced, ?clean (sans panneau, pour les captures).
import type { EnergyAnchor, HotspotId, ThreeController, ThreeView } from './api';
import { createThree } from './index';

export interface LabConfig {
  view?: ThreeView;
  intro?: boolean;
  instant?: boolean;
  focus?: HotspotId | null;
  frozen?: boolean;
  reduced?: boolean;
  overlay?: boolean;
  drag?: [number, number];
}

interface LabApi {
  ctrl: ThreeController;
  apply(cfg: LabConfig): Promise<void>;
  frames(n?: number): Promise<void>;
}

const HOTSPOT_IDS: HotspotId[] = ['panneaux', 'antenne', 'casiers', 'ecran', 'frigo'];
const ANCHOR_IDS: EnergyAnchor[] = ['soleil', 'production', 'consommation', 'batterie'];
const ZONES: Record<string, [number, number, number, number]> = {
  reveal: [1010, 110, 1792, 990],
  services: [1000, 110, 1792, 990],
  energy: [835, 110, 1792, 990],
};

const frames = (n = 2): Promise<void> =>
  new Promise((res) => {
    const step = (k: number) => (k <= 0 ? res() : requestAnimationFrame(() => step(k - 1)));
    step(n);
  });

async function main(): Promise<void> {
  const params = new URLSearchParams(location.search);
  if (params.has('clean')) document.body.classList.add('clean');
  const canvas = document.getElementById('c3d') as HTMLCanvasElement;
  const fallback = document.getElementById('fallback') as HTMLDivElement;
  const overlay = document.getElementById('overlay') as HTMLDivElement;
  const panel = document.getElementById('panel') as HTMLDivElement;

  const ctrl = await createThree({
    canvas,
    fallbackHost: fallback,
    reducedMotion: params.has('reduced'),
    forceFallback: params.has('nogl'),
    showFps: params.has('fps'),
  });

  let scale = 1;
  const fit = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    scale = Math.min(vw / 1920, vh / 1080);
    const width = 1920 * scale;
    const height = 1080 * scale;
    const left = (vw - width) / 2;
    const top = (vh - height) / 2;
    for (const el of [canvas, fallback, overlay]) {
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
      el.style.width = `${width}px`;
      el.style.height = `${height}px`;
    }
    ctrl.resize({ left, top, width, height });
  };
  fit();
  window.addEventListener('resize', fit);

  // Repères : points cliquables, ancres (avec la place d'une étiquette de 330 px), zone de la diapo.
  let view: ThreeView = { kind: 'none' };
  let showOverlay = false;
  let frozen = false;
  let reduced = params.has('reduced');
  const marker = (name: string, cls: string) => {
    const el = document.createElement('div');
    el.className = `mk ${cls}`;
    el.innerHTML = `<i></i><span>${name}</span>`;
    overlay.append(el);
    return el;
  };
  const hm = new Map(HOTSPOT_IDS.map((id) => [id, marker(id, 'hot')] as const));
  const am = new Map(ANCHOR_IDS.map((id) => [id, marker(id, 'anchor')] as const));
  for (const id of ['production', 'consommation', 'batterie'] as EnergyAnchor[]) {
    const box = document.createElement('b');
    box.style.left = `${26}px`;
    box.style.top = id === 'batterie' ? '14px' : '-22px';
    am.get(id)?.append(box);
  }
  const zone = document.createElement('div');
  zone.className = 'zone';
  overlay.append(zone);
  const place = () => {
    overlay.style.display = showOverlay ? 'block' : 'none';
    if (!showOverlay) return;
    const s = scale;
    const hp = ctrl.getHotspotPoints();
    for (const [id, el] of hm) {
      const p = hp[id];
      el.style.display = view.kind === 'reveal' ? 'block' : 'none';
      el.style.transform = `translate(${p.x * s}px, ${p.y * s}px)`;
      el.classList.toggle('off', !p.visible);
    }
    const ap = ctrl.getEnergyAnchors();
    for (const [id, el] of am) {
      const p = ap[id];
      el.style.display = view.kind === 'energy' ? 'block' : 'none';
      el.style.transform = `translate(${p.x * s}px, ${p.y * s}px)`;
      el.classList.toggle('off', !p.visible);
      const b = el.querySelector('b');
      if (b) {
        b.style.width = `${330 * s}px`;
        b.style.height = `${44 * s}px`;
      }
    }
    const z = ZONES[view.kind];
    zone.style.display = z ? 'block' : 'none';
    if (z) Object.assign(zone.style, { left: `${z[0] * s}px`, top: `${z[1] * s}px`, width: `${(z[2] - z[0]) * s}px`, height: `${(z[3] - z[1]) * s}px` });
  };
  ctrl.onFrame(place);

  const apply = async (cfg: LabConfig): Promise<void> => {
    if (cfg.reduced !== undefined) {
      reduced = cfg.reduced;
      ctrl.setReducedMotion(reduced);
    }
    if (cfg.frozen !== undefined) {
      frozen = cfg.frozen;
      ctrl.setFrozen(frozen);
    }
    if (cfg.overlay !== undefined) showOverlay = cfg.overlay;
    if (cfg.view) {
      view = cfg.view;
      ctrl.setView(cfg.view, { instant: cfg.instant, intro: cfg.intro });
    }
    if (cfg.focus !== undefined) ctrl.focusHotspot(cfg.focus);
    // Le glisser vient en dernier : setFrozen(true) remettrait la pose de référence.
    if (cfg.drag) ctrl.dragBy(cfg.drag[0], cfg.drag[1]);
    await frames(3);
    place();
    refresh();
  };

  // Panneau de boutons.
  const buttons: { el: HTMLButtonElement; on: () => boolean }[] = [];
  const btn = (label: string, run: () => void, on: () => boolean = () => false) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.addEventListener('click', () => {
      run();
      refresh();
    });
    panel.append(el);
    buttons.push({ el, on });
  };
  const sep = () => panel.append(document.createElement('hr'));
  const refresh = () => {
    for (const b of buttons) b.el.classList.toggle('on', b.on());
  };
  const same = (v: ThreeView) => JSON.stringify(v) === JSON.stringify(view);
  const views: [string, ThreeView][] = [
    ['aucune', { kind: 'none' }],
    ['révélation', { kind: 'reveal' }],
    ...[0, 1, 2, 3, 4].map((s): [string, ThreeView] => [`services ${s}`, { kind: 'services', step: s }]),
    ['énergie été', { kind: 'energy', season: 'ete' }],
    ['énergie hiver', { kind: 'energy', season: 'hiver' }],
  ];
  btn('révélation + arrivée', () => void apply({ view: { kind: 'reveal' }, intro: true }));
  for (const [label, v] of views) btn(label, () => void apply({ view: v }), () => same(v));
  sep();
  for (const id of HOTSPOT_IDS) btn(id, () => void apply({ focus: ctrl.focused === id ? null : id }), () => ctrl.focused === id);
  btn('vue d’ensemble', () => void apply({ focus: null }));
  btn('◀ glisser', () => void apply({ drag: [-160, 0] }));
  btn('glisser ▶', () => void apply({ drag: [160, 0] }));
  btn('▲', () => void apply({ drag: [0, -60] }));
  btn('▼', () => void apply({ drag: [0, 60] }));
  sep();
  btn('figer', () => void apply({ frozen: !frozen }), () => frozen);
  btn('mouvement réduit', () => void apply({ reduced: !reduced }), () => reduced);
  btn('repères', () => void apply({ overlay: !showOverlay }), () => showOverlay);
  btn('capture PNG', () => {
    void ctrl.capture().then((url) => {
      if (url) window.open(url, '_blank');
    });
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') void apply({ focus: null });
    if ((e.key === 'h' || e.key === 'H') && view.kind === 'energy') {
      void apply({ view: { kind: 'energy', season: view.season === 'ete' ? 'hiver' : 'ete' } });
    }
  });
  refresh();

  const api: LabApi = { ctrl, apply, frames };
  (window as unknown as { __threeLab: LabApi }).__threeLab = api;
  await apply({ view: { kind: 'reveal' }, intro: !params.has('clean') });
}

void main();
