// Contrôle qualité complet de la présentation ChamsBox (voir MASTER_PROMPT.md, « Contrôle qualité »).
// 1. Rendus PNG de secours de la 3D (serveur de dev) -> src/assets/renders/
// 2. Build du fichier unique (npm run build)
// 3. Vérifications sur ../ChamsBox-pitch.html ouvert en file://, réseau coupé :
//    console, polices, débordements, captures 1920 × 1080 et 1366 × 768 de chaque étape, canvas 3D non vide,
//    calculateur, durées, fenêtre présentateur, mouvement réduit, mode secours.
// Usage (depuis site/) : npm run qa  [-- --skip-renders] [-- --skip-build]
import { spawnSync } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { createServer } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const qaDir = path.join(root, 'qa');
const rendersDir = path.join(root, 'src', 'assets', 'renders');
const finalFile = path.resolve(root, '..', 'ChamsBox-pitch.html');
const finalUrl = pathToFileURL(finalFile).href;
const args = process.argv.slice(2);
const skipRenders = args.includes('--skip-renders');
const skipBuild = args.includes('--skip-build');

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'OK    ' : 'ÉCHEC '} ${name}${detail ? ` : ${detail}` : ''}`);
}
const norm = (s) => (s ?? '').replace(/[  ]/g, ' ').replace(/−/g, '-').replace(/\s+/g, ' ').trim();
const launch = () => chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ready = (page) => page.waitForFunction(() => window.__chamsbox?.ready === true, null, { timeout: 60000 });
function watchConsole(page, bag, label) {
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bag.push(`${label} ${m.type()} : ${m.text()}`); });
  page.on('pageerror', (e) => bag.push(`${label} exception : ${e.message}`));
  page.on('requestfailed', (r) => bag.push(`${label} requête échouée : ${r.url().slice(0, 120)}`));
}

await rm(qaDir, { recursive: true, force: true });
await mkdir(path.join(qaDir, '1920'), { recursive: true });
await mkdir(path.join(qaDir, '1366'), { recursive: true });
await mkdir(path.join(qaDir, 'planches'), { recursive: true });
await mkdir(path.join(qaDir, 'cas'), { recursive: true });
await mkdir(rendersDir, { recursive: true });

// ── 1. Rendus de secours de la 3D ─────────────────────────────
if (!skipRenders) {
  const server = await createServer({ root, logLevel: 'error', server: { port: 5198, strictPort: false } });
  await server.listen();
  const base = server.resolvedUrls.local[0];
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`${base}#7`);
  await ready(page);
  const webgl = await page.evaluate(() => window.__chamsbox.webgl === true);
  if (!webgl) {
    check('rendus PNG de secours de la 3D', false, 'WebGL indisponible dans le navigateur de test');
  } else {
    const shots = [
      ['revelation', 6, 0, 'ete'], ['services-1', 7, 1, 'ete'], ['services-2', 7, 2, 'ete'], ['services-3', 7, 3, 'ete'],
      ['energie-ete', 9, 0, 'ete'], ['energie-hiver', 9, 0, 'hiver'],
    ];
    for (const [name, index, step, season] of shots) {
      // Ordre conseillé par le module 3D : figer, puis changer de vue sans transition, puis capturer.
      await page.evaluate(([i, s, season]) => {
        const c = window.__chamsbox;
        c.three.setFrozen(true);
        c.setSeason(season);
        c.goto(i, s);
      }, [index, step, season]);
      await page.waitForTimeout(1800);
      const dataUrl = await page.evaluate(() => window.__chamsbox.three.capture());
      const buf = Buffer.from(String(dataUrl).split(',')[1] ?? '', 'base64');
      await sharp(buf).png({ palette: true, quality: 92, effort: 10, dither: 0.6 }).toFile(path.join(rendersDir, `${name}.png`));
    }
    check('rendus PNG de secours de la 3D', true, `${shots.length} images dans src/assets/renders/`);
  }
  await browser.close();
  await server.close();
}

// ── 2. Build ──────────────────────────────────────────────────
if (!skipBuild) {
  const r = spawnSync('npm run build', { cwd: root, stdio: 'inherit', shell: true });
  check('build du fichier unique', r.status === 0);
  if (r.status !== 0) process.exit(1);
}

