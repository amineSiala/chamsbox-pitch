// La borne ChamsBox construite en code : dalle, corps lin à bandes pin, toit solaire incliné, mât et antenne,
// face avant (8 casiers, écran, frigo vitré avec bouteilles), « ChamsBox » sur les côtés, batterie et routeur dedans.
import {
  AlwaysStencilFunc,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  KeepStencilOp,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NotEqualStencilFunc,
  PlaneGeometry,
  PointLight,
  ReplaceStencilOp,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Camera,
  type Material,
  type MeshStandardMaterialParameters,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BATTERY, BODY, COL, FRIDGE, FRONT_Z, LOCKERS, MAST, ROOF, ROOF_TOP, ROUTER, SCREEN, SLAB, roofToWorld } from './constants';
import { groundMaterial, patchShade, type ShadeMode, type SunUniform } from './shade';
import {
  backTexture,
  cellsTexture,
  concreteTexture,
  lockerTexture,
  radialTexture,
  screenTexture,
  sideTextures,
  type DoorRect,
} from './textures';

export interface ModelState {
  /** Opacité du corps (1, puis 0,25 en vue énergie). */
  body: number;
  /** Batterie et routeur (0 → 1). */
  inner: number;
  /** Luminosité des voyants des casiers (0..1). */
  dots: number;
  /** Halo des voyants (0..1). */
  halo: number;
  /** Antenne éclairée (0..1). */
  antenna: number;
  /** Phases des 3 ondes de l'antenne (0..1). */
  waves: [number, number, number];
  /** Lumière intérieure du frigo (0..1). */
  fridge: number;
  /** Segments allumés de la jauge de batterie (0..4). */
  battery: number;
}

