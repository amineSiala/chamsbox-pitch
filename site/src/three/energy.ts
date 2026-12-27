// Flux d'énergie de la diapo 10 : soleil, 400 particules ambre (soleil → panneaux → batterie, puis casiers,
// routeur et frigo) et, en mouvement réduit, des flèches fixes ambre sur les mêmes trajets.
import {
  BufferAttribute,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  DynamicDrawUsage,
  Group,
  LineCurve3,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Quaternion,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
  BufferGeometry,
  type Curve,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BATTERY, COL, MAST, ROOF, ROOF_TOP, ROUTER, STAGE_H, STAGE_W, SUN_STAGE, roofToWorld } from './constants';
import { RIG_ENERGY, applyRig } from './rig';
import { discTexture, radialTexture } from './textures';

export const PARTICLES = 400;
const SAMPLES = 160;
/** Vitesse des particules en été (m/s) ; l'hiver la multiplie par 0,45 (voir index.ts). */
const SPEED = 0.8;

export interface EnergyState {
  /** Présence de la vue énergie (0 → 1). */
  w: number;
  /** Hiver (0 → 1) : soleil plus faible, moins de particules. */
  winter: number;
  /** Opacité des particules (0 en mouvement réduit). */
  particles: number;
  /** Opacité des flèches fixes (mouvement réduit). */
  arrows: number;
  /** Temps du flux (s), déjà ralenti en hiver. */
  flowTime: number;
}

export interface EnergyFlow {
  root: Group;
  setSun(p: Vector3): void;
  update(s: EnergyState): void;
  dispose(): void;
}

/** Position du soleil dans le monde : vu en (930, 200) depuis la caméra de la diapo 10. */
export function sunPosition(aspect: number, out: Vector3 = new Vector3()): Vector3 {
  const cam = new PerspectiveCamera();
  applyRig(cam, RIG_ENERGY, aspect);
  const p = new Vector3((SUN_STAGE.x / STAGE_W) * 2 - 1, 1 - (SUN_STAGE.y / STAGE_H) * 2, 0.5).unproject(cam);
  const dir = p.sub(cam.position).normalize();
  const fwd = cam.getWorldDirection(new Vector3());
  return out.copy(cam.position).addScaledVector(dir, (RIG_ENERGY.dist - 1.2) / dir.dot(fwd));
}

// Points d'arrivée sur les panneaux (repère du toit), collecte au pied du mât, descente vers la batterie.
const ROOF_PTS: [number, number][] = [
  [-0.86, -0.5],
  [-0.42, -0.08],
  [-0.84, 0.42],
  [-0.36, 0.6],
  [0.4, -0.45],
  [0.86, -0.06],
  [0.36, 0.48],
  [0.84, 0.62],
];
const MAST_LZ = (MAST.z - ROOF.origin.z) / Math.cos(ROOF.tilt);
const SURF = ROOF_TOP + 0.035;
const BAT_TOP = new Vector3(BATTERY.x, BATTERY.y + BATTERY.h / 2 + 0.06, BATTERY.z - 0.04);
const DOWN: Vector3[] = [new Vector3(MAST.x, 2.22, MAST.z), new Vector3(MAST.x, 1.74, MAST.z), new Vector3(-0.03, 1.15, -0.16), BAT_TOP];
const LOADS: Vector3[][] = [
  // casiers
  [new Vector3(-0.12, 0.56, 0.02), new Vector3(-0.28, 0.68, 0.18), new Vector3(-0.35, 0.95, 0.24)],
  // routeur
  [new Vector3(0.12, 0.82, -0.12), new Vector3(0.22, 1.2, -0.16), new Vector3(ROUTER.x, ROUTER.y - 0.035, ROUTER.z)],
  // frigo
  [new Vector3(0.12, 0.58, 0.04), new Vector3(0.3, 0.76, 0.17), new Vector3(0.375, 1.04, 0.2)],
];

