// Panneau « Questions des requins » : les réponses préparées, groupées par thème,
// avec une recherche insensible aux accents et à la casse (question, réponse et numéro).
import { nbsp } from '../content/numbers';
import { QAS, QA_GROUPS } from '../content/qa';
import { withNames } from '../content/team';
import { h, setText } from './dom';
import { findRanges, fold, paint, queryTerms, type Folded } from './search';

export interface QuestionsPanel {
  readonly el: HTMLElement;
  readonly isOpen: boolean;
  open(): void;
  close(): void;
  toggle(): void;
}

interface Entry {
  id: string;
  question: string;
  answer: string;
  folded: { id: Folded; question: Folded; answer: Folded };
  el: HTMLElement;
  idEl: HTMLElement;
  questionEl: HTMLElement;
  answerEl: HTMLElement;
}

interface Group {
  key: string;
  section: HTMLElement;
  navButton: HTMLButtonElement;
  navCount: HTMLElement;
  entries: Entry[];
}

const plural = (n: number): string => `${n} réponse${n > 1 ? 's' : ''}`;

export function createQuestions(onChange: (open: boolean) => void): QuestionsPanel {
  const search = h('input', {
    type: 'search', name: 'qa-search', class: 'pr-qa-search', autocomplete: 'off', spellcheck: 'false',
    placeholder: 'Chercher un mot : hôtel, vol, WiFi, prix…',
    'aria-label': 'Chercher dans les questions et les réponses',
  });
  const count = h('p', { class: 'pr-qa-count', 'aria-live': 'polite' });
  const closeBtn = h('button', { type: 'button', class: 'pr-btn', 'data-pr-action': 'close-questions' },
    'Fermer', h('kbd', {}, 'Échap'));
  const list = h('div', { class: 'pr-qa-list' });
  const nav = h('nav', { class: 'pr-qa-nav', 'aria-label': 'Thèmes' });
  const empty = h('p', { class: 'pr-qa-empty' });
  empty.hidden = true;

  // Ordre des thèmes : celui de QA_GROUPS (1 à 9, puis B et R), puis tout groupe imprévu.
  const keys = Object.keys(QA_GROUPS);
  for (const qa of QAS) if (!keys.includes(qa.group)) keys.push(qa.group);

  const groups: Group[] = keys.map((key) => {
    const title = QA_GROUPS[key] ?? key;
    const entries: Entry[] = QAS.filter((qa) => qa.group === key).map((qa) => {
      const question = nbsp(withNames(qa.question));
      const answer = nbsp(withNames(qa.answer));
      const idEl = h('span', { class: 'pr-qa-id' }, qa.id);
      const questionEl = h('h4', { class: 'pr-qa-q' }, question);
      const answerEl = h('p', { class: 'pr-qa-a' }, answer);
      const el = h('article', { class: 'pr-qa-item', 'data-pr-qa': qa.id }, idEl, questionEl, answerEl);
      return {
        id: qa.id, question, answer, el, idEl, questionEl, answerEl,
        folded: { id: fold(qa.id), question: fold(question), answer: fold(answer) },
      };
    });
    const section = h('section', { class: 'pr-qa-group', 'data-pr-group': key },
      h('h3', { class: 'pr-qa-group-title' }, title), ...entries.map((e) => e.el));
    const navCount = h('span', { class: 'pr-qa-nav-count' }, String(entries.length));
    const navButton = h('button', { type: 'button', class: 'pr-qa-nav-btn' }, h('span', {}, title), navCount);
    navButton.addEventListener('click', () => list.scrollTo({ top: section.offsetTop, behavior: 'auto' }));
    return { key, section, navButton, navCount, entries };
  }).filter((g) => g.entries.length > 0);

  list.append(...groups.map((g) => g.section), empty);
  nav.append(...groups.map((g) => g.navButton));

  const total = groups.reduce((n, g) => n + g.entries.length, 0);

  function applySearch(): void {
    const raw = search.value.trim();
    const terms = queryTerms(raw);
    let shown = 0;
    for (const g of groups) {
      let inGroup = 0;
      for (const e of g.entries) {
        const f = e.folded;
        const match = terms.every((t) => f.id.text.includes(t) || f.question.text.includes(t) || f.answer.text.includes(t));
        e.el.hidden = !match;
        if (!match) continue;
        inGroup += 1;
        paint(e.idEl, e.id, findRanges(f.id, terms));
        paint(e.questionEl, e.question, findRanges(f.question, terms));
        paint(e.answerEl, e.answer, findRanges(f.answer, terms));
      }
      g.section.hidden = inGroup === 0;
      g.navButton.hidden = inGroup === 0;
      setText(g.navCount, String(inGroup));
      shown += inGroup;
    }
    const quoted = `« ${raw} »`;
    if (terms.length === 0) setText(count, plural(total));
    else setText(count, shown === 0 ? `Aucune réponse pour ${quoted}` : `${plural(shown)} pour ${quoted}`);
    empty.hidden = shown > 0;
    setText(empty, shown === 0 ? `Aucune réponse ne contient ${quoted}. Essayez un autre mot.` : '');
    list.scrollTop = 0;
  }
  search.addEventListener('input', applySearch);
  applySearch();

  const el = h('section', {
    class: 'pr-qa', id: 'pr-questions', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'pr-qa-title',
  },
  h('div', { class: 'pr-qa-head' },
    h('h2', { class: 'pr-qa-title', id: 'pr-qa-title' }, 'Questions des requins'),
    search, count, closeBtn),
  h('div', { class: 'pr-qa-body' }, nav, list));
  el.hidden = true;

  const panel: QuestionsPanel = {
    el,
    get isOpen() {
      return !el.hidden;
    },
    open() {
      if (!el.hidden) return;
      el.hidden = false;
      onChange(true);
      search.focus({ preventScroll: true });
      search.select();
    },
    close() {
      if (el.hidden) return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && el.contains(active)) active.blur();
      el.hidden = true;
      onChange(false);
    },
    toggle() {
      if (el.hidden) panel.open();
      else panel.close();
    },
  };
  return panel;
}
