import {
  registerCalculusBridge,
  type RegisteredCalculusBridge,
} from "../transferRegistry";
import { createBridgeCompositionToChainUsubGenerator } from "./bridgeCompositionToChainUsub";
import { createBridgeExponentsToPowerRuleGenerator } from "./bridgeExponentsToPowerRule";
import { createBridgeFactoringToLimitsGenerator } from "./bridgeFactoringToLimits";
import { createBridgeGeometryToOptRelatedRatesGenerator } from "./bridgeGeometryToOptRelatedRates";
import { createBridgeLinearToTangentApproxGenerator } from "./bridgeLinearToTangentApprox";
import { createBridgeTrigToCalcTrigGenerator } from "./bridgeTrigToCalcTrig";

export const WAVE8_BRIDGE_ENTRIES: readonly RegisteredCalculusBridge[] = [
  {
    slug: "bridge-exponents-to-power-rule",
    title: "Exponent Laws → Power Rule",
    prereqNodeIds: ["integer-exponents", "exponents-roots"],
    calcNodeId: "derivatives-power-chain",
    targetSeconds: 38,
    createGenerator: createBridgeExponentsToPowerRuleGenerator,
  },
  {
    slug: "bridge-factoring-to-limits",
    title: "Factoring & Rationals → 0/0 Limits",
    prereqNodeIds: ["factoring-quadratics", "rational-radical-expressions"],
    calcNodeId: "limits-continuity",
    targetSeconds: 38,
    createGenerator: createBridgeFactoringToLimitsGenerator,
  },
  {
    slug: "bridge-composition-to-chain-usub",
    title: "Composition → Chain Rule & u-Sub",
    prereqNodeIds: ["function-composition-inverses", "algebra-expressions"],
    calcNodeId: "u-substitution-integrals",
    targetSeconds: 42,
    createGenerator: createBridgeCompositionToChainUsubGenerator,
  },
  {
    slug: "bridge-linear-to-tangent-approx",
    title: "Slope-Intercept → Tangent Lines",
    prereqNodeIds: ["slope-intercept", "two-step-equations"],
    calcNodeId: "derivative-applications",
    targetSeconds: 40,
    createGenerator: createBridgeLinearToTangentApproxGenerator,
  },
  {
    slug: "bridge-trig-to-calc-trig",
    title: "Unit Circle & Identities → Trig Calculus",
    prereqNodeIds: ["unit-circle-radians", "trig-identities-equations"],
    calcNodeId: "derivatives-power-chain",
    targetSeconds: 42,
    createGenerator: createBridgeTrigToCalcTrigGenerator,
  },
  {
    slug: "bridge-geometry-to-opt-related-rates",
    title: "Geometry Formulas → Optimization & Related Rates",
    prereqNodeIds: ["perimeter-area", "circles", "pythagorean-theorem", "similar-triangles"],
    calcNodeId: "related-rates-optimization",
    targetSeconds: 44,
    createGenerator: createBridgeGeometryToOptRelatedRatesGenerator,
  },
] as const;

/** Registers all 6 Wave 8B Foundations → Calculus 1 Bridge generators (idempotent). */
export function registerWave8Bridges(): void {
  for (const entry of WAVE8_BRIDGE_ENTRIES) {
    registerCalculusBridge(entry);
  }
}
