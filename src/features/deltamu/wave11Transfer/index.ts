import {
  registerTransferPack,
  type RegisteredTransferPack,
} from "../transferRegistry";
import { createAbsoluteValueTransferGenerator } from "./absoluteValueTransfer";
import { createAreaBetweenCurvesTransferGenerator } from "./areaBetweenCurvesTransfer";
import { createBinomialTheoremTransferGenerator } from "./binomialTheoremTransfer";
import { createCompletingSquareTransferGenerator } from "./completingSquareTransfer";
import { createConditionalBayesTransferGenerator } from "./conditionalBayesTransfer";
import { createConicSectionsTransferGenerator } from "./conicSectionsTransfer";
import { createCountingPermCombTransferGenerator } from "./countingPermCombTransfer";
import { createFractionsDecimalsConvTransferGenerator } from "./fractionsDecimalsConvTransfer";
import { createGraphingLinesTransferGenerator } from "./graphingLinesTransfer";
import { createGraphingSystemsTransferGenerator } from "./graphingSystemsTransfer";
import { createLawSinesCosinesTransferGenerator } from "./lawSinesCosinesTransfer";
import { createLinearApproxTransferGenerator } from "./linearApproxTransfer";
import { createMvtCurveSketchingTransferGenerator } from "./mvtCurveSketchingTransfer";
import { createParallelTransversalsTransferGenerator } from "./parallelTransversalsTransfer";
import { createPolynomialDivisionRootsTransferGenerator } from "./polynomialDivisionRootsTransfer";
import { createScientificNotationTransferGenerator } from "./scientificNotationTransfer";
import { createStatsProbabilityTransferGenerator } from "./statsProbabilityTransfer";
import { createSurfaceAreaVolumeTransferGenerator } from "./surfaceAreaVolumeTransfer";
import { createVectorsPolarTransferGenerator } from "./vectorsPolarTransfer";
import { createWordProblemModelingTransferGenerator } from "./wordProblemModelingTransfer";

