import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";
import { createAbsoluteValueEquationsGenerator } from "./absolute-value-equations";
import { createCountingPermutationsCombinationsGenerator } from "./counting-permutations-combinations";
import { createCompletingTheSquareGenerator } from "./completing-the-square";
import { createPolynomialDivisionRootsGenerator } from "./polynomial-division-roots";
import { createBinomialProbabilityTheoremGenerator } from "./binomial-probability-theorem";
import { createConditionalProbabilityBayesGenerator } from "./conditional-probability-bayes";
import { createConicSectionsGenerator } from "./conic-sections";
import { createLawOfSinesCosinesGenerator } from "./law-of-sines-cosines";
import { createParametricPolarCurvesGenerator } from "./parametric-polar-curves";
import { createExpectedValueVarianceGenerator } from "./expected-value-variance";
import { createLogicSetsProofsGenerator } from "./logic-sets-proofs";
import { createModularArithmeticNumberTheoryGenerator } from "./modular-arithmetic-number-theory";
import { createMeanValueTheoremCurveSketchingGenerator } from "./mean-value-theorem-curve-sketching";
import { createLinearApproximationDifferentialsGenerator } from "./linear-approximation-differentials";
import { createIntegrationByPartsGenerator } from "./integration-by-parts";
import { createPartialFractionsIntegrationGenerator } from "./partial-fractions-integration";
import { createTrigIntegralsSubstitutionGenerator } from "./trig-integrals-substitution";
import { createImproperIntegralsGenerator } from "./improper-integrals";
import { createAreaBetweenCurvesVolumesGenerator } from "./area-between-curves-volumes";
import { createInfiniteSeriesConvergenceGenerator } from "./infinite-series-convergence";
import { createTaylorMaclaurinSeriesGenerator } from "./taylor-maclaurin-series";
import { createSeparableFirstOrderOdesGenerator } from "./separable-first-order-odes";
import { createGaussianEliminationRrefGenerator } from "./gaussian-elimination-rref";
import { createVectorSpacesSpanBasisGenerator } from "./vector-spaces-span-basis";
import { createOrthogonalityProjectionsGenerator } from "./orthogonality-projections";
import { createDiagonalizationMatrixPowersGenerator } from "./diagonalization-matrix-powers";
import { createPartialDerivativesGradientsGenerator } from "./partial-derivatives-gradients";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
type Wave4GeneratorFn = (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft;

export const WAVE4_TARGET_SECONDS: Readonly<Record<string, number>> = {
  "absolute-value-equations": 45,
  "counting-permutations-combinations": 50,
  "completing-the-square": 55,
  "polynomial-division-roots": 60,
  "binomial-probability-theorem": 60,
  "conditional-probability-bayes": 60,
  "conic-sections": 65,
  "law-of-sines-cosines": 65,
  "parametric-polar-curves": 60,
  "expected-value-variance": 65,
  "logic-sets-proofs": 60,
  "modular-arithmetic-number-theory": 60,
  "mean-value-theorem-curve-sketching": 65,
  "linear-approximation-differentials": 65,
  "integration-by-parts": 75,
  "partial-fractions-integration": 75,
  "trig-integrals-substitution": 80,
  "improper-integrals": 70,
  "area-between-curves-volumes": 75,
  "infinite-series-convergence": 70,
  "taylor-maclaurin-series": 75,
  "separable-first-order-odes": 80,
  "gaussian-elimination-rref": 70,
  "vector-spaces-span-basis": 70,
  "orthogonality-projections": 75,
  "diagonalization-matrix-powers": 80,
  "partial-derivatives-gradients": 70,
};

function coreDefault(fn: Wave4GeneratorFn): Wave4GeneratorFn {
  return (rng, difficulty, patternId) => fn(rng, difficulty ?? 2, patternId);
}

export function createWave4Generators(tools: CalcExpansionTools): Record<string, Wave4GeneratorFn> {
  return {
    "absolute-value-equations": coreDefault(createAbsoluteValueEquationsGenerator(tools)),
    "counting-permutations-combinations": coreDefault(createCountingPermutationsCombinationsGenerator(tools)),
    "completing-the-square": coreDefault(createCompletingTheSquareGenerator(tools)),
    "polynomial-division-roots": coreDefault(createPolynomialDivisionRootsGenerator(tools)),
    "binomial-probability-theorem": coreDefault(createBinomialProbabilityTheoremGenerator(tools)),
    "conditional-probability-bayes": coreDefault(createConditionalProbabilityBayesGenerator(tools)),
    "conic-sections": coreDefault(createConicSectionsGenerator(tools)),
    "law-of-sines-cosines": coreDefault(createLawOfSinesCosinesGenerator(tools)),
    "parametric-polar-curves": coreDefault(createParametricPolarCurvesGenerator(tools)),
    "expected-value-variance": coreDefault(createExpectedValueVarianceGenerator(tools)),
    "logic-sets-proofs": coreDefault(createLogicSetsProofsGenerator(tools)),
    "modular-arithmetic-number-theory": coreDefault(createModularArithmeticNumberTheoryGenerator(tools)),
    "mean-value-theorem-curve-sketching": coreDefault(createMeanValueTheoremCurveSketchingGenerator(tools)),
    "linear-approximation-differentials": coreDefault(createLinearApproximationDifferentialsGenerator(tools)),
    "integration-by-parts": coreDefault(createIntegrationByPartsGenerator(tools)),
    "partial-fractions-integration": coreDefault(createPartialFractionsIntegrationGenerator(tools)),
    "trig-integrals-substitution": coreDefault(createTrigIntegralsSubstitutionGenerator(tools)),
    "improper-integrals": coreDefault(createImproperIntegralsGenerator(tools)),
    "area-between-curves-volumes": coreDefault(createAreaBetweenCurvesVolumesGenerator(tools)),
    "infinite-series-convergence": coreDefault(createInfiniteSeriesConvergenceGenerator(tools)),
    "taylor-maclaurin-series": coreDefault(createTaylorMaclaurinSeriesGenerator(tools)),
    "separable-first-order-odes": coreDefault(createSeparableFirstOrderOdesGenerator(tools)),
    "gaussian-elimination-rref": coreDefault(createGaussianEliminationRrefGenerator(tools)),
    "vector-spaces-span-basis": coreDefault(createVectorSpacesSpanBasisGenerator(tools)),
    "orthogonality-projections": coreDefault(createOrthogonalityProjectionsGenerator(tools)),
    "diagonalization-matrix-powers": coreDefault(createDiagonalizationMatrixPowersGenerator(tools)),
    "partial-derivatives-gradients": coreDefault(createPartialDerivativesGradientsGenerator(tools)),
  };
}
