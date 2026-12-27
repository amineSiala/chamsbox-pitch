// Module 3D ChamsBox (diapos 7, 8 et 10) : un seul rendu WebGL derrière les diapos.
// Borne construite en code, caméra en orbite, flux d'énergie, mode secours (images PNG) et compteur ?fps.
import '../styles/three.css';
import {
  Color,
  DirectionalLight,
  HemisphereLight,
  NeutralToneMapping,
  PMREMGenerator,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
  type Object3D,
  type Texture,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadFonts } from '../fonts';
import type {
  EnergyAnchor,
  HotspotId,
  RenderName,
  SetViewOptions,
  StagePoint,
  ThreeController,
  ThreeInitOptions,
  ThreeView,
} from './api';
import { ANCHORS, HOTSPOTS, ROOF, deg } from './constants';
import { buildEnergy, sunPosition, type EnergyFlow } from './energy';
import { buildModel, type ChamsModel } from './model';
import {
  FOCUS_RIGS,
  RIG_ENERGY,
  RIG_REVEAL,
  RIG_SERVICES,
  applyRig,
  cloneRig,
  copyRig,
  easeInOutCubic,
  easeOutCubic,
  introRig,
  lerpRig,
  toStage,
  type Rig,
} from './rig';
import { createSunUniform } from './shade';

/** Rendus de secours capturés par la QA (src/assets/renders/<nom>.png). */
const RENDERS = import.meta.glob<string>('../assets/renders/*.png', { eager: true, query: '?url', import: 'default' });

const TAU = Math.PI * 2;
const EL_MIN = deg(4);
const EL_MAX = deg(40);
/** Lumière principale chaude venant du haut à gauche de la caméra ; douce lumière d'appoint à droite. */
const KEY_REL = new Vector3(-0.4, 0.92, 0.24).normalize();
const FILL_REL = new Vector3(0.9, 0.22, 0.35).normalize();
const KEY_I = 2.4;
const KEY_ETE = new Color('#FFF1DC');
const KEY_HIVER = new Color('#E9EEF5');

type Weights = { energy: number; winter: number; lockers: number; antenna: number; fridge: number; led: number };
const KEYS: (keyof Weights)[] = ['energy', 'winter', 'lockers', 'antenna', 'fridge', 'led'];

