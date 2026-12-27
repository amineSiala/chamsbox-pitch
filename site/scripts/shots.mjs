// Captures rapides pendant le développement : chaque diapo à sa dernière étape (ou à l'étape demandée),
// relevé des erreurs de console et des débordements, planches de 4 diapos pour une relecture rapide.
// Usage (depuis site/) : node scripts/shots.mjs [--only=1,7,12] [--all-steps] [--sheets]
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { createServer } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const out = path.join(root, 'qa', 'dev');
const args = process.argv.slice(2);
const only = (args.find((a) => a.startsWith('--only=')) ?? '').slice(7).split(',').filter(Boolean);
const allSteps = args.includes('--all-steps');
const sheets = args.includes('--sheets');
const query = (args.find((a) => a.startsWith('--query=')) ?? '').slice(8);

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const server = await createServer({ root, logLevel: 'error', server: { port: 5199, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0];

const browser = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));

await page.goto(`${base}${query ? '?' + query : ''}#1`);
await page.waitForFunction(() => window.__chamsbox?.ready === true, null, { timeout: 30000 });
const deck = await page.evaluate(() => window.__chamsbox.deck);
const fonts = await page.evaluate(() => window.__chamsbox.fontsOk());
console.log(`polices chargées : ${fonts}`);

const files = [];
for (let i = 0; i < deck.length; i++) {
  const d = deck[i];
  if (only.length && !only.includes(d.id)) continue;
  const steps = allSteps ? [...Array(d.steps + 1).keys()] : [d.steps];
  for (const s of steps) {
    await page.evaluate(([i, s]) => window.__chamsbox.goto(i, s), [i, s]);
    await page.waitForTimeout(d.three ? 1800 : 350);
    const issues = await page.evaluate(() => window.__chamsbox.overflow());
    const file = path.join(out, `${String(i + 1).padStart(2, '0')}-${d.id}-e${s}.png`);
    await page.screenshot({ path: file });
    files.push(file);
    if (issues.length) console.log(`[${d.id} étape ${s}]`, issues.join('\n   '));
  }
}

if (args.includes('--overlays')) {
  // Vue d'ensemble (G) et aide (?), ouvertes depuis la diapo 12.
  await page.evaluate(() => window.__chamsbox.goto(11, 0));
  await page.keyboard.press('g');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, 'vue-ensemble.png') });
  await page.keyboard.press('Escape');
  await page.keyboard.press('?');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, 'aide.png') });
  await page.keyboard.press('Escape');
}

if (sheets) {
  for (let k = 0; k < files.length; k += 4) {
    const group = files.slice(k, k + 4);
    const tiles = await Promise.all(group.map((f) => sharp(f).resize(960, 540).toBuffer()));
    await sharp({ create: { width: 1920, height: 1080, channels: 3, background: '#888' } })
      .composite(tiles.map((t, j) => ({ input: t, left: (j % 2) * 960, top: Math.floor(j / 2) * 540 })))
      .png()
      .toFile(path.join(out, `planche-${String(k / 4 + 1).padStart(2, '0')}.png`));
  }
}

console.log(logs.length ? `console :\n${[...new Set(logs)].join('\n')}` : 'console : aucune erreur');
await browser.close();
await server.close();
