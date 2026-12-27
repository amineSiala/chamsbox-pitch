// Test de bout en bout de la fenêtre présentateur, sur le banc presenter-lab.html (hors build).
// Lancement, depuis site/ : node scripts/test-presenter.mjs
// - lance Vite (API) sur un port libre, puis Edge avec Playwright (channel 'msedge', rien à télécharger) ;
// - vérifie la synchronisation dans les deux sens, le sondage, le calculateur, la saison, les points,
//   l'écran noir, le panneau des questions et sa recherche, la reconnexion après rechargement,
//   le chemin postMessage seul (?nobc), les chronomètres (horloge simulée), la console,
//   puis tout le parcours avec la vraie présentation (index.html, postMessage seul comme en file://) ;
// - enregistre des captures en 1280 × 800 et 1920 × 1080 dans PRESENTER_SHOTS
//   (par défaut : <dossier temporaire>/chamsbox-presenter-shots) ;
// - arrête le navigateur et le serveur à la fin. Code de sortie 1 si une vérification échoue.
import { mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.env.PRESENTER_SHOTS || path.join(os.tmpdir(), 'chamsbox-presenter-shots');
const SIZES = [
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 },
];

let passed = 0;
const failed = [];
const consoleProblems = [];
/** Console de la vraie présentation (fenêtre principale) : signalée, sans faire échouer ce test. */
const deckProblems = [];

async function check(label, fn) {
  try {
    const result = await fn();
    if (result === false) throw new Error('condition non remplie');
    passed += 1;
    console.log(`  ok     ${label}`);
  } catch (err) {
    failed.push(label);
    console.log(`  ÉCHEC  ${label}\n         ${String(err?.message ?? err).split('\n')[0]}`);
  }
}

function watch(page, label) {
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') consoleProblems.push(`[${label}] ${msg.type()} : ${msg.text()}`);
  });
  page.on('pageerror', (err) => consoleProblems.push(`[${label}] exception : ${err.message}`));
}

/** Compte les BroadcastChannel créés par la page (injecté avant tout script). */
function countBroadcastChannels() {
  window.__bcCount = 0;
  const Native = window.BroadcastChannel;
  if (typeof Native !== 'function') return;
  window.BroadcastChannel = class extends Native {
    constructor(name) {
      super(name);
      window.__bcCount += 1;
    }
  };
}

/** Attend que l'état de la fausse fenêtre principale contienne les valeurs attendues ('poll.a': 3…). */
function waitState(main, expected, timeout = 5000) {
  return main.waitForFunction((exp) => {
    const s = window.__lab?.getState?.();
    if (!s) return false;
    return Object.entries(exp).every(([key, value]) =>
      JSON.stringify(key.split('.').reduce((o, k) => (o == null ? o : o[k]), s)) === JSON.stringify(value));
  }, expected, { timeout });
}

/** Attend que le texte d'un élément (espaces normalisés) contienne `expected`. */
function waitText(page, selector, expected, timeout = 5000) {
  return page.waitForFunction(([sel, exp]) => {
    const el = document.querySelector(sel);
    return !!el && el.textContent.replace(/\s+/g, ' ').trim().includes(exp);
  }, [selector, expected], { timeout });
}

const textOf = (page, selector) =>
  page.evaluate((sel) => document.querySelector(sel)?.textContent.replace(/\s+/g, ' ').trim() ?? '', selector);
const attrOf = (page, selector, name) =>
  page.evaluate(([sel, n]) => document.querySelector(sel)?.getAttribute(n) ?? null, [selector, name]);

async function openLab(ctx, url) {
  const main = await ctx.newPage();
  await main.goto(url);
  await main.waitForFunction(() => !!window.__lab?.getState);
  return main;
}

async function openPresenterWithP(main) {
  const popup = main.waitForEvent('popup');
  await main.keyboard.press('p');
  const pres = await popup;
  await pres.waitForLoadState('domcontentloaded');
  await pres.setViewportSize(SIZES[0]);
  await pres.waitForSelector('.pr-app');
  return pres;
}

/** Rien ne déborde : barres, colonnes, notes (sans ascenseur) ; la page ne défile pas. */
function layoutProblems(page) {
  return page.evaluate(() => {
    const out = [];
    const doc = document.documentElement;
    if (doc.scrollWidth > innerWidth + 1 || doc.scrollHeight > innerHeight + 1) out.push('la page défile');
    for (const sel of ['.pr-top', '.pr-bottom', '.pr-slides', '.pr-talk', '.pr-notes', '.pr-ctx', '.pr-next']) {
      const el = document.querySelector(sel);
      if (!el || el.hidden || el.getClientRects().length === 0) continue;
      if (el.scrollWidth > el.clientWidth + 1) out.push(`${sel} déborde en largeur`);
      if (el.scrollHeight > el.clientHeight + 1) out.push(`${sel} déborde en hauteur`);
    }
    return out;
  });
}

