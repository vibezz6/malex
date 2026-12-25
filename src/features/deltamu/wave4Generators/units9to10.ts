import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";
import { createAreaBetweenCurvesVolumesGenerator } from "./area-between-curves-volumes";
import { createDiagonalizationMatrixPowersGenerator } from "./diagonalization-matrix-powers";
import { createGaussianEliminationRrefGenerator } from "./gaussian-elimination-rref";
import { createImproperIntegralsGenerator } from "./improper-integrals";
import { createInfiniteSeriesConvergenceGenerator } from "./infinite-series-convergence";
import { createIntegrationByPartsGenerator } from "./integration-by-parts";
import { createLinearApproximationDifferentialsGenerator } from "./linear-approximation-differentials";
import { createMeanValueTheoremCurveSketchingGenerator } from "./mean-value-theorem-curve-sketching";
import { createOrthogonalityProjectionsGenerator } from "./orthogonality-projections";
import { createPartialDerivativesGradientsGenerator } from "./partial-derivatives-gradients";
import { createPartialFractionsIntegrationGenerator } from "./partial-fractions-integration";
import { createSeparableFirstOrderOdesGenerator } from "./separable-first-order-odes";
import { createTaylorMaclaurinSeriesGenerator } from "./taylor-maclaurin-series";
import { createTrigIntegralsSubstitutionGenerator } from "./trig-integrals-substitution";
import { createVectorSpacesSpanBasisGenerator } from "./vector-spaces-span-basis";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
type Wave4GeneratorFn = (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft;

function coreDefault(fn: Wave4GeneratorFn): Wave4GeneratorFn {
  return (rng, difficulty, patternId) => fn(rng, difficulty ?? 2, patternId);
}

export function createWave4Units9To10Generators(tools: CalcExpansionTools): Record<string, Wave4GeneratorFn> {
  return {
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
