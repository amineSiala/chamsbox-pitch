// Captures Playwright de la 3D (hors build) : banc /three-lab.html et vraie présentation (#7, #8, #10).
// Usage : node scripts/three-shot.mjs [--out <dossier>] [--only <filtre>] [--renders]
//   --renders : écrit aussi les 6 rendus de secours dans src/assets/renders/ (vue figée, capture()).
// Relève toute la console (avertissements et erreurs) puis ferme le navigateur et le serveur.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const arg = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const outDir = path.resolve(arg('--out') ?? path.join(os.tmpdir(), 'chamsbox-three-shots'));
const only = arg('--only');
const writeRenders = argv.includes('--renders');
await fs.mkdir(outDir, { recursive: true });

const issues = [];
const watch = (page, tag) => {
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') issues.push(`[${tag}] ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => issues.push(`[${tag}] pageerror: ${e.message}`));
};

const server = await createServer({
  root: siteDir,
  logLevel: 'error',
  server: { port: 5190, strictPort: false },
  optimizeDeps: { include: ['three', 'gsap'] },
});
let browser;
try {
  await server.listen();
  const base = server.resolvedUrls.local[0].replace(/\/$/, '');
  browser = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const want = (name) => !only || name.includes(only);
  const shot = async (page, name) => {
    if (!want(name)) return;
    await page.screenshot({ path: path.join(outDir, `${name}.png`) });
    console.log('  ', name);
  };

  // ── Banc de test : vues figées ─────────────────────────────────────
  const openLab = async (query, tag) => {
    const page = await ctx.newPage();
    watch(page, tag);
    await page.goto(`${base}/three-lab.html?clean${query}`);
    await page.waitForFunction(() => !!window.__threeLab, null, { timeout: 60000 });
    return page;
  };
  const lab = (page, cfg) => page.evaluate((c) => window.__threeLab.apply(c), cfg);

  console.log('Banc de test');
  const page = await openLab('', 'lab');
  const fz = { frozen: true, instant: true };
  await lab(page, { ...fz, view: { kind: 'reveal' } });
  await shot(page, 'lab-01-reveal');
  await lab(page, { overlay: true });
  await shot(page, 'lab-02-reveal-reperes');
  await lab(page, { overlay: false });
  for (const id of ['panneaux', 'antenne', 'casiers', 'ecran', 'frigo']) {
    await lab(page, { ...fz, view: { kind: 'reveal' }, focus: id });
    await shot(page, `lab-03-focus-${id}`);
  }
  await lab(page, { ...fz, view: { kind: 'reveal' }, focus: null, drag: [-420, 70] });
  await shot(page, 'lab-04-reveal-glisse');
  for (const s of [0, 1, 2, 3, 4]) {
    await lab(page, { ...fz, view: { kind: 'services', step: s } });
    await shot(page, `lab-05-services-${s}`);
  }
  for (const season of ['ete', 'hiver']) {
    await lab(page, { ...fz, view: { kind: 'energy', season } });
    await shot(page, `lab-06-energie-${season}`);
  }
  await lab(page, { overlay: true });
  await shot(page, 'lab-07-energie-hiver-reperes');
  await lab(page, { overlay: false, reduced: true, ...fz, view: { kind: 'energy', season: 'ete' } });
  await shot(page, 'lab-08-reduit-energie');
  await lab(page, { reduced: false, ...fz, view: { kind: 'reveal' } });

  if (want('capture')) {
    const url = await page.evaluate(() => window.__threeLab.ctrl.capture());
    if (url) await fs.writeFile(path.join(outDir, 'lab-09-capture.png'), Buffer.from(url.split(',')[1], 'base64'));
    console.log('   capture() :', url ? `${Math.round(url.length / 1024)} Ko` : 'null');
  }

  // Animation réelle : arrivée, rotation, transition vers les services (non figé).
  if (want('anim')) {
    await lab(page, { frozen: false, view: { kind: 'none' }, instant: true });
    await lab(page, { view: { kind: 'reveal' }, intro: true });
    await page.waitForTimeout(500);
    await shot(page, 'lab-10-anim-arrivee');
    await page.waitForTimeout(4500);
    await shot(page, 'lab-11-anim-rotation');
    const fps = await page.evaluate(
      () =>
        new Promise((res) => {
          let n = 0;
          const t0 = performance.now();
          const f = () => (performance.now() - t0 < 2000 ? (n++, requestAnimationFrame(f)) : res(Math.round((n * 1000) / (performance.now() - t0))));
          requestAnimationFrame(f);
        }),
    );
    console.log(`   images/s (navigateur de test, rendu logiciel possible) : ${fps}`);
    await lab(page, { view: { kind: 'energy', season: 'ete' } });
    await page.waitForTimeout(700);
    await shot(page, 'lab-12-anim-vers-energie');
    await page.waitForTimeout(2500);
    await shot(page, 'lab-13-anim-energie');
  }

  if (writeRenders) {
    const views = {
      revelation: { kind: 'reveal' },
      'services-1': { kind: 'services', step: 1 },
      'services-2': { kind: 'services', step: 2 },
      'services-3': { kind: 'services', step: 3 },
      'energie-ete': { kind: 'energy', season: 'ete' },
      'energie-hiver': { kind: 'energy', season: 'hiver' },
    };
    const dir = path.join(siteDir, 'src', 'assets', 'renders');
    await fs.mkdir(dir, { recursive: true });
    for (const [name, view] of Object.entries(views)) {
      await lab(page, { frozen: true, instant: true, view });
      const url = await page.evaluate(() => window.__threeLab.ctrl.capture());
      if (url) await fs.writeFile(path.join(dir, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
      console.log('   rendu', name);
    }
  }
  await page.close();

  // Secours et mouvement réduit dans le banc.
  for (const [q, tag] of [['&nogl', 'nogl'], ['&reduced', 'reduced']]) {
    const p = await openLab(q, `lab-${tag}`);
    await lab(p, { frozen: true, instant: true, view: { kind: 'energy', season: 'hiver' } });
    await shot(p, `lab-14-${tag}-energie`);
    await p.close();
  }

  // ── Vraie présentation ─────────────────────────────────────────────
  console.log('Présentation');
  const openDeck = async (query, hash, tag) => {
    const p = await ctx.newPage();
    watch(p, tag);
    await p.goto(`${base}/${query}#${hash}`);
    await p.waitForFunction(() => window.__chamsbox?.ready, null, { timeout: 60000 });
    await p.waitForTimeout(400);
    return p;
  };
  const go = (p, id, step) =>
    p.evaluate(
      ([i, s]) => {
        const c = window.__chamsbox;
        c.goto(c.deck.findIndex((d) => d.id === i), s);
      },
      [id, step],
    );
  const deck = await openDeck('', '7', 'deck');
  await deck.evaluate(() => window.__chamsbox.three?.setFrozen(true));
  await go(deck, '7', 0);
  await deck.waitForTimeout(900);
  await shot(deck, 'deck-07');
  await deck.evaluate(() => window.__chamsbox.setHotspot('frigo'));
  await deck.waitForTimeout(900);
  await shot(deck, 'deck-07-frigo');
  await deck.evaluate(() => window.__chamsbox.setHotspot(null));
  for (const s of [0, 3]) {
    await go(deck, '8', s);
    await deck.waitForTimeout(900);
    await shot(deck, `deck-08-etape${s}`);
  }
  await go(deck, '10', 0);
  await deck.waitForTimeout(900);
  await shot(deck, 'deck-10-ete');
  await deck.evaluate(() => window.__chamsbox.setSeason('hiver'));
  await deck.waitForTimeout(900);
  await shot(deck, 'deck-10-hiver');
  await go(deck, '11', 0);
  await deck.waitForTimeout(900);
  await shot(deck, 'deck-11-sans-3d');
  await deck.close();

  for (const [q, h, tag] of [
    ['?nogl', '7', 'deck-nogl'],
    ['?nogl', '10', 'deck-nogl'],
    ['?reduced', '10', 'deck-reduced'],
    ['?fps', '7', 'deck-fps'],
  ]) {
    const p = await openDeck(q, h, tag);
    await p.waitForTimeout(1200);
    await shot(p, `${tag}-${h}`);
    await p.close();
  }
  await ctx.close();
} finally {
  await browser?.close();
  await server.close();
}

console.log(`\nCaptures : ${outDir}`);
if (issues.length) {
  console.log(`Console : ${issues.length} message(s)`);
  for (const m of issues) console.log('  ', m);
  process.exitCode = 1;
} else console.log('Console : aucun avertissement ni erreur.');
