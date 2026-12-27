// Caméra en orbite autour d'un point visé, avec décalage du centre de projection (setViewOffset)
// pour placer la borne dans la partie droite de la scène sans changer le cadrage.
import { PerspectiveCamera, Vector3 } from 'three';
import type { HotspotId } from './api';
import { STAGE_H, STAGE_W, deg } from './constants';

export interface Rig {
  /** Point visé (monde). */
  target: Vector3;
  /** Azimut (rad) : 0 = de face, positif = caméra vers la droite de la borne. */
  az: number;
  /** Élévation (rad). */
  el: number;
  /** Distance au point visé (m). */
  dist: number;
  /** Où le point visé apparaît, en px de scène (1920 × 1080). */
  sx: number;
  sy: number;
  /** Champ vertical (degrés). */
  fov: number;
}

export function makeRig(t: [number, number, number], azDeg: number, elDeg: number, dist: number, sx: number, sy: number, fov = 26): Rig {
  return { target: new Vector3(...t), az: deg(azDeg), el: deg(elDeg), dist, sx, sy, fov };
}

/** Diapo 7 : vue de trois quarts face ; la boîte (toit compris) reste à droite de x ≈ 1010 pendant la rotation. */
export const RIG_REVEAL = makeRig([0, 1.62, 0.25], 34, 13, 10.8, 1392, 548);
/** Diapo 8 : boîte dans x de 1000 à 1792. */
export const RIG_SERVICES = makeRig([0, 1.62, 0.25], 30, 12, 11.4, 1420, 556);
/** Diapo 10 : la caméra recule, le soleil apparaît en haut à gauche, les ancres restent sur le bord droit. */
export const RIG_ENERGY = makeRig([0, 1.5, 0.2], 22, 14, 14.2, 1195, 620);

/** Diapo 7 : approche d'une partie (la boîte revient de face, son bord gauche reste à droite de x ≈ 1010). */
export const FOCUS_RIGS: Record<HotspotId, Rig> = {
  panneaux: makeRig([0.0, 2.32, 0.3], 22, 36, 9.0, 1420, 560),
  antenne: makeRig([0, 2.7, -0.1], 24, 14, 7.0, 1560, 470),
  casiers: makeRig([-0.35, 0.9, 0.31], 9, 4, 4.7, 1300, 548),
  ecran: makeRig([0.0225, 1.235, 0.32], 4, 2, 3.1, 1505, 540),
  frigo: makeRig([0.375, 1.02, 0.31], 12, 4, 4.5, 1545, 548),
};

/** Départ de l'arrivée de la diapo 7 : de haut et de loin. */
export function introRig(): Rig {
  const r = cloneRig(RIG_REVEAL);
  r.az += deg(38);
  r.el = deg(56);
  r.dist *= 2.1;
  return r;
}

export function cloneRig(r: Rig): Rig {
  return { ...r, target: r.target.clone() };
}

export function copyRig(src: Rig, dst: Rig): Rig {
  dst.target.copy(src.target);
  dst.az = src.az;
  dst.el = src.el;
  dst.dist = src.dist;
  dst.sx = src.sx;
  dst.sy = src.sy;
  dst.fov = src.fov;
  return dst;
}

/** Angle ramené dans [-π, π]. */
export function wrapPi(a: number): number {
  const t = Math.PI * 2;
  let x = (a + Math.PI) % t;
  if (x < 0) x += t;
  return x - Math.PI;
}

/** Interpolation (azimut par le chemin le plus court, distance en échelle logarithmique). */
export function lerpRig(a: Rig, b: Rig, k: number, out: Rig): Rig {
  out.target.lerpVectors(a.target, b.target, k);
  out.az = a.az + wrapPi(b.az - a.az) * k;
  out.el = a.el + (b.el - a.el) * k;
  out.dist = Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * k);
  out.sx = a.sx + (b.sx - a.sx) * k;
  out.sy = a.sy + (b.sy - a.sy) * k;
  out.fov = a.fov + (b.fov - a.fov) * k;
  return out;
}

export function applyRig(cam: PerspectiveCamera, r: Rig, aspect: number): void {
  const ce = Math.cos(r.el);
  cam.position.set(
    r.target.x + r.dist * Math.sin(r.az) * ce,
    r.target.y + r.dist * Math.sin(r.el),
    r.target.z + r.dist * Math.cos(r.az) * ce,
  );
  cam.up.set(0, 1, 0);
  cam.lookAt(r.target);
  cam.fov = r.fov;
  cam.aspect = aspect;
  // Le point visé apparaît en (sx, sy) au lieu du centre de la scène.
  cam.setViewOffset(STAGE_W, STAGE_H, STAGE_W / 2 - r.sx, STAGE_H / 2 - r.sy, STAGE_W, STAGE_H);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}

export const easeInOutCubic = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const easeOutCubic = (k: number): number => 1 - Math.pow(1 - k, 3);

/** Projette un point du monde en px de scène. */
export function toStage(p: Vector3, cam: PerspectiveCamera, tmp: Vector3): { x: number; y: number; inside: boolean } {
  tmp.copy(p).project(cam);
  const x = ((tmp.x + 1) / 2) * STAGE_W;
  const y = ((1 - tmp.y) / 2) * STAGE_H;
  const inside = tmp.z > -1 && tmp.z < 1 && x >= 0 && x <= STAGE_W && y >= 0 && y <= STAGE_H;
  return { x, y, inside };
}
