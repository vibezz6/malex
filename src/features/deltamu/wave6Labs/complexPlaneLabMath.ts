export interface ComplexPlaneParams {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface ComplexPoint {
  re: number;
  im: number;
  modulus: number;
  argDeg: number;
  latex: string;
}

export interface ComplexPlaneAnalysis {
  z1: ComplexPoint;
  z2: ComplexPoint;
  conjugateZ1: ComplexPoint;
  sum: ComplexPoint;
  product: ComplexPoint;
  modulusProductMatches: boolean;
  summaryText: string;
}

export interface LabMission<P> {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  summaryText: string;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  durationSeconds: number;
  timeLimitSeconds: number;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

function clampFinite(value: unknown, min: number, max: number): number {
  const n = Number(value);
  if (Number.isNaN(n)) return 0;
  if (!Number.isFinite(n)) return n > 0 ? max : min;
  if (n <= min) return min;
  if (n >= max) return max;
  return n === 0 ? 0 : n;
}

function approxEqual(value: unknown, target: number): boolean {
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n - target) <= 1e-9;
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const rounded = Math.round(value * 10000000000) / 10000000000;
  return String(rounded === 0 ? 0 : rounded);
}

function formatComplexLatex(re: number, im: number): string {
  if (re === 0 && im === 0) return "0";
  if (im === 0) return formatNumber(re);
  if (re === 0) {
    if (im === 1) return "i";
    if (im === -1) return "-i";
    return formatNumber(im) + "i";
  }
  const sign = im < 0 ? "-" : "+";
  const absIm = Math.abs(im);
  const imPart = absIm === 1 ? "i" : formatNumber(absIm) + "i";
  return formatNumber(re) + sign + imPart;
}

function createPoint(re: number, im: number): ComplexPoint {
  const safeRe = re === 0 ? 0 : re;
  const safeIm = im === 0 ? 0 : im;
  const modulus = Math.hypot(safeRe, safeIm);
  let argDeg = 0;
  if (!(safeRe === 0 && safeIm === 0)) {
    argDeg = (Math.atan2(safeIm, safeRe) * 180) / Math.PI;
    if (argDeg <= -180) argDeg = 180;
    if (argDeg > 180) argDeg = 180;
    if (argDeg === 0) argDeg = 0;
  }
  return {
    re: safeRe,
    im: safeIm,
    modulus,
    argDeg,
    latex: formatComplexLatex(safeRe, safeIm),
  };
}

export function analyzeComplexPlane(params: ComplexPlaneParams): ComplexPlaneAnalysis {
  const safeInput: Partial<ComplexPlaneParams> =
    params && typeof params === "object" ? params : {};
  const a = clampFinite(safeInput.a, -5, 5);
  const b = clampFinite(safeInput.b, -5, 5);
  const c = clampFinite(safeInput.c, -4, 4);
  const d = clampFinite(safeInput.d, -4, 4);
  const z1 = createPoint(a, b);
  const z2 = createPoint(c, d);
  const conjugateZ1 = createPoint(a, -b);
  const sum = createPoint(a + c, b + d);
  const product = createPoint(a * c - b * d, a * d + b * c);
  const modulusProductMatches =
    Math.abs(product.modulus - z1.modulus * z2.modulus) < 1e-6;
  const summaryText =
    "For $z_1 = " +
    z1.latex +
    "$" +
    " and " +
    "$z_2 = " +
    z2.latex +
    "$, the conjugate of " +
    "$z_1$" +
    " is " +
    "$\\overline{z_1} = " +
    conjugateZ1.latex +
    "$, the sum is " +
    "$" +
    sum.latex +
    "$, and the product is " +
    "$" +
    product.latex +
    "$. The moduli are " +
    "$|z_1| = " +
    formatNumber(z1.modulus) +
    "$, " +
    "$|z_2| = " +
    formatNumber(z2.modulus) +
    "$, and " +
    "$|z_1 z_2| = " +
    formatNumber(product.modulus) +
    "$.";
  return {
    z1,
    z2,
    conjugateZ1,
    sum,
    product,
    modulusProductMatches,
    summaryText,
  };
}

export const COMPLEX_PLANE_MISSIONS: readonly LabMission<ComplexPlaneParams>[] = [
  {
    id: "complex-plane-locate-z1",
    title: "Locate $z_1 = 3+2i$ in the Argand plane",
    prompt:
      "Set $z_1$ to $3+2i$ while keeping $z_2$ at $1+0i$ so its point sits three units right and two units up from the origin.",
    hint: "Adjust $a$ to $3$ and $b$ to $2$, and leave $c$ at $1$ and $d$ at $0$.",
    insightBridge:
      "Reading $a+bi$ as coordinates places $z_1$ at $(3,2)$ before any arithmetic begins.",
    summaryText:
      "You placed $z_1 = 3+2i$ at $(3,2)$ with $z_2 = 1+0i$, confirming the real axis and imaginary axis as coordinates.",
    difficulty: 1,
    xpBonus: 15,
    durationSeconds: 30,
    timeLimitSeconds: 30,
    initialParams: { a: 0, b: 0, c: 1, d: 0 },
    solutionParams: { a: 3, b: 2, c: 1, d: 0 },
    checkWin: (params: ComplexPlaneParams) => {
      if (!params || typeof params !== "object") return false;
      return (
        approxEqual(params.a, 3) &&
        approxEqual(params.b, 2) &&
        approxEqual(params.c, 1) &&
        approxEqual(params.d, 0)
      );
    },
  },
  {
    id: "complex-plane-sum-target",
    title: "Make the sum equal $4+i$",
    prompt:
      "Choose $z_1$ and $z_2$ so that $z_1+z_2 = 4+i$ while staying inside the allowed ranges.",
    hint:
      "Try $z_1 = 2+3i$ and $z_2 = 2-2i$, since $2+2 = 4$ and $3-2 = 1$.",
    insightBridge:
      "Addition adds real parts and imaginary parts separately, so the sum vector is the diagonal of the parallelogram.",
    summaryText:
      "Your choices give $z_1+z_2 = 4+i$, showing that each coordinate adds independently.",
    difficulty: 2,
    xpBonus: 15,
    durationSeconds: 30,
    timeLimitSeconds: 30,
    initialParams: { a: 1, b: 1, c: 1, d: 1 },
    solutionParams: { a: 2, b: 3, c: 2, d: -2 },
    checkWin: (params: ComplexPlaneParams) => {
      if (!params || typeof params !== "object") return false;
      return (
        approxEqual(Number(params.a) + Number(params.c), 4) &&
        approxEqual(Number(params.b) + Number(params.d), 1)
      );
    },
  },
  {
    id: "complex-plane-product-pure-imaginary",
    title: "Build a product of $5i$",
    prompt:
      "Choose $z_1$ and $z_2$ so that $z_1 z_2 = 5i$ with real part $0$ and imaginary part $5$.",
    hint:
      "Try $z_1 = 2+i$ and $z_2 = 1+2i$, then check $ac-bd$ and $ad+bc$.",
    insightBridge:
      "Multiplication mixes real and imaginary parts, so cancelling real terms can leave a purely imaginary product.",
    summaryText:
      "Your choices give $z_1 z_2 = 5i$, showing that the real parts can cancel while the imaginary parts combine.",
    difficulty: 3,
    xpBonus: 15,
    durationSeconds: 30,
    timeLimitSeconds: 30,
    initialParams: { a: 1, b: 0, c: 1, d: 0 },
    solutionParams: { a: 2, b: 1, c: 1, d: 2 },
    checkWin: (params: ComplexPlaneParams) => {
      if (!params || typeof params !== "object") return false;
      const a = Number(params.a);
      const b = Number(params.b);
      const c = Number(params.c);
      const d = Number(params.d);
      return approxEqual(a * c - b * d, 0) && approxEqual(a * d + b * c, 5);
    },
  },
];