// ── 3. Vérifications sur le fichier final, en file://, réseau coupé ──
const consoleBag = [];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, offline: true });
const page = await ctx.newPage();
watchConsole(page, consoleBag, '[principale]');
await page.goto(`${finalUrl}#1`);
await ready(page).then(
  () => check('ChamsBox-pitch.html s\'ouvre en file://, réseau coupé', true),
  () => check('ChamsBox-pitch.html s\'ouvre en file://, réseau coupé', false, 'la présentation ne démarre pas'),
);
const deck = await page.evaluate(() => window.__chamsbox.deck);

const fonts = await page.evaluate(() => document.fonts.check('700 88px "Bricolage Grotesque Variable"') && document.fonts.check('400 30px "Instrument Sans Variable"'));
check('polices chargées (document.fonts.check)', fonts);

const total = deck.slice(0, 18).reduce((s, d) => s + d.duration, 0);
check('durée prévue des diapos 1 à 18', total === 795, `${Math.floor(total / 60)} min ${total % 60} s (attendu : 13 min 15 s)`);

// Captures de chaque diapo et de chaque étape, en 1920 × 1080, avec contrôle des débordements.
const states = [];
deck.forEach((d, i) => { for (let s = 0; s <= d.steps; s++) states.push({ i, s, id: d.id, three: d.three }); });
const issues = [];
for (const st of states) {
  await page.evaluate(([i, s]) => window.__chamsbox.goto(i, s), [st.i, st.s]);
  await page.waitForTimeout(st.three ? 1400 : 160);
  const found = await page.evaluate(() => window.__chamsbox.overflow());
  for (const f of found) issues.push(`diapo ${st.id}, étape ${st.s} : ${f}`);
  st.file = `${String(st.i + 1).padStart(2, '0')}-${st.id}-e${st.s}.png`;
  await page.screenshot({ path: path.join(qaDir, '1920', st.file) });
}
check(`aucun débordement, texte coupé ni chevauchement (${states.length} états)`, issues.length === 0, issues.slice(0, 12).join(' | '));

// Canvas 3D non vide sur les diapos 7, 8 et 10.
const webglMain = await page.evaluate(() => window.__chamsbox.webgl === true);
for (const id of ['7', '8', '10']) {
  const i = deck.findIndex((d) => d.id === id);
  await page.evaluate(([i, s]) => window.__chamsbox.goto(i, s), [i, deck[i].steps]);
  await page.waitForTimeout(1500);
  if (!webglMain) { check(`canvas 3D non vide (diapo ${id})`, false, 'WebGL indisponible'); continue; }
  const ratio = await page.evaluate(async () => {
    const url = await window.__chamsbox.three.capture();
    if (!url) return 0;
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = 480; c.height = 270;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 480, 270);
    const px = g.getImageData(0, 0, 480, 270).data;
    let n = 0;
    for (let k = 3; k < px.length; k += 4) if (px[k] > 16) n++;
    return n / (480 * 270);
  });
  check(`canvas 3D non vide (diapo ${id})`, ratio > 0.02, `${(ratio * 100).toFixed(1)} % de pixels dessinés`);
}

// Calculateur.
const calcIndex = deck.findIndex((d) => d.id === '14');
await page.evaluate((i) => window.__chamsbox.goto(i, 0), calcIndex);
const calcText = async (v) => {
  await page.evaluate((v) => window.__chamsbox.setCalc(v), v);
  await page.waitForTimeout(700);
  return norm(await page.locator('.slide-live:not(.is-leaving) .calc-results').innerText());
};
const t7 = await calcText(7);
check('calculateur à 7 ventes : « Pas encore rentable »', t7.includes('Pas encore rentable'), t7);
const t25 = await calcText(25);
check('calculateur à 25 ventes : « 493 DT » et « 19 mois »', t25.includes('493 DT') && t25.includes('19 mois'), t25);
const t15 = await calcText(15);
check('calculateur à 15 ventes : « 214 DT » et « 44 mois »', t15.includes('214 DT') && t15.includes('44 mois'), t15);
const t8 = await calcText(8);
check('calculateur à 8 ventes : « Plus de 10 ans »', t8.includes('Plus de 10 ans'), t8);
await page.evaluate(() => window.__chamsbox.setCalc(25));

