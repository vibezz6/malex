import type { ClinicCatalogItem } from "./clinicTypes";
import { getNode, getNodeStatus } from "./graph";
import type { DeltaMuState, DepthCompletionRecord, MathTier } from "./types";

/**
 * Pure metadata catalog for Malex's 12 Algebraic Flaw Clinics across Units I–IX.
 * Kept strictly free of generator imports so /today, /map, /review, and /character
 * never pull generator code into their client bundles.
 */
export const CLINIC_CATALOG: readonly ClinicCatalogItem[] = [
  {
    slug: "clinic-pemdas-left-to-right",
    title: "Addition Before Multiplication",
    subtitle: "Catch left-to-right grouping before a product and repair the exact value.",
    flawTag: "Order of Operations",
    previewMath: "$6 + 4 \\cdot 5 = 50\\;?$",
    tier: 1,
    nodeId: "order-of-ops",
    calcImpact: "Evaluating polynomial and derivative expressions requires strict term-before-sum grouping.",
    estMinutes: 3,
    xpReward: 16,
  },
  {
    slug: "clinic-fraction-sum-across",
    title: "Adding Fractions Straight Across",
    subtitle: "Spot adding denominators directly instead of scaling to a common denominator.",
    flawTag: "Common Denominator",
    previewMath: "$\\frac{1}{2} + \\frac{1}{3} = \\frac{2}{5}\\;?$",
    tier: 2,
    nodeId: "fraction-add-sub",
    calcImpact: "Combining rational terms in limits, quotient derivatives, and partial fractions depends on LCD scaling.",
    estMinutes: 3,
    xpReward: 18,
  },
  {
    slug: "clinic-negative-distribution",
    title: "Dropped Sign Distributing a Negative",
    subtitle: "Catch a missing sign flip on the second term inside parentheses.",
    flawTag: "Negative Distribution",
    previewMath: "$-(x - 4) = -x - 4\\;?$",
    tier: 4,
    nodeId: "like-terms-distributive",
    calcImpact: "Subtracting expressions in difference quotients and definite integrals fails whenever a negative sign stops at the first term.",
    estMinutes: 3,
    xpReward: 18,
  },
  {
    slug: "clinic-exponent-product-vs-power",
    title: "Multiplying Exponents on Same-Base Products",
    subtitle: "Distinguish adding exponents on products from multiplying exponents on nested powers.",
    flawTag: "Exponent Laws",
    previewMath: "$x^3 \\cdot x^4 = x^{12}\\;?$",
    tier: 4,
    nodeId: "integer-exponents",
    calcImpact: "Rewriting algebraic products as power terms before applying the Power Rule relies on exact exponent addition.",
    estMinutes: 3,
    xpReward: 18,
  },
  {
    slug: "clinic-inequality-sign-flip",
    title: "Missing Inequality Flip on Negative Division",
    subtitle: "Spot an unreversed inequality sign after dividing both sides by a negative coefficient.",
    flawTag: "Inequality Direction",
    previewMath: "$-2x > 6 \\Rightarrow x > -3\\;?$",
    tier: 5,
    nodeId: "linear-inequalities",
    calcImpact: "Sign charts for increasing/decreasing intervals and concavity flip direction when multiplying or dividing by negatives.",
    estMinutes: 4,
    xpReward: 20,
  },
  {
    slug: "clinic-freshman-dream-square",
    title: "Missing Cross Term in a Squared Sum",
    subtitle: "Spot squaring each term separately and restore the middle cross term.",
    flawTag: "Binomial Expansion",
    previewMath: "$(x + 3)^2 = x^2 + 9\\;?$",
    tier: 5,
    nodeId: "factoring-quadratics",
    calcImpact: "Expanding difference quotients $(x + h)^2$ and completing the square break immediately without the cross term.",
    estMinutes: 4,
    xpReward: 20,
  },
  {
    slug: "clinic-radical-sum-split",
    title: "Splitting a Square Root Over a Sum",
    subtitle: "Catch distributing a square root across addition and recover the true Pythagorean hypotenuse.",
    flawTag: "Radical Linearity",
    previewMath: "$\\sqrt{9 + 16} = 3 + 4\\;?$",
    tier: 6,
    nodeId: "pythagorean-theorem",
    calcImpact: "Distance formulas, arc length, and related-rates triangles break whenever $\\sqrt{a^2 + b^2}$ is split into $a + b$.",
    estMinutes: 4,
    xpReward: 20,
  },
  {
    slug: "clinic-cancel-across-sum",
    title: "Canceling a Term Across a Sum",
    subtitle: "Catch canceling a factor from only one numerator term instead of factoring the whole numerator.",
    flawTag: "Rational Simplification",
    previewMath: "$\\frac{x + 4}{x} = 4\\;?$",
    tier: 7,
    nodeId: "rational-radical-expressions",
    calcImpact: "Evaluating $0/0$ limits and simplifying quotient derivatives require factoring before canceling.",
    estMinutes: 4,
    xpReward: 22,
  },
  {
    slug: "clinic-log-of-sum",
    title: "Splitting a Logarithm Over a Sum",
    subtitle: "Distinguish the product rule for logs from an invalid split across addition.",
    flawTag: "Logarithm Laws",
    previewMath: "$\\ln(a + b) = \\ln a + \\ln b\\;?$",
    tier: 7,
    nodeId: "exponentials-logarithms",
    calcImpact: "Logarithmic differentiation only splits products and quotients into sums and differences—never sums inside a log.",
    estMinutes: 4,
    xpReward: 22,
  },
  {
    slug: "clinic-trig-angle-linearity",
    title: "Pulling a Constant Out of Sine",
    subtitle: "Catch treating $\\sin(2\\theta)$ as $2\\sin(\\theta)$ and apply the exact double-angle value.",
    flawTag: "Trig Composition",
    previewMath: "$\\sin(2\\theta) = 2\\sin\\theta\\;?$",
    tier: 8,
    nodeId: "trig-identities-equations",
    calcImpact: "Trig limits, chain rule on $\\sin(kx)$, and trig integrals require treating trig functions as nonlinear compositions.",
    estMinutes: 4,
    xpReward: 24,
  },
  {
    slug: "clinic-chain-rule-inner-factor",
    title: "Missing Inner Derivative in the Chain Rule",
    subtitle: "Spot an outer power derivative that dropped the inner derivative factor.",
    flawTag: "Chain Rule",
    previewMath: "$\\frac{d}{dx}(3x+1)^4 = 4(3x+1)^3\\;?$",
    tier: 9,
    nodeId: "derivatives-power-chain",
    calcImpact: "Every composite derivative and $u$-substitution integral depends on keeping the inner rate factor $g'(x)$ intact.",
    estMinutes: 5,
    xpReward: 26,
  },
  {
    slug: "clinic-quotient-rule-order",
    title: "Reversed Subtraction in the Quotient Rule",
    subtitle: "Catch flipped numerator order in the quotient derivative and recover the exact slope.",
    flawTag: "Quotient Rule",
    previewMath: "$\\left(\\frac{f}{g}\\right)' = \\frac{fg' - f'g}{g^2}\\;?$",
    tier: 9,
    nodeId: "product-quotient-rules",
    calcImpact: "Reversing $f'g - fg'$ flips the sign of every critical point and slope test on rational functions.",
    estMinutes: 5,
    xpReward: 26,
  },
] as const;

