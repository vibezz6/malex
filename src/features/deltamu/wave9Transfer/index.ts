import {
  registerTransferPack,
  type RegisteredTransferPack,
} from "../transferRegistry";
import { createDefiniteIntegralsTransferGenerator } from "./definiteIntegralsTransfer";
import { createDerivativeApplicationsTransferGenerator } from "./derivativeApplicationsTransfer";
import { createDerivativesPowerChainTransferGenerator } from "./derivativesPowerChainTransfer";
import { createDomainRangeAsymptotesTransferGenerator } from "./domainRangeAsymptotesTransfer";
import { createExponentsRootsTransferGenerator } from "./exponentsRootsTransfer";
import { createFactorsMultiplesTransferGenerator } from "./factorsMultiplesTransfer";
import { createFractionMulDivTransferGenerator } from "./fractionMulDivTransfer";
import { createLimitsContinuityTransferGenerator } from "./limitsContinuityTransfer";
import { createLinearInequalitiesTransferGenerator } from "./linearInequalitiesTransfer";
import { createPerimeterAreaTransferGenerator } from "./perimeterAreaTransfer";
import { createPolynomialOpsTransferGenerator } from "./polynomialOpsTransfer";
import { createProductQuotientTransferGenerator } from "./productQuotientTransfer";
import { createProportionsTransferGenerator } from "./proportionsTransfer";
import { createPythagoreanTheoremTransferGenerator } from "./pythagoreanTheoremTransfer";
import { createRationalRadicalTransferGenerator } from "./rationalRadicalTransfer";
import { createSequencesSeriesTransferGenerator } from "./sequencesSeriesTransfer";
import { createSimilarTrianglesTransferGenerator } from "./similarTrianglesTransfer";
import { createTrigIdentitiesTransferGenerator } from "./trigIdentitiesTransfer";
import { createTwoStepEquationsTransferGenerator } from "./twoStepEquationsTransfer";
import { createUSubIntegralsTransferGenerator } from "./uSubIntegralsTransfer";

export const WAVE9_TRANSFER_ENTRIES: readonly RegisteredTransferPack[] = [
  {
    nodeId: "factors-multiples",
    slug: "factors-multiples-transfer",
    title: "Factors, Multiples, GCF & LCM Reverse-Transfer",
    targetSeconds: 32,
    createGenerator: createFactorsMultiplesTransferGenerator,
  },
  {
    nodeId: "fraction-mul-div",
    slug: "fraction-mul-div-transfer",
    title: "Fraction Multiplication & Division Reverse-Transfer",
    targetSeconds: 34,
    createGenerator: createFractionMulDivTransferGenerator,
  },
  {
    nodeId: "proportions",
    slug: "proportions-transfer",
    title: "Proportions & Scaling Invariance Reverse-Transfer",
    targetSeconds: 34,
    createGenerator: createProportionsTransferGenerator,
  },
  {
    nodeId: "exponents-roots",
    slug: "exponents-roots-transfer",
    title: "Exponents & Roots Reverse-Transfer",
    targetSeconds: 34,
    createGenerator: createExponentsRootsTransferGenerator,
  },
  {
    nodeId: "two-step-equations",
    slug: "two-step-equations-transfer",
    title: "Two-Step Equations Reverse-Transfer",
    targetSeconds: 34,
    createGenerator: createTwoStepEquationsTransferGenerator,
  },
  {
    nodeId: "linear-inequalities",
    slug: "linear-inequalities-transfer",
    title: "Linear Inequalities & Sign-Flip Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createLinearInequalitiesTransferGenerator,
  },
  {
    nodeId: "perimeter-area",
    slug: "perimeter-area-transfer",
    title: "Perimeter & Area Structural Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createPerimeterAreaTransferGenerator,
  },
  {
    nodeId: "pythagorean-theorem",
    slug: "pythagorean-theorem-transfer",
    title: "Pythagorean Theorem Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createPythagoreanTheoremTransferGenerator,
  },
  {
    nodeId: "similar-triangles",
    slug: "similar-triangles-transfer",
    title: "Similar Triangles & Ratio Transfer",
    targetSeconds: 36,
    createGenerator: createSimilarTrianglesTransferGenerator,
  },
  {
    nodeId: "polynomial-operations",
    slug: "polynomial-ops-transfer",
    title: "Polynomial Operations & Remainder Reverse-Transfer",
    targetSeconds: 38,
    createGenerator: createPolynomialOpsTransferGenerator,
  },
  {
    nodeId: "rational-radical-expressions",
    slug: "rational-radical-transfer",
    title: "Rational & Radical Expressions Reverse-Transfer",
    targetSeconds: 38,
    createGenerator: createRationalRadicalTransferGenerator,
  },
  {
    nodeId: "sequences-series",
    slug: "sequences-series-transfer",
    title: "Sequences & Series Reverse-Transfer",
    targetSeconds: 38,
    createGenerator: createSequencesSeriesTransferGenerator,
  },
  {
    nodeId: "trig-identities-equations",
    slug: "trig-identities-transfer",
    title: "Trig Identities & Quadrant Sign Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createTrigIdentitiesTransferGenerator,
  },
  {
    nodeId: "domain-range-asymptotes",
    slug: "domain-range-asymptotes-transfer",
    title: "Domain, Range & Asymptotes Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createDomainRangeAsymptotesTransferGenerator,
  },
  {
    nodeId: "limits-continuity",
    slug: "limits-continuity-transfer",
    title: "Limits & Continuity Reverse-Transfer",
    targetSeconds: 42,
    createGenerator: createLimitsContinuityTransferGenerator,
  },
  {
    nodeId: "derivatives-power-chain",
    slug: "derivatives-power-chain-transfer",
    title: "Power & Chain Rule Reverse-Transfer",
    targetSeconds: 42,
    createGenerator: createDerivativesPowerChainTransferGenerator,
  },
  {
    nodeId: "product-quotient-rules",
    slug: "product-quotient-transfer",
    title: "Product & Quotient Rules Conceptual Transfer",
    targetSeconds: 42,
    createGenerator: createProductQuotientTransferGenerator,
  },
  {
    nodeId: "derivative-applications",
    slug: "derivative-applications-transfer",
    title: "Derivative Applications & Extrema Conceptual Transfer",
    targetSeconds: 44,
    createGenerator: createDerivativeApplicationsTransferGenerator,
  },
  {
    nodeId: "definite-integrals",
    slug: "definite-integrals-transfer",
    title: "Definite Integrals & FTC Conceptual Transfer",
    targetSeconds: 44,
    createGenerator: createDefiniteIntegralsTransferGenerator,
  },
  {
    nodeId: "u-substitution-integrals",
    slug: "u-sub-integrals-transfer",
    title: "u-Substitution & Change-of-Limits Transfer",
    targetSeconds: 44,
    createGenerator: createUSubIntegralsTransferGenerator,
  },
] as const;

/** Registers all 20 Wave 9 Reverse-Transfer Mastery hubs (Tiers 1–9, idempotent). */
export function registerWave9TransferPacks(): void {
  for (const entry of WAVE9_TRANSFER_ENTRIES) {
    registerTransferPack(entry);
  }
}
