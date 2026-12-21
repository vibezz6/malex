import {
  registerTransferPack,
  type RegisteredTransferPack,
} from "../transferRegistry";
import { createCompositionInversesTransferGenerator } from "./compositionInversesTransfer";
import { createExpLogTransferGenerator } from "./expLogTransfer";
import { createFactoringQuadraticsTransferGenerator } from "./factoringQuadraticsTransfer";
import { createFractionAddSubTransferGenerator } from "./fractionAddSubTransfer";
import { createIntegerExponentsTransferGenerator } from "./integerExponentsTransfer";
import { createLikeTermsDistributiveTransferGenerator } from "./likeTermsDistributiveTransfer";
import { createLinearSystemsTransferGenerator } from "./linearSystemsTransfer";
import { createOrderOfOpsTransferGenerator } from "./orderOfOpsTransfer";
import { createPercentChangeTransferGenerator } from "./percentChangeTransfer";
import { createQuadraticFormulaTransferGenerator } from "./quadraticFormulaTransfer";
import { createRightTriangleTrigTransferGenerator } from "./rightTriangleTrigTransfer";
import { createSignedArithmeticTransferGenerator } from "./signedArithmeticTransfer";
import { createSlopeInterceptTransferGenerator } from "./slopeInterceptTransfer";
import { createUnitCircleTransferGenerator } from "./unitCircleTransfer";

export const WAVE8_TRANSFER_ENTRIES: readonly RegisteredTransferPack[] = [
  {
    nodeId: "order-of-ops",
    slug: "order-of-ops-transfer",
    title: "Order of Operations Reverse-Transfer",
    targetSeconds: 30,
    createGenerator: createOrderOfOpsTransferGenerator,
  },
  {
    nodeId: "fraction-add-sub",
    slug: "fraction-add-sub-transfer",
    title: "Fraction Addition & Subtraction Reverse-Transfer",
    targetSeconds: 34,
    createGenerator: createFractionAddSubTransferGenerator,
  },
  {
    nodeId: "signed-arithmetic",
    slug: "signed-arithmetic-transfer",
    title: "Signed Arithmetic Reverse-Transfer",
    targetSeconds: 30,
    createGenerator: createSignedArithmeticTransferGenerator,
  },
  {
    nodeId: "percent-change",
    slug: "percent-change-transfer",
    title: "Percent Change Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createPercentChangeTransferGenerator,
  },
  {
    nodeId: "integer-exponents",
    slug: "integer-exponents-transfer",
    title: "Exponent Rules Reverse-Transfer",
    targetSeconds: 34,
    createGenerator: createIntegerExponentsTransferGenerator,
  },
  {
    nodeId: "like-terms-distributive",
    slug: "like-terms-distributive-transfer",
    title: "Like Terms & Distributive Reverse-Transfer",
    targetSeconds: 32,
    createGenerator: createLikeTermsDistributiveTransferGenerator,
  },
  {
    nodeId: "slope-intercept",
    slug: "slope-intercept-transfer",
    title: "Slope-Intercept Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createSlopeInterceptTransferGenerator,
  },
  {
    nodeId: "linear-systems",
    slug: "linear-systems-transfer",
    title: "Linear Systems Structural Transfer",
    targetSeconds: 38,
    createGenerator: createLinearSystemsTransferGenerator,
  },
  {
    nodeId: "factoring-quadratics",
    slug: "factoring-quadratics-transfer",
    title: "Factoring Quadratics Reverse-Transfer",
    targetSeconds: 38,
    createGenerator: createFactoringQuadraticsTransferGenerator,
  },
  {
    nodeId: "right-triangle-trig",
    slug: "right-triangle-trig-transfer",
    title: "Right-Triangle Trig Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createRightTriangleTrigTransferGenerator,
  },
  {
    nodeId: "quadratic-formula",
    slug: "quadratic-formula-transfer",
    title: "Discriminant & Quadratic Formula Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createQuadraticFormulaTransferGenerator,
  },
  {
    nodeId: "exponentials-logarithms",
    slug: "exp-log-transfer",
    title: "Exponentials & Logarithms Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createExpLogTransferGenerator,
  },
  {
    nodeId: "unit-circle-radians",
    slug: "unit-circle-transfer",
    title: "Unit Circle & Radians Reverse-Transfer",
    targetSeconds: 38,
    createGenerator: createUnitCircleTransferGenerator,
  },
  {
    nodeId: "function-composition-inverses",
    slug: "composition-inverses-transfer",
    title: "Composition & Inverses Reverse-Transfer",
    targetSeconds: 38,
    createGenerator: createCompositionInversesTransferGenerator,
  },
] as const;

/** Registers all 14 Wave 8A Reverse-Transfer & Conceptual Mastery hubs (idempotent). */
export function registerWave8TransferPacks(): void {
  for (const entry of WAVE8_TRANSFER_ENTRIES) {
    registerTransferPack(entry);
  }
}
