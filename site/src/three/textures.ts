// Textures dessinées dans des canvas (aucune image externe) : cellules solaires, écran, casiers, logo,
// porte de service, halos, soleil, particules et grain du béton. Les polices doivent être chargées avant.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, NoColorSpace } from 'three';
import { FONT_TEXTE, FONT_TITRE } from '../fonts';
import { COL, LOCKERS } from './constants';

type Ctx = CanvasRenderingContext2D;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  if (!x) throw new Error('Canvas 2D indisponible');
  return [c, x];
}

function toTexture(c: HTMLCanvasElement, srgb = true, aniso = 1): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = aniso;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Générateur pseudo-aléatoire stable (mêmes textures à chaque chargement). */
function rng(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Cellules monocristallines 6 × 10, bleu nuit, joints clairs, 3 rubans par cellule. */
export function cellsTexture(aniso: number): CanvasTexture {
  const W = 768;
  const H = 1216;
  const [c, x] = makeCanvas(W, H);
  x.fillStyle = '#A7B0B7';
  x.fillRect(0, 0, W, H);
  const cols = 6;
  const rows = 10;
  const g = 7;
  const cw = (W - g * (cols + 1)) / cols;
  const ch = (H - g * (rows + 1)) / rows;
  const r = rng(11);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const px = g + i * (cw + g);
      const py = g + j * (ch + g);
      const k = Math.min(cw, ch) * 0.1;
      x.beginPath();
      x.moveTo(px + k, py);
      x.lineTo(px + cw - k, py);
      x.lineTo(px + cw, py + k);
      x.lineTo(px + cw, py + ch - k);
      x.lineTo(px + cw - k, py + ch);
      x.lineTo(px + k, py + ch);
      x.lineTo(px, py + ch - k);
      x.lineTo(px, py + k);
      x.closePath();
      const v = Math.round((r() - 0.5) * 8);
      const grad = x.createLinearGradient(px, py, px + cw, py + ch);
      grad.addColorStop(0, `rgb(${34 + v},${49 + v},${62 + v})`);
      grad.addColorStop(1, `rgb(${27 + v},${39 + v},${50 + v})`);
      x.fillStyle = grad;
      x.fill();
      x.strokeStyle = 'rgba(160,178,196,0.10)';
      x.lineWidth = 1;
      for (let fi = 1; fi < 16; fi++) {
        const fy = py + (ch * fi) / 16;
        x.beginPath();
        x.moveTo(px + 3, fy);
        x.lineTo(px + cw - 3, fy);
        x.stroke();
      }
      x.strokeStyle = 'rgba(184,198,210,0.6)';
      x.lineWidth = 2.4;
      for (let b = 1; b <= 3; b++) {
        const bx = px + (cw * b) / 4;
        x.beginPath();
        x.moveTo(bx, py + 1);
        x.lineTo(bx, py + ch - 1);
        x.stroke();
      }
    }
  }
  return toTexture(c, true, aniso);
}

/** Écran tactile : « Entrez votre code ». */
export function screenTexture(): CanvasTexture {
  const W = 472;
  const H = 676;
  const [c, x] = makeCanvas(W, H);
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#14261E');
  bg.addColorStop(1, '#0B1712');
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic';
  x.fillStyle = COL.menthe;
  x.font = `600 32px "${FONT_TITRE}"`;
  x.fillText('ChamsBox', 38, 70);
  x.fillStyle = '#2E8C6C';
  x.fillRect(38, 88, 44, 4);
  x.fillStyle = COL.lin;
  x.font = `600 64px "${FONT_TITRE}"`;
  x.fillText('Entrez', 36, 228);
  x.fillText('votre code', 36, 298);
  const bw = 86;
  const bh = 100;
  const gap = 18;
  const y0 = 344;
  for (let i = 0; i < 4; i++) {
    const bx = 36 + i * (bw + gap);
    x.beginPath();
    x.roundRect(bx, y0, bw, bh, 14);
    x.fillStyle = 'rgba(220,235,227,0.07)';
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = i === 0 ? COL.menthe : 'rgba(220,235,227,0.32)';
    x.stroke();
  }
  x.fillStyle = COL.menthe;
  x.fillRect(36 + bw / 2 - 2, y0 + 28, 4, bh - 56);
  x.beginPath();
  x.roundRect(36, 506, W - 72, 78, 39);
  x.fillStyle = '#0E5A45';
  x.fill();
  x.fillStyle = COL.lin;
  x.textAlign = 'center';
  x.font = `600 31px "${FONT_TEXTE}"`;
  x.fillText('Valider', W / 2, 556);
  x.fillStyle = 'rgba(220,235,227,0.55)';
  x.font = `500 22px "${FONT_TEXTE}"`;
  x.fillText('FR  ·  EN  ·  AR', W / 2, 632);
  return toTexture(c);
}

