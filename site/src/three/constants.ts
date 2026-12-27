// Constantes de la 3D ChamsBox : couleurs, dimensions (en mètres), points cliquables et ancres.
// Repère : y vers le haut, face avant de la borne vers +z, origine au sol, au centre de la dalle.
import { MathUtils, Vector3 } from 'three';
import type { HotspotId } from './api';

/** Taille de la scène HTML (coordonnées « scène »). */
export const STAGE_W = 1920;
export const STAGE_H = 1080;

export const deg = (d: number): number => MathUtils.degToRad(d);

/** Couleurs de la direction artistique (sRGB), plus quelques teintes de matière. */
export const COL = {
  chaux: '#F4F2EB',
  lin: '#FBFAF6',
  encre: '#15221C',
  olive: '#56625B',
  pin: '#0E5A45',
  menthe: '#DCEBE3',
  ambre: '#F0A10A',
  filet: '#D9D4C7',
  cellules: '#1E2B36',
  beton: '#CEC9BE',
  alu: '#C3C8CA',
  porte: '#F0EEE7',
  joint: '#28322E',
  sombre: '#1B2521',
  ombre: '#2B2A22',
} as const;

/** Dalle de béton : 1,6 × 1,0 × 0,1. */
export const SLAB = { w: 1.6, h: 0.1, d: 1.0 } as const;

/** Corps : 1,2 de large × 0,6 de profondeur × 1,6 de haut, posé sur la dalle. Socle en retrait de 8 cm. */
export const BODY = { w: 1.2, d: 0.6, y0: 0.1, y1: 1.7, shellY0: 0.18, r: 0.025 } as const;
export const FRONT_Z = BODY.d / 2;

/** Toit solaire : 2 panneaux de 1,13 × 1,76 côte à côte, centre à 2,3 m, inclinés de 15° (bord avant plus bas). */
export const ROOF = {
  origin: new Vector3(0, 2.3, 0.3),
  tilt: deg(15),
  panelW: 1.13,
  panelD: 1.76,
  gap: 0.06,
  thick: 0.035,
} as const;
/** Hauteur de la face supérieure des panneaux dans le repère du toit. */
export const ROOF_TOP = ROOF.thick / 2;

/** Point du repère du toit (x à droite, y normal au toit, z vers le bas de la pente) vers le monde. */
export function roofToWorld(x: number, y: number, z: number, out: Vector3 = new Vector3()): Vector3 {
  const c = Math.cos(ROOF.tilt);
  const s = Math.sin(ROOF.tilt);
  return out.set(ROOF.origin.x + x, ROOF.origin.y + y * c - z * s, ROOF.origin.z + y * s + z * c);
}
export const ROOF_NORMAL = new Vector3(0, Math.cos(ROOF.tilt), Math.sin(ROOF.tilt));

/** Mât aluminium (passe entre les deux panneaux) et antenne 4G à son sommet. */
export const MAST = { x: 0, z: -0.2, y1: 3.05, r: 0.022, top: 3.25 } as const;

/** Face avant : casiers à gauche, écran au centre, frigo à droite. */
export const LOCKERS = { x0: -0.565, x1: -0.135, y0: 0.215, y1: 1.545, gap: 0.012, bigH: 0.4 } as const;
export const SCREEN = { x: 0.0225, y: 1.235, w: 0.272, h: 0.38, dw: 0.236, dh: 0.338 } as const;
export const FRIDGE = { x0: 0.185, x1: 0.565, y0: 0.655, y1: 1.545, bar: 0.026, dryY0: 0.215, dryY1: 0.64, depth: 0.16 } as const;

/** Intérieur (visible en mode transparent). */
export const BATTERY = { x: 0, y: 0.33, z: -0.04, w: 0.52, h: 0.24, d: 0.26 } as const;
export const ROUTER = { x: 0.27, y: 1.45, z: -0.17, w: 0.22, h: 0.045, d: 0.15 } as const;

export interface HotspotDef {
  /** Point accroché (monde). */
  p: Vector3;
  /** Normale de la partie : le point est caché quand elle se détourne (null = visible de partout). */
  n: Vector3 | null;
}

const AVANT = new Vector3(0, 0, 1);

export const HOTSPOTS: Record<HotspotId, HotspotDef> = {
  panneaux: { p: roofToWorld(0.6, ROOF_TOP + 0.01, 0.05), n: ROOF_NORMAL },
  antenne: { p: new Vector3(MAST.x, 3.17, MAST.z), n: null },
  // Points étagés en hauteur : les étiquettes partent à droite sans se chevaucher.
  casiers: { p: new Vector3(-0.35, 0.42, FRONT_Z + 0.02), n: AVANT },
  ecran: { p: new Vector3(SCREEN.x, 1.36, FRONT_Z + 0.025), n: AVANT },
  frigo: { p: new Vector3((FRIDGE.x0 + FRIDGE.x1) / 2, 1.12, FRONT_Z + 0.02), n: AVANT },
};

/**
 * Ancres des chiffres de la diapo 10 (le soleil est calculé à part, voir energy.ts).
 * Toutes sur le bord droit de la borne : les étiquettes HTML partent à droite dans l'espace libre.
 */
export const ANCHORS = {
  production: roofToWorld(ROOF.panelW + ROOF.gap / 2, 0.1, -ROOF.panelD / 2),
  consommation: new Vector3(BODY.w / 2 + 0.02, 0.86, -BODY.d / 2),
  batterie: new Vector3(BODY.w / 2 + 0.02, BATTERY.y, -BODY.d / 2),
} as const;

/** Où le soleil apparaît sur la diapo 10 (px de scène). */
export const SUN_STAGE = { x: 930, y: 200 } as const;