export function listClinicCatalog(): ClinicCatalogItem[] {
  return [...CLINIC_CATALOG];
}

export function getClinicBySlug(slug: string): ClinicCatalogItem | null {
  return CLINIC_CATALOG.find((c) => c.slug === slug) ?? null;
}

export function getClinicsForNode(nodeId: string): ClinicCatalogItem[] {
  return CLINIC_CATALOG.filter((c) => c.nodeId === nodeId);
}

export function getClinicCompletion(
  state: DeltaMuState,
  slug: string,
): DepthCompletionRecord | null {
  return state.completedClinics?.[slug] ?? null;
}

export function isClinicCompleted(state: DeltaMuState, slug: string): boolean {
  return (state.completedClinics?.[slug]?.completions ?? 0) >= 1;
}

/** A Flaw Clinic unlocks as soon as its anchored topic is unlocked (available, learning, or mastered). */
export function isClinicUnlocked(clinic: Pick<ClinicCatalogItem, "nodeId">, state: DeltaMuState): boolean {
  return getNodeStatus(clinic.nodeId, state.mastery) !== "locked";
}

export function listUnlockedClinics(state: DeltaMuState): ClinicCatalogItem[] {
  return CLINIC_CATALOG.filter((c) => isClinicUnlocked(c, state));
}

