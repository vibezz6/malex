import {
  registerSentinelSynthesis,
  type RegisteredSentinelSynthesis,
} from "../sentinels";
import { createTier1ArithmeticSentinelGenerator } from "./tier1ArithmeticSentinel";
import { createTier2RationalSentinelGenerator } from "./tier2RationalSentinel";
import { createTier3ProportionalSentinelGenerator } from "./tier3ProportionalSentinel";
import { createTier4ExpressionsSentinelGenerator } from "./tier4ExpressionsSentinel";
import { createTier5LinearSystemsSentinelGenerator } from "./tier5LinearSystemsSentinel";
import { createTier6GeometryTrigSentinelGenerator } from "./tier6GeometryTrigSentinel";
import { createTier7FunctionsSentinelGenerator } from "./tier7FunctionsSentinel";
import { createTier8PrecalcSentinelGenerator } from "./tier8PrecalcSentinel";
import { createTier9Calculus1SentinelGenerator } from "./tier9Calculus1Sentinel";

export const WAVE7_SENTINEL_ENTRIES: readonly RegisteredSentinelSynthesis[] = [
  {
    tier: 1,
    slug: "tier1-arithmetic-sentinel",
    synthesizedNodeIds: ["order-of-ops", "factors-multiples", "integers-negatives"],
    targetSeconds: 32,
    createGenerator: createTier1ArithmeticSentinelGenerator,
  },
  {
    tier: 2,
    slug: "tier2-rational-sentinel",
    synthesizedNodeIds: ["fractions-decimals-conv", "signed-arithmetic", "decimal-place-ops"],
    targetSeconds: 34,
    createGenerator: createTier2RationalSentinelGenerator,
  },
  {
    tier: 3,
    slug: "tier3-proportional-sentinel",
    synthesizedNodeIds: ["proportions", "percent-change", "word-problem-modeling"],
    targetSeconds: 36,
    createGenerator: createTier3ProportionalSentinelGenerator,
  },
  {
    tier: 4,
    slug: "tier4-expressions-sentinel",
    synthesizedNodeIds: ["integer-exponents", "like-terms-distributive", "scientific-notation"],
    targetSeconds: 34,
    createGenerator: createTier4ExpressionsSentinelGenerator,
  },
  {
    tier: 5,
    slug: "tier5-linear-systems-sentinel",
    synthesizedNodeIds: ["linear-systems", "graphing-systems", "factoring-quadratics"],
    targetSeconds: 38,
    createGenerator: createTier5LinearSystemsSentinelGenerator,
  },
  {
    tier: 6,
    slug: "tier6-geometry-trig-sentinel",
    synthesizedNodeIds: ["pythagorean-theorem", "right-triangle-trig", "stats-probability"],
    targetSeconds: 36,
    createGenerator: createTier6GeometryTrigSentinelGenerator,
  },
  {
    tier: 7,
    slug: "tier7-functions-sentinel",
    synthesizedNodeIds: ["quadratic-formula", "exponentials-logarithms", "polynomial-operations"],
    targetSeconds: 40,
    createGenerator: createTier7FunctionsSentinelGenerator,
  },
  {
    tier: 8,
    slug: "tier8-precalc-sentinel",
    synthesizedNodeIds: [
      "trig-identities-equations",
      "domain-range-asymptotes",
      "function-composition-inverses",
    ],
    targetSeconds: 42,
    createGenerator: createTier8PrecalcSentinelGenerator,
  },
  {
    tier: 9,
    slug: "tier9-calculus1-sentinel",
    synthesizedNodeIds: [
      "derivatives-power-chain",
      "derivative-applications",
      "definite-integrals",
      "u-substitution-integrals",
    ],
    targetSeconds: 44,
    createGenerator: createTier9Calculus1SentinelGenerator,
  },
] as const;

/**
 * Registers all 9 Foundations -> Calculus 1 Tier Sentinel Synthesis Boss Generators
 * into the Sentinel Synthesis Registry (idempotent).
 */
export function registerWave7Sentinels(): void {
  for (const entry of WAVE7_SENTINEL_ENTRIES) {
    registerSentinelSynthesis(entry);
  }
}
