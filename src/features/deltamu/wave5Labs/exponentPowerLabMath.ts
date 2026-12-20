export type ExponentLawMode = "product" | "quotient" | "power" | "negative";

export interface ExponentPowerParams {
  base: 2 | 3 | 4 | 5 | 10;
  m: number;
  n: number;
  mode: ExponentLawMode;
}

export interface PowerFactorNode {
  index: number;
  label: string;
  role: "numerator" | "denominator" | "canceled";
}

export interface ExponentPowerAnalysis {
  base: 2 | 3 | 4 | 5 | 10;
  m: number;
  n: number;
  mode: ExponentLawMode;
  combinedExponent: number;
  exactNumerator: number;
  exactDenominator: number;
  numericValue: number;
  scientificMantissa: number;
  scientificExponent: number;
  equationLatex: string;
  simplifiedLatex: string;
  factorNodes: PowerFactorNode[];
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

function sanitizeInteger(value: number, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  const truncated = Math.trunc(value);
  if (!Number.isFinite(truncated)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, truncated));
}

function formatPower(base: number, exponent: number): string {
  return `${base}^{${exponent}}`;
}

function createFactorNodes(
  base: number,
  m: number,
  n: number,
  mode: ExponentLawMode,
  combinedExponent: number,
): PowerFactorNode[] {
  const nodes: PowerFactorNode[] = [];
  const push = (role: PowerFactorNode["role"], label: string): void => {
    nodes.push({ index: nodes.length, label, role });
  };
  const baseLabel = String(base);

  if (mode === "product") {
    for (let i = 0; i < Math.abs(m); i += 1) {
      push(m >= 0 ? "numerator" : "denominator", baseLabel);
    }
    for (let i = 0; i < Math.abs(n); i += 1) {
      push(n >= 0 ? "numerator" : "denominator", baseLabel);
    }
    if (nodes.length === 0) {
      push("numerator", "1");
    }
  } else if (mode === "quotient") {
    const numeratorRaw = (m > 0 ? m : 0) + (n < 0 ? -n : 0);
    const denominatorRaw = (m < 0 ? -m : 0) + (n > 0 ? n : 0);
    const canceledCount = Math.min(numeratorRaw, denominatorRaw);
    for (let i = 0; i < canceledCount; i += 1) {
      push("canceled", baseLabel);
    }
    for (let i = 0; i < numeratorRaw - canceledCount; i += 1) {
      push("numerator", baseLabel);
    }
    for (let i = 0; i < denominatorRaw - canceledCount; i += 1) {
      push("denominator", baseLabel);
    }
    if (nodes.length === 0) {
      push("numerator", "1");
    }
  } else if (mode === "power") {
    if (combinedExponent === 0) {
      push("numerator", "1");
    } else if (combinedExponent > 0) {
      for (let i = 0; i < combinedExponent; i += 1) {
        push("numerator", baseLabel);
      }
    } else {
      for (let i = 0; i < -combinedExponent; i += 1) {
        push("denominator", baseLabel);
      }
    }
  } else if (mode === "negative") {
    const absoluteM = Math.abs(m);
    if (absoluteM === 0) {
      push("numerator", "1");
    } else {
      push("numerator", "1");
      for (let i = 0; i < absoluteM; i += 1) {
        push("denominator", baseLabel);
      }
    }
  } else {
    push("numerator", "1");
  }

  return nodes.slice(0, 16);
}