async function shoot(page, name) {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS, `${name}-${size.width}x${size.height}.png`) });
  }
  await page.setViewportSize(SIZES[0]);
  await page.waitForTimeout(150);
}

// ═══════════════════════════════════════════════════════════════════════

async function suiteLink(browser, LAB) {
  console.log('\n1. Lien complet en http (postMessage + BroadcastChannel)');
  const ctx = await browser.newContext({ viewport: SIZES[0] });
  await ctx.addInitScript(countBroadcastChannels);
  ctx.on('page', (p) => watch(p, 'lien'));
  const main = await openLab(ctx, LAB);
  const pres = await openPresenterWithP(main);

  await check('P ouvre la même adresse avec ?presenter', () => new URL(pres.url()).search === '?presenter');
  await check('indicateur « Connecté à l\'écran principal »', async () => {
    await pres.waitForSelector('.pr-conn[data-connected="true"]', { timeout: 5000 });
    return (await textOf(pres, '.pr-conn')) === 'Connecté à l\'écran principal';
  });
  await check('la principale voit le présentateur', () => main.waitForFunction(() => window.__lab.connected()));
  await check('crochet __chamsboxPresenter : état reçu et connexion', () => pres.evaluate(() => {
    const hook = window.__chamsboxPresenter;
    return !!hook && hook.connected() === true && hook.state()?.index === 0 && hook.questionsOpen() === false;
  }));
  await check('polices chargées', () => pres.waitForFunction(() =>
    document.fonts.check('700 20px "Bricolage Grotesque Variable"') && document.fonts.check('400 20px "Instrument Sans Variable"')));
  await check('notes orales en 28 px, avec les prénoms', () => pres.evaluate(() => {
    const notes = document.querySelector('.pr-notes');
    return getComputedStyle(notes).fontSize === '28px' && !notes.textContent.includes('{m');
  }));
  await check('miniatures rendues (actuelle et suivante)', () => pres.waitForFunction(() =>
    document.querySelectorAll('.pr-thumb-current .pr-stage > *').length === 1
    && document.querySelectorAll('.pr-thumb-next .pr-stage > *').length === 1));

  // Navigation depuis le présentateur : la fausse principale suit.
  await check('bouton Suivant : diapo 1, étape 1', async () => {
    await pres.click('[data-pr-action="next"]');
    await waitState(main, { index: 0, step: 1 });
  });
  await check('→ : diapo 2', async () => {
    await pres.keyboard.press('ArrowRight');
    await waitState(main, { index: 1, step: 0 });
  });
  await check('Page suivante puis Espace : diapo 4', async () => {
    await pres.keyboard.press('PageDown');
    await waitState(main, { index: 2 });
    await pres.keyboard.press('Space');
    await waitState(main, { index: 3, step: 0 });
  });
  await check('← et Page précédente : diapo 2', async () => {
    await pres.keyboard.press('ArrowLeft');
    await waitState(main, { index: 2 });
    await pres.keyboard.press('PageUp');
    await waitState(main, { index: 1 });
  });
  await check('le présentateur affiche « 2 / 19 »', () => waitText(pres, '.pr-num', '2 / 19'));
  await check('le chrono total démarre avec la navigation', async () =>
    (await attrOf(pres, '.pr-total', 'data-state')) === 'running');

  // Navigation depuis la principale : le présentateur suit.
  await check('→ sur la principale : le présentateur passe à « 3 / 19 »', async () => {
    await main.keyboard.press('ArrowRight');
    await waitText(pres, '.pr-num', '3 / 19');
  });
  await check('étape et aperçu suivant suivent la principale', async () => {
    await main.keyboard.press('ArrowRight');
    await main.keyboard.press('ArrowRight');
    await waitText(pres, '.pr-steps', 'étape 1 sur 1');
    await waitText(pres, '.pr-next-title', '5 / 19');
  });
  await check('aperçu suivant : libellé de l\'étape (diapo 8)', async () => {
    await main.evaluate(() => window.__lab.apply({ cmd: 'goto', index: 7, step: 1 }));
    await waitText(pres, '.pr-next-title', 'Étape 2 sur 4');
    await waitText(pres, '.pr-next-label', 'WiFi 4G');
  });
  await check('Fin puis Début', async () => {
    await pres.keyboard.press('End');
    await waitState(main, { index: 18, step: 0 });
    await pres.keyboard.press('Home');
    await waitState(main, { index: 0, step: 0 });
  });
  await check('« Aller à » : annexe C', async () => {
    await pres.selectOption('select[name="goto"]', '21');
    await waitState(main, { index: 21 });
    await waitText(pres, '.pr-num', 'Annexe C');
  });

  // Sondage (diapo 1).
  await pres.keyboard.press('Home');
  await waitState(main, { index: 0 });
  await check('sondage visible sur la diapo 1 seulement', () => pres.evaluate(() =>
    !document.querySelector('[data-pr-ctx="poll"]').hidden && document.querySelector('[data-pr-ctx="calc"]').hidden));
  await check('boutons + : A = 3, B = 1', async () => {
    for (let i = 0; i < 3; i += 1) await pres.click('[data-pr-poll="a+"]');
    await pres.click('[data-pr-poll="b+"]');
    await waitState(main, { 'poll.a': 3, 'poll.b': 1 });
  });
  await check('champ « Classe » : 25', async () => {
    await pres.fill('input[name="poll-size"]', '25');
    await pres.press('input[name="poll-size"]', 'Enter');
    await waitState(main, { 'poll.size': 25 });
  });
  await check('champ A saisi au clavier : 12', async () => {
    await pres.fill('input[name="poll-a"]', '12');
    await pres.press('input[name="poll-a"]', 'Enter');
    await waitState(main, { 'poll.a': 12 });
  });
  await check('touches 1, Maj+1, pavé 2 (event.code)', async () => {
    await pres.keyboard.press('Digit1');
    await waitState(main, { 'poll.a': 13 });
    await pres.keyboard.press('Shift+Digit1');
    await waitState(main, { 'poll.a': 12 });
    await pres.keyboard.press('Numpad2');
    await waitState(main, { 'poll.b': 2 });
  });
  await check('les champs reflètent l\'état reçu', async () => {
    await main.evaluate(() => window.__lab.apply({ cmd: 'poll', b: 8 }));
    await pres.waitForFunction(() => document.querySelector('input[name="poll-b"]').value === '8');
    return (await textOf(pres, '[data-pr-key="b"] .pr-poll-share')) === '8 sur 25';
  });
  await shoot(pres, '01-sondage');
  await check('touche 0 : remise à zéro', async () => {
    await pres.keyboard.press('Digit0');
    await waitState(main, { 'poll.a': 0, 'poll.b': 0, 'poll.size': 25 });
  });

  // Points de la boîte (diapo 7).
  await check('diapo 7 : bouton Antenne puis Échap', async () => {
    await pres.selectOption('select[name="goto"]', '6');
    await waitState(main, { index: 6 });
    await pres.click('[data-pr-hotspot="antenne"]');
    await waitState(main, { hotspot: 'antenne' });
    await pres.waitForSelector('[data-pr-hotspot="antenne"][aria-pressed="true"]');
  });
  await shoot(pres, '02-points');
  await check('Échap : vue d\'ensemble', async () => {
    await pres.keyboard.press('Escape');
    await waitState(main, { hotspot: null });
  });

  // Étapes (diapo 8, étape 2) pour la capture.
  await main.evaluate(() => window.__lab.apply({ cmd: 'goto', index: 7, step: 2 }));
  await waitText(pres, '.pr-steps', 'étape 2 sur 4');
  await shoot(pres, '03-etapes');

  // Saison (diapo 10).
  await check('diapo 10 : touche H puis bouton Été', async () => {
    await pres.selectOption('select[name="goto"]', '9');
    await waitState(main, { index: 9 });
    await pres.keyboard.press('h');
    await waitState(main, { season: 'hiver' });
    await pres.waitForSelector('[data-pr-season="hiver"][aria-pressed="true"]');
    await pres.click('[data-pr-season="ete"]');
    await waitState(main, { season: 'ete' });
  });

  // Calculateur (diapo 14).
  await check('diapo 14 : curseur à 40, résultat 911 DT et 10 mois', async () => {
    await pres.selectOption('select[name="goto"]', '13');
    await waitState(main, { index: 13 });
    await pres.locator('input[name="calc-sales"]').fill('40');
    await waitState(main, { 'calc.sales': 40 });
    await waitText(pres, '.pr-calc-result', '911 DT');
    await waitText(pres, '.pr-calc-result', '10 mois');
  });
  await check('repère 8 (équilibre) puis état venu de la principale (25)', async () => {
    await pres.click('[data-pr-calc="8"]');
    await waitState(main, { 'calc.sales': 8 });
    await pres.waitForTimeout(800);
    await main.evaluate(() => window.__lab.apply({ cmd: 'calc', sales: 25 }));
    await pres.waitForFunction(() => document.querySelector('input[name="calc-sales"]').value === '25');
    await waitText(pres, '.pr-calc-result', '19 mois');
  });
  await shoot(pres, '04-calculateur');

  // Écran noir.
  await check('touche N : écran noir, puis retour', async () => {
    await pres.keyboard.press('n');
    await waitState(main, { black: true });
    await pres.waitForSelector('[data-pr-action="black"][aria-pressed="true"]');
    await pres.waitForSelector('.pr-thumb-current.is-black');
    await pres.keyboard.press('n');
    await waitState(main, { black: false });
  });

  // Questions des requins.
  await check('Q ouvre le panneau, curseur dans la recherche', async () => {
    await pres.keyboard.press('q');
    await pres.waitForSelector('#pr-questions:not([hidden])');
    return pres.evaluate(() => document.activeElement?.getAttribute('name') === 'qa-search'
      && window.__chamsboxPresenter.questionsOpen() === true);
  });
  await check('35 réponses, groupées en 11 thèmes', () => pres.evaluate(() =>
    document.querySelectorAll('.pr-qa-item').length === 35 && document.querySelectorAll('.pr-qa-group').length === 11));
  await check('« HOTEL » trouve « hôtel » (accents et casse ignorés), surligné', async () => {
    await pres.fill('input[name="qa-search"]', 'HOTEL');
    return pres.evaluate(() => {
      const shown = [...document.querySelectorAll('.pr-qa-item')].filter((e) => !e.hidden);
      const marks = shown.flatMap((e) => [...e.querySelectorAll('mark')].map((m) => m.textContent.toLowerCase()));
      return shown.length > 0 && shown.length < 35 && marks.includes('hôtel') && shown.some((e) => e.dataset.prQa === '1.4');
    });
  });
  await check('plusieurs mots : « wifi touristes » trouve 2.1', async () => {
    await pres.fill('input[name="qa-search"]', 'wifi touristes');
    return pres.evaluate(() => {
      const item = document.querySelector('[data-pr-qa="2.1"]');
      return !item.hidden && item.querySelectorAll('mark').length >= 2;
    });
  });
  await check('recherche dans les réponses : « beton » trouve 9.3', async () => {
    await pres.fill('input[name="qa-search"]', 'beton');
    return pres.evaluate(() => !document.querySelector('[data-pr-qa="9.3"]').hidden
      && document.querySelector('[data-pr-qa="9.3"] .pr-qa-a mark')?.textContent === 'béton');
  });
  await check('aucune réponse : message', async () => {
    await pres.fill('input[name="qa-search"]', 'zzzz');
    await pres.waitForSelector('.pr-qa-empty:not([hidden])');
    return (await textOf(pres, '.pr-qa-count')).startsWith('Aucune réponse');
  });
  await pres.fill('input[name="qa-search"]', 'wifi');
  await shoot(pres, '05-questions');
  await check('Échap ferme le panneau', async () => {
    await pres.keyboard.press('Escape');
    await pres.waitForSelector('#pr-questions', { state: 'hidden' });
  });
  await check('Q sur la principale ouvre puis ferme le panneau', async () => {
    await main.keyboard.press('q');
    await pres.waitForSelector('#pr-questions:not([hidden])');
    await main.keyboard.press('q');
    await pres.waitForSelector('#pr-questions', { state: 'hidden' });
  });

  // Messages mal formés.
  await check('isSyncMessage : cas valides et invalides', async () => {
    const wrong = await pres.evaluate(() => {
      const f = window.__lab.isSyncMessage;
      const good = { index: 7, step: 2, poll: { a: 3, b: 1, size: 30 }, calc: { sales: 25 }, season: 'ete', black: false, hotspot: null };
      const st = (patch, extra = {}) => ({ ns: 'chamsbox', v: 1, id: 's1', kind: 'state', from: 'main', state: { ...good, ...patch }, ...extra });
      const cmd = (command, extra = {}) => ({ ns: 'chamsbox', v: 1, id: 'c1', kind: 'cmd', from: 'presenter', command, ...extra });
      const cases = [
        [st({}), true], [st({ index: 6, step: 0, hotspot: 'antenne' }), true], [st({ index: 23, step: 0 }), true],
        [st({ index: 24 }), false], [st({ index: -1 }), false], [st({ index: 1.5 }), false], [st({ index: '7' }), false],
        [st({ step: 5 }), false], [st({ index: 6, step: 1 }), false], [st({ poll: { a: -1, b: 0, size: 30 } }), false],
        [st({ poll: { a: 0, b: 0, size: 0 } }), false], [st({ poll: { a: 0, b: 0 } }), false], [st({ calc: { sales: 61 } }), false],
        [st({ calc: { sales: '25' } }), false], [st({ season: 'printemps' }), false], [st({ black: 'non' }), false],
        [st({ hotspot: 'toit' }), false], [st({}, { from: 'presenter' }), false], [st({}, { v: 2 }), false],
        [st({}, { ns: 'autre' }), false], [st({}, { id: '' }), false], [st({}, { id: 7 }), false], [st({}, { state: null }), false],
        [cmd({ cmd: 'next' }), true], [cmd({ cmd: 'prev' }), true], [cmd({ cmd: 'goto', index: 7, step: 4 }), true],
        [cmd({ cmd: 'goto', index: 7, step: 5 }), false], [cmd({ cmd: 'goto', index: 99 }), false],
        [cmd({ cmd: 'poll', a: 4 }), true], [cmd({ cmd: 'poll', reset: true }), true], [cmd({ cmd: 'poll' }), false],
        [cmd({ cmd: 'poll', size: 0 }), false], [cmd({ cmd: 'calc', sales: 60 }), true], [cmd({ cmd: 'calc', sales: Number.NaN }), false],
        [cmd({ cmd: 'season', season: 'hiver' }), true], [cmd({ cmd: 'black', on: 1 }), false], [cmd({ cmd: 'hotspot', id: null }), true],
        [cmd({ cmd: 'hotspot', id: 'ecran' }), true], [cmd({ cmd: 'voler' }), false], [cmd({ cmd: 'next' }, { from: 'main' }), false],
        [{ ns: 'chamsbox', v: 1, id: 'h', kind: 'hello', from: 'presenter' }, true],
        [{ ns: 'chamsbox', v: 1, id: 'u', kind: 'ui', from: 'main', action: 'toggle-questions' }, true],
        [{ ns: 'chamsbox', v: 1, id: 'u', kind: 'ui', from: 'main', action: 'autre' }, false],
        [null, false], ['chamsbox', false], [[], false],
      ];
      return cases.map(([m, expected], i) => (f(m) === expected ? null : i)).filter((i) => i !== null);
    });
    if (wrong.length) throw new Error(`cas en erreur : ${wrong.join(', ')}`);
  });
  await check('messages mal formés reçus : ignorés sans erreur', async () => {
    const before = await textOf(pres, '.pr-num');
    await pres.evaluate(() => {
      const bad = [null, 'texte', 42, [], { ns: 'chamsbox' },
        { ns: 'chamsbox', v: 1, id: 'x1', kind: 'state', from: 'main', state: { index: 999, step: 0 } },
        { ns: 'chamsbox', v: 1, id: 'x2', kind: 'ui', from: 'main', action: 'supprimer' },
        { ns: 'chamsbox', v: 1, id: 'x3', kind: 'state', from: 'main', state: { index: 3, step: 0 } }];
      for (const m of bad) window.postMessage(m, '*');
    });
    await pres.waitForTimeout(300);
    return (await textOf(pres, '.pr-num')) === before && !(await pres.evaluate(() => window.__chamsboxPresenter.questionsOpen()));
  });

  // Mise en page : aucune diapo ne fait déborder la fenêtre en 1280 × 800.
  await check('1280 × 800 : rien ne déborde, sur les 24 diapos', async () => {
    const problems = [];
    for (let i = 0; i < 24; i += 1) {
      await main.evaluate((index) => window.__lab.apply({ cmd: 'goto', index }), i);
      await pres.waitForFunction((index) => window.__chamsboxPresenter.state()?.index === index, i);
      await pres.waitForTimeout(40);
      for (const p of await layoutProblems(pres)) problems.push(`diapo ${i + 1} : ${p}`);
    }
    if (problems.length) throw new Error(problems.slice(0, 6).join(' ; '));
  });

  // Reconnexion.
  await check('rechargement du présentateur : reconnexion, chrono conservé', async () => {
    await main.evaluate(() => window.__lab.apply({ cmd: 'goto', index: 0 }));
    await pres.reload();
    await pres.waitForSelector('.pr-conn[data-connected="true"]', { timeout: 6000 });
    if ((await attrOf(pres, '.pr-total', 'data-state')) !== 'running') throw new Error('chrono perdu');
    await pres.click('[data-pr-action="next"]');
    await waitState(main, { index: 0, step: 1 });
  });
  await check('rechargement de la principale : le présentateur la rejoint', async () => {
    await main.reload();
    await main.waitForFunction(() => !!window.__lab?.getState);
    await main.evaluate(() => window.__lab.apply({ cmd: 'goto', index: 4 }));
    await waitText(pres, '.pr-num', '5 / 19', 6000);
    await pres.click('[data-pr-action="next"]');
    await waitState(main, { index: 4, step: 1 });
  });
  await check('BroadcastChannel utilisé en http', async () =>
    (await main.evaluate(() => window.__bcCount)) > 0 && (await pres.evaluate(() => window.__bcCount)) > 0);

  await ctx.close();
}