const roofPoint = (i: number): Vector3 => roofToWorld(ROOF_PTS[i][0], SURF, ROOF_PTS[i][1]);
const roofMid = (i: number): Vector3 => roofToWorld(ROOF_PTS[i][0] * 0.45, SURF, (ROOF_PTS[i][1] + MAST_LZ) / 2);
const collector = (): Vector3 => roofToWorld(0, SURF, MAST_LZ);

interface Path {
  pts: Float32Array;
  len: number;
  roofFrac: number;
}

function buildPaths(sun: Vector3): Path[] {
  const out: Path[] = [];
  for (let i = 0; i < ROOF_PTS.length; i++) {
    for (const load of LOADS) {
      const ctrl = [sun.clone(), roofPoint(i), roofMid(i), collector(), ...DOWN, ...load];
      const curve = new CatmullRomCurve3(ctrl, false, 'centripetal');
      const pts = curve.getSpacedPoints(SAMPLES - 1);
      const arr = new Float32Array(SAMPLES * 3);
      pts.forEach((p, k) => p.toArray(arr, k * 3));
      const len = curve.getLength();
      out.push({ pts: arr, len, roofFrac: sun.distanceTo(ctrl[1]) / len });
    }
  }
  return out;
}

function buildArrows(sun: Vector3): BufferGeometry {
  const curves: Curve<Vector3>[] = [];
  for (const i of [0, 3, 5, 6]) {
    const p = roofPoint(i);
    const d = p.clone().sub(sun).normalize();
    curves.push(new LineCurve3(sun.clone().addScaledVector(d, 0.42), p.clone().addScaledVector(d, -0.05)));
  }
  curves.push(new CatmullRomCurve3([roofPoint(5), roofMid(5), collector(), ...DOWN], false, 'centripetal'));
  for (const l of LOADS) curves.push(new CatmullRomCurve3([BAT_TOP, ...l], false, 'centripetal'));
  const parts: BufferGeometry[] = [];
  const up = new Vector3(0, 1, 0);
  for (const c of curves) {
    parts.push(new TubeGeometry(c, 48, 0.013, 6, false));
    const end = c.getPoint(1);
    const tan = c.getTangent(1).normalize();
    const q = new Quaternion().setFromUnitVectors(up, tan);
    parts.push(new ConeGeometry(0.048, 0.14, 14).translate(0, -0.07, 0).applyQuaternion(q).translate(end.x, end.y, end.z));
  }
  const g = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return g;
}

