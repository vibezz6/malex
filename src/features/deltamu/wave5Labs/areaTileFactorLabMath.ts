export interface AreaTileFactorParams {
  p: number; // integer in [-6, 6]
  q: number; // integer in [-6, 6]
}

export interface AreaTileRegion {
  id: "x2" | "px" | "qx" | "pq";
  labelLatex: string;
  widthLabel: string;
  heightLabel: string;
  coeff: number;
  sign: "positive" | "negative" | "zero";
}

export interface AreaTileFactorAnalysis {
  p: number;
  q: number;
  b: number; // p + q
  c: number; // p * q
  roots: number[]; // sorted ascending unique roots [-p, -q]
  vertexX: number; // -b / 2
  vertexY: number; // c - (b*b)/4
  isPerfectSquare: boolean;
  isDifferenceOfSquares: boolean;
  factoredLatex: string;
  expandedLatex: string;
  vertexFormLatex: string;
  tiles: readonly AreaTileRegion[];
  summaryText: string;
}

export interface LabMission<P> {
  id: string;
  difficulty: 1 | 2 | 3;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  xpBonus: 15;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

function clampInt(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }
  const rounded = Math.round(value);
  if (rounded < -6) {
    return -6;
  }
  if (rounded > 6) {
    return 6;
  }
  return rounded === 0 ? 0 : rounded;
}

function readClampedParams(params: unknown): { p: number; q: number } {
  const record: Record<string, unknown> =
    typeof params === "object" && params !== null
      ? (params as Record<string, unknown>)
      : {};
  return { p: clampInt(record["p"]), q: clampInt(record["q"]) };
}

function signOf(coeff: number): "positive" | "negative" | "zero" {
  if (coeff > 0) {
    return "positive";
  }
  if (coeff < 0) {
    return "negative";
  }
  return "zero";
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) {
    return "0";
  }
  return String(rounded);
}

function signedIntString(value: number): string {
  if (value === 0) {
    return "0";
  }
  return value > 0 ? `+${value}` : `${value}`;
}

function factorLatex(value: number): string {
  if (value === 0) {
    return "(x)";
  }
  if (value > 0) {
    return `(x + ${value})`;
  }
  return `(x - ${-value})`;
}

function singleVariableLatex(coeff: number): string {
  if (coeff === 0) {
    return "0";
  }
  if (coeff === 1) {
    return "x";
  }
  if (coeff === -1) {
    return "-x";
  }
  return `${coeff}x`;
}

function buildExpandedLatex(b: number, c: number): string {
  let result = "x^2";
  if (b === 1) {
    result += " + x";
  } else if (b === -1) {
    result += " - x";
  } else if (b !== 0) {
    if (b > 0) {
      result += ` + ${b}x`;
    } else {
      result += ` - ${-b}x`;
    }
  }
  if (c !== 0) {
    if (c > 0) {
      result += ` + ${c}`;
    } else {
      result += ` - ${-c}`;
    }
  }
  return result;
}

function buildVertexFormLatex(vertexX: number, vertexY: number): string {
  let result: string;
  if (vertexX === 0) {
    result = "x^2";
  } else if (vertexX > 0) {
    result = `(x - ${formatNumber(vertexX)})^2`;
  } else {
    result = `(x + ${formatNumber(-vertexX)})^2`;
  }
  if (vertexY !== 0) {
    if (vertexY > 0) {
      result += ` + ${formatNumber(vertexY)}`;
    } else {
      result += ` - ${formatNumber(-vertexY)}`;
    }
  }
  return result;
}

function createCheckWin(
  expectedP: number,
  expectedQ: number
): (params: AreaTileFactorParams) => boolean {
  return (params: AreaTileFactorParams): boolean => {
    const clamped = readClampedParams(params);
    return clamped.p === expectedP && clamped.q === expectedQ;
  };
}

