// Raccourcis clavier de la fenêtre présentateur.
// Les chiffres du sondage se lisent sur event.code : sur un clavier AZERTY, la touche « 1 » donne « & ».
// Les lettres se lisent sur event.key : c'est la lettre gravée sur la touche.
export type KeyIntent =
  | 'next'
  | 'prev'
  | 'first'
  | 'last'
  | 'questions'
  | 'black'
  | 'season'
  | 'escape'
  | 'poll-a-add'
  | 'poll-a-remove'
  | 'poll-b-add'
  | 'poll-b-remove'
  | 'poll-reset';

const TEXT_TYPES = new Set(['text', 'search', 'number', 'email', 'tel', 'url', 'password']);

/** Champ de saisie : les raccourcis s'y taisent, sauf Échap. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  return target instanceof HTMLInputElement && TEXT_TYPES.has(target.type);
}

export function keyIntent(e: KeyboardEvent): KeyIntent | null {
  if (e.key === 'Escape') return 'escape';
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return null;
  const target = e.target;
  if (isTypingTarget(target)) return null;
  // Curseur du calculateur pris au clavier : ses flèches, Début et Fin lui restent.
  const onRange = target instanceof HTMLInputElement && target.type === 'range';
  // Bouton atteint avec Tab : Espace l'active, comme partout.
  const onButton = target instanceof HTMLButtonElement;

  switch (e.code) {
    case 'Digit1':
    case 'Numpad1':
      return e.shiftKey ? 'poll-a-remove' : 'poll-a-add';
    case 'Digit2':
    case 'Numpad2':
      return e.shiftKey ? 'poll-b-remove' : 'poll-b-add';
    case 'Digit0':
    case 'Numpad0':
      return 'poll-reset';
  }

  switch (e.key) {
    case 'ArrowRight':
      return onRange ? null : 'next';
    case 'ArrowLeft':
      return onRange ? null : 'prev';
    case 'PageDown':
      return 'next';
    case 'PageUp':
      return 'prev';
    case ' ':
    case 'Spacebar':
      if (onButton) return null;
      return e.shiftKey ? 'prev' : 'next';
    case 'Home':
      return onRange ? null : 'first';
    case 'End':
      return onRange ? null : 'last';
  }

  switch (e.key.toLowerCase()) {
    case 'q':
      return 'questions';
    case 'n':
      return 'black';
    case 'h':
      return 'season';
  }
  return null;
}
