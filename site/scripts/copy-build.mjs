// Copie le fichier unique construit (dist/index.html) vers ../ChamsBox-pitch.html,
// et vérifie qu'il ne charge aucune ressource externe (tout doit marcher sans internet).
import { copyFile, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const src = path.join(root, 'dist', 'index.html');
const dest = path.resolve(root, '..', 'ChamsBox-pitch.html');

const html = await readFile(src, 'utf8');
// Attributs qui chargeraient une ressource par le réseau (les liens écrits dans le texte des sources ne comptent pas).
const external = [...html.matchAll(/<(script|link|img|source|iframe)\b[^>]*\b(src|href)\s*=\s*["']((?:https?:)?\/\/[^"']+)["']/gi)].map((m) => m[3]);
const cssUrls = [...html.matchAll(/url\(\s*["']?((?:https?:)?\/\/[^"')]+)/gi)].map((m) => m[1]);
const imports = [...html.matchAll(/\bimport\s*\(\s*["']((?:https?:)?\/\/[^"']+)["']/gi)].map((m) => m[1]);
const all = [...external, ...cssUrls, ...imports];
if (all.length) {
  console.error('Ressources externes trouvées dans le build :\n' + all.join('\n'));
  process.exit(1);
}

await copyFile(src, dest);
const { size } = await stat(dest);
console.log(`ChamsBox-pitch.html copié à la racine (${(size / 1024 / 1024).toFixed(2)} Mo), aucune ressource externe.`);