export function analyzeAreaTileFactor(
  params: AreaTileFactorParams
): AreaTileFactorAnalysis {
  const clamped = readClampedParams(params);
  const p = clamped.p;
  const q = clamped.q;
  const b = p + q;
  const c = p * q;

  const rawRoots = [-p, -q].map((value) => (value === 0 ? 0 : value));
  const roots = Array.from(new Set(rawRoots)).sort((a, bv) => a - bv);

  const rawVertexX = -b / 2;
  const vertexX = rawVertexX === 0 ? 0 : rawVertexX;
  const rawVertexY = c - (b * b) / 4;
  const vertexY = rawVertexY === 0 ? 0 : rawVertexY;

  const isPerfectSquare = p === q;
  const isDifferenceOfSquares = p === -q && p !== 0;

  const factoredLatex = `${factorLatex(p)}${factorLatex(q)}`;
  const expandedLatex = buildExpandedLatex(b, c);
  const vertexFormLatex = buildVertexFormLatex(vertexX, vertexY);

  const tiles: readonly AreaTileRegion[] = [
    {
      id: "x2",
      labelLatex: "x^2",
      widthLabel: "x",
      heightLabel: "x",
      coeff: 1,
      sign: "positive",
    },
    {
      id: "px",
      labelLatex: singleVariableLatex(p),
      widthLabel: signedIntString(p),
      heightLabel: "x",
      coeff: p,
      sign: signOf(p),
    },
    {
      id: "qx",
      labelLatex: singleVariableLatex(q),
      widthLabel: "x",
      heightLabel: signedIntString(q),
      coeff: q,
      sign: signOf(q),
    },
    {
      id: "pq",
      labelLatex: String(c),
      widthLabel: signedIntString(p),
      heightLabel: signedIntString(q),
      coeff: c,
      sign: signOf(c),
    },
  ];

  const rootText =
    roots.length === 1
      ? `The unique root is ${formatNumber(roots[0] ?? 0)}.`
      : `The roots are ${formatNumber(roots[0] ?? 0)} and ${formatNumber(
          roots[1] ?? 0
        )}.`;

  let specialText = "";
  if (isPerfectSquare) {
    specialText = " This is a perfect square.";
  } else if (isDifferenceOfSquares) {
    specialText = " This is a difference of squares.";
  }

  const summaryText = `${factoredLatex} expands to ${expandedLatex}. The coefficient b is ${b} and c is ${c}. ${rootText} The vertex is at (${formatNumber(
    vertexX
  )}, ${formatNumber(vertexY)}).${specialText}`;

  return {
    p,
    q,
    b,
    c,
    roots,
    vertexX,
    vertexY,
    isPerfectSquare,
    isDifferenceOfSquares,
    factoredLatex,
    expandedLatex,
    vertexFormLatex,
    tiles,
    summaryText,
  };
}

export const AREA_TILE_FACTOR_MISSIONS: readonly LabMission<AreaTileFactorParams>[] = [
  {
    id: "area-tile-factor-warmup",
    difficulty: 1,
    title: "Warm-up: Build the Five-x Rectangle",
    prompt:
      "Arrange area tiles to build $x^2+5x+6$. Set $p$ and $q$ so that $(x+p)(x+q)$ expands to that polynomial.",
    hint: "The constant term is $pq=6$ and the middle coefficient is $p+q=5$.",
    insightBridge:
      "Like terms combine the two $x$ tiles into one middle term, and factoring reverses the area-tile expansion.",
    xpBonus: 15,
    initialParams: { p: 0, q: 0 },
    solutionParams: { p: 2, q: 3 },
    checkWin: createCheckWin(2, 3),
  },
  {
    id: "area-tile-factor-target",
    difficulty: 2,
    title: "Target: Factor with a Negative Tile",
    prompt:
      "Build $x^2-x-6$ from area tiles. Choose $p$ and $q$ so that $(x+p)(x+q)$ expands to that polynomial.",
    hint: "The product $pq$ is $-6$ while the sum $p+q$ is $-1$, so the signs must differ.",
    insightBridge:
      "A negative tile can be modeled as removal, and completing the square later uses the same pairing of $p$ and $q$.",
    xpBonus: 15,
    initialParams: { p: 1, q: 2 },
    solutionParams: { p: -3, q: 2 },
    checkWin: createCheckWin(-3, 2),
  },
  {
    id: "area-tile-factor-mastery",
    difficulty: 3,
    title: "Mastery: Difference of Squares",
    prompt:
      "Create a difference-of-squares tile diagram for $x^2-16$. Set $p$ and $q$ so that $(x+p)(x+q)$ expands to that polynomial.",
    hint: "For a difference of squares, choose opposite signs with $p=-q$ and a nonzero product $pq=-16$.",
    insightBridge:
      "Opposite factors collapse the middle term to zero, revealing $(x-p)(x+p)=x^2-p^2$ and preparing the completing-the-square view.",
    xpBonus: 15,
    initialParams: { p: 2, q: 2 },
    solutionParams: { p: 4, q: -4 },
    checkWin: createCheckWin(4, -4),
  },
];
