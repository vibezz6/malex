export interface LabMission<P> {
  id: string;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

export interface VennInclusionParams {
  onlyA: number;
  onlyB: number;
  onlyC: number;
  abOnly: number;
  acOnly: number;
  bcOnly: number;
  abc: number;
}

export interface VennInclusionAnalysis {
  onlyA: number;
  onlyB: number;
  onlyC: number;
  abOnly: number;
  acOnly: number;
  bcOnly: number;
  abc: number;
  sizeA: number;
  sizeB: number;
  sizeC: number;
  sizeAB: number;
  sizeAC: number;
  sizeBC: number;
  naiveSum: number;
  pairwiseSum: number;
  unionSize: number;
  twoSetUnionAB: number;
  inclusionIdentityHolds: boolean;
  formulaLatex: string;
  summaryText: string;
}

function clampInt(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return min;
  }
  if (!Number.isFinite(value)) {
    return value > 0 ? max : min;
  }
  const rounded = Math.round(value);
  if (rounded < min) {
    return min;
  }
  if (rounded > max) {
    return max;
  }
  return rounded;
}

export function analyzeVennInclusion(params: VennInclusionParams): VennInclusionAnalysis {
  const source: VennInclusionParams | null | undefined = params;
  const onlyA = clampInt(source?.onlyA, 0, 12);
  const onlyB = clampInt(source?.onlyB, 0, 12);
  const onlyC = clampInt(source?.onlyC, 0, 12);
  const abOnly = clampInt(source?.abOnly, 0, 8);
  const acOnly = clampInt(source?.acOnly, 0, 8);
  const bcOnly = clampInt(source?.bcOnly, 0, 8);
  const abc = clampInt(source?.abc, 0, 6);

  const sizeA = onlyA + abOnly + acOnly + abc;
  const sizeB = onlyB + abOnly + bcOnly + abc;
  const sizeC = onlyC + acOnly + bcOnly + abc;
  const sizeAB = abOnly + abc;
  const sizeAC = acOnly + abc;
  const sizeBC = bcOnly + abc;
  const naiveSum = sizeA + sizeB + sizeC;
  const pairwiseSum = sizeAB + sizeAC + sizeBC;
  const unionSize = naiveSum - pairwiseSum + abc;
  const twoSetUnionAB = sizeA + sizeB - sizeAB;
  const atomicTotal = onlyA + onlyB + onlyC + abOnly + acOnly + bcOnly + abc;
  const inclusionIdentityHolds = unionSize === atomicTotal;
  const formulaLatex =
    "|A\\cup B\\cup C|=|A|+|B|+|C|-|A\\cap B|-|A\\cap C|-|B\\cap C|+|A\\cap B\\cap C|";
  const summaryText =
    "Union size is $" +
    unionSize +
    "$" +
    ": singles sum to " +
    "$" +
    naiveSum +
    "$" +
    ", pairwise intersections sum to " +
    "$" +
    pairwiseSum +
    "$" +
    ", and the triple overlap adds " +
    "$" +
    abc +
    "$.";

  return {
    onlyA,
    onlyB,
    onlyC,
    abOnly,
    acOnly,
    bcOnly,
    abc,
    sizeA,
    sizeB,
    sizeC,
    sizeAB,
    sizeAC,
    sizeBC,
    naiveSum,
    pairwiseSum,
    unionSize,
    twoSetUnionAB,
    inclusionIdentityHolds,
    formulaLatex,
    summaryText,
  };
}

