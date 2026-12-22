import {
  registerTransferPack,
  type RegisteredTransferPack,
} from "../transferRegistry";
import { createExpectedValueVarianceTransferGenerator } from "./expectedValueVarianceTransfer";
import { createImproperIntegralsTransferGenerator } from "./improperIntegralsTransfer";
import { createInfiniteSeriesTransferGenerator } from "./infiniteSeriesTransfer";
import { createIntegrationByPartsTransferGenerator } from "./integrationByPartsTransfer";
import { createLogicSetsProofsTransferGenerator } from "./logicSetsProofsTransfer";
import { createModularArithmeticTransferGenerator } from "./modularArithmeticTransfer";
import { createParametricPolarTransferGenerator } from "./parametricPolarTransfer";
import { createPartialFractionsTransferGenerator } from "./partialFractionsTransfer";
import { createSeparableOdesTransferGenerator } from "./separableOdesTransfer";
import { createTaylorMaclaurinTransferGenerator } from "./taylorMaclaurinTransfer";
import { createTrigIntegralsSubTransferGenerator } from "./trigIntegralsSubTransfer";

export const WAVE12_TRANSFER_ENTRIES: readonly RegisteredTransferPack[] = [
  // Track 12A — 4 Remaining Tier VIII Hubs (100% Tiers I–VIII = 63/63)
  {
    nodeId: "parametric-polar-curves",
    slug: "parametric-polar-transfer",
    title: "Parametric Curves & Polar Coordinates Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createParametricPolarTransferGenerator,
  },
  {
    nodeId: "expected-value-variance",
    slug: "expected-value-variance-transfer",
    title: "Expected Value & Variance Scaling Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createExpectedValueVarianceTransferGenerator,
  },
  {
    nodeId: "logic-sets-proofs",
    slug: "logic-sets-proofs-transfer",
    title: "Sets, Inclusion-Exclusion & Induction Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createLogicSetsProofsTransferGenerator,
  },
  {
    nodeId: "modular-arithmetic-number-theory",
    slug: "modular-arithmetic-transfer",
    title: "Divisibility, GCD/LCM & Modular Arithmetic Transfer",
    targetSeconds: 40,
    createGenerator: createModularArithmeticTransferGenerator,
  },

  // Track 12C — 7 Remaining Tier IX Hubs (100% Tiers I–IX Spine = 82/82)
  {
    nodeId: "integration-by-parts",
    slug: "integration-by-parts-transfer",
    title: "Integration by Parts & Tabular Method Transfer",
    targetSeconds: 44,
    createGenerator: createIntegrationByPartsTransferGenerator,
  },
  {
    nodeId: "partial-fractions-integration",
    slug: "partial-fractions-transfer",
    title: "Partial Fractions Decomposition Reverse-Transfer",
    targetSeconds: 44,
    createGenerator: createPartialFractionsTransferGenerator,
  },
  {
    nodeId: "trig-integrals-substitution",
    slug: "trig-integrals-sub-transfer",
    title: "Trigonometric Integrals & Trig Substitution Transfer",
    targetSeconds: 44,
    createGenerator: createTrigIntegralsSubTransferGenerator,
  },
  {
    nodeId: "improper-integrals",
    slug: "improper-integrals-transfer",
    title: "Improper Integrals & Tail Convergence Transfer",
    targetSeconds: 44,
    createGenerator: createImproperIntegralsTransferGenerator,
  },
  {
    nodeId: "infinite-series-convergence",
    slug: "infinite-series-transfer",
    title: "Geometric & Telescoping Series Reverse-Transfer",
    targetSeconds: 44,
    createGenerator: createInfiniteSeriesTransferGenerator,
  },
  {
    nodeId: "taylor-maclaurin-series",
    slug: "taylor-maclaurin-transfer",
    title: "Taylor/Maclaurin Coefficients & Radius Reverse-Transfer",
    targetSeconds: 44,
    createGenerator: createTaylorMaclaurinTransferGenerator,
  },
  {
    nodeId: "separable-first-order-odes",
    slug: "separable-odes-transfer",
    title: "Separable Differential Equations & IVP Reverse-Transfer",
    targetSeconds: 44,
    createGenerator: createSeparableOdesTransferGenerator,
  },
] as const;

/** Registers all 11 Wave 12 Reverse-Transfer Mastery hubs (Tiers 8–9, idempotent). */
export function registerWave12TransferPacks(): void {
  for (const entry of WAVE12_TRANSFER_ENTRIES) {
    registerTransferPack(entry);
  }
}