export function buildEnergy(sun: Vector3): EnergyFlow {
  const root = new Group();
  root.name = 'Énergie';
  root.visible = false;
  const amber = new Color(COL.ambre);

  // Soleil : disque ambre et halo doux (sprites face caméra).
  const glowTex = radialTexture(256, [
    [0, 0.85],
    [0.2, 0.5],
    [0.5, 0.16],
    [1, 0],
  ]);
  const coreTex = discTexture(256);
  const glowMat = new SpriteMaterial({ map: glowTex, color: amber, transparent: true, depthWrite: false, toneMapped: false });
  const coreMat = new SpriteMaterial({ map: coreTex, color: amber, transparent: true, depthWrite: false, toneMapped: false });
  const glow = new Sprite(glowMat);
  const core = new Sprite(coreMat);
  glow.renderOrder = 9;
  core.renderOrder = 10;
  root.add(glow, core);

  // Particules.
  let paths = buildPaths(sun);
  const pos = new Float32Array(PARTICLES * 3);
  const col = new Float32Array(PARTICLES * 4);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('color', new BufferAttribute(col, 4).setUsage(DynamicDrawUsage));
  const dotTex = radialTexture(64, [
    [0, 1],
    [0.45, 0.95],
    [0.72, 0.35],
    [1, 0],
  ]);
  const ptsMat = new PointsMaterial({
    size: 0.17,
    sizeAttenuation: true,
    map: dotTex,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const points = new Points(geo, ptsMat);
  points.frustumCulled = false;
  points.renderOrder = 8;
  root.add(points);

  const P = paths.length;
  const perPath = Math.ceil(PARTICLES / P);
  const pathOf = new Uint16Array(PARTICLES);
  const phase = new Float32Array(PARTICLES);
  const jit = new Float32Array(PARTICLES * 3);
  const winterHide = new Uint8Array(PARTICLES);
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < PARTICLES; i++) {
    const p = i % P;
    pathOf[i] = p;
    // Réparties régulièrement le long de chaque trajet (décalage propre à chaque trajet).
    phase[i] = (Math.floor(i / P) / perPath + ((p * 0.618) % 1) / perPath) % 1;
    let x = 0;
    let y = 0;
    let z = 0;
    do {
      x = rnd() * 2 - 1;
      y = rnd() * 2 - 1;
      z = rnd() * 2 - 1;
    } while (x * x + y * y + z * z > 1);
    jit[i * 3] = x;
    jit[i * 3 + 1] = y;
    jit[i * 3 + 2] = z;
    winterHide[i] = rnd() < 0.42 ? 1 : 0;
  }

  // Flèches fixes (mouvement réduit).
  const arrowMat = new MeshBasicMaterial({ color: amber, toneMapped: false, transparent: true, opacity: 0, depthWrite: false });
  const arrows = new Mesh(buildArrows(sun), arrowMat);
  arrows.renderOrder = 7;
  arrows.visible = false;
  root.add(arrows);

  const placeSun = (p: Vector3) => {
    glow.position.copy(p);
    core.position.copy(p);
  };
  placeSun(sun);

  return {
    root,
    setSun(p: Vector3): void {
      placeSun(p);
      paths = buildPaths(p);
      arrows.geometry.dispose();
      arrows.geometry = buildArrows(p);
    },
    update(s: EnergyState): void {
      root.visible = s.w > 0.003;
      if (!root.visible) return;
      coreMat.opacity = s.w * (1 - 0.3 * s.winter);
      core.scale.setScalar(0.64 - 0.1 * s.winter);
      glowMat.opacity = s.w * (0.5 - 0.32 * s.winter);
      glow.scale.setScalar(2.6 - 1.0 * s.winter);

      arrows.visible = s.arrows > 0.003;
      arrowMat.opacity = s.arrows * (1 - 0.3 * s.winter);

      points.visible = s.particles > 0.003;
      if (!points.visible) return;
      for (let i = 0; i < PARTICLES; i++) {
        const path = paths[pathOf[i]];
        const u = (((phase[i] + (s.flowTime * SPEED) / path.len) % 1) + 1) % 1;
        const f = u * (SAMPLES - 1);
        const k = Math.min(SAMPLES - 2, Math.floor(f));
        const t = f - k;
        const a = path.pts;
        const spread = u < path.roofFrac ? 0.1 + (0.03 - 0.1) * (u / path.roofFrac) : 0.022;
        for (let c = 0; c < 3; c++) {
          pos[i * 3 + c] = a[k * 3 + c] + (a[(k + 1) * 3 + c] - a[k * 3 + c]) * t + jit[i * 3 + c] * spread;
        }
        const fadeIn = Math.min(1, u / 0.035);
        const fadeOut = Math.min(1, (1 - u) / 0.05);
        const hide = winterHide[i] ? 1 - s.winter : 1;
        col[i * 4] = amber.r;
        col[i * 4 + 1] = amber.g;
        col[i * 4 + 2] = amber.b;
        col[i * 4 + 3] = fadeIn * fadeOut * hide * s.particles;
      }
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('color').needsUpdate = true;
    },
    dispose(): void {
      for (const o of [glowTex, coreTex, dotTex, glowMat, coreMat, ptsMat, geo, arrowMat, arrows.geometry]) o.dispose();
    },
  };
}