export const WAVE11_TRANSFER_ENTRIES: readonly RegisteredTransferPack[] = [
  // Track 11A — 10 Remaining Tiers II–VI Hubs (100% Tiers I–VI)
  {
    nodeId: "fractions-decimals-conv",
    slug: "fractions-decimals-conv-transfer",
    title: "Fractions & Decimals Equivalence Reverse-Transfer",
    targetSeconds: 32,
    createGenerator: createFractionsDecimalsConvTransferGenerator,
  },
  {
    nodeId: "word-problem-modeling",
    slug: "word-problem-modeling-transfer",
    title: "Word Problem Translation & Equation Modeling Transfer",
    targetSeconds: 34,
    createGenerator: createWordProblemModelingTransferGenerator,
  },
  {
    nodeId: "scientific-notation",
    slug: "scientific-notation-transfer",
    title: "Scientific Notation Normalization & Magnitude Transfer",
    targetSeconds: 34,
    createGenerator: createScientificNotationTransferGenerator,
  },
  {
    nodeId: "graphing-lines",
    slug: "graphing-lines-transfer",
    title: "Linear Graphs, Intercepts & Coordinate Area Transfer",
    targetSeconds: 36,
    createGenerator: createGraphingLinesTransferGenerator,
  },
  {
    nodeId: "graphing-systems",
    slug: "graphing-systems-transfer",
    title: "Graphical Systems, Parallelism & Intersection Transfer",
    targetSeconds: 36,
    createGenerator: createGraphingSystemsTransferGenerator,
  },
  {
    nodeId: "absolute-value-equations",
    slug: "absolute-value-transfer",
    title: "Absolute Value Distance & Symmetry Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createAbsoluteValueTransferGenerator,
  },
  {
    nodeId: "stats-probability",
    slug: "stats-probability-transfer",
    title: "Mean, Median & Weighted Average Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createStatsProbabilityTransferGenerator,
  },
  {
    nodeId: "parallel-transversals",
    slug: "parallel-transversals-transfer",
    title: "Parallel Lines & Transversal Angle Reverse-Transfer",
    targetSeconds: 36,
    createGenerator: createParallelTransversalsTransferGenerator,
  },
  {
    nodeId: "surface-area-volume",
    slug: "surface-area-volume-transfer",
    title: "3D Surface Area, Volume & Scaling Cube-Law Transfer",
    targetSeconds: 38,
    createGenerator: createSurfaceAreaVolumeTransferGenerator,
  },
  {
    nodeId: "counting-permutations-combinations",
    slug: "counting-perm-comb-transfer",
    title: "Permutations, Combinations & Complement Counting Transfer",
    targetSeconds: 38,
    createGenerator: createCountingPermCombTransferGenerator,
  },

  // Track 11B — 4 Remaining Tier VII Algebra II Hubs (100% Tiers I–VII)
  {
    nodeId: "completing-the-square",
    slug: "completing-square-transfer",
    title: "Completing the Square & Vertex Form Reverse-Transfer",
    targetSeconds: 38,
    createGenerator: createCompletingSquareTransferGenerator,
  },
  {
    nodeId: "polynomial-division-roots",
    slug: "polynomial-division-roots-transfer",
    title: "Remainder & Factor Theorems Reverse-Transfer",
    targetSeconds: 38,
    createGenerator: createPolynomialDivisionRootsTransferGenerator,
  },
  {
    nodeId: "binomial-probability-theorem",
    slug: "binomial-theorem-transfer",
    title: "Binomial Theorem Expansion & Coefficient Invariants Transfer",
    targetSeconds: 40,
    createGenerator: createBinomialTheoremTransferGenerator,
  },
  {
    nodeId: "conditional-probability-bayes",
    slug: "conditional-bayes-transfer",
    title: "Conditional Probability & Bayes Inversion Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createConditionalBayesTransferGenerator,
  },

  // Track 11C — 3 Core Precalc Tier VIII + 3 Core Calculus 1 Tier IX Hubs
  {
    nodeId: "vectors-polar-intro",
    slug: "vectors-polar-transfer",
    title: "Vectors, Dot Product & Orthogonal Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createVectorsPolarTransferGenerator,
  },
  {
    nodeId: "conic-sections",
    slug: "conic-sections-transfer",
    title: "Conic Sections, Circles & Ellipse Foci Reverse-Transfer",
    targetSeconds: 40,
    createGenerator: createConicSectionsTransferGenerator,
  },
  {
    nodeId: "law-of-sines-cosines",
    slug: "law-sines-cosines-transfer",
    title: "Law of Sines & Law of Cosines Reverse-Transfer",
    targetSeconds: 42,
    createGenerator: createLawSinesCosinesTransferGenerator,
  },
  {
    nodeId: "mean-value-theorem-curve-sketching",
    slug: "mvt-curve-sketching-transfer",
    title: "Mean Value Theorem & Curve Sketching Reverse-Transfer",
    targetSeconds: 44,
    createGenerator: createMvtCurveSketchingTransferGenerator,
  },
  {
    nodeId: "linear-approximation-differentials",
    slug: "linear-approx-transfer",
    title: "Linear Approximation & Differentials Reverse-Transfer",
    targetSeconds: 44,
    createGenerator: createLinearApproxTransferGenerator,
  },
  {
    nodeId: "area-between-curves-volumes",
    slug: "area-between-curves-transfer",
    title: "Area Between Curves & Disk/Washer Volumes Reverse-Transfer",
    targetSeconds: 44,
    createGenerator: createAreaBetweenCurvesTransferGenerator,
  },
] as const;

/** Registers all 20 Wave 11 Reverse-Transfer Mastery hubs (Tiers 2–9, idempotent). */
export function registerWave11TransferPacks(): void {
  for (const entry of WAVE11_TRANSFER_ENTRIES) {
    registerTransferPack(entry);
  }
}
