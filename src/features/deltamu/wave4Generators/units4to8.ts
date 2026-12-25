import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem } from "../types";
import { createAbsoluteValueEquationsGenerator } from "./absolute-value-equations";
import { createBinomialProbabilityTheoremGenerator } from "./binomial-probability-theorem";
import { createCompletingTheSquareGenerator } from "./completing-the-square";
import { createConditionalProbabilityBayesGenerator } from "./conditional-probability-bayes";
import { createConicSectionsGenerator } from "./conic-sections";
import { createCountingPermutationsCombinationsGenerator } from "./counting-permutations-combinations";
import { createExpectedValueVarianceGenerator } from "./expected-value-variance";
import { createLawOfSinesCosinesGenerator } from "./law-of-sines-cosines";
import { createLogicSetsProofsGenerator } from "./logic-sets-proofs";
import { createModularArithmeticNumberTheoryGenerator } from "./modular-arithmetic-number-theory";
import { createParametricPolarCurvesGenerator } from "./parametric-polar-curves";
import { createPolynomialDivisionRootsGenerator } from "./polynomial-division-roots";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
type Wave4GeneratorFn = (rng: Rng, difficulty?: DifficultyLevel, patternId?: string) => ProblemDraft;

function coreDefault(fn: Wave4GeneratorFn): Wave4GeneratorFn {
  return (rng, difficulty, patternId) => fn(rng, difficulty ?? 2, patternId);
}

export function createWave4Units4To8Generators(tools: CalcExpansionTools): Record<string, Wave4GeneratorFn> {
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
  };
}
