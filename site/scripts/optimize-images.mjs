// Optimise les photos de la présentation ChamsBox.
//
// Usage (depuis site/) : npm run images
//   ou : node scripts/optimize-images.mjs [dossier-source] [dossier-sortie]
//
// Pour chaque sous-dossier <cle> de la source (par défaut site/photos-src/), le script prend
// l'image originale qu'il contient, applique les retouches éventuelles (flou d'un logo),
// la redimensionne (1920 px au maximum de large comme de haut) et l'encode en WebP qualité 72.
// Tant que le fichier dépasse 350 Ko, il baisse d'abord un peu la qualité (jusqu'à 60), puis
// réduit la taille de l'image, et seulement en dernier recours la qualité sous 60.
// Sortie : site/src/assets/photos/<cle>.webp
import { readdir, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(process.argv[2] ?? path.join(here, '..', 'photos-src'));
const outDir = path.resolve(process.argv[3] ?? path.join(here, '..', 'src', 'assets', 'photos'));

const MAX_BYTES = 350 * 1024; // 350 Ko
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff']);

// Essais successifs : [plus grand côté en px, qualité WebP]
const ATTEMPTS = [
  [1920, 72], [1920, 66], [1920, 60],
  [1760, 72], [1760, 66], [1760, 60],
  [1600, 72], [1600, 66], [1600, 60],
  [1440, 72], [1440, 66], [1440, 60], [1440, 54], [1440, 48], [1440, 42],
];

// Retouches, en pixels de l'image originale (avant redimensionnement).
// camping : le nom du fabricant de la tente est imprimé sur le tissu ; on le floute
// (aucun logo de marque visible). La zone reste dans le tissu uni, avec des bords adoucis.
const RETOUCHES = {
  camping: [{ left: 1176, top: 1460, width: 90, height: 52, sigma: 7, feather: 10 }],
};

async function applyRetouches(key, input) {
  const zones = RETOUCHES[key];
  if (!zones?.length) return input;
  const meta = await sharp(input).metadata();
  const overlays = [];
  for (const z of zones) {
    const f = z.feather;
    const left = Math.max(0, z.left - f);
    const top = Math.max(0, z.top - f);
    const width = Math.min(z.width + 2 * f, meta.width - left);
    const height = Math.min(z.height + 2 * f, meta.height - top);
    const blurred = await sharp(input).extract({ left, top, width, height }).blur(z.sigma).removeAlpha().toBuffer();
    // Masque : rectangle arrondi blanc au centre, bords fondus (feather)
    const maskSvg = Buffer.from(
      `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">` +
        `<defs><filter id="f"><feGaussianBlur stdDeviation="${f / 2}"/></filter></defs>` +
        `<rect width="100%" height="100%" fill="black"/>` +
        `<rect x="${f}" y="${f}" width="${width - 2 * f}" height="${height - 2 * f}" rx="${f}" fill="white" filter="url(#f)"/>` +
        `</svg>`,
    );
    const mask = await sharp(maskSvg).resize(width, height).greyscale().extractChannel(0).toBuffer();
    const patch = await sharp(blurred).joinChannel(mask).png().toBuffer();
    overlays.push({ input: patch, left, top });
  }
  return sharp(input).composite(overlays).toBuffer();
}

async function encode(buffer, side, quality) {
  return sharp(buffer)
    .resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true })
    .webp({ quality, effort: 6, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const entries = await readdir(srcDir, { withFileTypes: true });
  const keys = entries.filter((e) => e.isDirectory() && !e.name.startsWith('_')).map((e) => e.name).sort();
  if (!keys.length) {
    console.log(`Aucune photo source dans ${srcDir}`);
    return;
  }
  const rows = [];
  for (const key of keys) {
    const files = (await readdir(path.join(srcDir, key))).filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()));
    if (!files.length) {
      rows.push({ key, status: 'aucune image source' });
      continue;
    }
    const srcFile = path.join(srcDir, key, files.sort()[0]);
    const original = await sharp(srcFile).rotate().toBuffer(); // applique l'orientation EXIF
    const retouched = await applyRetouches(key, original);

    let chosen = null;
    for (const [side, quality] of ATTEMPTS) {
      const result = await encode(retouched, side, quality);
      chosen = { ...result, quality };
      if (result.data.length <= MAX_BYTES) break;
    }
    // Écrit le WebP tel quel (pas de second encodage)
    await writeFile(path.join(outDir, `${key}.webp`), chosen.data);
    const size = chosen.data.length;
    rows.push({
      key,
      taille: `${chosen.info.width}x${chosen.info.height}`,
      qualite: chosen.quality,
      ko: Math.round(size / 1024),
      status: size <= MAX_BYTES ? 'ok' : 'TROP LOURD',
      retouche: RETOUCHES[key] ? 'logo flouté' : '',
    });
  }
  console.table(rows);
  if (rows.some((r) => r.status !== 'ok')) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