export interface ChamsModel {
  root: Group;
  update(s: ModelState, camera: Camera): void;
  dispose(): void;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function box(w: number, h: number, d: number, x: number, y: number, z: number): BufferGeometry {
  return new BoxGeometry(w, h, d).translate(x, y, z);
}

function rbox(w: number, h: number, d: number, r: number, x: number, y: number, z: number, seg = 2): BufferGeometry {
  return new RoundedBoxGeometry(w, h, d, seg, r).translate(x, y, z);
}

/** Fusionne des géométries (toutes indexées ou toutes converties). */
function merge(list: BufferGeometry[]): BufferGeometry {
  const mixed = list.some((g) => !g.index) && list.some((g) => g.index);
  const src = mixed ? list.map((g) => (g.index ? g.toNonIndexed() : g)) : list;
  const out = mergeGeometries(src, false);
  for (const g of new Set([...list, ...src])) g.dispose();
  return out;
}

function colored(g: BufferGeometry, c: Color): BufferGeometry {
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = c.r;
    a[i * 3 + 1] = c.g;
    a[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new BufferAttribute(a, 3));
  return g;
}

/** Poutre de section carrée entre deux points. */
function beam(a: Vector3, b: Vector3, t: number): BufferGeometry {
  const g = new BoxGeometry(t, t, a.distanceTo(b));
  const m = new Matrix4().lookAt(a, b, new Vector3(0, 1, 0));
  m.setPosition(new Vector3().addVectors(a, b).multiplyScalar(0.5));
  return g.applyMatrix4(m);
}

/** Hauteur (monde) d'un point du repère du toit situé à la profondeur monde zw. */
function roofYAt(zw: number, ly: number): number {
  const c = Math.cos(ROOF.tilt);
  const s = Math.sin(ROOF.tilt);
  const lz = (zw - ROOF.origin.z - ly * s) / c;
  return ROOF.origin.y + ly * c - lz * s;
}

export function buildModel(sun: SunUniform, aniso: number): ChamsModel {
  const root = new Group();
  root.name = 'ChamsBox';
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(o: T): T => {
    trash.push(o);
    return o;
  };
  /** Matériaux du corps : ils passent à 25 % d'opacité en vue énergie. */
  const fades: { m: Material; base: number; dw: boolean }[] = [];

  const add = (geo: BufferGeometry, mat: Material, order = 0, parent: Group = root): Mesh => {
    keep(geo);
    const m = new Mesh(geo, mat);
    m.renderOrder = order;
    m.matrixAutoUpdate = false;
    parent.add(m);
    return m;
  };
  const bodyMat = (p: MeshStandardMaterialParameters, mode: ShadeMode | null = 0, dw = true): MeshStandardMaterial => {
    const m = keep(new MeshStandardMaterial({ transparent: true, ...p }));
    if (mode !== null) patchShade(m, mode, sun);
    fades.push({ m, base: m.opacity, dw });
    return m;
  };
  const structMat = (p: MeshStandardMaterialParameters, mode: ShadeMode = 2): MeshStandardMaterial => {
    const m = keep(new MeshStandardMaterial(p));
    patchShade(m, mode, sun);
    return m;
  };

  const Z = FRONT_Z;

  // ── Dalle de béton et sol (ombres seulement) ─────────────────────────
  const concrete = keep(concreteTexture());
  add(rbox(SLAB.w, SLAB.h, SLAB.d, 0.008, 0, SLAB.h / 2, 0), structMat({ color: COL.beton, roughness: 0.95, map: concrete }, 1));
  add(new PlaneGeometry(11, 11).rotateX(-Math.PI / 2).translate(0.2, 0.0008, -0.3), keep(groundMaterial(sun)), 0);

  // ── Corps : coque lin (percée par le stencil à l'ouverture du frigo), bandeau et socle pin ──
  const shellH = BODY.y1 - BODY.shellY0;
  const mShell = bodyMat({ color: COL.lin, roughness: 0.62 });
  mShell.stencilWrite = true;
  mShell.stencilRef = 1;
  mShell.stencilFunc = NotEqualStencilFunc;
  mShell.stencilFail = KeepStencilOp;
  mShell.stencilZFail = KeepStencilOp;
  mShell.stencilZPass = KeepStencilOp;
  add(rbox(BODY.w, shellH, BODY.d, BODY.r, 0, BODY.shellY0 + shellH / 2, 0, 4), mShell, 1);
  add(
    merge([
      rbox(BODY.w + 0.006, 0.12, BODY.d + 0.006, BODY.r + 0.003, 0, BODY.y1 + 0.002 - 0.06, 0, 3),
      rbox(BODY.w - 0.06, BODY.shellY0 - BODY.y0, BODY.d - 0.06, 0.01, 0, (BODY.y0 + BODY.shellY0) / 2, 0),
    ]),
    bodyMat({ color: COL.pin, roughness: 0.55 }),
    2,
  );

  // ── Casiers : 6 petits, 2 grands en bas ──────────────────────────────
  const doors: DoorRect[] = [];
  const colW = (LOCKERS.x1 - LOCKERS.x0 - LOCKERS.gap) / 2;
  const smallH = (LOCKERS.y1 - (LOCKERS.y0 + LOCKERS.bigH + LOCKERS.gap) - 2 * LOCKERS.gap) / 3;
  let n = 1;
  for (let r = 0; r < 4; r++) {
    const big = r === 3;
    const y1 = big ? LOCKERS.y0 + LOCKERS.bigH : LOCKERS.y1 - r * (smallH + LOCKERS.gap);
    const y0 = big ? LOCKERS.y0 : y1 - smallH;
    for (let c = 0; c < 2; c++) {
      const x0 = LOCKERS.x0 + c * (colW + LOCKERS.gap);
      doors.push({ x0, x1: x0 + colW, y0, y1, n: n++, big });
    }
  }
  const lx = (LOCKERS.x0 + LOCKERS.x1) / 2;
  const ly = (LOCKERS.y0 + LOCKERS.y1) / 2;
  const fx = (FRIDGE.x0 + FRIDGE.x1) / 2;
  add(
    box(LOCKERS.x1 - LOCKERS.x0 + 0.012, LOCKERS.y1 - LOCKERS.y0 + 0.012, 0.004, lx, ly, Z + 0.002),
    bodyMat({ color: COL.joint, roughness: 0.75 }),
    2,
  );
  const doorGeos = doors.map((d) => box(d.x1 - d.x0, d.y1 - d.y0, 0.012, (d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, Z + 0.01));
  doorGeos.push(box(FRIDGE.x1 - FRIDGE.x0, FRIDGE.dryY1 - FRIDGE.dryY0, 0.012, fx, (FRIDGE.dryY0 + FRIDGE.dryY1) / 2, Z + 0.01));
  add(merge(doorGeos), bodyMat({ color: COL.porte, roughness: 0.5 }), 3);
  add(
    new PlaneGeometry(LOCKERS.x1 - LOCKERS.x0, LOCKERS.y1 - LOCKERS.y0).translate(lx, ly, Z + 0.0163),
    bodyMat({ map: keep(lockerTexture(doors)), roughness: 0.5 }, 0, false),
    4,
  );

  // Voyants : pin = libre, ambre = en charge (casiers 2 et 7).
  const ledCol = doors.map((d) => new Color(d.n === 2 || d.n === 7 ? COL.ambre : COL.pin));
  const ledPos = doors.map((d) => new Vector3(d.x1 - 0.03, d.y1 - 0.032, 0));
  const mDots = keep(new MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true }));
  add(merge(ledPos.map((p, i) => colored(new CircleGeometry(0.012, 20).translate(p.x, p.y, Z + 0.0172), ledCol[i]))), mDots, 5);
  const haloTex = keep(radialTexture(64, [[0, 0.95], [0.25, 0.5], [1, 0]]));
  const mHalo = keep(
    new MeshBasicMaterial({ map: haloTex, vertexColors: true, toneMapped: false, transparent: true, depthWrite: false, opacity: 0 }),
  );
  add(merge(ledPos.map((p, i) => colored(new PlaneGeometry(0.13, 0.13).translate(p.x, p.y, Z + 0.0167), ledCol[i]))), mHalo, 5);
  // Diapo 8, étape « recharge » : les portes des casiers se teintent de vert pin et le bloc reçoit un liseré,
  // pour que « les casiers s'éclairent » se voie du fond de la salle (même pulsation que les voyants).
  const mDoorGlow = keep(new MeshBasicMaterial({ color: COL.pin, toneMapped: false, transparent: true, depthWrite: false, opacity: 0 }));
  add(
    merge(doors.map((d) => new PlaneGeometry(d.x1 - d.x0 - 0.008, d.y1 - d.y0 - 0.008).translate((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, Z + 0.0169))),
    mDoorGlow,
    5,
  );
  const lw = 0.012;
  const mLockerFrame = keep(new MeshBasicMaterial({ color: COL.pin, toneMapped: false, transparent: true, depthWrite: false, opacity: 0 }));
  add(
    merge([
      box(LOCKERS.x1 - LOCKERS.x0 + 2 * lw, lw, 0.004, lx, LOCKERS.y1 + lw / 2 + 0.004, Z + 0.02),
      box(LOCKERS.x1 - LOCKERS.x0 + 2 * lw, lw, 0.004, lx, LOCKERS.y0 - lw / 2 - 0.004, Z + 0.02),
      box(lw, LOCKERS.y1 - LOCKERS.y0 + 0.008, 0.004, LOCKERS.x0 - lw / 2 - 0.004, ly, Z + 0.02),
      box(lw, LOCKERS.y1 - LOCKERS.y0 + 0.008, 0.004, LOCKERS.x1 + lw / 2 + 0.004, ly, Z + 0.02),
    ]),
    mLockerFrame,
    6,
  );

  // ── Écran tactile, cadres sombres, serrures et poignées ──────────────
  const b = FRIDGE.bar;
  const gw = FRIDGE.x1 - FRIDGE.x0 - 2 * b;
  const gh = FRIDGE.y1 - FRIDGE.y0 - 2 * b;
  const gy = (FRIDGE.y0 + FRIDGE.y1) / 2;
  const dark: BufferGeometry[] = [
    rbox(SCREEN.w, SCREEN.h, 0.022, 0.008, SCREEN.x, SCREEN.y, Z + 0.011),
    box(b, FRIDGE.y1 - FRIDGE.y0, 0.016, FRIDGE.x0 + b / 2, gy, Z + 0.008),
    box(b, FRIDGE.y1 - FRIDGE.y0, 0.016, FRIDGE.x1 - b / 2, gy, Z + 0.008),
    box(gw, b, 0.016, fx, FRIDGE.y1 - b / 2, Z + 0.008),
    box(gw, b, 0.016, fx, FRIDGE.y0 + b / 2, Z + 0.008),
    ...doors.map((d) => box(0.012, 0.05, 0.006, d.x1 - 0.03, (d.y0 + d.y1) / 2, Z + 0.019)),
  ];
  add(merge(dark), bodyMat({ color: COL.sombre, roughness: 0.42 }), 3);
  add(
    merge([
      box(0.014, 0.34, 0.016, FRIDGE.x0 + b / 2, 1.1, Z + 0.024),
      box(0.17, 0.014, 0.016, fx, FRIDGE.dryY1 - 0.045, Z + 0.024),
    ]),
    bodyMat({ color: COL.alu, roughness: 0.38, metalness: 0.5 }),
    3,
  );
  const mScreen = bodyMat(
    { color: '#000000', emissive: '#ffffff', emissiveMap: keep(screenTexture()), roughness: 0.22, toneMapped: false },
    null,
  );
  add(new PlaneGeometry(SCREEN.dw, SCREEN.dh).translate(SCREEN.x, SCREEN.y + 0.004, Z + 0.0226), mScreen, 4);

  // ── Frigo vitré : ouverture découpée au stencil, cavité, étagères, bouteilles, verre teinté ──
  const mMask = keep(
    new MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: AlwaysStencilFunc,
      stencilZPass: ReplaceStencilOp,
    }),
  );
  add(new PlaneGeometry(gw + 0.006, gh + 0.006).translate(fx, gy, Z + 0.0006), mMask, -1);
  const mCavity = bodyMat({ color: '#3C4742', roughness: 0.85, side: BackSide, emissive: '#E6F2EC', emissiveIntensity: 0 }, null);
  add(new BoxGeometry(gw + 0.006, gh + 0.006, FRIDGE.depth).translate(fx, gy, Z - FRIDGE.depth / 2), mCavity, 2);
  const floor = gy - (gh + 0.006) / 2;
  const levels = [floor, floor + 0.28, floor + 0.56];
  add(
    merge(levels.slice(1).map((y) => box(gw - 0.004, 0.008, FRIDGE.depth - 0.02, fx, y - 0.004, Z - FRIDGE.depth / 2))),
    bodyMat({ color: '#DCE3DF', roughness: 0.4 }, null),
    2,
  );
  const prof = [
    [0, 0],
    [0.029, 0],
    [0.032, 0.008],
    [0.032, 0.128],
    [0.029, 0.145],
    [0.017, 0.168],
    [0.0125, 0.178],
    [0.0125, 0.2],
    [0, 0.2],
  ].map(([r, y]) => new Vector2(r, y));
  const bottles = keep(new InstancedMesh(keep(new LatheGeometry(prof, 18)), bodyMat({ color: '#ffffff', roughness: 0.26 }, null), 9));
  const caps = keep(
    new InstancedMesh(keep(new CylinderGeometry(0.0135, 0.0135, 0.022, 14).translate(0, 0.211, 0)), bodyMat({ color: '#ffffff', roughness: 0.5 }, null), 9),
  );
  const palette: [string, string][] = [
    ['#CFE3E8', '#F3F3EE'],
    ['#2F6B54', COL.encre],
    ['#A9D2C0', COL.pin],
  ];
  const m4 = new Matrix4();
  let bi = 0;
  levels.forEach((y, li) => {
    for (let k = 0; k < 3; k++) {
      const kind = (li + k) % 3;
      m4.makeTranslation(fx + (k - 1) * 0.105, y + (li ? 0 : 0.002), Z - FRIDGE.depth / 2 + 0.005);
      bottles.setMatrixAt(bi, m4);
      caps.setMatrixAt(bi, m4);
      bottles.setColorAt(bi, new Color(palette[kind][0]));
      caps.setColorAt(bi, new Color(palette[kind][1]));
      bi++;
    }
  });
  bottles.renderOrder = 2;
  caps.renderOrder = 2;
  root.add(bottles, caps);
  const stripOff = new Color('#3A4540');
  const stripOn = new Color('#F4FBF7');
  const mStrip = keep(new MeshBasicMaterial({ color: stripOff.clone(), toneMapped: false, transparent: true }));
  fades.push({ m: mStrip, base: 1, dw: true });
  add(box(gw - 0.03, 0.012, 0.012, fx, FRIDGE.y1 - b - 0.012, Z - 0.022), mStrip, 2);
  const mGlass = keep(
    new MeshPhysicalMaterial({ color: '#D2E2DC', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 1.6 }),
  );
  fades.push({ m: mGlass, base: 0.2, dw: false });
  add(new PlaneGeometry(gw, gh).translate(fx, gy, Z + 0.005), mGlass, 4);
  const fridgeLight = new PointLight('#EEF7F2', 0, 1.0, 2);
  fridgeLight.position.set(fx, FRIDGE.y1 - 0.1, Z - 0.05);
  root.add(fridgeLight);

  // ── Côtés (« ChamsBox » en relief discret, aération) et dos (porte de service) ──
  const side = sideTextures();
  keep(side.map);
  keep(side.bump);
  const mSide = bodyMat({ map: side.map, bumpMap: side.bump, bumpScale: 1.2, roughness: 0.5 }, 0, false);
  add(new PlaneGeometry(0.52, 1.4).rotateY(Math.PI / 2).translate(BODY.w / 2 + 0.0012, 0.93, 0), mSide, 4);
  add(new PlaneGeometry(0.52, 1.4).rotateY(-Math.PI / 2).translate(-BODY.w / 2 - 0.0012, 0.93, 0), mSide, 4);
  add(
    new PlaneGeometry(0.9, 1.25).rotateY(Math.PI).translate(0, 0.92, -BODY.d / 2 - 0.0012),
    bodyMat({ map: keep(backTexture()), roughness: 0.6 }, 0, false),
    4,
  );

  // ── Toit solaire, poteaux, jambes de force, mât (aluminium) ──────────
  const roofM = new Matrix4().makeRotationX(ROOF.tilt).setPosition(ROOF.origin);
  const inRoof = (g: BufferGeometry): BufferGeometry => g.applyMatrix4(roofM);
  const px = ROOF.panelW / 2 + ROOF.gap / 2;
  const railBottom = -ROOF_TOP - 0.06;
  const alu: BufferGeometry[] = [
    inRoof(box(ROOF.panelW, ROOF.thick, ROOF.panelD, -px, 0, 0)),
    inRoof(box(ROOF.panelW, ROOF.thick, ROOF.panelD, px, 0, 0)),
    inRoof(box(0.04, 0.06, ROOF.panelD - 0.04, -0.52, -ROOF_TOP - 0.03, 0)),
    inRoof(box(0.04, 0.06, ROOF.panelD - 0.04, 0.52, -ROOF_TOP - 0.03, 0)),
    inRoof(box(2 * ROOF.panelW + ROOF.gap - 0.1, 0.03, 0.04, 0, -ROOF_TOP - 0.015, -0.55)),
    inRoof(box(2 * ROOF.panelW + ROOF.gap - 0.1, 0.03, 0.04, 0, -ROOF_TOP - 0.015, 0.55)),
  ];
  for (const x of [-0.52, 0.52]) {
    for (const z of [-0.22, 0.22]) {
      const top = roofYAt(z, railBottom);
      alu.push(box(0.04, top - BODY.y1, 0.04, x, (top + BODY.y1) / 2, z));
    }
    alu.push(beam(new Vector3(x, 1.97, 0.22), roofToWorld(x, railBottom + 0.01, 0.5), 0.026));
  }
  alu.push(new CylinderGeometry(MAST.r, MAST.r, MAST.y1 - BODY.y1, 16).translate(MAST.x, (MAST.y1 + BODY.y1) / 2, MAST.z));
  alu.push(box(0.07, 0.03, 0.07, MAST.x, MAST.y1 - 0.012, MAST.z));
  add(merge(alu), structMat({ color: COL.alu, roughness: 0.4, metalness: 0.45 }));

  const fr = 0.022;
  const cellPlane = (x: number) =>
    inRoof(new PlaneGeometry(ROOF.panelW - 2 * fr, ROOF.panelD - 2 * fr).rotateX(-Math.PI / 2).translate(x, ROOF_TOP + 0.001, 0));
  add(
    merge([cellPlane(-px), cellPlane(px)]),
    structMat({ color: '#ffffff', map: keep(cellsTexture(aniso)), roughness: 0.3, metalness: 0.1, envMapIntensity: 1.4 }),
  );

  // ── Antenne 4G : radôme, anneau lumineux, halo et ondes (diapo 8) ─────
  add(
    merge([
      new CylinderGeometry(0.034, 0.038, 0.19, 20).translate(MAST.x, MAST.y1 + 0.095, MAST.z),
      new SphereGeometry(0.034, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(MAST.x, MAST.y1 + 0.19, MAST.z),
    ]),
    structMat({ color: '#EEECE6', roughness: 0.5 }),
  );
  const ringOff = new Color('#3A4540');
  const ringOn = new Color(COL.pin);
  const mRing = keep(new MeshBasicMaterial({ color: ringOff.clone(), toneMapped: false }));
  add(new TorusGeometry(0.0395, 0.006, 8, 32).rotateX(Math.PI / 2).translate(MAST.x, MAST.y1 + 0.05, MAST.z), mRing);
  const antHalo = new Sprite(
    keep(new SpriteMaterial({ map: haloTex, color: COL.pin, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })),
  );
  antHalo.position.set(MAST.x, MAST.y1 + 0.1, MAST.z);
  antHalo.scale.setScalar(0.42);
  antHalo.renderOrder = 6;
  root.add(antHalo);
  const waveGeo = keep(new RingGeometry(0.93, 1, 64));
  const waves = [0, 1, 2].map(() => {
    const m = keep(new MeshBasicMaterial({ color: COL.pin, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: DoubleSide }));
    const o = new Mesh(waveGeo, m);
    o.position.set(MAST.x, MAST.y1 + 0.12, MAST.z);
    o.renderOrder = 6;
    o.visible = false;
    root.add(o);
    return o;
  });

  // ── Intérieur (vue énergie) : batterie LiFePO4 et routeur 4G ─────────
  const inner = new Group();
  inner.visible = false;
  root.add(inner);
  const innerMats: Material[] = [];
  const innerMat = (p: MeshStandardMaterialParameters): MeshStandardMaterial => {
    const m = keep(new MeshStandardMaterial({ transparent: true, opacity: 0, ...p }));
    innerMats.push(m);
    return m;
  };
  const bt = BATTERY.y + BATTERY.h / 2;
  add(rbox(BATTERY.w, BATTERY.h, BATTERY.d, 0.014, BATTERY.x, BATTERY.y, BATTERY.z), innerMat({ color: '#2F3B36', roughness: 0.55 }), 0, inner);
  add(
    rbox(BATTERY.w + 0.004, 0.03, BATTERY.d + 0.004, 0.01, BATTERY.x, bt - 0.012, BATTERY.z),
    innerMat({ color: COL.pin, roughness: 0.5 }),
    0,
    inner,
  );
  add(
    merge([
      new CylinderGeometry(0.016, 0.016, 0.03, 12).translate(-0.17, bt + 0.015, BATTERY.z),
      new CylinderGeometry(0.016, 0.016, 0.03, 12).translate(0.17, bt + 0.015, BATTERY.z),
      new CylinderGeometry(0.006, 0.006, 0.09, 8).translate(ROUTER.x - 0.09, ROUTER.y + 0.065, ROUTER.z - 0.06),
      new CylinderGeometry(0.006, 0.006, 0.09, 8).translate(ROUTER.x + 0.09, ROUTER.y + 0.065, ROUTER.z - 0.06),
    ]),
    innerMat({ color: COL.alu, roughness: 0.4, metalness: 0.5 }),
    0,
    inner,
  );
  add(rbox(ROUTER.w, ROUTER.h, ROUTER.d, 0.008, ROUTER.x, ROUTER.y, ROUTER.z), innerMat({ color: '#22302A', roughness: 0.45 }), 0, inner);
  const levelOff = new Color('#46524C');
  const levelOn = new Color(COL.ambre);
  const levelGeo = merge(
    [-0.165, -0.055, 0.055, 0.165].map((x) =>
      colored(new PlaneGeometry(0.085, 0.045).translate(BATTERY.x + x, BATTERY.y - 0.02, BATTERY.z + BATTERY.d / 2 + 0.0015), levelOff),
    ),
  );
  const mLevel = keep(new MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0 }));
  innerMats.push(mLevel);
  add(levelGeo, mLevel, 1, inner);
  const mRouterLed = keep(new MeshBasicMaterial({ color: COL.menthe, toneMapped: false, transparent: true, opacity: 0 }));
  innerMats.push(mRouterLed);
  add(
    merge([-0.05, 0, 0.05].map((x) => new CircleGeometry(0.007, 12).translate(ROUTER.x + x, ROUTER.y, ROUTER.z + ROUTER.d / 2 + 0.001))),
    mRouterLed,
    1,
    inner,
  );
  const levelAttr = levelGeo.getAttribute('color') as BufferAttribute;
  const perSeg = levelAttr.count / 4;
  let litShown = -1;

  return {
    root,
    update(s: ModelState, camera: Camera): void {
      for (const f of fades) {
        f.m.opacity = f.base * s.body;
        f.m.depthWrite = f.dw && s.body > 0.985;
      }
      inner.visible = s.inner > 0.004;
      for (const m of innerMats) m.opacity = s.inner;

      const k = 0.22 + 0.78 * s.dots;
      mDots.color.setRGB(k, k, k);
      mDots.opacity = Math.max(0.55, s.body);
      mHalo.opacity = s.halo;
      mDoorGlow.opacity = 0.3 * s.halo;
      mLockerFrame.opacity = Math.min(1, 1.25 * s.halo);

      mRing.color.copy(ringOff).lerp(ringOn, s.antenna);
      antHalo.visible = s.antenna > 0.01;
      antHalo.material.opacity = 0.45 * s.antenna;
      for (let i = 0; i < 3; i++) {
        const o = waves[i];
        const ph = s.waves[i];
        o.visible = s.antenna > 0.01;
        o.scale.setScalar(0.12 + 0.62 * ph);
        o.quaternion.copy(camera.quaternion);
        (o.material as MeshBasicMaterial).opacity = s.antenna * 0.75 * Math.pow(1 - ph, 1.4) * smooth(0, 0.08, ph);
      }

      fridgeLight.intensity = 1.4 * s.fridge;
      mCavity.emissiveIntensity = 0.8 * s.fridge;
      mStrip.color.copy(stripOff).lerp(stripOn, s.fridge);

      const lit = Math.round(Math.min(4, Math.max(0, s.battery)));
      if (lit !== litShown) {
        litShown = lit;
        for (let seg = 0; seg < 4; seg++) {
          const c = seg < lit ? levelOn : levelOff;
          for (let v = 0; v < perSeg; v++) levelAttr.setXYZ(seg * perSeg + v, c.r, c.g, c.b);
        }
        levelAttr.needsUpdate = true;
      }
    },
    dispose(): void {
      for (const t of trash) t.dispose();
      trash.length = 0;
    },
  };
}
