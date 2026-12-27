// PDF de secours : une page par diapo (19 diapos + annexes A à E), chacune à sa dernière étape,
// capturée depuis le fichier final ../ChamsBox-pitch.html (3D comprise).
// Usage (depuis site/, après npm run build) : npm run pdf
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const finalFile = path.resolve(root, '..', 'ChamsBox-pitch.html');
const out = path.resolve(root, '..', 'ChamsBox-pitch-secours.pdf');

await stat(finalFile).catch(() => {
  console.error('ChamsBox-pitch.html introuvable : lancez d\'abord npm run build.');
  process.exit(1);
});

const browser = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const page = await context.newPage();
await page.goto(`${pathToFileURL(finalFile).href}#1`);
await page.waitForFunction(() => window.__chamsbox?.ready === true, null, { timeout: 60000 });
const deck = await page.evaluate(() => window.__chamsbox.deck);

const images = [];
for (let i = 0; i < deck.length; i++) {
  const d = deck[i];
  await page.evaluate(([i, s]) => {
    const c = window.__chamsbox;
    c.three?.setFrozen(true);
    c.setSeason('ete');
    c.goto(i, s);
  }, [i, d.steps]);
  await page.waitForTimeout(d.three ? 1600 : 400);
  const jpg = await page.screenshot({ type: 'jpeg', quality: 86 });
  images.push(jpg.toString('base64'));
  process.stdout.write(`${d.id} `);
}
process.stdout.write('\n');

const pdfPage = await context.newPage();
await pdfPage.setContent(`<!doctype html><html><head><style>
  @page { size: 1920px 1080px; margin: 0; }
  html, body { margin: 0; padding: 0; }
  img { display: block; width: 1920px; height: 1080px; break-after: page; }
  img:last-child { break-after: auto; }
</style></head><body>${images.map((b) => `<img src="data:image/jpeg;base64,${b}">`).join('')}</body></html>`, { waitUntil: 'load' });
await pdfPage.pdf({ path: out, width: '1920px', height: '1080px', printBackground: true, preferCSSPageSize: true });
await browser.close();

const { size } = await stat(out);
console.log(`ChamsBox-pitch-secours.pdf : ${deck.length} pages, ${(size / 1024 / 1024).toFixed(1)} Mo`);
