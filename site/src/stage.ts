// Scène fixe de 1920 × 1080 mise à l'échelle de la fenêtre, avec des bandes --chaux si le ratio diffère.

export interface StageRect {
  left: number;
  top: number;
  width: number;
  height: number;
  scale: number;
}

let rect: StageRect = { left: 0, top: 0, width: 1920, height: 1080, scale: 1 };
const listeners = new Set<(r: StageRect) => void>();

export function stageRect(): StageRect {
  return rect;
}

export function stageScale(): number {
  return rect.scale;
}

export function onStageResize(cb: (r: StageRect) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Convertit une position de la fenêtre en coordonnées de la scène. */
export function toStage(clientX: number, clientY: number): { x: number; y: number } {
  return { x: (clientX - rect.left) / rect.scale, y: (clientY - rect.top) / rect.scale };
}

/**
 * Met la scène à l'échelle et cale les calques 3D (canvas, secours) exactement sur elle.
 * Les calques 3D sont hors de la scène pour être rendus à la vraie résolution de l'écran.
 */
export function mountStage(stage: HTMLElement, overlays: HTMLElement[]): void {
  const layout = () => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const s = Math.min(W / 1920, H / 1080);
    const w = 1920 * s;
    const hh = 1080 * s;
    const left = Math.round((W - w) / 2);
    const top = Math.round((H - hh) / 2);
    rect = { left, top, width: w, height: hh, scale: s };
    stage.style.transform = `translate(${left}px, ${top}px) scale(${s})`;
    for (const el of overlays) {
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
      el.style.width = `${w}px`;
      el.style.height = `${hh}px`;
    }
    listeners.forEach((cb) => cb(rect));
  };
  window.addEventListener('resize', layout);
  layout();
}
