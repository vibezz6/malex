import { registerMultistepTask } from "../multistepRegistry";
import type { MultistepGeneratorFactory, RegisteredMultistepTask } from "../multistepTypes";
import { WAVE13_MULTISTEP_CATALOG } from "./catalog";
import { createMsT4DistributiveEvalChainGenerator } from "./msT4DistributiveEvalChain";
import { createMsT4ExponentQuotientBudgetGenerator } from "./msT4ExponentQuotientBudget";
import { createMsT4RadicalAreaPerimeterGenerator } from "./msT4RadicalAreaPerimeter";
import { createMsT4SciNotationScalingGenerator } from "./msT4SciNotationScaling";
import { createMsT5AbsvalSymmetrySpanGenerator } from "./msT5AbsvalSymmetrySpan";
import { createMsT5FactoredRevenueModelGenerator } from "./msT5FactoredRevenueModel";
import { createMsT5InequalityBoundaryCountGenerator } from "./msT5InequalityBoundaryCount";
import { createMsT5ParallelLineConstructionGenerator } from "./msT5ParallelLineConstruction";
import { createMsT5SystemIntersectionAreaGenerator } from "./msT5SystemIntersectionArea";
import { createMsT6CircleSectorAnnulusGenerator } from "./msT6CircleSectorAnnulus";
import { createMsT6CylinderPrismScalingGenerator } from "./msT6CylinderPrismScaling";
import { createMsT6RightTrigHeightLadderGenerator } from "./msT6RightTrigHeightLadder";
import { createMsT6SimilarTrianglesIndirectGenerator } from "./msT6SimilarTrianglesIndirect";
import { createMsT6TransversalTriangleAnglesGenerator } from "./msT6TransversalTriangleAngles";
import { createMsT7ArithmeticSeriesTargetGenerator } from "./msT7ArithmeticSeriesTarget";
import { createMsT7ComplexModulusProductGenerator } from "./msT7ComplexModulusProduct";
import { createMsT7DiscriminantRootSumGenerator } from "./msT7DiscriminantRootSum";
import { createMsT7ExpLogDoublingModelGenerator } from "./msT7ExpLogDoublingModel";
import { createMsT7PolynomialRemainderFactorGenerator } from "./msT7PolynomialRemainderFactor";
import { createMsT8ConicCircleCenterRadiusGenerator } from "./msT8ConicCircleCenterRadius";
import { createMsT8ExpectedValueVarianceShiftGenerator } from "./msT8ExpectedValueVarianceShift";
import { createMsT8ParametricVelocityPositionGenerator } from "./msT8ParametricVelocityPosition";
import { createMsT8VectorDotProjectionGenerator } from "./msT8VectorDotProjection";
import { createMsT9FtcAreaAverageValueGenerator } from "./msT9FtcAreaAverageValue";
import { createMsT9MvtConcavityInflectionGenerator } from "./msT9MvtConcavityInflection";
import { createMsT9OptimizationFencedBoxGenerator } from "./msT9OptimizationFencedBox";
import { createMsT9ProductChainTangentGenerator } from "./msT9ProductChainTangent";
import { createMsT9RemovableLimitContinuityGenerator } from "./msT9RemovableLimitContinuity";

const WAVE13_FACTORY_BY_SLUG: Record<string, MultistepGeneratorFactory> = {
  "ms-t4-sci-notation-scaling": createMsT4SciNotationScalingGenerator,
  "ms-t4-distributive-eval-chain": createMsT4DistributiveEvalChainGenerator,
  "ms-t4-radical-area-perimeter": createMsT4RadicalAreaPerimeterGenerator,
  "ms-t4-exponent-quotient-budget": createMsT4ExponentQuotientBudgetGenerator,
  "ms-t5-system-intersection-area": createMsT5SystemIntersectionAreaGenerator,
  "ms-t5-parallel-line-construction": createMsT5ParallelLineConstructionGenerator,
  "ms-t5-inequality-boundary-count": createMsT5InequalityBoundaryCountGenerator,
  "ms-t5-absval-symmetry-span": createMsT5AbsvalSymmetrySpanGenerator,
  "ms-t5-factored-revenue-model": createMsT5FactoredRevenueModelGenerator,
  "ms-t6-similar-triangles-indirect": createMsT6SimilarTrianglesIndirectGenerator,
  "ms-t6-circle-sector-annulus": createMsT6CircleSectorAnnulusGenerator,
  "ms-t6-transversal-triangle-angles": createMsT6TransversalTriangleAnglesGenerator,
  "ms-t6-cylinder-prism-scaling": createMsT6CylinderPrismScalingGenerator,
  "ms-t6-right-trig-height-ladder": createMsT6RightTrigHeightLadderGenerator,
  "ms-t7-polynomial-remainder-factor": createMsT7PolynomialRemainderFactorGenerator,
  "ms-t7-discriminant-root-sum": createMsT7DiscriminantRootSumGenerator,
  "ms-t7-exp-log-doubling-model": createMsT7ExpLogDoublingModelGenerator,
  "ms-t7-complex-modulus-product": createMsT7ComplexModulusProductGenerator,
  "ms-t7-arithmetic-series-target": createMsT7ArithmeticSeriesTargetGenerator,
  "ms-t8-vector-dot-projection": createMsT8VectorDotProjectionGenerator,
  "ms-t8-conic-circle-center-radius": createMsT8ConicCircleCenterRadiusGenerator,
  "ms-t8-parametric-velocity-position": createMsT8ParametricVelocityPositionGenerator,
  "ms-t8-expected-value-variance-shift": createMsT8ExpectedValueVarianceShiftGenerator,
  "ms-t9-removable-limit-continuity": createMsT9RemovableLimitContinuityGenerator,
  "ms-t9-product-chain-tangent": createMsT9ProductChainTangentGenerator,
  "ms-t9-optimization-fenced-box": createMsT9OptimizationFencedBoxGenerator,
  "ms-t9-ftc-area-average-value": createMsT9FtcAreaAverageValueGenerator,
  "ms-t9-mvt-concavity-inflection": createMsT9MvtConcavityInflectionGenerator,
};

/**
 * Live Wave 13 Colab-generated Multistep synthesis generators (Tiers IV–IX).
 * Auto-generated by `node scripts/colab-factory/verify-wave13-results.mjs --extract`.
 * Imported ONLY by `multistepExam.ts` (never by /today, /map, /review, or /character).
 */
export const WAVE13_MULTISTEP_ENTRIES: readonly RegisteredMultistepTask[] =
  WAVE13_MULTISTEP_CATALOG.map((meta) => ({
    ...meta,
    createGenerator: WAVE13_FACTORY_BY_SLUG[meta.slug]!,
  }));

/** Registers all extracted Wave 13 Multistep synthesis tasks (idempotent). */
export function registerWave13MultistepTasks(): void {
  for (const entry of WAVE13_MULTISTEP_ENTRIES) {
    registerMultistepTask(entry);
  }
}