async function suitePostMessageOnly(browser, LAB) {
  console.log('\n2. Chemin postMessage seul (BroadcastChannel désactivé par ?nobc)');
  const ctx = await browser.newContext({ viewport: SIZES[0] });
  await ctx.addInitScript(countBroadcastChannels);
  ctx.on('page', (p) => watch(p, 'postMessage'));
  const main = await openLab(ctx, `${LAB}?nobc`);
  const pres = await openPresenterWithP(main);

  await check('la fenêtre ouverte garde ?nobc', () => new URL(pres.url()).search === '?presenter&nobc');
  await check('connecté par postMessage', () => pres.waitForSelector('.pr-conn[data-connected="true"]', { timeout: 5000 }));
  await check('présentateur → principale', async () => {
    await pres.keyboard.press('ArrowRight');
    await waitState(main, { index: 0, step: 1 });
    await pres.click('[data-pr-poll="a+"]');
    await waitState(main, { 'poll.a': 1 });
  });
  await check('principale → présentateur', async () => {
    await main.keyboard.press('ArrowRight');
    await waitText(pres, '.pr-num', '2 / 19');
  });
  await check('Q sur la principale (message ui)', async () => {
    await main.keyboard.press('q');
    await pres.waitForSelector('#pr-questions:not([hidden])');
    await pres.keyboard.press('Escape');
    await pres.waitForSelector('#pr-questions', { state: 'hidden' });
  });
  await check('rechargement du présentateur : reconnexion', async () => {
    await pres.reload();
    await pres.waitForSelector('.pr-conn[data-connected="true"]', { timeout: 6000 });
    await pres.keyboard.press('ArrowRight');
    await waitState(main, { index: 2 });
  });
  await check('rechargement de la principale : reconnexion (hello toutes les 2 s)', async () => {
    await main.reload();
    await main.waitForFunction(() => !!window.__lab?.getState);
    await waitText(pres, '.pr-num', '1 / 19', 6000);
    await pres.keyboard.press('ArrowRight');
    await waitState(main, { index: 0, step: 1 });
    await main.keyboard.press('ArrowRight');
    await waitText(pres, '.pr-num', '2 / 19');
  });
  await check('P sur la principale rechargée ne rouvre pas de fenêtre', async () => {
    let opened = false;
    const onPopup = () => { opened = true; };
    main.on('popup', onPopup);
    await main.keyboard.press('p');
    await main.waitForTimeout(400);
    main.off('popup', onPopup);
    return !opened;
  });
  await check('aucun BroadcastChannel créé', async () =>
    (await main.evaluate(() => window.__bcCount)) === 0 && (await pres.evaluate(() => window.__bcCount)) === 0);
  await ctx.close();
}

