export interface MatrixTransformParams {
  a: number;
  b: number;
  c: number;
  d: number;
  vx: number;
  vy: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface EigenPair {
  eigenvalue: number;
  eigenvector: Vec2;
}

export interface MatrixTransformAnalysis {
  a: number;
  b: number;
  c: number;
  d: number;
  determinant: number;
  trace: number;
  areaScale: number;
  orientationFlipped: boolean;
  invertible: boolean;
  inverse: { a: number; b: number; c: number; d: number } | null;
  e1Image: Vec2;
  e2Image: Vec2;
  unitSquareImage: readonly [Vec2, Vec2, Vec2, Vec2];
  probeVector: Vec2;
  transformedVector: Vec2;
  probeIsEigenvector: boolean;
  eigenDiscriminant: number;
  realEigenPairs: EigenPair[];
  matrixLatex: string;
  characteristicLatex: string;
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

function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

function clampFinite(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return normalizeZero(value);
}

function formatNumber(value: number): string {
  const rounded = Math.round(value * 1000000) / 1000000;
  return String(normalizeZero(rounded));
}

function canonicalUnit(x: number, y: number): Vec2 {
  const norm = Math.hypot(x, y);
  if (norm <= 1e-12) {
    return { x: 1, y: 0 };
  }
  let ux = x / norm;
  let uy = y / norm;
  if (ux < -1e-12 || (Math.abs(ux) <= 1e-12 && uy < 0)) {
    ux = -ux;
    uy = -uy;
  }
  return { x: normalizeZero(ux), y: normalizeZero(uy) };
}

function eigenvectorFor(
  a: number,
  b: number,
  c: number,
  d: number,
  lambda: number
): Vec2 {
  const firstX = -b;
  const firstY = a - lambda;
  const secondX = lambda - d;
  const secondY = c;
  const firstNorm = Math.hypot(firstX, firstY);
  const secondNorm = Math.hypot(secondX, secondY);
  if (firstNorm <= 1e-12 && secondNorm <= 1e-12) {
    return { x: 1, y: 0 };
  }
  if (firstNorm >= secondNorm) {
    return canonicalUnit(firstX, firstY);
  }
  return canonicalUnit(secondX, secondY);
}

function buildCharacteristicLatex(trace: number, det: number): string {
  let latex = "\\lambda^2";
  const lambdaCoeff = -trace;
  if (lambdaCoeff !== 0) {
    if (lambdaCoeff > 0) {
      latex += ` + ${formatNumber(lambdaCoeff)}\\lambda`;
    } else {
      latex += ` - ${formatNumber(-lambdaCoeff)}\\lambda`;
    }
  }
  if (det !== 0) {
    if (det > 0) {
      latex += ` + ${formatNumber(det)}`;
    } else {
      latex += ` - ${formatNumber(-det)}`;
    }
  }
  latex += " = 0";
  return latex;
}

export function analyzeMatrixTransform(
  params: MatrixTransformParams
): MatrixTransformAnalysis {
  const source: Record<string, unknown> = (params ?? {}) as unknown as Record<
    string,
    unknown
  >;
  const a = clampFinite(source["a"], -4, 4);
  const b = clampFinite(source["b"], -4, 4);
  const c = clampFinite(source["c"], -4, 4);
  const d = clampFinite(source["d"], -4, 4);
  const vx = clampFinite(source["vx"], -3, 3);
  const vy = clampFinite(source["vy"], -3, 3);

  const determinant = normalizeZero(a * d - b * c);
  const trace = normalizeZero(a + d);
  const areaScale = normalizeZero(Math.abs(determinant));
  const orientationFlipped = determinant < -1e-9;
  const invertible = Math.abs(determinant) > 1e-9;

  const inverse = invertible
    ? {
        a: normalizeZero(d / determinant),
        b: normalizeZero(-b / determinant),
        c: normalizeZero(-c / determinant),
        d: normalizeZero(a / determinant),
      }
    : null;

  const e1Image: Vec2 = { x: normalizeZero(a), y: normalizeZero(c) };
  const e2Image: Vec2 = { x: normalizeZero(b), y: normalizeZero(d) };
  const unitSquareImage: readonly [Vec2, Vec2, Vec2, Vec2] = [
    { x: 0, y: 0 },
    e1Image,
    { x: normalizeZero(a + b), y: normalizeZero(c + d) },
    e2Image,
  ];

  const probeVector: Vec2 = { x: normalizeZero(vx), y: normalizeZero(vy) };
  const transformedVector: Vec2 = {
    x: normalizeZero(a * vx + b * vy),
    y: normalizeZero(c * vx + d * vy),
  };
  const probeIsEigenvector =
    Math.hypot(vx, vy) > 1e-6 &&
    Math.abs(vx * transformedVector.y - vy * transformedVector.x) < 1e-4;

  const eigenDiscriminant = normalizeZero(trace * trace - 4 * determinant);

  const realEigenPairs: EigenPair[] = [];
  if (eigenDiscriminant >= -1e-9) {
    if (eigenDiscriminant <= 1e-9) {
      const lambda = normalizeZero(trace / 2);
      const isScalar =
        Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9 && Math.abs(a - d) < 1e-9;
      if (isScalar) {
        realEigenPairs.push(
          { eigenvalue: lambda, eigenvector: { x: 1, y: 0 } },
          { eigenvalue: lambda, eigenvector: { x: 0, y: 1 } }
        );
      } else {
        realEigenPairs.push({
          eigenvalue: lambda,
          eigenvector: eigenvectorFor(a, b, c, d, lambda),
        });
      }
    } else {
      const sqrtDiscriminant = Math.sqrt(eigenDiscriminant);
      const lambda1 = normalizeZero((trace + sqrtDiscriminant) / 2);
      const lambda2 = normalizeZero((trace - sqrtDiscriminant) / 2);
      realEigenPairs.push(
        {
          eigenvalue: lambda1,
          eigenvector: eigenvectorFor(a, b, c, d, lambda1),
        },
        {
          eigenvalue: lambda2,
          eigenvector: eigenvectorFor(a, b, c, d, lambda2),
        }
      );
    }
  }

  const matrixLatex = `\\begin{pmatrix} ${formatNumber(a)} & ${formatNumber(b)} \\\\ ${formatNumber(c)} & ${formatNumber(d)} \\end{pmatrix}`;
  const characteristicLatex = buildCharacteristicLatex(trace, determinant);

  let eigenSummary = "It has no real eigenvalues.";
  if (realEigenPairs.length === 1) {
    const only = realEigenPairs[0];
    if (only !== undefined) {
      eigenSummary = `It has one real eigenvalue, ${formatNumber(only.eigenvalue)}.`;
    }
  } else if (realEigenPairs.length > 1) {
    eigenSummary = `It has ${realEigenPairs.length} real eigenvalues.`;
  }

  const summaryText = `Determinant ${formatNumber(determinant)}, trace ${formatNumber(trace)}, and area scale ${formatNumber(areaScale)}. The map is ${invertible ? "invertible" : "singular"}${orientationFlipped ? " and flips orientation" : " and does not flip orientation"}. ${eigenSummary}`;

  return {
    a,
    b,
    c,
    d,
    determinant,
    trace,
    areaScale,
    orientationFlipped,
    invertible,
    inverse,
    e1Image,
    e2Image,
    unitSquareImage,
    probeVector,
    transformedVector,
    probeIsEigenvector,
    eigenDiscriminant,
    realEigenPairs,
    matrixLatex,
    characteristicLatex,
    summaryText,
  };
}

export const MATRIX_TRANSFORM_MISSIONS: readonly LabMission<MatrixTransformParams>[] = [
  {
    id: "matrix-transform-warmup-area",
    difficulty: 1,
    title: "Warm-up: Give the Square an Area",
    prompt:
      "Start with a singular matrix that collapses the unit square to a line. Change one entry so the determinant is nonzero and the transformed square has positive area. The determinant is $\\det(A)=ad-bc$.",
    hint: "Try increasing the top-left entry by one step so the rows are no longer identical.",
    insightBridge:
      "A nonzero determinant means the linear map preserves area up to scale and does not collapse the plane.",
    xpBonus: 15,
    initialParams: { a: 1, b: 1, c: 1, d: 1, vx: 1, vy: 0 },
    solutionParams: { a: 2, b: 1, c: 1, d: 1, vx: 1, vy: 0 },
    checkWin: (params: MatrixTransformParams): boolean =>
      Math.abs(analyzeMatrixTransform(params).determinant) > 1e-9,
  },
  {
    id: "matrix-transform-target-eigenvector",
    difficulty: 2,
    title: "Target: Aim the Probe Along an Eigen-Laser",
    prompt:
      "The matrix has eigenvalues $2$ and $1$. Aim the probe vector so it is an eigenvector, meaning $A\\mathbf{v}=\\lambda\\mathbf{v}$ for some scalar $\\lambda$.",
    hint: "For this upper triangular matrix, the first basis vector is stretched but not rotated.",
    insightBridge:
      "Eigenvectors are the directions that a transformation merely scales, turning matrix powers into powers of a single number.",
    xpBonus: 15,
    initialParams: { a: 2, b: 1, c: 0, d: 1, vx: 1, vy: 1 },
    solutionParams: { a: 2, b: 1, c: 0, d: 1, vx: 1, vy: 0 },
    checkWin: (params: MatrixTransformParams): boolean => {
      const analysis = analyzeMatrixTransform(params);
      return (
        analysis.probeIsEigenvector &&
        Math.abs(analysis.determinant - 2) < 1e-9 &&
        Math.abs(analysis.trace - 3) < 1e-9
      );
    },
  },
  {
    id: "matrix-transform-mastery-flip",
    difficulty: 3,
    title: "Mastery: Flip Orientation with Two Real Eigenvalues",
    prompt:
      "Build an invertible map that flips orientation, so $\\det(A)<0$, while keeping two distinct real eigenvalues. The characteristic polynomial is $\\lambda^2-\\operatorname{tr}(A)\\lambda+\\det(A)=0$.",
    hint: "A diagonal matrix with entries of opposite signs flips orientation and its diagonal entries are its eigenvalues.",
    insightBridge:
      "Distinct real eigenvalues give a diagonalization, so powers and inverses become simple operations on the diagonal entries.",
    xpBonus: 15,
    initialParams: { a: 1, b: 1, c: 1, d: 1, vx: 1, vy: 0 },
    solutionParams: { a: 2, b: 0, c: 0, d: -1, vx: 1, vy: 0 },
    checkWin: (params: MatrixTransformParams): boolean => {
      const analysis = analyzeMatrixTransform(params);
      const first = analysis.realEigenPairs[0];
      const second = analysis.realEigenPairs[1];
      return (
        analysis.orientationFlipped &&
        analysis.invertible &&
        analysis.realEigenPairs.length === 2 &&
        first !== undefined &&
        second !== undefined &&
        Math.abs(first.eigenvalue - second.eigenvalue) > 1e-9
      );
    },
  },
];