export interface ClinicRecommendation {
  slug: string;
  title: string;
  flawTag: string;
  tier: MathTier;
  nodeId: string;
  nodeTitle: string;
  href: string;
  completed: boolean;
  matchesActiveSlip: boolean;
  bestAccuracyPct: number | null;
}

export interface ClinicSummary {
  totalClinics: number;
  unlockedClinics: number;
  completedClinics: number;
  recommendedClinic: ClinicRecommendation | null;
}

/**
 * Pure metadata summary of Algebraic Flaw Clinic progress for /character and /review.
 * Strictly unlocked-only recommendation; prioritizes clinics matching open mistake slips first,
 * then highest-tier uncompleted unlocked clinics, then lowest-accuracy completed clinics.
 */
export function computeClinicSummary(state: DeltaMuState): ClinicSummary {
  const slipNodeIds = new Set(
    (state.mistakeHistory ?? [])
      .filter((slip) => slip.count > (slip.repaired ?? 0))
      .map((slip) => slip.nodeId),
  );

  let unlockedClinics = 0;
  let completedClinics = 0;
  let bestSlipUncompleted: ClinicRecommendation | null = null;
  let bestUncompleted: ClinicRecommendation | null = null;
  let bestCompleted: ClinicRecommendation | null = null;

  for (const clinic of CLINIC_CATALOG) {
    const unlocked = isClinicUnlocked(clinic, state);
    const completion = getClinicCompletion(state, clinic.slug);
    const completed = (completion?.completions ?? 0) >= 1;

    if (unlocked) unlockedClinics += 1;
    if (completed) completedClinics += 1;
    if (!unlocked) continue;

    const matchesActiveSlip = slipNodeIds.has(clinic.nodeId);
    const rec: ClinicRecommendation = {
      slug: clinic.slug,
      title: clinic.title,
      flawTag: clinic.flawTag,
      tier: clinic.tier,
      nodeId: clinic.nodeId,
      nodeTitle: getNode(clinic.nodeId)?.shortTitle ?? clinic.nodeId,
      href: `/session/clinic/${encodeURIComponent(clinic.slug)}`,
      completed,
      matchesActiveSlip,
      bestAccuracyPct: completion ? completion.bestAccuracyPct : null,
    };

    if (!completed && matchesActiveSlip) {
      if (!bestSlipUncompleted || rec.tier > bestSlipUncompleted.tier) {
        bestSlipUncompleted = rec;
      }
    } else if (!completed) {
      if (
        !bestUncompleted ||
        rec.tier > bestUncompleted.tier ||
        (rec.tier === bestUncompleted.tier && rec.slug < bestUncompleted.slug)
      ) {
        bestUncompleted = rec;
      }
    } else if (
      !bestCompleted ||
      (rec.bestAccuracyPct ?? 100) < (bestCompleted.bestAccuracyPct ?? 100) ||
      ((rec.bestAccuracyPct ?? 100) === (bestCompleted.bestAccuracyPct ?? 100) &&
        rec.tier > bestCompleted.tier)
    ) {
      bestCompleted = rec;
    }
  }

  return {
    totalClinics: CLINIC_CATALOG.length,
    unlockedClinics,
    completedClinics,
    recommendedClinic: bestSlipUncompleted ?? bestUncompleted ?? bestCompleted,
  };
}
