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

export type ExpressionTreeMode = "pemdas" | "nested-parens" | "linear-rate";

export interface ExpressionTreeParams {
  mode: ExpressionTreeMode;
  a: number;
  b: number;
  c: number;
  x: number;
}

export interface EvalTraceStep {
  label: string;
  value: number;
}

export interface RateTableRow {
  x: number;
  y: number;
}

export interface ExpressionTreeAnalysis {
  mode: ExpressionTreeMode;
  a: number;
  b: number;
  c: number;
  x: number;
  correctValue: number;
  naiveTrapValue: number;
  orderMatters: boolean;
  steps: EvalTraceStep[];
  tableSamples: RateTableRow[];
  expressionLatex: string;
  summaryText: string;
}

function sanitizeInteger(
  value: unknown,
  fallback: number,
  minimum: number,
  maximum: number
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(maximum, Math.max(minimum, Math.round(value)));
}

function sanitizeMode(value: unknown): ExpressionTreeMode {
  if (value === "pemdas" || value === "nested-parens" || value === "linear-rate") {
    return value;
  }
  return "pemdas";
}

function evaluateAt(
  mode: ExpressionTreeMode,
  a: number,
  b: number,
  c: number,
  inputX: number
): number {
  if (mode === "pemdas") {
    return a + b * inputX + c;
  }
  if (mode === "nested-parens") {
    return a * (inputX + b) + c;
  }
  return a * inputX + b;
}

function formatNumberLatex(n: number): string {
  if (n < 0) {
    return `(${n})`;
  }
  return `${n}`;
}

function buildExpressionLatex(
  mode: ExpressionTreeMode,
  a: number,
  b: number,
  c: number,
  x: number
): string {
  if (mode === "pemdas") {
    return `${formatNumberLatex(a)} + ${formatNumberLatex(b)} \\cdot ${formatNumberLatex(x)} + ${formatNumberLatex(c)}`;
  }
  if (mode === "nested-parens") {
    return `${formatNumberLatex(a)} \\cdot (${formatNumberLatex(x)} + ${formatNumberLatex(b)}) + ${formatNumberLatex(c)}`;
  }
  return `${formatNumberLatex(a)} \\cdot ${formatNumberLatex(x)} + ${formatNumberLatex(b)}`;
}

function wrapInMath(latex: string): string {
  return "$" + latex + "$";
}

export function analyzeExpressionTree(
  params: Partial<ExpressionTreeParams> | null | undefined = {}
): ExpressionTreeAnalysis {
  const source: Partial<ExpressionTreeParams> = params ?? {};
  const mode = sanitizeMode(source.mode);
  const a = sanitizeInteger(source.a, 3, -6, 6);
  const b = sanitizeInteger(source.b, 2, -6, 6);
  const c = sanitizeInteger(source.c, 1, -6, 6);
  const x = sanitizeInteger(source.x, 4, -5, 5);

  let correctValue: number;
  let naiveTrapValue: number;
  if (mode === "pemdas") {
    correctValue = a + b * x + c;
    naiveTrapValue = (a + b) * x + c;
  } else if (mode === "nested-parens") {
    correctValue = a * (x + b) + c;
    naiveTrapValue = a * x + b + c;
  } else {
    correctValue = a * x + b;
    naiveTrapValue = b * x + a;
  }

  const orderMatters = Math.abs(correctValue - naiveTrapValue) > 1e-9;

  const steps: EvalTraceStep[] = [];
  if (mode === "pemdas") {
    steps.push({ label: `Multiply ${b} by ${x} first`, value: b * x });
    steps.push({ label: "Add a and c to the product", value: correctValue });
  } else if (mode === "nested-parens") {
    steps.push({ label: `Inside parentheses: add ${x} and ${b}`, value: x + b });
    steps.push({ label: `Multiply by ${a}`, value: a * (x + b) });
    steps.push({ label: `Add ${c}`, value: correctValue });
  } else {
    steps.push({ label: `Multiply rate ${a} by ${x}`, value: a * x });
    steps.push({ label: `Add base ${b}`, value: correctValue });
  }

  const start = Math.min(1, Math.max(-5, x - 2));
  const tableSamples: RateTableRow[] = [];
  for (let offset = 0; offset < 5; offset += 1) {
    const inputX = start + offset;
    tableSamples.push({ x: inputX, y: evaluateAt(mode, a, b, c, inputX) });
  }

  const expressionLatex = buildExpressionLatex(mode, a, b, c, x);

  let summaryText: string;
  if (mode === "pemdas") {
    summaryText = `The expression ${wrapInMath(expressionLatex)} evaluates to ${wrapInMath(String(correctValue))} because multiplication is done before addition.`;
  } else if (mode === "nested-parens") {
    summaryText = `Inside the parentheses first, ${wrapInMath(expressionLatex)} evaluates to ${wrapInMath(String(correctValue))} because parentheses come before multiplication.`;
  } else {
    summaryText = `The rate model ${wrapInMath(expressionLatex)} evaluates to ${wrapInMath(String(correctValue))} because the rate multiplies the input before the base is added.`;
  }

  return {
    mode,
    a,
    b,
    c,
    x,
    correctValue,
    naiveTrapValue,
    orderMatters,
    steps,
    tableSamples,
    expressionLatex,
    summaryText,
  };
}

