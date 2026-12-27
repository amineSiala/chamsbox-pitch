// Les chiffres de ChamsBox : repris des sections 3, 6 et 11 de CONTEXTE_CHAMSBOX.md. Aucun chiffre inventé.

/** Investissement pour une boîte (9 497 DT, arrondi à 9 500 DT). Ordre du contexte (du plus cher au moins cher). */
export const COST_ITEMS: Array<{ label: string; dt: number; origin: string }> = [
  { label: 'Distributeur réfrigéré 12 V', dt: 2200, origin: 'Estimation' },
  { label: 'Structure acier, toit, ancrage', dt: 1800, origin: 'Estimation' },
  { label: 'Batterie LiFePO4 12,8 V 200 Ah', dt: 1284, origin: 'Prix relevé (Ubuy Tunisie, hors livraison et douane)' },
  { label: 'Imprévus (10 %)', dt: 863, origin: 'Calcul' },
  { label: 'Contrôleur, écran tactile, capteurs, GPS', dt: 750, origin: 'Estimation' },
  { label: '2 panneaux solaires 450 Wc', dt: 700, origin: 'Estimation' },
  { label: '8 casiers de recharge + câbles', dt: 600, origin: 'Estimation' },
  { label: 'Régulateur, onduleur, câblage', dt: 600, origin: 'Estimation' },
  { label: 'Installation et transport', dt: 400, origin: 'Estimation' },
  { label: 'Routeur 4G + antenne extérieure', dt: 300, origin: 'Routeur à 189 DT (Spacenet) + antenne estimée' },
];

export const BOX_COST_EXACT = 9497;
export const BOX_COST_ROUNDED = 9500;
export const FIXED_COSTS_MONTH = 205;
/** Marge moyenne par vente, en millièmes de dinar (0,93 DT) : calcul en entiers pour éviter les erreurs d'arrondi. */
export const MARGIN_MILLI = 930;

export interface CalcResult {
  sales: number;
  /** Résultat mensuel exact (DT), avant arrondi. */
  monthly: number;
  /** Résultat mensuel arrondi à l'unité, pour l'affichage. */
  monthlyRounded: number;
  /** Mois de remboursement arrondis, ou null si pas encore rentable. */
  months: number | null;
  /** Texte de la durée : « 19 mois », « Pas encore rentable », « Plus de 10 ans ». */
  paybackText: string;
  profitable: boolean;
}

/**
 * résultat_mensuel = ventes_par_jour × 30 × 0,93 − 205 (DT)
 * remboursement_mois = 9 497 ÷ résultat_mensuel (si résultat_mensuel > 0)
 */
export function computeCalc(sales: number): CalcResult {
  const s = Math.max(0, Math.round(sales));
  const monthly = (s * 30 * MARGIN_MILLI) / 1000 - FIXED_COSTS_MONTH;
  const monthlyRounded = Math.round(monthly);
  if (monthly <= 0) {
    return { sales: s, monthly, monthlyRounded, months: null, paybackText: 'Pas encore rentable', profitable: false };
  }
  const exact = BOX_COST_EXACT / monthly;
  if (exact > 120) {
    return { sales: s, monthly, monthlyRounded, months: Math.round(exact), paybackText: 'Plus de 10 ans', profitable: true };
  }
  const months = Math.round(exact);
  return { sales: s, monthly, monthlyRounded, months, paybackText: `${months} mois`, profitable: true };
}

/** Repères du curseur (section 6). */
export const CALC_MARKS: Array<{ sales: number; label: string }> = [
  { sales: 8, label: 'équilibre' },
  { sales: 15, label: 'prudent' },
  { sales: 22, label: 'remboursée en 24 mois' },
  { sales: 25, label: 'réaliste' },
];
export const CALC_MIN = 0;
export const CALC_MAX = 60;
export const CALC_START = 25;

/** Énergie (section 3). */
export const ENERGY = {
  ete: { production: '4,7', consommation: '1,4', autonomie: '1,7' },
  hiver: { production: '2', consommation: '0,7', autonomie: '3,3' },
} as const;

// ── Mise en forme française ──────────────────────────────────
const NNBSP = ' '; // espace fine insécable (milliers)
const NBSP = ' '; // espace insécable (avant les unités)

/** 20000 → « 20 000 » (espace fine insécable). Les négatifs utilisent le vrai signe moins. */
export function fmtInt(n: number): string {
  const sign = n < 0 ? '−' : '';
  const abs = Math.abs(Math.round(n));
  return sign + String(abs).replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP);
}

/** « 493 DT » avec espace insécable. */
export function fmtDT(n: number): string {
  return `${fmtInt(n)}${NBSP}DT`;
}

/** Remplace dans un texte les espaces ordinaires avant les unités et dans les nombres par des espaces insécables. */
export function nbsp(text: string): string {
  return text
    .replace(/(\d) (\d{3})(?!\d)/g, `$1${NNBSP}$2`)
    .replace(/(\d) (\d{3})(?!\d)/g, `$1${NNBSP}$2`)
    .replace(/(\d) (DT|%|kWh|Wc|Wh|V|Ah|Mo|Go|mois|ans|jours?|h|min|s|°C|ventes?|boîtes?|heures?|ports?|casiers?|panneaux|recharges?|personnes?|campeurs|gérants|millions?)(?![A-Za-zÀ-ÿ0-9])/g, `$1${NBSP}$2`)
    .replace(/ ([:;?!»])/g, `${NBSP}$1`)
    .replace(/« /g, `«${NBSP}`)
    .replace(/après-midi/g, 'après‑midi');
}