interface Transition {
  from: Rig;
  p: number;
  dur: number;
  ease: (k: number) => number;
  intro: boolean;
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const approach = (v: number, target: number, step: number): number =>
  v < target ? Math.min(target, v + step) : Math.max(target, v - step);

/** Direction relative à la caméra (droite, haut, vers la caméra) → monde, pour un azimut donné. */
function relToWorld(rel: Vector3, az: number, out: Vector3): Vector3 {
  const c = Math.cos(az);
  const s = Math.sin(az);
  return out.set(rel.x * c + rel.z * s, rel.y, -rel.x * s + rel.z * c);
}

function getContext(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  try {
    return canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }
}

function renderNameFor(v: ThreeView): RenderName | null {
  if (v.kind === 'reveal') return 'revelation';
  if (v.kind === 'services') return v.step >= 3 ? 'services-3' : v.step === 2 ? 'services-2' : 'services-1';
  if (v.kind === 'energy') return v.season === 'hiver' ? 'energie-hiver' : 'energie-ete';
  return null;
}

function normView(v: ThreeView): ThreeView {
  if (v.kind === 'services') return { kind: 'services', step: clamp(Math.round(v.step) || 0, 0, 4) };
  if (v.kind === 'energy') return { kind: 'energy', season: v.season === 'hiver' ? 'hiver' : 'ete' };
  return v;
}

export async function createThree(opts: ThreeInitOptions): Promise<ThreeController> {
  const { canvas } = opts;
  const gl = opts.forceFallback ? null : getContext(canvas);
  let renderer: WebGLRenderer | null = null;
  if (gl) {
    try {
      renderer = new WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, stencil: true });
    } catch {
      renderer = null;
    }
  }
  const webgl = renderer !== null;
  canvas.style.opacity = '0';

  // ── État ──────────────────────────────────────────────────────────────
  let view: ThreeView = { kind: 'none' };
  let focused: HotspotId | null = null;
  let reduced = opts.reducedMotion;
  let frozen = false;
  let disposed = false;
  let time = 0;
  let flowTime = 0;
  let lastNow = 0;
  let spinYaw = 0;
  let spinSpeed = 0;
  let pitch = 0;
  let lastDrag = -1e9;
  let snapW = true;
  let trans: Transition | null = null;
  let fadeUntil = 0;
  let aspect = 16 / 9;
  const w: Weights = { energy: 0, winter: 0, lockers: 0, antenna: 0, fridge: 0.4, led: 0.85 };
  const wt: Weights = { ...w };
  const cur = cloneRig(RIG_REVEAL);
  const tgt = cloneRig(RIG_REVEAL);
  const camera = new PerspectiveCamera(26, aspect, 0.3, 80);
  applyRig(camera, cur, aspect);
  const sunPos = sunPosition(aspect);
  const roofCenter = ROOF.origin.clone();
  const sunDir = new Vector3();
  const keyDir = new Vector3();
  const fillDir = new Vector3();
  const tmp = new Vector3();
  const tmp2 = new Vector3();
  const frameCbs = new Set<() => void>();
  sunDir.copy(sunPos).sub(roofCenter).normalize();

  // ── Scène (WebGL seulement) ───────────────────────────────────────────
  let scene: Scene | null = null;
  let model: ChamsModel | null = null;
  let energy: EnergyFlow | null = null;
  let envTex: Texture | null = null;
  let pmrem: PMREMGenerator | null = null;
  const sunU = createSunUniform();
  const key = new DirectionalLight(KEY_ETE, KEY_I);
  const fill = new DirectionalLight('#E8EFF3', 0.55);
  const hemi = new HemisphereLight('#FFFFFF', '#D3CBB9', 0.75);

  if (renderer) {
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    await loadFonts();
    scene = new Scene();
    pmrem = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    envTex = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = 0.5;
    scene.add(key, fill, hemi); // la lumière principale doit rester la première (ombres analytiques)
    model = buildModel(sunU, renderer.capabilities.getMaxAnisotropy());
    energy = buildEnergy(sunPos);
    scene.add(model.root, energy.root);
    // Précompile tous les shaders (objets cachés compris) pour éviter un à-coup au premier affichage.
    const hidden: Object3D[] = [];
    scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
    });
    try {
      await renderer.compileAsync(scene, camera);
    } catch {
      /* la compilation se fera au premier rendu */
    }
    for (const o of hidden) o.visible = false;
  }

  // ── Secours sans WebGL : image PNG de la vue, ou texte sobre ─────────
  let fbBox: HTMLDivElement | null = null;
  let fbImg: HTMLImageElement | null = null;
  if (!webgl) {
    fbBox = document.createElement('div');
    fbBox.className = 'three-fallback';
    fbBox.style.opacity = '0';
    fbImg = document.createElement('img');
    fbImg.className = 'three-fallback__img';
    fbImg.alt = 'La borne ChamsBox : toit solaire, casiers, écran et frigo';
    fbImg.decoding = 'async';
    const msg = document.createElement('p');
    msg.className = 'three-fallback__msg';
    msg.textContent = 'Vue 3D indisponible';
    fbBox.append(fbImg, msg);
    opts.fallbackHost.append(fbBox);
  }
  const showFallbackImage = () => {
    if (!fbBox || !fbImg) return;
    const name = renderNameFor(view);
    if (!name) return;
    const url = Object.entries(RENDERS).find(([p]) => p.endsWith(`/${name}.png`))?.[1] ?? null;
    if (url) {
      if (fbImg.getAttribute('src') !== url) fbImg.src = url;
      fbBox.dataset.state = 'image';
    } else {
      fbImg.removeAttribute('src');
      fbBox.dataset.state = 'message';
    }
  };

  // ── Compteur ?fps ─────────────────────────────────────────────────────
  let fpsEl: HTMLDivElement | null = null;
  let fpsFrames = 0;
  let fpsT0 = 0;
  if (opts.showFps) {
    fpsEl = document.createElement('div');
    fpsEl.className = 'three-fps';
    fpsEl.textContent = webgl ? '… i/s' : 'secours';
    document.body.append(fpsEl);
  }
  const fpsTick = (now: number) => {
    if (!fpsEl) return;
    if (!fpsT0) fpsT0 = now;
    fpsFrames++;
    if (now - fpsT0 >= 500) {
      fpsEl.textContent = `${Math.round((fpsFrames * 1000) / (now - fpsT0))} i/s`;
      fpsFrames = 0;
      fpsT0 = now;
    }
  };

  // ── Vues, cibles et caméra ────────────────────────────────────────────
  function setTargets(): void {
    const k = view.kind;
    const step = view.kind === 'services' ? view.step : -1;
    wt.energy = k === 'energy' ? 1 : 0;
    wt.winter = view.kind === 'energy' && view.season === 'hiver' ? 1 : 0;
    wt.lockers = step >= 1 ? 1 : 0;
    wt.antenna = step >= 2 ? 1 : 0;
    wt.fridge = step >= 3 ? 1 : k === 'services' ? 0.04 : k === 'energy' ? 0.35 : 0.5;
    wt.led = k === 'services' ? 0.25 : 0.85;
  }

  function baseRig(): Rig {
    if (view.kind === 'reveal') return focused && webgl ? FOCUS_RIGS[focused] : RIG_REVEAL;
    if (view.kind === 'services') return RIG_SERVICES;
    if (view.kind === 'energy') return RIG_ENERGY;
    return RIG_REVEAL;
  }

  function targetRig(out: Rig): Rig {
    copyRig(baseRig(), out);
    if (view.kind === 'reveal' && !(focused && webgl)) {
      out.az += spinYaw;
      out.el = clamp(out.el + pitch, EL_MIN, EL_MAX);
    } else if (view.kind === 'services' && !reduced && !frozen) {
      out.az += deg(2.5) * Math.sin((time * TAU) / 18);
    }
    return out;
  }

  function snapCamera(): void {
    trans = null;
    targetRig(tgt);
    copyRig(tgt, cur);
    applyRig(camera, cur, aspect);
  }

  function advance(dt: number): void {
    time += dt;
    for (const k of KEYS) w[k] = snapW ? wt[k] : approach(w[k], wt[k], k === 'energy' ? dt / 1.1 : dt / 0.55);
    snapW = false;
    flowTime += dt * (1 - 0.55 * w.winter);
    const canSpin = view.kind === 'reveal' && !focused && !trans && !reduced && !frozen && time - lastDrag > 3;
    spinSpeed += ((canSpin ? -TAU / 40 : 0) - spinSpeed) * (1 - Math.exp(-dt / 0.9));
    spinYaw += spinSpeed * dt;
    if (canSpin) pitch *= Math.exp(-dt / 1.8);
    if (view.kind !== 'none') {
      targetRig(tgt);
      if (trans) {
        trans.p = Math.min(1, trans.p + dt / trans.dur);
        if (trans.p >= 1) {
          trans = null;
          copyRig(tgt, cur);
        } else lerpRig(trans.from, tgt, trans.ease(trans.p), cur);
      } else copyRig(tgt, cur);
    }
    applyRig(camera, cur, aspect);
  }

  function updateScene(): void {
    if (!model || !energy) return;
    relToWorld(KEY_REL, cur.az, keyDir);
    if (w.energy > 0) keyDir.lerp(sunDir, 0.15 * w.energy).normalize();
    // Composantes jamais nulles (division dans le shader d'ombre).
    keyDir.set(keyDir.x || 1e-4, keyDir.y || 1e-4, keyDir.z || 1e-4);
    sunU.value.copy(keyDir);
    key.position.copy(keyDir).multiplyScalar(12);
    relToWorld(FILL_REL, cur.az, fillDir);
    fill.position.copy(fillDir).multiplyScalar(12);
    key.intensity = KEY_I * (1 - 0.42 * w.winter);
    key.color.copy(KEY_ETE).lerp(KEY_HIVER, w.winter);

    const still = reduced || frozen;
    const pulse = still ? 1 : 0.5 + 0.5 * Math.sin((time * TAU) / 1.6);
    const ph = (i: number): number => (still ? [0.2, 0.5, 0.8][i] : (time / 2.4 + i / 3) % 1);
    model.update(
      {
        body: 1 - 0.75 * w.energy,
        inner: smooth(0.15, 0.85, w.energy),
        dots: w.led + (1 - w.led) * w.lockers * (0.55 + 0.45 * pulse),
        halo: w.lockers * (0.3 + 0.7 * pulse),
        antenna: w.antenna,
        waves: [ph(0), ph(1), ph(2)],
        fridge: w.fridge,
        battery: 4 - 2 * w.winter,
      },
      camera,
    );
    energy.update({
      w: w.energy,
      winter: w.winter,
      particles: reduced ? 0 : smooth(0.4, 1, w.energy),
      arrows: reduced ? w.energy : 0,
      flowTime,
    });
  }

  function emit(): void {
    for (const cb of Array.from(frameCbs)) cb();
  }
  let emitQueued = 0;
  function emitSoon(): void {
    if (emitQueued || disposed) return;
    emitQueued = requestAnimationFrame(() => {
      emitQueued = 0;
      emit();
    });
  }

  function render(): void {
    if (!renderer || !scene) return;
    updateScene();
    renderer.render(scene, camera);
    fpsTick(performance.now());
    emit();
  }

  // ── Boucle : seulement si une vue 3D est affichée et l'onglet visible ──
  let raf = 0;
  const wantLoop = (): boolean =>
    webgl && !disposed && document.visibilityState === 'visible' && (view.kind !== 'none' || performance.now() < fadeUntil);
  function tick(now: number): void {
    raf = 0;
    if (!wantLoop()) return;
    raf = requestAnimationFrame(tick);
    const dt = lastNow ? clamp((now - lastNow) / 1000, 0, 0.05) : 0;
    lastNow = now;
    advance(frozen ? 0 : dt);
    render();
  }
  function ensureLoop(): void {
    if (!raf && wantLoop()) {
      lastNow = 0;
      raf = requestAnimationFrame(tick);
    }
  }
  const onVisibility = () => ensureLoop();
  document.addEventListener('visibilitychange', onVisibility);

  function setShown(on: boolean, instant: boolean): void {
    const el: HTMLElement | null = webgl ? canvas : fbBox;
    if (!el) return;
    el.style.transition = instant ? 'none' : 'opacity 400ms ease';
    el.style.opacity = on ? '1' : '0';
    fadeUntil = on || instant ? 0 : performance.now() + 420;
  }

  // ── Contrat ───────────────────────────────────────────────────────────
  function setView(v: ThreeView, o: SetViewOptions = {}): void {
    if (disposed) return;
    const prevKind = view.kind;
    const prevBase = baseRig();
    view = normView(v);
    if (view.kind !== 'reveal') focused = null;
    setTargets();
    const instant = !!o.instant || reduced || frozen;
    if (view.kind === 'none') {
      setShown(false, instant);
      ensureLoop();
      emitSoon();
      return;
    }
    if (view.kind === 'reveal' && prevKind !== 'reveal') {
      spinYaw = 0;
      pitch = 0;
      spinSpeed = 0;
      lastDrag = -1e9;
    }
    if (!webgl) {
      snapW = true;
      snapCamera();
      showFallbackImage();
    } else if (view.kind === 'reveal' && o.intro && !instant) {
      if (prevKind === 'none') snapW = true;
      trans = { from: introRig(), p: 0, dur: 1.6, ease: easeOutCubic, intro: true };
    } else if (instant || prevKind === 'none') {
      snapW = true;
      snapCamera();
    } else if (baseRig() !== prevBase) {
      trans = { from: cloneRig(cur), p: 0, dur: 1.3, ease: easeInOutCubic, intro: false };
    }
    setShown(true, instant);
    ensureLoop();
    emitSoon();
  }

  function focusHotspot(id: HotspotId | null): void {
    if (disposed) return;
    if (view.kind !== 'reveal') {
      focused = null;
      return;
    }
    if (id === focused) return;
    focused = id;
    spinYaw = 0;
    pitch = 0;
    spinSpeed = 0;
    if (webgl) {
      if (reduced || frozen) snapCamera();
      else trans = { from: cloneRig(cur), p: 0, dur: id ? 1.1 : 1.2, ease: easeInOutCubic, intro: false };
    }
    emitSoon();
  }

  function project(p: Vector3, n: Vector3 | null, show: boolean): StagePoint {
    const s = toStage(p, camera, tmp);
    let visible = show && s.inside;
    if (visible && n) visible = n.dot(tmp2.copy(camera.position).sub(p).normalize()) > 0.18;
    return { x: s.x, y: s.y, visible };
  }

  function getHotspotPoints(): Record<HotspotId, StagePoint> {
    const show = view.kind !== 'none';
    const out = {} as Record<HotspotId, StagePoint>;
    for (const id of Object.keys(HOTSPOTS) as HotspotId[]) out[id] = project(HOTSPOTS[id].p, HOTSPOTS[id].n, show);
    return out;
  }

  function getEnergyAnchors(): Record<EnergyAnchor, StagePoint> {
    const show = view.kind === 'energy';
    return {
      soleil: project(sunPos, null, show),
      production: project(ANCHORS.production, null, show),
      consommation: project(ANCHORS.consommation, null, show),
      batterie: project(ANCHORS.batterie, null, show),
    };
  }

  function resize(r: { left: number; top: number; width: number; height: number }): void {
    if (disposed || !(r.width > 0) || !(r.height > 0)) return;
    const a = r.width / r.height;
    if (Math.abs(a - aspect) > 1e-4) {
      aspect = a;
      const before = sunPos.clone();
      sunPosition(aspect, sunPos);
      sunDir.copy(sunPos).sub(roofCenter).normalize();
      if (energy && before.distanceTo(sunPos) > 1e-3) energy.setSun(sunPos);
    }
    if (renderer) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(r.width, r.height, false);
    }
    applyRig(camera, cur, aspect);
    if (renderer && view.kind !== 'none') render();
    else emitSoon();
  }

  function dragBy(dx: number, dy: number): void {
    if (!webgl || view.kind !== 'reveal' || focused || trans?.intro) return;
    spinYaw -= dx * 0.0065;
    pitch = clamp(pitch + dy * 0.004, EL_MIN - RIG_REVEAL.el, EL_MAX - RIG_REVEAL.el);
    spinSpeed = 0;
    lastDrag = time;
  }

  function onFrame(cb: () => void): () => void {
    frameCbs.add(cb);
    emitSoon();
    return () => {
      frameCbs.delete(cb);
    };
  }

  function setReducedMotion(on: boolean): void {
    reduced = on;
    if (on) {
      snapW = true;
      spinSpeed = 0;
      if (view.kind !== 'none') snapCamera();
    }
  }

  function setFrozen(on: boolean): void {
    frozen = on;
    if (on) {
      spinYaw = 0;
      pitch = 0;
      spinSpeed = 0;
      flowTime = 0;
      time = 0;
      snapW = true;
      if (view.kind !== 'none') snapCamera();
    }
  }

  async function capture(): Promise<string | null> {
    if (!renderer) return null;
    advance(0);
    render();
    return canvas.toDataURL('image/png');
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    if (emitQueued) cancelAnimationFrame(emitQueued);
    document.removeEventListener('visibilitychange', onVisibility);
    frameCbs.clear();
    model?.dispose();
    energy?.dispose();
    envTex?.dispose();
    pmrem?.dispose();
    renderer?.dispose();
    fpsEl?.remove();
    fbBox?.remove();
  }

  return {
    get webgl() {
      return webgl;
    },
    get focused() {
      return focused;
    },
    setView,
    focusHotspot,
    getHotspotPoints,
    getEnergyAnchors,
    resize,
    dragBy,
    onFrame,
    setReducedMotion,
    setFrozen,
    capture,
    dispose,
  };
}