export function analyzeExponentPower(params: ExponentPowerParams): ExponentPowerAnalysis {
  const rawParams: unknown = params;
  const input: ExponentPowerParams =
    typeof rawParams === "object" && rawParams !== null
      ? (rawParams as ExponentPowerParams)
      : { base: 2, m: 0, n: 0, mode: "product" };

  const allowedBases: readonly number[] = [2, 3, 4, 5, 10];
  const base: 2 | 3 | 4 | 5 | 10 = allowedBases.includes(input.base) ? input.base : 2;

  const allowedModes: readonly ExponentLawMode[] = ["product", "quotient", "power", "negative"];
  const mode: ExponentLawMode = allowedModes.includes(input.mode) ? input.mode : "product";

  const m = sanitizeInteger(input.m, -4, 6, 0);
  const rawN = sanitizeInteger(input.n, -4, 6, 0);
  const n = mode === "power" ? Math.min(4, Math.max(-3, rawN)) : rawN;

  let combinedRaw: number;
  if (mode === "product") {
    combinedRaw = m + n;
  } else if (mode === "quotient") {
    combinedRaw = m - n;
  } else if (mode === "power") {
    combinedRaw = m * n;
  } else {
    combinedRaw = -Math.abs(m);
  }

  const combinedExponent = Math.min(12, Math.max(-12, combinedRaw));

  let exactNumerator: number;
  let exactDenominator: number;
  if (combinedExponent >= 0) {
    exactNumerator = Math.pow(base, combinedExponent);
    exactDenominator = 1;
  } else {
    exactNumerator = 1;
    exactDenominator = Math.pow(base, -combinedExponent);
  }

  const numericValue = exactNumerator / exactDenominator;

  let scientificMantissa = 1;
  let scientificExponent = 0;
  if (Number.isFinite(numericValue) && numericValue > 0) {
    scientificExponent = Math.floor(Math.log10(numericValue));
    scientificMantissa = numericValue / Math.pow(10, scientificExponent);
    while (scientificMantissa >= 10) {
      scientificMantissa /= 10;
      scientificExponent += 1;
    }
    while (scientificMantissa < 1) {
      scientificMantissa *= 10;
      scientificExponent -= 1;
    }
    if (!Number.isFinite(scientificMantissa) || !Number.isFinite(scientificExponent)) {
      scientificMantissa = 1;
      scientificExponent = 0;
    }
  }

  let equationLatex: string;
  if (mode === "product") {
    equationLatex = `${formatPower(base, m)} \\times ${formatPower(base, n)} = ${formatPower(base, combinedExponent)}`;
  } else if (mode === "quotient") {
    equationLatex = `\\frac{${formatPower(base, m)}}{${formatPower(base, n)}} = ${formatPower(base, combinedExponent)}`;
  } else if (mode === "power") {
    equationLatex = `(${formatPower(base, m)})^{${n}} = ${formatPower(base, combinedExponent)}`;
  } else {
    equationLatex = `${formatPower(base, combinedExponent)} = \\frac{1}{${formatPower(base, Math.abs(m))}}`;
  }

  const simplifiedLatex = formatPower(base, combinedExponent);
  const factorNodes = createFactorNodes(base, m, n, mode, combinedExponent);

  let summaryText: string;
  if (mode === "product") {
    summaryText = `Multiplying ${base} to the power ${m} by ${base} to the power ${n} adds the exponents, giving ${base} to the power ${combinedExponent} with value ${numericValue}.`;
  } else if (mode === "quotient") {
    summaryText = `Dividing ${base} to the power ${m} by ${base} to the power ${n} subtracts the exponents, giving ${base} to the power ${combinedExponent} with value ${numericValue}.`;
  } else if (mode === "power") {
    summaryText = `Raising ${base} to the power ${m} to the power ${n} multiplies the exponents, giving ${base} to the power ${combinedExponent} with value ${numericValue}.`;
  } else {
    summaryText = `The negative power ${base} to the power ${combinedExponent} equals one divided by ${base} to the power ${Math.abs(m)}, with value ${numericValue}.`;
  }

  return {
    base,
    m,
    n,
    mode,
    combinedExponent,
    exactNumerator,
    exactDenominator,
    numericValue,
    scientificMantissa,
    scientificExponent,
    equationLatex,
    simplifiedLatex,
    factorNodes,
    summaryText,
  };
}

export const EXPONENT_POWER_MISSIONS: readonly LabMission<ExponentPowerParams>[] = [
  {
    id: "exponent-power-warmup",
    difficulty: 1,
    title: "Warm-up: Product Law",
    prompt: "Combine $2^3\\times2^4$ into a single power of 2 using the product law.",
    hint: "Add the exponents to count all repeated factors: $3+4=7$.",
    insightBridge: "Adding exponents gives $2^7$, so product combinations become a single power.",
    xpBonus: 15,
    initialParams: { base: 2, m: 3, n: 2, mode: "product" },
    solutionParams: { base: 2, m: 3, n: 4, mode: "product" },
    checkWin: (params: ExponentPowerParams): boolean => {
      if (typeof params !== "object" || params === null) {
        return false;
      }
      return params.base === 2 && params.m === 3 && params.n === 4 && params.mode === "product";
    },
  },
  {
    id: "exponent-power-target",
    difficulty: 2,
    title: "Target: Quotient Law",
    prompt: "Simplify $\\frac{3^5}{3^2}$ by canceling equal factors and subtracting exponents.",
    hint: "Subtract the exponents: $5-2=3$.",
    insightBridge: "The quotient becomes $3^3$ after two factor pairs cancel.",
    xpBonus: 15,
    initialParams: { base: 3, m: 5, n: 3, mode: "quotient" },
    solutionParams: { base: 3, m: 5, n: 2, mode: "quotient" },
    checkWin: (params: ExponentPowerParams): boolean => {
      if (typeof params !== "object" || params === null) {
        return false;
      }
      return params.base === 3 && params.m === 5 && params.n === 2 && params.mode === "quotient";
    },
  },
  {
    id: "exponent-power-mastery",
    difficulty: 3,
    title: "Mastery: Power Law",
    prompt: "Simplify $(2^3)^4$ by raising a power to a power.",
    hint: "Multiply the inner and outer exponents: $3\\times4=12$.",
    insightBridge: "The power law gives $2^{12}$, which unfolds into twelve factors of 2.",
    xpBonus: 15,
    initialParams: { base: 2, m: 3, n: 2, mode: "power" },
    solutionParams: { base: 2, m: 3, n: 4, mode: "power" },
    checkWin: (params: ExponentPowerParams): boolean => {
      if (typeof params !== "object" || params === null) {
        return false;
      }
      return params.base === 2 && params.m === 3 && params.n === 4 && params.mode === "power";
    },
  },
];
