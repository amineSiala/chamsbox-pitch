// Recherche insensible aux accents et à la casse, avec mise en évidence dans le texte d'origine.
// fold() garde, pour chaque caractère du texte replié, sa position dans le texte d'origine.

export interface Folded {
  readonly text: string;
  /** map[i] = position, dans le texte d'origine, du caractère i du texte replié. */
  readonly map: readonly number[];
}

export type Hit = readonly [start: number, end: number];

const SPECIAL: Record<string, string> = {
  'œ': 'oe',
  'æ': 'ae',
  '’': "'",
  '‘': "'",
  'ʼ': "'",
  '«': '"',
  '»': '"',
};
const MARKS = /[̀-ͯ]/g;
const SPACE = /\s/;

/** « Hôtel » → « hotel » ; « Œuvre » → « oeuvre » ; espaces insécables → espace. */
export function fold(source: string): Folded {
  let text = '';
  const map: number[] = [];
  for (let i = 0; i < source.length; i += 1) {
    const lower = source[i].toLowerCase();
    let folded = SPECIAL[lower] ?? lower.normalize('NFD').replace(MARKS, '');
    if (SPACE.test(folded)) folded = ' ';
    for (let k = 0; k < folded.length; k += 1) {
      text += folded[k];
      map.push(i);
    }
  }
  return { text, map };
}

/** Mots de la recherche, repliés et sans doublon. */
export function queryTerms(query: string): string[] {
  return [...new Set(fold(query).text.split(' ').filter((t) => t.length > 0))];
}

/** Toutes les occurrences des mots, fusionnées, en positions du texte d'origine. */
export function findRanges(f: Folded, terms: readonly string[]): Hit[] {
  const found: Array<[number, number]> = [];
  for (const term of terms) {
    let from = 0;
    for (;;) {
      const at = f.text.indexOf(term, from);
      if (at < 0) break;
      found.push([f.map[at], f.map[at + term.length - 1] + 1]);
      from = at + term.length;
    }
  }
  found.sort((x, y) => x[0] - y[0] || y[1] - x[1]);
  const merged: Array<[number, number]> = [];
  for (const [start, end] of found) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

/** Réécrit le texte de l'élément, chaque occurrence dans un <mark>. */
export function paint(el: HTMLElement, source: string, ranges: readonly Hit[]): void {
  if (ranges.length === 0) {
    if (el.childElementCount > 0 || el.textContent !== source) el.textContent = source;
    return;
  }
  const parts: Node[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    if (start > at) parts.push(document.createTextNode(source.slice(at, start)));
    const mark = document.createElement('mark');
    mark.className = 'pr-hl';
    mark.textContent = source.slice(start, end);
    parts.push(mark);
    at = end;
  }
  if (at < source.length) parts.push(document.createTextNode(source.slice(at)));
  el.replaceChildren(...parts);
}