// Fenêtre présentateur : synchronisation dans les deux sens, sondage.
await page.evaluate(() => window.__chamsbox.goto(0, 0));
const popupPromise = ctx.waitForEvent('page', { timeout: 10000 }).catch(() => null);
await page.keyboard.press('p');
const pres = await popupPromise;
if (!pres) {
  check('fenêtre présentateur (touche P)', false, 'aucune fenêtre ouverte');
} else {
  watchConsole(pres, consoleBag, '[présentateur]');
  await pres.waitForLoadState('load');
  await pres.setViewportSize({ width: 1280, height: 800 });
  const okBoot = await pres.waitForFunction(() => !!window.__chamsboxPresenter?.connected?.(), null, { timeout: 15000 }).then(() => true, () => false);
  check('fenêtre présentateur ouverte et connectée', okBoot);
  // Principale -> présentateur
  await page.bringToFront();
  await page.keyboard.press('ArrowRight'); // étape 1 du sondage
  await page.keyboard.press('ArrowRight'); // diapo 2
  const presIdx = await pres.waitForFunction(() => window.__chamsboxPresenter.state()?.index === 1, null, { timeout: 5000 }).then(() => true, () => false);
  check('le présentateur suit la navigation de l\'écran principal', presIdx);
  // Présentateur -> principale
  await pres.bringToFront();
  await pres.keyboard.press('ArrowRight');
  const mainIdx = await page.waitForFunction(() => window.__chamsbox.state().index === 2, null, { timeout: 5000 }).then(() => true, () => false);
  check('l\'écran principal suit la navigation du présentateur', mainIdx);
  // Sondage depuis le présentateur
  await pres.keyboard.press('Home');
  await page.waitForFunction(() => window.__chamsbox.state().index === 0, null, { timeout: 5000 }).catch(() => {});
  await pres.keyboard.press('Digit1');
  await pres.keyboard.press('Digit1');
  await pres.keyboard.press('Digit2');
  const pollOk = await page.waitForFunction(() => {
    const s = window.__chamsbox.state();
    const txt = document.querySelector('.slide-live:not(.is-leaving) .s1-cards')?.textContent ?? '';
    return s.poll.a === 2 && s.poll.b === 1 && txt.replace(/\s+/g, ' ').includes('2 mains levées sur 30');
  }, null, { timeout: 5000 }).then(() => true, () => false);
  check('le sondage saisi dans le présentateur s\'affiche sur l\'écran principal', pollOk);
  // Questions des requins
  await pres.keyboard.press('q');
  const qOpen = await pres.waitForFunction(() => window.__chamsboxPresenter.questionsOpen?.() === true, null, { timeout: 3000 }).then(() => true, () => false);
  check('panneau « Questions des requins » (touche Q)', qOpen);
  await pres.screenshot({ path: path.join(qaDir, 'cas', 'presentateur-questions.png') });
  await pres.keyboard.press('Escape');
  await pres.screenshot({ path: path.join(qaDir, 'cas', 'presentateur.png') });
  await pres.close();
}

// Mode mouvement réduit.
{
  const c2 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, offline: true, reducedMotion: 'reduce' });
  const p2 = await c2.newPage();
  watchConsole(p2, consoleBag, '[mouvement réduit]');
  await p2.goto(`${finalUrl}#10`);
  await ready(p2);
  await p2.waitForTimeout(1200);
  const red = await p2.evaluate(() => ({
    reduced: window.__chamsbox.reduced,
    transition: getComputedStyle(document.querySelector('.slide-live')).transitionDuration,
  }));
  check('mode mouvement réduit', red.reduced === true && /^0s/.test(red.transition), `reduced=${red.reduced}, transition=${red.transition}`);
  await p2.screenshot({ path: path.join(qaDir, 'cas', 'mouvement-reduit-diapo-10.png') });
  await p2.evaluate(() => window.__chamsbox.goto(6, 0));
  await p2.waitForTimeout(800);
  await p2.screenshot({ path: path.join(qaDir, 'cas', 'mouvement-reduit-diapo-7.png') });
  await c2.close();
}