export interface DoorRect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  n: number;
  big: boolean;
}

/** Numéros et pictogrammes des 8 portes de casiers (fond transparent). */
export function lockerTexture(doors: DoorRect[]): CanvasTexture {
  const S = 1100;
  const W = Math.round((LOCKERS.x1 - LOCKERS.x0) * S);
  const H = Math.round((LOCKERS.y1 - LOCKERS.y0) * S);
  const [c, x] = makeCanvas(W, H);
  for (const d of doors) {
    const px = (d.x0 - LOCKERS.x0) * S;
    const py = (LOCKERS.y1 - d.y1) * S;
    x.fillStyle = 'rgba(86,98,91,0.92)';
    x.font = `600 34px "${FONT_TEXTE}"`;
    x.textBaseline = 'alphabetic';
    x.fillText(String(d.n), px + 22, py + 50);
    x.strokeStyle = 'rgba(86,98,91,0.75)';
    x.lineWidth = 3;
    const ix = px + 24;
    const iy = py + (d.y1 - d.y0) * S - 30;
    x.beginPath();
    if (d.big) {
      x.roundRect(ix, iy - 34, 52, 32, 3);
      x.moveTo(ix - 8, iy + 4);
      x.lineTo(ix + 60, iy + 4);
    } else {
      x.roundRect(ix, iy - 44, 24, 42, 5);
    }
    x.stroke();
  }
  return toTexture(c);
}

/** Côtés : « ChamsBox » vertical (en relief discret) et grille d'aération. Renvoie la couleur et le relief. */
export function sideTextures(): { map: CanvasTexture; bump: CanvasTexture } {
  const S = 900;
  const W = Math.round(0.52 * S);
  const H = Math.round(1.4 * S);
  const draw = (x: Ctx, fill: string, vent: string) => {
    x.save();
    x.translate(W / 2, H * 0.43);
    x.rotate(-Math.PI / 2);
    x.font = `700 150px "${FONT_TITRE}"`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = fill;
    x.fillText('ChamsBox', 0, 0);
    x.restore();
    x.fillStyle = vent;
    for (let i = 0; i < 6; i++) {
      x.beginPath();
      x.roundRect(W * 0.2, H - 210 + i * 28, W * 0.6, 12, 6);
      x.fill();
    }
  };
  const [c1, x1] = makeCanvas(W, H);
  draw(x1, COL.pin, 'rgba(40,50,46,0.55)');
  const [c2, x2] = makeCanvas(W, H);
  x2.fillStyle = '#000';
  x2.fillRect(0, 0, W, H);
  x2.filter = 'blur(3px)';
  draw(x2, '#fff', '#000');
  return { map: toTexture(c1), bump: toTexture(c2, false) };
}

/** Dos : porte de service (joint fin et serrure). */
export function backTexture(): CanvasTexture {
  const W = 540;
  const H = 750;
  const [c, x] = makeCanvas(W, H);
  x.strokeStyle = 'rgba(40,50,46,0.42)';
  x.lineWidth = 4;
  x.beginPath();
  x.roundRect(10, 10, W - 20, H - 20, 18);
  x.stroke();
  x.fillStyle = 'rgba(40,50,46,0.5)';
  x.beginPath();
  x.arc(W - 70, H / 2, 13, 0, Math.PI * 2);
  x.fill();
  return toTexture(c);
}

/** Dégradé radial blanc (teinté par le matériau) : halos, soleil, particules. */
export function radialTexture(size: number, stops: [number, number][]): CanvasTexture {
  const [c, x] = makeCanvas(size, size);
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, a] of stops) g.addColorStop(o, `rgba(255,255,255,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  return toTexture(c);
}

/** Disque plein à bord doux (cœur du soleil). */
export function discTexture(size: number): CanvasTexture {
  const [c, x] = makeCanvas(size, size);
  x.fillStyle = '#fff';
  x.beginPath();
  x.arc(size / 2, size / 2, size / 2 - 3, 0, Math.PI * 2);
  x.fill();
  return toTexture(c);
}

/** Grain du béton (très léger), répété sur la dalle. */
export function concreteTexture(): CanvasTexture {
  const S = 256;
  const [c, x] = makeCanvas(S, S);
  const img = x.createImageData(S, S);
  const r = rng(5);
  for (let i = 0; i < S * S; i++) {
    let v = 236 + r() * 19;
    if (r() < 0.012) v -= 40;
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v - 2;
    img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = toTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(2.2, 1.4);
  return t;
}