async function suiteClock(browser, LAB) {
  console.log('\n3. Chronomètres (horloge simulée), fenêtre seule');
  const ctx = await browser.newContext({ viewport: SIZES[0] });
  await ctx.clock.install();
  ctx.on('page', (p) => watch(p, 'chrono'));
  const pres = await ctx.newPage();
  await pres.goto(`${LAB}?presenter`);
  await pres.waitForSelector('.pr-app');
  const total = () => textOf(pres, '.pr-total-time');
  const status = () => attrOf(pres, '.pr-slidetime', 'data-status');

  await check('sans écran principal : « En attente de l\'écran principal » et bandeau', async () =>
    (await textOf(pres, '.pr-conn')) === 'En attente de l\'écran principal'
    && (await pres.isVisible('.pr-banner')));
  await check('1280 × 800 avec le bandeau : rien ne déborde (diapo 1)', async () => {
    const problems = await layoutProblems(pres);
    if (problems.length) throw new Error(problems.join(' ; '));
  });
  await check('15:00 et bouton Démarrer', async () =>
    (await total()) === '15:00' && (await textOf(pres, '[data-pr-action="timer-toggle"]')) === 'Démarrer');
  await pres.click('[data-pr-action="timer-toggle"]');
  await check('40 s : 14:20, diapo dans les temps (vert)', async () => {
    await pres.clock.fastForward(40_000);
    return (await total()) === '14:20' && (await status()) === 'ok';
  });
  await check('55 s : 5 s de retard (ambre)', async () => {
    await pres.clock.fastForward(15_000);
    return (await status()) === 'late' && (await textOf(pres, '.pr-slidetime-detail')) === '+0:05 de retard';
  });
  await check('70 s : 20 s de retard (rouge)', async () => {
    await pres.clock.fastForward(15_000);
    return (await status()) === 'over';
  });
  await check('Pause : le temps s\'arrête', async () => {
    await pres.click('[data-pr-action="timer-toggle"]');
    const before = await total();
    await pres.clock.fastForward(10_000);
    return before === '13:50' && (await total()) === '13:50' && (await textOf(pres, '[data-pr-action="timer-toggle"]')) === 'Reprendre';
  });
  await check('Remise à zéro : 15:00', async () => {
    await pres.click('[data-pr-action="timer-reset"]');
    return (await total()) === '15:00' && (await attrOf(pres, '.pr-total', 'data-state')) === 'idle';
  });
  await check('après 15:00 : dépassement « +0:10 » en rouge', async () => {
    await pres.click('[data-pr-action="timer-toggle"]');
    await pres.clock.fastForward(15 * 60_000 + 10_000);
    const color = await pres.evaluate(() => getComputedStyle(document.querySelector('.pr-total-time')).color);
    return (await total()) === '+0:10' && (await attrOf(pres, '.pr-total', 'data-over')) === 'true' && color === 'rgb(168, 50, 31)';
  });
  await shoot(pres, '06-attente-depassement');
  await ctx.close();
}