export const EXPRESSION_TREE_MISSIONS: readonly LabMission<ExpressionTreeParams>[] = [
  {
    id: "expression-tree-pemdas-basics",
    difficulty: 1,
    xpBonus: 15,
    title: "Multiplication Before Addition",
    prompt: "Set $x$ to $4$ in $2 + 3 \\cdot 4 + 1$ so multiplication happens before the additions.",
    hint: "Multiply $3 \\cdot 4$ first to get $12$, then add $2$ and $1$ for $15$.",
    insightBridge: "Order changes the answer: $15$ is correct, while grouping $2 + 3$ first gives $21$.",
    initialParams: { mode: "pemdas", a: 2, b: 3, c: 1, x: 1 },
    solutionParams: { mode: "pemdas", a: 2, b: 3, c: 1, x: 4 },
    checkWin: (params) =>
      params.mode === "pemdas" &&
      params.a === 2 &&
      params.b === 3 &&
      params.c === 1 &&
      params.x === 4,
  },
  {
    id: "expression-tree-nested-parens",
    difficulty: 2,
    xpBonus: 15,
    title: "Parentheses Fix the Order",
    prompt: "Switch to nested parentheses so $3 \\cdot (4 + 2) + 1$ adds inside the parentheses first.",
    hint: "Add $4 + 2$ inside the parentheses to get $6$, multiply by $3$ for $18$, then add $1$.",
    insightBridge: "Parentheses fix the order: $3 \\cdot (4 + 2) + 1$ gives $19$, not $15$.",
    initialParams: { mode: "pemdas", a: 3, b: 2, c: 1, x: 4 },
    solutionParams: { mode: "nested-parens", a: 3, b: 2, c: 1, x: 4 },
    checkWin: (params) =>
      params.mode === "nested-parens" &&
      params.a === 3 &&
      params.b === 2 &&
      params.c === 1 &&
      params.x === 4,
  },
  {
    id: "expression-tree-linear-rate",
    difficulty: 3,
    xpBonus: 15,
    title: "Rate Plus Base Fee",
    prompt: "Set the rate $a$ to $4$ and the base $b$ to $5$ in $4 \\cdot 3 + 5$ for $3$ items.",
    hint: "Keep the rate attached to $x$: $4 \\cdot 3$ is $12$, then add the base $5$.",
    insightBridge: "Swapping rate and base gives $19$, while the correct model $4 \\cdot 3 + 5$ gives $17$.",
    initialParams: { mode: "linear-rate", a: 5, b: 4, c: 0, x: 3 },
    solutionParams: { mode: "linear-rate", a: 4, b: 5, c: 0, x: 3 },
    checkWin: (params) =>
      params.mode === "linear-rate" &&
      params.a === 4 &&
      params.b === 5 &&
      params.c === 0 &&
      params.x === 3,
  },
];
