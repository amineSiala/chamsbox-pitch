// ─────────────────────────────────────────────────────────────
//  LES PRÉNOMS DE L'ÉQUIPE : c'est le SEUL endroit à modifier.
//  Remplacez les trois valeurs `name`, puis lancez `npm run build`.
// ─────────────────────────────────────────────────────────────
export const TEAM = {
  m1: { name: '[Membre 1]', role: 'énergie et électronique' },
  m2: { name: '[Membre 2]', role: 'logiciel et réseau' },
  m3: { name: '[Membre 3]', role: 'partenariats et gestion' },
} as const;

export type MemberId = keyof typeof TEAM;

/** « [Membre 1], [Membre 2] et [Membre 3] » */
export function teamNames(): string {
  return `${TEAM.m1.name}, ${TEAM.m2.name} et ${TEAM.m3.name}`;
}

/** Remplace les jetons {m1}, {m2}, {m3} et {equipe} dans un texte. */
export function withNames(text: string): string {
  return text
    .replaceAll('{m1}', TEAM.m1.name)
    .replaceAll('{m2}', TEAM.m2.name)
    .replaceAll('{m3}', TEAM.m3.name)
    .replaceAll('{equipe}', teamNames());
}
