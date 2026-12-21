import {
  registerCalculusBridge,
  type RegisteredCalculusBridge,
} from "../transferRegistry";
import { createBridgeAlgebraToProductQuotientGenerator } from "./bridgeAlgebraToProductQuotient";
import { createBridgeAreaToDefiniteIntegralsGenerator } from "./bridgeAreaToDefiniteIntegrals";
import { createBridgeLogsToImplicitLogDiffGenerator } from "./bridgeLogsToImplicitLogDiff";

export const WAVE10_BRIDGE_ENTRIES: readonly RegisteredCalculusBridge[] = [
  {
    slug: "bridge-algebra-to-product-quotient",
    title: "Polynomials & Rationals → Product & Quotient Rules",
    prereqNodeIds: ["polynomial-operations", "rational-radical-expressions"],
    calcNodeId: "product-quotient-rules",
    targetSeconds: 42,
    createGenerator: createBridgeAlgebraToProductQuotientGenerator,
  },
  {
    slug: "bridge-logs-to-implicit-log-diff",
    title: "Log Laws & Slope → Implicit & Log Differentiation",
    prereqNodeIds: ["exponentials-logarithms", "slope-intercept"],
    calcNodeId: "implicit-logarithmic-diff",
    targetSeconds: 42,
    createGenerator: createBridgeLogsToImplicitLogDiffGenerator,
  },
  {
    slug: "bridge-area-to-definite-integrals",
    title: "Geometry Area & Sums → Definite Integrals",
    prereqNodeIds: ["perimeter-area", "signed-arithmetic", "sequences-series"],
    calcNodeId: "definite-integrals",
    targetSeconds: 42,
    createGenerator: createBridgeAreaToDefiniteIntegralsGenerator,
  },
] as const;

/** Registers all 3 Wave 10B Foundations → Calculus 1 Bridge generators (idempotent). */
export function registerWave10Bridges(): void {
  for (const entry of WAVE10_BRIDGE_ENTRIES) {
    registerCalculusBridge(entry);
  }
}