// Mode secours sans WebGL (?nogl) : les rendus PNG s'affichent.
{
  const c3 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, offline: true });
  const p3 = await c3.newPage();
  watchConsole(p3, consoleBag, '[secours]');
  await p3.goto(`${finalUrl}?nogl#7`);
  await ready(p3);
  for (const [i, s, name] of [[6, 0, '7'], [7, 4, '8'], [9, 0, '10']]) {
    await p3.evaluate(([i, s]) => window.__chamsbox.goto(i, s), [i, s]);
    await p3.waitForTimeout(500);
    const ok = await p3.evaluate(() => {
      const img = document.querySelector('#gl-fallback img');
      return !!img && img.complete && img.naturalWidth > 0 && getComputedStyle(img).display !== 'none';
    });
    check(`mode secours sans WebGL, diapo ${name} : rendu PNG affiché`, ok);
    await p3.screenshot({ path: path.join(qaDir, 'cas', `secours-diapo-${name}.png`) });
  }
  await c3.close();
}

// Captures en 1366 × 768 et comparaison avec la version 1920 réduite.
{
  const c4 = await browser.newContext({ viewport: { width: 1366, height: 768 }, offline: true });
  const p4 = await c4.newPage();
  watchConsole(p4, consoleBag, '[1366]');
  await p4.goto(`${finalUrl}#1`);
  await ready(p4);
  const diffs = [];
  for (const st of states) {
    await p4.evaluate(([i, s]) => window.__chamsbox.goto(i, s), [st.i, st.s]);
    await p4.waitForTimeout(st.three ? 1400 : 160);
    const f = path.join(qaDir, '1366', st.file);
    await p4.screenshot({ path: f });
    if (!st.three) {
      const a = await sharp(path.join(qaDir, '1920', st.file)).resize(1366, 768).greyscale().raw().toBuffer();
      const b = await sharp(f).greyscale().raw().toBuffer();
      let sum = 0;
      for (let k = 0; k < a.length; k++) sum += Math.abs(a[k] - b[k]);
      const mean = sum / a.length;
      if (mean > 6) diffs.push(`${st.file} (écart ${mean.toFixed(1)})`);
    }
  }
  check('1366 × 768 : même mise en page qu\'en 1920 × 1080 (diapos sans 3D)', diffs.length === 0, diffs.join(', '));
  await c4.close();
}

const uniq = [...new Set(consoleBag)];
check('aucune erreur ni avertissement dans la console', uniq.length === 0, uniq.slice(0, 8).join(' | '));
await browser.close();

// Planches de 4 captures (1920) pour la relecture à l'œil.
for (let k = 0; k < states.length; k += 4) {
  const group = states.slice(k, k + 4);
  const tiles = await Promise.all(group.map((st) => sharp(path.join(qaDir, '1920', st.file)).resize(960, 540).toBuffer()));
  await sharp({ create: { width: 1920, height: 1080, channels: 3, background: '#7a7a7a' } })
    .composite(tiles.map((t, j) => ({ input: t, left: (j % 2) * 960, top: Math.floor(j / 2) * 540 })))
    .png()
    .toFile(path.join(qaDir, 'planches', `planche-${String(k / 4 + 1).padStart(2, '0')}.png`));
}

// Rapport.
const failed = results.filter((r) => !r.ok);
const report = [
  '# Rapport de contrôle qualité',
  '',
  `${results.length - failed.length} contrôles réussis sur ${results.length}.`,
  '',
  '| Résultat | Contrôle | Détail |',
  '| --- | --- | --- |',
  ...results.map((r) => `| ${r.ok ? 'OK' : 'ÉCHEC'} | ${r.name} | ${r.detail.replace(/\|/g, '/')} |`),
  '',
  `Captures : qa/1920 et qa/1366 (${states.length} états chacune), qa/planches (relecture), qa/cas (présentateur, mouvement réduit, secours).`,
].join('\n');
await writeFile(path.join(qaDir, 'rapport.md'), report, 'utf8');
console.log(`\n${results.length - failed.length} / ${results.length} contrôles réussis. Rapport : site/qa/rapport.md`);
process.exitCode = failed.length ? 1 : 0;