async function suiteQuestionsParam(browser, LAB) {
  console.log('\n4. ?presenter&questions');
  const ctx = await browser.newContext({ viewport: SIZES[0] });
  ctx.on('page', (p) => watch(p, 'questions'));
  const pres = await ctx.newPage();
  await pres.goto(`${LAB}?presenter&questions`);
  await check('le panneau est ouvert au chargement', () => pres.waitForSelector('#pr-questions:not([hidden])'));
  await ctx.close();
}

async function suiteRealDeck(browser, BASE) {
  console.log('\n5. Vraie présentation (index.html), postMessage seul comme en file://');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const main = await ctx.newPage();
  main.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') deckProblems.push(`${m.type()} : ${m.text()}`);
  });
  main.on('pageerror', (err) => deckProblems.push(`exception : ${err.message}`));
  ctx.on('page', (p) => { if (p !== main) watch(p, 'présentateur de la vraie présentation'); });
  await main.goto(`${BASE}/?nobc#1`, { timeout: 60_000 });
  await main.waitForSelector('.slide-live', { state: 'attached', timeout: 30_000 });
  const pres = await openPresenterWithP(main);
  const hook = (fn, arg) => pres.waitForFunction(fn, arg, { timeout: 8000 });
  const hashIs = (h) => main.waitForFunction((x) => location.hash === x, h, { timeout: 8000 });

  await check('P ouvre /?presenter&nobc', () => {
    const u = new URL(pres.url());
    return u.pathname === '/' && u.search === '?presenter&nobc';
  });
  await check('connecté, état reçu (diapo 1)', () =>
    hook(() => window.__chamsboxPresenter?.connected() && window.__chamsboxPresenter.state()?.index === 0));
  await check('miniatures : le vrai rendu des diapos', () =>
    pres.waitForSelector('.pr-thumb-current .pr-stage .slide-frame', { state: 'attached' }));
  await check('présentateur → présentation : étape, puis diapo 2 (#2)', async () => {
    await pres.keyboard.press('ArrowRight');
    await hook(() => window.__chamsboxPresenter.state()?.step === 1);
    await pres.keyboard.press('ArrowRight');
    await hashIs('#2');
  });
  await check('présentation → présentateur : « 3 / 19 »', async () => {
    await main.keyboard.press('ArrowRight');
    await waitText(pres, '.pr-num', '3 / 19');
  });
  await check('sondage : 2 mains pour A, 1 pour B', async () => {
    await pres.keyboard.press('Home');
    await hashIs('#1');
    await pres.click('[data-pr-poll="a+"]');
    await pres.click('[data-pr-poll="a+"]');
    await pres.keyboard.press('Digit2');
    await hook(() => {
      const p = window.__chamsboxPresenter.state()?.poll;
      return p?.a === 2 && p?.b === 1;
    });
  });
  await check('calculateur : 40 ventes, la présentation affiche 911', async () => {
    await pres.selectOption('select[name="goto"]', '13');
    await hashIs('#14');
    await pres.locator('input[name="calc-sales"]').fill('40');
    await hook(() => window.__chamsboxPresenter.state()?.calc.sales === 40);
    await main.waitForFunction(() => document.body.innerText.includes('911'), null, { timeout: 8000 });
  });
  await check('saison : H sur la diapo 10', async () => {
    await pres.selectOption('select[name="goto"]', '9');
    await hashIs('#10');
    await pres.keyboard.press('h');
    await hook(() => window.__chamsboxPresenter.state()?.season === 'hiver');
  });
  await check('points de la boîte : Antenne puis Échap (diapo 7)', async () => {
    await pres.selectOption('select[name="goto"]', '6');
    await hashIs('#7');
    await pres.click('[data-pr-hotspot="antenne"]');
    await hook(() => window.__chamsboxPresenter.state()?.hotspot === 'antenne');
    await pres.keyboard.press('Escape');
    await hook(() => window.__chamsboxPresenter.state()?.hotspot === null);
  });
  await check('écran noir : N, puis Suivant le retire sans avancer', async () => {
    await pres.keyboard.press('n');
    await main.waitForSelector('#black.is-on', { state: 'attached' });
    await pres.keyboard.press('ArrowRight');
    await main.waitForSelector('#black:not(.is-on)', { state: 'attached' });
    return (await main.evaluate(() => location.hash)) === '#7';
  });
  await check('Q sur la présentation ouvre le panneau du présentateur', async () => {
    await main.keyboard.press('q');
    await hook(() => window.__chamsboxPresenter.questionsOpen());
    await pres.keyboard.press('Escape');
    await hook(() => !window.__chamsboxPresenter.questionsOpen());
  });
  await pres.selectOption('select[name="goto"]', '7');
  await hashIs('#8');
  await pres.keyboard.press('ArrowRight');
  await pres.keyboard.press('ArrowRight');
  await hook(() => window.__chamsboxPresenter.state()?.step === 2);
  await pres.waitForTimeout(400);
  await shoot(pres, '07-vraie-presentation');
  await check('rechargement du présentateur : reconnexion', async () => {
    await pres.reload();
    await hook(() => window.__chamsboxPresenter?.connected() && window.__chamsboxPresenter.state()?.step === 2);
  });
  await check('rechargement de la présentation : reconnexion, reprise à #8', async () => {
    await main.reload();
    await main.waitForSelector('.slide-live', { state: 'attached', timeout: 30_000 });
    await hook(() => window.__chamsboxPresenter.state()?.index === 7 && window.__chamsboxPresenter.state()?.step === 0);
    await pres.keyboard.press('ArrowRight');
    await hook(() => window.__chamsboxPresenter.state()?.step === 1);
  });
  await ctx.close();
}

