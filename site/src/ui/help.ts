// Aide des raccourcis (touche ?).
import { h } from '../dom';

const KEYS: Array<[string, string]> = [
  ['→  Espace  Page suivante  clic', 'Étape suivante, puis diapo suivante'],
  ['←  Page précédente', 'Retour'],
  ['Début  Fin', 'Première diapo, dernière diapo (19)'],
  ['F', 'Plein écran'],
  ['N', 'Écran noir (pause)'],
  ['G', 'Vue d\'ensemble des diapos et des annexes'],
  ['P', 'Fenêtre présentateur'],
  ['Q', 'Questions des requins (fenêtre présentateur)'],
  ['H', 'Été ou hiver (diapo 10)'],
  ['1  2', 'Diapo 1 : une main de plus pour A ou B (Maj : une de moins ; 0 : remise à zéro)'],
  ['↑  ↓', 'Diapo 14 : bouger le curseur (Maj : de 5 en 5)'],
  ['Échap', 'Diapo 7 : retour à la vue d\'ensemble de la boîte ; ferme les fenêtres'],
  ['?', 'Cette aide'],
];

export function createHelp() {
  const el = h('div.overlay.help', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Raccourcis clavier' },
    h('div.help-card', null,
      h('p.help-title', null, 'Raccourcis'),
      h('table.help-table', null, h('tbody', null, ...KEYS.map(([k, v]) =>
        h('tr', null, h('th', { scope: 'row' }, ...k.split('  ').map((x) => h('kbd', null, x))), h('td', null, v)),
      ))),
      h('p.help-foot', null, 'Échap ou ? pour fermer.'),
    ),
  );
  let open = false;
  return {
    el,
    isOpen: () => open,
    open() { el.classList.add('is-open'); open = true; },
    close() { el.classList.remove('is-open'); open = false; },
  };
}
