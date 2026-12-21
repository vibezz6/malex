import {
  registerTransferPack,
  type RegisteredTransferPack,
} from "../transferRegistry";
import { createAlgebraExpressionsTransferGenerator } from "./algebraExpressionsTransfer";
import { createAnglesTrianglesTransferGenerator } from "./anglesTrianglesTransfer";
import { createCirclesTransferGenerator } from "./circlesTransfer";
import { createComplexNumbersTransferGenerator } from "./complexNumbersTransfer";
import { createDecimalPlaceOpsTransferGenerator } from "./decimalPlaceOpsTransfer";
import { createDistanceMidpointTransferGenerator } from "./distanceMidpointTransfer";
import { createFractionMeaningTransferGenerator } from "./fractionMeaningTransfer";
import { createImplicitLogDiffTransferGenerator } from "./implicitLogDiffTransfer";
import { createIntegersNegativesTransferGenerator } from "./integersNegativesTransfer";
import { createLhopitalTransferGenerator } from "./lhopitalTransfer";
import { createMultiDigitOpsTransferGenerator } from "./multiDigitOpsTransfer";
import { createMultiStepEquationsTransferGenerator } from "./multiStepEquationsTransfer";
import { createOneStepEquationsTransferGenerator } from "./oneStepEquationsTransfer";
import { createPercentBasicsTransferGenerator } from "./percentBasicsTransfer";
import { createPlaceValueTransferGenerator } from "./placeValueTransfer";
import { createRatiosRatesTransferGenerator } from "./ratiosRatesTransfer";
import { createRelatedRatesOptTransferGenerator } from "./relatedRatesOptTransfer";

export const WAVE10_TRANSFER_ENTRIES: readonly RegisteredTransferPack[] = [
  {
    nodeId: "place-value",
    slug: "place-value-transfer",
    title: "Place Value & Expanded Form Reverse-Transfer",
    targetSeconds: 30,
    createGenerator: createPlaceValueTransferGenerator,
  },
  {
    nodeId: "multi-digit-ops",
    slug: "multi-digit-ops-transfer",
    title: "Multi-Digit Arithmetic Reverse-Transfer",
    targetSeconds: 32,
    createGenerator: createMultiDigitOpsTransferGenerator,
  },
  {
    nodeId: "integers-negatives",
    slug: "integers-negatives-transfer",
    title: "Integers & Number-Line Distance Reverse-Transfer",
    targetSeconds: 32,
    createGenerator: createIntegersNegativesTransferGenerator,
  },
  {
    nodeId: "fraction-meaning",
    slug: "fraction-meaning-transfer",
    title: "Fraction Equivalence & Part-Whole Reverse-Transfer",
    targetSeconds: 34,
    createGenerator: createFractionMeaningTransferGenerator,
  },
  {
    nodeId: "decimal-place-ops",
    slug: "decimal-place-ops-transfer",
    title: "Decimal Place Value & Scaling Reverse-Transfer",
    targetSeconds: 34,
    createGenerator: createDecimalPlaceOpsTransferGenerator,
  },
  {
    nodeId: "ratios-rates",
    slug: "ratios-rates-transfer",
    title: "Ratios, Part-to-Whole & Average Speed Transfer",
    targetSeconds: 34,
    createGenerator: createRatiosRatesTransferGenerator,
  },
  {
    nodeId: "percent-basics",
    slug: "percent-basics-transfer",
    title: "Percent-of-Whole Reverse-Transfer",
    targetSeconds: 34,
    createGenerator: createPercentBasicsTransferGenerator,
  },
  {
    nodeId: "algebra-expressions",
    slug: "algebra-expressions-transfer",
    title: "Algebraic Expressions & Structural Substitution Transfer",
    targetSeconds: 34,
    createGenerator: createAlgebraExpressionsTransferGenerator,
  },
  {
    nodeId: "one-step-equations",
    slug: "one-step-equations-transfer",
    title: "One-Step Equations & Inverse Structure Transfer",
    targetSeconds: 34,
    createGenerator: createOneStepEquationsTransferGenerator,
  },
  {
    nodeId: "multi-step-equations",
    slug: "multi-step-equations-transfer",
    title: "Multi-Step Equations & Structural Balance Transfer",
    targetSeconds: 36,
    createGenerator: createMultiStepEquationsTransferGenerator,
  },
  {
    nodeId: "circles",
    slug: "circles-transfer",
    title: "Circles, Circumference & Area Scaling Transfer",
    targetSeconds: 36,
    createGenerator: createCirclesTransferGenerator,
  },
  {
    nodeId: "angles-triangles",
    slug: "angles-triangles-transfer",
    title: "Angles & Triangles Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createAnglesTrianglesTransferGenerator,
  },
  {
    nodeId: "distance-midpoint",
    slug: "distance-midpoint-transfer",
    title: "Distance & Midpoint Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createDistanceMidpointTransferGenerator,
  },
  {
    nodeId: "complex-numbers",
    slug: "complex-numbers-transfer",
    title: "Complex Numbers, Conjugates & Modulus Transfer",
    targetSeconds: 38,
    createGenerator: createComplexNumbersTransferGenerator,
  },
  {
    nodeId: "implicit-logarithmic-diff",
    slug: "implicit-log-diff-transfer",
    title: "Implicit & Logarithmic Differentiation Reverse-Transfer",
    targetSeconds: 44,
    createGenerator: createImplicitLogDiffTransferGenerator,
  },
  {
    nodeId: "lhopital-indeterminate-limits",
    slug: "lhopital-transfer",
    title: "L'Hôpital's Rule & Indeterminate Forms Transfer",
    targetSeconds: 44,
    createGenerator: createLhopitalTransferGenerator,
  },
  {
    nodeId: "related-rates-optimization",
    slug: "related-rates-opt-transfer",
    title: "Related Rates & Optimization Reverse-Transfer",
    targetSeconds: 44,
    createGenerator: createRelatedRatesOptTransferGenerator,
  },
] as const;

/** Registers all 17 Wave 10 Reverse-Transfer Mastery hubs (Tiers 1–9, idempotent). */
export function registerWave10TransferPacks(): void {
  for (const entry of WAVE10_TRANSFER_ENTRIES) {
    registerTransferPack(entry);
  }
}