export const VENN_INCLUSION_MISSIONS: readonly LabMission<VennInclusionParams>[] = [
  {
    id: "venn-inclusion-basics",
    difficulty: 1,
    xpBonus: 15,
    title: "Build the first union with $A$, $B$, and $C$",
    prompt:
      "Set the seven disjoint regions so $|A|=6$, $|B|=5$, and $|C|=5$ with each pairwise-only region equal to $1$ and the triple overlap equal to $1$.",
    hint:
      "Place $1$ in each pairwise-only region and $1$ in the triple region, then choose the single-only regions to reach $|A|=6$, $|B|=5$, and $|C|=5$.",
    insightBridge:
      "Adding $|A|+|B|+|C|$ overcounts overlaps, so subtract each pairwise intersection and add back $|A\\cap B\\cap C|$ once.",
    initialParams: {
      onlyA: 1,
      onlyB: 1,
      onlyC: 1,
      abOnly: 0,
      acOnly: 0,
      bcOnly: 0,
      abc: 0,
    },
    solutionParams: {
      onlyA: 3,
      onlyB: 2,
      onlyC: 2,
      abOnly: 1,
      acOnly: 1,
      bcOnly: 1,
      abc: 1,
    },
    checkWin: (params: VennInclusionParams): boolean => {
      const analysis = analyzeVennInclusion(params);
      return (
        analysis.onlyA === 3 &&
        analysis.onlyB === 2 &&
        analysis.onlyC === 2 &&
        analysis.abOnly === 1 &&
        analysis.acOnly === 1 &&
        analysis.bcOnly === 1 &&
        analysis.abc === 1
      );
    },
  },
  {
    id: "venn-inclusion-pairwise",
    difficulty: 2,
    xpBonus: 15,
    title: "Balance pairwise overlaps with pairwise overlaps",
    prompt:
      "Reach $|A|=9$, $|B|=9$, and $|C|=7$ with $A \\cap B$ only $= 2$, $A \\cap C$ only $= 1$, $B \\cap C$ only $= 2$, and the triple overlap equal to $2$.",
    hint:
      "For each set, subtract its overlaps from the target size. Use $|A| - |A \\cap B \\setminus C| - |A \\cap C \\setminus B| - |A \\cap B \\cap C|$ to find the single-only part of $A$.",
    insightBridge:
      "Pairwise intersections share the triple region, so inclusion-exclusion subtracts pairwise counts and then restores $|A\\cap B\\cap C|$.",
    initialParams: {
      onlyA: 2,
      onlyB: 2,
      onlyC: 2,
      abOnly: 1,
      acOnly: 1,
      bcOnly: 1,
      abc: 1,
    },
    solutionParams: {
      onlyA: 4,
      onlyB: 3,
      onlyC: 2,
      abOnly: 2,
      acOnly: 1,
      bcOnly: 2,
      abc: 2,
    },
    checkWin: (params: VennInclusionParams): boolean => {
      const analysis = analyzeVennInclusion(params);
      return (
        analysis.onlyA === 4 &&
        analysis.onlyB === 3 &&
        analysis.onlyC === 2 &&
        analysis.abOnly === 2 &&
        analysis.acOnly === 1 &&
        analysis.bcOnly === 2 &&
        analysis.abc === 2
      );
    },
  },
  {
    id: "venn-inclusion-triple",
    difficulty: 3,
    xpBonus: 15,
    title: "Master the triple correction in $|A\\cup B\\cup C|$",
    prompt:
      "Reach $|A|=13$, $|B|=12$, and $|C|=10$ with $A \\cap B$ only $= 3$, $A \\cap C$ only $= 2$, $B \\cap C$ only $= 2$, and the triple overlap equal to $3$.",
    hint:
      "Work backward from each target size, removing pairwise overlaps and the triple overlap for the sets that contain them.",
    insightBridge:
      "The union formula counts single regions once, repairs pairwise double counts, and restores $|A\\cap B\\cap C|$ with the correct sign.",
    initialParams: {
      onlyA: 3,
      onlyB: 3,
      onlyC: 3,
      abOnly: 2,
      acOnly: 2,
      bcOnly: 2,
      abc: 1,
    },
    solutionParams: {
      onlyA: 5,
      onlyB: 4,
      onlyC: 3,
      abOnly: 3,
      acOnly: 2,
      bcOnly: 2,
      abc: 3,
    },
    checkWin: (params: VennInclusionParams): boolean => {
      const analysis = analyzeVennInclusion(params);
      return (
        analysis.onlyA === 5 &&
        analysis.onlyB === 4 &&
        analysis.onlyC === 3 &&
        analysis.abOnly === 3 &&
        analysis.acOnly === 2 &&
        analysis.bcOnly === 2 &&
        analysis.abc === 3
      );
    },
  },
];