// ═══════════════════════════════════════════════════════════════════════

await mkdir(SHOTS, { recursive: true });
const server = await createServer({
  root: SITE,
  logLevel: 'error',
  clearScreen: false,
  server: { port: 5191, strictPort: false, hmr: false, open: false },
  // Les deux pages sont analysées au démarrage : aucune dépendance découverte en cours de test.
  optimizeDeps: { entries: ['index.html', 'presenter-lab.html'] },
});
await server.listen();
const BASE = server.resolvedUrls.local[0].replace(/\/$/, '');
const LAB = `${BASE}/presenter-lab.html`;
console.log(`Banc : ${LAB}`);
const browser = await chromium.launch({ channel: 'msedge' });

try {
  await suiteLink(browser, LAB);
  await suitePostMessageOnly(browser, LAB);
  await suiteClock(browser, LAB);
  await suiteQuestionsParam(browser, LAB);
  await suiteRealDeck(browser, BASE);
} catch (err) {
  failed.push('exception');
  console.log(`  ÉCHEC  exception : ${err?.stack ?? err}`);
} finally {
  await browser.close();
  await server.close();
}

console.log('\n5. Console');
await check('aucune erreur ni avertissement dans la console', () => {
  if (consoleProblems.length) throw new Error(consoleProblems.slice(0, 8).join(' | '));
});

if (deckProblems.length) {
  console.log(`  info   console de la vraie présentation (fenêtre principale, hors présentateur) : ${deckProblems.length} message(s)`);
  for (const line of [...new Set(deckProblems)].slice(0, 8)) console.log(`         ${line.slice(0, 220)}`);
}

console.log(`\n${passed} vérifications réussies, ${failed.length} en échec. Captures : ${SHOTS}`);
process.exit(failed.length ? 1 : 0);
