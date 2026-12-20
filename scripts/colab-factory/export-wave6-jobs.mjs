#!/usr/bin/env node
/**
 * Wave 6 Exporter — Wave 4 Forensic Generator Audit (27 New Generators)
 * + 8 Next-Tier Pure Deterministic `*LabMath.ts` Interactive Concept Lab Engines
 *
 * Outputs 35 jobs into scripts/colab-factory/out/wave6_jobs.jsonl:
 *   - Track 6A (27 jobs): Line-by-line forensic math, edge-case, distractor, and
 *     MistakePattern audit across all 27 Wave 4 generators (`src/features/deltamu/wave4Generators/*.ts`).
 *   - Track 6B (8 jobs): Closed-loop live-tested TypeScript pure math engines + 3 built-in
 *     30s playable missions (verified live with `tsc + eslint --max-warnings 0 + vitest + katex`):
 *       1. complexPlaneLabMath.ts         (Tier 7 · Complex Plane & Polar Multiplication)
 *       2. parametricPolarLabMath.ts      (Tier 8 · Parametric & Polar Curve Tracer)
 *       3. lawSinesCosinesLabMath.ts      (Tier 8 · Oblique Triangle Solver)
 *       4. binomialDistLabMath.ts         (Tier 7-8 · Binomial Distribution & Expected Value)
 *       5. areaVolumeIntegralLabMath.ts   (Tier 9 · Area Between Curves & Solids of Revolution)
 *       6. odeSlopeFieldLabMath.ts        (Tier 9 · Separable ODE Slope Field & Solution Curve)
 *       7. infiniteSeriesLabMath.ts       (Tier 9 · Infinite Series Partial Sums & Convergence)
 *       8. orthogonalityProjLabMath.ts    (Tier 10 · Vector Projection & Orthogonal Decomposition)
 */

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const outFile = join(outDir, "wave6_jobs.jsonl");
const wave4GenDir = join(root, "src/features/deltamu/wave4Generators");

// ============================================================================
// TRACK 6A — Forensic Audit of All 27 Wave 4 Generators
// ============================================================================

const WAVE6A_AUDIT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["file", "nodeId", "mathBugs", "pedagogyAndRampIssues", "missingMistakePatterns", "summary"],
  properties: {
    file: { type: "string" },
    nodeId: { type: "string" },
    mathBugs: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "lineHint", "nodeOrFunction", "issue", "concreteCounterexample", "fix"],
        properties: {
          severity: { type: "string", enum: ["P0-wrong-math", "P1-edge-case", "P2-ambiguity"] },
          lineHint: { type: "integer" },
          nodeOrFunction: { type: "string" },
          issue: { type: "string" },
          concreteCounterexample: { type: "string" },
          fix: { type: "string" },
        },
      },
    },
    pedagogyAndRampIssues: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "lineHint", "nodeOrFunction", "issue", "recommendation"],
        properties: {
          severity: { type: "string", enum: ["high", "medium", "low"] },
          lineHint: { type: "integer" },
          nodeOrFunction: { type: "string" },
          issue: { type: "string" },
          recommendation: { type: "string" },
        },
      },
    },
    missingMistakePatterns: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nodeOrPattern", "mistakeId", "wrongAnswerFormula", "diagnosis"],
        properties: {
          nodeOrPattern: { type: "string" },
          mistakeId: { type: "string" },
          wrongAnswerFormula: { type: "string" },
          diagnosis: { type: "string" },
        },
      },
    },
    summary: { type: "string" },
  },
};

const AUDIT_SYSTEM_PROMPT = `You are a Principal Formal-Math Verification Engineer & Math Academy Curriculum Auditor performing a ruthless line-by-line forensic code review of Malex's Wave 4 procedural problem generators.

RULES:
1. Only report REAL, concrete bugs or flaws backed by exact line numbers and concrete numeric/algebraic counterexamples from the code shown. Never invent hypothetical issues that contradict the code.
2. Hunt specifically for:
   - P0-wrong-math: Incorrect formulas, sign flips, division by zero, unsimplified fractions marked simplified, wrong acceptableAnswers, domain violations (log(<=0), sqrt(<0), divergent integrals), or broken KaTeX syntax.
   - P1-edge-case: Degenerate parameter combinations, duplicate distractors colliding with the correct answer, or digits leaked inside mistakePatterns[*].diagnosis.
   - Pedagogy/Ramp issues: Mastery (difficulty 3) problems that are no harder than Warm-up (difficulty 1), shortcut exploits, or spoiler hints.
   - Missing MistakePatterns: High-frequency student slips with exact wrong-answer formulas and calm 1-2 sentence non-spoiling diagnoses (zero digits 0-9 in diagnosis, valid balanced inline $...$ KaTeX).
3. Output ONLY a single valid JSON object matching the required schema.`;

function buildTrack6AJobs() {
  const files = readdirSync(wave4GenDir)
    .filter((f) => f.endsWith(".ts") && f !== "index.ts")
    .sort();

  return files.map((file) => {
    const nodeId = file.replace(/\.ts$/, "");
    const rel = `src/features/deltamu/wave4Generators/${file}`;
    const lines = readFileSync(join(wave4GenDir, file), "utf8").split("\n");
    const numbered = lines.map((line, i) => `${i + 1}: ${line}`).join("\n");

    return {
      job_id: `wave6a:audit:${nodeId}`,
      type: "wave6-forensic-audit",
      node_id: nodeId,
      tier: null,
      messages: [
        { role: "system", content: AUDIT_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Forensic audit of Wave 4 generator \`${rel}\` (node \`${nodeId}\`, ${lines.length} lines):\n\n\`\`\`ts\n${numbered}\n\`\`\`\n\nReturn ONLY the JSON audit object matching the schema.`,
        },
      ],
      json_schema: WAVE6A_AUDIT_SCHEMA,
    };
  });
}

// ============================================================================
// TRACK 6B — 8 Next-Tier Pure Deterministic `*LabMath.ts` Engines
// ============================================================================

const KATEX_HELPER_TS = `
const FORBIDDEN_FRAMING = /\\b(GED|SAT|ACT|AP\\s+Calc|AP\\s+Calculus)\\b/i;

function assertValidMathText(text: string, label: string): void {
  expect(text.trim().length, \`\${label}: non-empty\`).toBeGreaterThan(0);
  expect(FORBIDDEN_FRAMING.test(text), \`\${label}: no test-prep framing\`).toBe(false);
  expect(text.includes("$$"), \`\${label}: no display $$\`).toBe(false);
  expect(/\\\\\\(|\\\\\\)|\\\\\\[|\\\\\\]/.test(text), \`\${label}: no \\\\( or \\\\[\`).toBe(false);
  const cleaned = text.replace(/\\\\\\$/g, "");
  const parts = cleaned.split("$");
  expect(parts.length % 2, \`\${label}: balanced $ delimiters in "\${text}"\`).toBe(1);
  for (let i = 1; i < parts.length; i += 2) {
    const math = parts[i] ?? "";
    expect(math.length, \`\${label}: non-empty math span\`).toBeGreaterThan(0);
    expect(math.startsWith(" "), \`\${label}: no leading space after opening $\`).toBe(false);
    expect(math.endsWith(" "), \`\${label}: no trailing space before closing $\`).toBe(false);
    const rendered = katex.renderToString(math, { throwOnError: true, strict: false });
    expect(rendered.includes("katex-error"), \`\${label}: zero katex-error\`).toBe(false);
  }
}

function assertValidRawLatex(latex: string, label: string): void {
  expect(latex.trim().length, \`\${label}: non-empty latex\`).toBeGreaterThan(0);
  expect(latex.includes("$"), \`\${label}: raw latex must not contain $\`).toBe(false);
  const rendered = katex.renderToString(latex, { throwOnError: true, strict: false });
  expect(rendered.includes("katex-error"), \`\${label}: zero katex-error\`).toBe(false);
}

function assertAllFinite(value: unknown, path = "root"): void {
  if (typeof value === "number") {
    expect(Number.isFinite(value), \`\${path} must be finite (got \${value})\`).toBe(true);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertAllFinite(item, \`\${path}[\${idx}]\`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertAllFinite(v, \`\${path}.\${k}\`);
    }
  }
}
`.trim();

const WAVE6B_ENGINES = [
  {
    id: "complex-plane",
    fileName: "complexPlaneLabMath.ts",
    analyzeExport: "analyzeComplexPlane",
    missionsExport: "COMPLEX_PLANE_MISSIONS",
    tier: 7,
    nodes: ["complex-numbers"],
    contractTs: `export interface ComplexPlaneParams {
  a: number; // Re(z1) in [-5, 5] step 0.5
  b: number; // Im(z1) in [-5, 5] step 0.5
  c: number; // Re(z2) in [-4, 4] step 0.5
  d: number; // Im(z2) in [-4, 4] step 0.5
}

export interface ComplexPoint {
  re: number;
  im: number;
  modulus: number;
  argDeg: number; // in (-180, 180]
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
}`,
    specNotes: `Model complex numbers in the Argand plane:
- z1 = a + bi, z2 = c + di (clamp a,b to [-5, 5], c,d to [-4, 4]).
- conjugateZ1 = a - bi.
- sum = (a + c) + (b + d)i.
- product = (ac - bd) + (ad + bc)i.
- modulus = Math.hypot(re, im); argDeg = Math.atan2(im, re) * 180 / Math.PI (0 when re=0 && im=0).
- modulusProductMatches = Math.abs(product.modulus - z1.modulus * z2.modulus) < 1e-6.
- latex fields: valid raw KaTeX (no $ delimiters).`,
    invariantTestsTs: `
  it("computes exact complex sum, product, conjugate, modulus, and argument", () => {
    const res = analyzeComplexPlane({ a: 3, b: 4, c: 0, d: 1 });
    expect(res.z1.modulus).toBeCloseTo(5, 6);
    expect(res.conjugateZ1.re).toBe(3);
    expect(res.conjugateZ1.im).toBe(-4);
    // (3 + 4i) * i = -4 + 3i (90 degree rotation!)
    expect(res.product.re).toBeCloseTo(-4, 6);
    expect(res.product.im).toBeCloseTo(3, 6);
    expect(res.product.modulus).toBeCloseTo(5, 6);
    expect(res.modulusProductMatches).toBe(true);
    assertValidRawLatex(res.z1.latex, "z1.latex");
    assertValidRawLatex(res.product.latex, "product.latex");
    assertAllFinite(res, "complex");
  });

  it("handles zero and NaN/Infinity safely", () => {
    const res = analyzeComplexPlane({ a: Number.NaN, b: 0, c: Number.POSITIVE_INFINITY, d: 0 });
    assertAllFinite(res, "weird");
  });`,
  },
  {
    id: "parametric-polar",
    fileName: "parametricPolarLabMath.ts",
    analyzeExport: "analyzeParametricPolar",
    missionsExport: "PARAMETRIC_POLAR_MISSIONS",
    tier: 8,
    nodes: ["parametric-polar-curves", "vectors-polar-intro"],
    contractTs: `export type PolarCurveKind = "rose" | "limacon" | "circle";

export interface ParametricPolarParams {
  kind: PolarCurveKind;
  a: number; // amplitude/shift in [1, 4] step 0.5
  k: number; // integer petal freq in [1, 5] (for rose) or loop ratio b in [0, 4] (for limacon)
  thetaDeg: number; // probe angle in [0, 360] step 5
}

export interface PolarSamplePoint {
  thetaRad: number;
  r: number;
  x: number;
  y: number;
}

export interface ParametricPolarAnalysis {
  kind: PolarCurveKind;
  a: number;
  k: number;
  thetaDeg: number;
  thetaRad: number;
  rAtProbe: number;
  xAtProbe: number;
  yAtProbe: number;
  petalCount: number | null; // k if odd, 2*k if even for rose; null otherwise
  hasInnerLoop: boolean; // true for limacon when k > a
  equationLatex: string;
  samples: PolarSamplePoint[]; // >= 72 finite points around [0, 2*pi]
  summaryText: string;
}`,
    specNotes: `Model polar curves cleanly:
- "rose": r(theta) = a * cos(kInt * theta), where kInt = clamped integer in [1, 5]. petalCount = kInt % 2 === 1 ? kInt : 2 * kInt.
- "limacon": r(theta) = a + b * cos(theta), where b = clamped k in [0, 4]. hasInnerLoop = b > a.
- "circle": r(theta) = 2 * a * cos(theta).
- x = r * cos(theta), y = r * sin(theta).
- Generate 97 finite samples over [0, 2*pi].
- equationLatex: valid raw KaTeX (no $).`,
    invariantTestsTs: `
  it("computes rose petal count, limacon inner loop, and exact Cartesian probe point", () => {
    const rose3 = analyzeParametricPolar({ kind: "rose", a: 3, k: 3, thetaDeg: 0 });
    expect(rose3.petalCount).toBe(3);
    expect(rose3.rAtProbe).toBeCloseTo(3, 6);
    expect(rose3.xAtProbe).toBeCloseTo(3, 6);
    expect(rose3.yAtProbe).toBeCloseTo(0, 6);
    expect(rose3.samples.length).toBeGreaterThanOrEqual(72);

    const rose2 = analyzeParametricPolar({ kind: "rose", a: 2, k: 2, thetaDeg: 90 });
    expect(rose2.petalCount).toBe(4);
    expect(rose2.rAtProbe).toBeCloseTo(-2, 6);

    const lim = analyzeParametricPolar({ kind: "limacon", a: 1, k: 3, thetaDeg: 180 });
    expect(lim.hasInnerLoop).toBe(true);
    expect(lim.rAtProbe).toBeCloseTo(-2, 6);
    assertValidRawLatex(lim.equationLatex, "lim.eq");
    assertAllFinite(lim, "lim");
  });`,
  },
  {
    id: "law-sines-cosines",
    fileName: "lawSinesCosinesLabMath.ts",
    analyzeExport: "analyzeObliqueTriangle",
    missionsExport: "LAW_SINES_COSINES_MISSIONS",
    tier: 8,
    nodes: ["law-of-sines-cosines", "angles-triangles", "similar-triangles"],
    contractTs: `export interface ObliqueTriangleParams {
  a: number; // side a in [2, 10] step 0.5
  b: number; // side b in [2, 10] step 0.5
  angleCDeg: number; // included angle C in [20, 150] step 5
}

export interface ObliqueTriangleAnalysis {
  a: number;
  b: number;
  c: number; // computed by Law of Cosines
  angleADeg: number;
  angleBDeg: number;
  angleCDeg: number;
  area: number;
  circumradius: number;
  triangleKind: "acute" | "right" | "obtuse";
  vertices: readonly [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
  lawOfCosinesLatex: string;
  summaryText: string;
}`,
    specNotes: `SAS oblique triangle solver via Law of Cosines & Law of Sines:
- Clamp a, b in [2, 10]; angleCDeg in [20, 150].
- c = Math.sqrt(a*a + b*b - 2*a*b*Math.cos(C_rad)).
- Compute angleADeg and angleBDeg cleanly using Law of Cosines (Math.acos clamped to [-1, 1]) so A + B + C = 180 always!
- area = 0.5 * a * b * Math.sin(C_rad).
- circumradius = c / (2 * Math.sin(C_rad)).
- triangleKind: "right" if max angle within 0.25 deg of 90, "obtuse" if max angle > 90.25, else "acute".
- vertices: C at (0,0), B at (a,0), A at (b*cos(C), b*sin(C)).`,
    invariantTestsTs: `
  it("obeys Law of Cosines, Law of Sines, and 180-degree angle sum", () => {
    const right = analyzeObliqueTriangle({ a: 3, b: 4, angleCDeg: 90 });
    expect(right.c).toBeCloseTo(5, 6);
    expect(right.area).toBeCloseTo(6, 6);
    expect(right.triangleKind).toBe("right");
    expect(right.angleADeg + right.angleBDeg + right.angleCDeg).toBeCloseTo(180, 5);

    const obt = analyzeObliqueTriangle({ a: 4, b: 4, angleCDeg: 120 });
    expect(obt.c).toBeCloseTo(4 * Math.sqrt(3), 5);
    expect(obt.triangleKind).toBe("obtuse");
    expect(obt.angleADeg).toBeCloseTo(30, 5);
    expect(obt.angleBDeg).toBeCloseTo(30, 5);
    assertValidRawLatex(obt.lawOfCosinesLatex, "loc.latex");
    assertAllFinite(obt, "obt");
  });`,
  },
  {
    id: "binomial-dist",
    fileName: "binomialDistLabMath.ts",
    analyzeExport: "analyzeBinomialDist",
    missionsExport: "BINOMIAL_DIST_MISSIONS",
    tier: 7,
    nodes: ["binomial-probability-theorem", "expected-value-variance"],
    contractTs: `export interface BinomialDistParams {
  n: number; // integer trials in [1, 12]
  p: number; // success probability in [0.1, 0.9] step 0.05
  k: number; // highlighted count in [0, n]
}

export interface BinomialBar {
  k: number;
  prob: number;
  cumulative: number;
}

export interface BinomialDistAnalysis {
  n: number;
  p: number;
  k: number;
  exactProb: number; // P(X = k)
  cumulativeAtMost: number; // P(X <= k)
  cumulativeAtLeast: number; // P(X >= k)
  mean: number; // n * p
  variance: number; // n * p * (1 - p)
  stdDev: number;
  mode: number;
  bars: BinomialBar[]; // length n + 1, sum of prob == 1
  formulaLatex: string;
  summaryText: string;
}`,
    specNotes: `Exact binomial PMF & summary statistics:
- Clamp n to integer in [1, 12], p to [0.1, 0.9], k to integer in [0, n].
- Compute C(n, j) exactly via multiplicative loop.
- prob(j) = C(n, j) * p^j * (1 - p)^(n - j).
- mean = n * p, variance = n * p * (1 - p), stdDev = Math.sqrt(variance).
- mode = bar index with largest prob (lowest k on tie).
- formulaLatex: valid raw KaTeX (no $).`,
    invariantTestsTs: `
  it("computes exact binomial probabilities summing to 1 and exact mean/variance", () => {
    const fair = analyzeBinomialDist({ n: 4, p: 0.5, k: 2 });
    expect(fair.bars).toHaveLength(5);
    const total = fair.bars.reduce((s, b) => s + b.prob, 0);
    expect(total).toBeCloseTo(1, 8);
    expect(fair.exactProb).toBeCloseTo(6 / 16, 8);
    expect(fair.mean).toBeCloseTo(2, 8);
    expect(fair.variance).toBeCloseTo(1, 8);
    expect(fair.cumulativeAtMost + fair.cumulativeAtLeast - fair.exactProb).toBeCloseTo(1, 8);
    assertValidRawLatex(fair.formulaLatex, "binom.latex");
    assertAllFinite(fair, "binom");
  });`,
  },
  {
    id: "area-volume-integral",
    fileName: "areaVolumeIntegralLabMath.ts",
    analyzeExport: "analyzeAreaVolume",
    missionsExport: "AREA_VOLUME_MISSIONS",
    tier: 9,
    nodes: ["area-between-curves-volumes", "improper-integrals"],
    contractTs: `export type RegionPresetId = "parabola-line" | "sqrt-line" | "sine-flat";

export interface AreaVolumeParams {
  preset: RegionPresetId;
  upperBound: number; // b in [0.5, 3] step 0.25 (lower bound a = 0)
  axisShift: number; // horizontal revolution axis y = axisShift in [-2, 0] step 0.5
}

export interface RegionSliceSample {
  x: number;
  topY: number;
  bottomY: number;
}

export interface AreaVolumeAnalysis {
  preset: RegionPresetId;
  lowerBound: number; // 0
  upperBound: number;
  axisShift: number;
  area: number; // integral_0^b |f(x) - g(x)| dx
  diskVolume: number; // pi * integral_0^b ((top - axis)^2 - (bottom - axis)^2) dx
  samples: RegionSliceSample[]; // >= 32 points
  integralLatex: string;
  summaryText: string;
}`,
    specNotes: `Compute enclosed area and washer/disk volume of revolution around y = axisShift (<= 0):
- Presets on [0, b] (clamp upperBound in [0.5, 3], axisShift in [-2, 0]):
  - "parabola-line": f(x) = x, g(x) = 0.25 * x^2 (top = max(f,g), bottom = min(f,g))
  - "sqrt-line": f(x) = Math.sqrt(x), g(x) = 0.5 * x
  - "sine-flat": f(x) = Math.sin(x) + 0.5, g(x) = 0.5
- Compute area & diskVolume via high-resolution composite Simpson's rule (N = 200 subintervals) so results match analytical integrals to 6+ decimals!
- Generate 41 samples for SVG ribbon rendering.`,
    invariantTestsTs: `
  it("matches exact analytical area and disk volume to high precision", () => {
    // parabola-line on [0, 2]: int_0^2 (x - 0.25 x^2) dx = 2 - 2/3 = 4/3
    const res = analyzeAreaVolume({ preset: "parabola-line", upperBound: 2, axisShift: 0 });
    expect(res.area).toBeCloseTo(4 / 3, 4);
    // Washer volume around y=0: pi * int_0^2 (x^2 - x^4/16) dx = pi * (8/3 - 32/80) = pi * (8/3 - 2/5) = 34*pi/15
    expect(res.diskVolume).toBeCloseTo((34 * Math.PI) / 15, 4);
    expect(res.samples.length).toBeGreaterThanOrEqual(32);
    assertValidRawLatex(res.integralLatex, "av.latex");
    assertAllFinite(res, "av");
  });`,
  },
  {
    id: "ode-slope-field",
    fileName: "odeSlopeFieldLabMath.ts",
    analyzeExport: "analyzeOdeSlopeField",
    missionsExport: "ODE_SLOPE_FIELD_MISSIONS",
    tier: 9,
    nodes: ["separable-first-order-odes", "mean-value-theorem-curve-sketching"],
    contractTs: `export type OdePresetId = "exponential" | "logistic" | "linear-x";

export interface OdeSlopeFieldParams {
  preset: OdePresetId;
  k: number; // rate parameter in [-1.5, 1.5] step 0.25
  y0: number; // initial value y(0) in [-2, 3] step 0.5
}

export interface SlopeSegment {
  x: number;
  y: number;
  slope: number;
}

export interface SolutionPoint {
  x: number;
  y: number;
}

export interface OdeSlopeFieldAnalysis {
  preset: OdePresetId;
  k: number;
  y0: number;
  slopeAtOrigin: number;
  yAtOne: number; // solution value at x = 1
  isEquilibrium: boolean;
  odeLatex: string;
  solutionLatex: string;
  field: SlopeSegment[]; // 7x7 = 49 grid points over x,y in [-3, 3]
  curve: SolutionPoint[]; // >= 31 finite points clamped cleanly to [-6, 6]
  summaryText: string;
}`,
    specNotes: `Model separable first-order ODE slope fields and exact IVP trajectories (y(0) = y0):
- "exponential": dy/dx = k * y, exact y(x) = y0 * exp(k * x). Equilibrium if |y0| < 1e-9 or |k| < 1e-9.
- "logistic": dy/dx = k * y * (1 - y / 4), carrying capacity L = 4. Exact: if |y0| < 1e-9 -> 0; if |y0 - 4| < 1e-9 -> 4; else 4 / (1 + ((4 - y0) / y0) * exp(-k * x)) (clamp safely against pole blowup!).
- "linear-x": dy/dx = k * x, exact y(x) = y0 + 0.5 * k * x^2.
- Build 7x7 grid of slope segments for x, y in {-3, -2, -1, 0, 1, 2, 3}.
- Build 41 solution curve samples for x in [-3, 3], clamping y into [-6, 6] so SVG stays finite.`,
    invariantTestsTs: `
  it("matches exact exponential and linear-x ODE solutions and detects equilibria", () => {
    const exp = analyzeOdeSlopeField({ preset: "exponential", k: 1, y0: 2 });
    expect(exp.slopeAtOrigin).toBeCloseTo(2, 6);
    expect(exp.yAtOne).toBeCloseTo(2 * Math.E, 5);
    expect(exp.isEquilibrium).toBe(false);
    expect(exp.field).toHaveLength(49);

    const eq = analyzeOdeSlopeField({ preset: "exponential", k: 1, y0: 0 });
    expect(eq.isEquilibrium).toBe(true);
    expect(eq.yAtOne).toBeCloseTo(0, 6);

    const lin = analyzeOdeSlopeField({ preset: "linear-x", k: 2, y0: 1 });
    expect(lin.yAtOne).toBeCloseTo(2, 6);
    assertValidRawLatex(lin.odeLatex, "ode.latex");
    assertValidRawLatex(lin.solutionLatex, "sol.latex");
    assertAllFinite(lin, "lin");
  });`,
  },
  {
    id: "infinite-series",
    fileName: "infiniteSeriesLabMath.ts",
    analyzeExport: "analyzeInfiniteSeries",
    missionsExport: "INFINITE_SERIES_MISSIONS",
    tier: 9,
    nodes: ["infinite-series-convergence", "sequences-series"],
    contractTs: `export type SeriesKind = "geometric" | "p-series" | "alternating-p";

export interface InfiniteSeriesParams {
  kind: SeriesKind;
  param: number; // r in [-0.9, 1.2] step 0.1 for geometric; p in [0.5, 3] step 0.25 for p-series/alternating-p
  terms: number; // integer N in [1, 20]
}

export interface PartialSumStep {
  n: number;
  term: number;
  partialSum: number;
}

export interface InfiniteSeriesAnalysis {
  kind: SeriesKind;
  param: number;
  terms: number;
  converges: boolean;
  exactLimit: number | null; // 1/(1-r) for convergent geometric; pi^2/6 for p=2; ln(2) for alternating p=1; null if unknown/divergent
  nthTerm: number;
  partialSum: number;
  steps: PartialSumStep[]; // length N
  seriesLatex: string;
  convergenceReason: string;
  summaryText: string;
}`,
    specNotes: `Model infinite series partial sums and exact convergence tests:
- "geometric": sum_{n=0}^{N-1} r^n (clamp param to [-0.9, 1.2]). Converges iff |r| < 1; exactLimit = |r| < 1 ? 1 / (1 - r) : null.
- "p-series": sum_{n=1}^{N} 1 / n^p (clamp param to [0.5, 3]). Converges iff p > 1. exactLimit = Math.abs(p - 2) < 1e-6 ? Math.PI * Math.PI / 6 : null.
- "alternating-p": sum_{n=1}^{N} (-1)^(n-1) / n^p (clamp param to [0.5, 3]). Converges for all p > 0 by Alternating Series Test! exactLimit = Math.abs(p - 1) < 1e-6 ? Math.LN2 : null.
- Clamp terms to integer in [1, 20].`,
    invariantTestsTs: `
  it("computes exact geometric partial sums, limits, and p-series convergence", () => {
    const geo = analyzeInfiniteSeries({ kind: "geometric", param: 0.5, terms: 5 });
    expect(geo.converges).toBe(true);
    expect(geo.exactLimit).toBeCloseTo(2, 6);
    expect(geo.partialSum).toBeCloseTo(1 + 0.5 + 0.25 + 0.125 + 0.0625, 6);

    const divGeo = analyzeInfiniteSeries({ kind: "geometric", param: 1.1, terms: 5 });
    expect(divGeo.converges).toBe(false);
    expect(divGeo.exactLimit).toBeNull();

    const harm = analyzeInfiniteSeries({ kind: "p-series", param: 1, terms: 10 });
    expect(harm.converges).toBe(false);

    const altHarm = analyzeInfiniteSeries({ kind: "alternating-p", param: 1, terms: 10 });
    expect(altHarm.converges).toBe(true);
    expect(altHarm.exactLimit).toBeCloseTo(Math.LN2, 6);
    assertValidRawLatex(altHarm.seriesLatex, "series.latex");
    assertAllFinite(altHarm, "series");
  });`,
  },
  {
    id: "orthogonality-proj",
    fileName: "orthogonalityProjLabMath.ts",
    analyzeExport: "analyzeOrthogonalProjection",
    missionsExport: "ORTHOGONALITY_PROJ_MISSIONS",
    tier: 10,
    nodes: ["orthogonality-projections", "vector-spaces-span-basis", "gaussian-elimination-rref"],
    contractTs: `export interface OrthogonalityProjParams {
  ux: number; // in [-5, 5] step 0.5
  uy: number; // in [-5, 5] step 0.5
  vx: number; // in [-5, 5] step 0.5
  vy: number; // in [-5, 5] step 0.5
}

export interface OrthogonalityProjAnalysis {
  u: { x: number; y: number };
  v: { x: number; y: number };
  dotUV: number;
  vNormSq: number;
  scalarProj: number; // (u.v) / (v.v), 0 when v == 0
  proj: { x: number; y: number }; // scalarProj * v
  perp: { x: number; y: number }; // u - proj
  perpDotV: number; // must be ~0
  angleDeg: number; // angle between u and v in [0, 180]
  isOrthogonal: boolean;
  isParallel: boolean;
  formulaLatex: string;
  summaryText: string;
}`,
    specNotes: `2D orthogonal projection & Gram-Schmidt decomposition:
- Clamp ux, uy, vx, vy to [-5, 5].
- dotUV = ux*vx + uy*vy, vNormSq = vx*vx + vy*vy.
- If vNormSq < 1e-9: scalarProj = 0, proj = { x: 0, y: 0 }, perp = { x: ux, y: uy }, angleDeg = 0.
- Otherwise: scalarProj = dotUV / vNormSq, proj = { x: scalarProj*vx, y: scalarProj*vy }, perp = { x: ux - proj.x, y: uy - proj.y }.
- perpDotV = perp.x * vx + perp.y * vy (numerically ~0).
- isOrthogonal: vNormSq > 1e-9 && (ux*ux + uy*uy) > 1e-9 && Math.abs(dotUV) < 1e-6.
- isParallel: vNormSq > 1e-9 && (ux*ux + uy*uy) > 1e-9 && Math.abs(ux*vy - uy*vx) < 1e-6.`,
    invariantTestsTs: `
  it("satisfies exact orthogonal decomposition u = proj + perp with perp dot v = 0", () => {
    const res = analyzeOrthogonalProjection({ ux: 3, uy: 4, vx: 1, vy: 0 });
    expect(res.proj.x).toBeCloseTo(3, 6);
    expect(res.proj.y).toBeCloseTo(0, 6);
    expect(res.perp.x).toBeCloseTo(0, 6);
    expect(res.perp.y).toBeCloseTo(4, 6);
    expect(res.perpDotV).toBeCloseTo(0, 6);
    expect(res.isOrthogonal).toBe(false);

    const ortho = analyzeOrthogonalProjection({ ux: 2, uy: -3, vx: 3, vy: 2 });
    expect(ortho.isOrthogonal).toBe(true);
    expect(ortho.dotUV).toBeCloseTo(0, 6);
    expect(ortho.angleDeg).toBeCloseTo(90, 5);

    const zeroV = analyzeOrthogonalProjection({ ux: 2, uy: 3, vx: 0, vy: 0 });
    assertAllFinite(zeroV, "zeroV");
    assertValidRawLatex(ortho.formulaLatex, "ortho.latex");
  });`,
  },
];

function buildTrack6BSystemPrompt() {
  return `You are a Principal TypeScript & Math Academy Curriculum Engineer building pure deterministic interactive Concept Lab math engines + 30-second Playable Missions for **Malex**.

YOUR OUTPUT WILL BE COMPILED AND TESTED LIVE IMMEDIATELY:
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript, zero errors)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying:
    - Exact exported \`analyze*\` function and \`*_MISSIONS\` array (EXACTLY 3 missions with \`difficulty: 1\`, \`2\`, \`3\`, \`xpBonus: 15\`)
    - Exact mathematical invariants + zero NaN/Infinity leaks even on extreme/NaN inputs
    - \`checkWin(initialParams) === false\` and \`checkWin(solutionParams) === true\`
    - Every \`title\`, \`prompt\`, \`hint\`, \`insightBridge\`, \`summaryText\` passes real \`katex.renderToString(...)\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO \`$$\`, ZERO leading/trailing space inside \`$...$\`, ZERO test-prep names (no GED/SAT/ACT/AP).
    - Every \`*Latex\` field is raw KaTeX with ZERO \`$\` delimiters.

STRICT OUTPUT RULES:
- Output ONLY ONE complete fenced \`\`\`ts ... \`\`\` code block and ZERO prose outside it.
- ZERO React, ZERO DOM, ZERO \`Math.random()\`, ZERO external imports.`;
}

function buildTrack6BHarness(spec) {
  return `import { describe, expect, it } from "vitest";
import katex from "katex";
import { ${spec.analyzeExport}, ${spec.missionsExport} } from "./__GEN_STEM__";

${KATEX_HELPER_TS}

describe("Wave 6B Pure Math Engine: ${spec.id}", () => {
${spec.invariantTestsTs}

  it("exports exactly 3 escalating, solvable, KaTeX-clean built-in missions", () => {
    expect(Array.isArray(${spec.missionsExport})).toBe(true);
    expect(${spec.missionsExport}.length).toBe(3);
    expect(${spec.missionsExport}.map((m) => m.difficulty)).toEqual([1, 2, 3]);
    const ids = new Set<string>();
    for (const m of ${spec.missionsExport}) {
      expect(ids.has(m.id), "unique mission id").toBe(false);
      ids.add(m.id);
      expect(m.xpBonus).toBe(15);
      assertValidMathText(m.title, m.id + ".title");
      assertValidMathText(m.prompt, m.id + ".prompt");
      assertValidMathText(m.hint, m.id + ".hint");
      assertValidMathText(m.insightBridge, m.id + ".insightBridge");
      const initAnalysis = ${spec.analyzeExport}(m.initialParams);
      const solAnalysis = ${spec.analyzeExport}(m.solutionParams);
      assertAllFinite(initAnalysis, m.id + ".initAnalysis");
      assertAllFinite(solAnalysis, m.id + ".solAnalysis");
      assertValidMathText(initAnalysis.summaryText, m.id + ".init.summaryText");
      assertValidMathText(solAnalysis.summaryText, m.id + ".sol.summaryText");
      expect(m.checkWin(m.initialParams), m.id + ": initialParams must NOT already satisfy checkWin").toBe(false);
      expect(m.checkWin(m.solutionParams), m.id + ": solutionParams MUST satisfy checkWin").toBe(true);
    }
  });
});
`;
}

function buildTrack6BJobs() {
  return WAVE6B_ENGINES.map((spec) => {
    const userPrompt = `Build the pure deterministic Concept Lab math engine + 3 built-in 30s Playable Missions for Malex Lab \`${spec.id}\` (Tier ${spec.tier}, nodes: ${spec.nodes.join(", ")}).

EXACT REQUIRED EXPORTS:
1. \`export function ${spec.analyzeExport}(params): ...\`
2. \`export const ${spec.missionsExport}: readonly LabMission<...>[] = [ ... ];\` (EXACTLY 3 missions: difficulty 1, 2, 3; \`xpBonus: 15\`)
3. Define \`export interface LabMission<P>\` inline in the file (zero imports).

EXACT TYPESCRIPT CONTRACT:
\`\`\`ts
${spec.contractTs}
\`\`\`

MATHEMATICAL SPECIFICATION:
${spec.specNotes}

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`;

    return {
      job_id: `wave6b:engine:${spec.id}`,
      type: "wave6-lab-engine",
      node_id: spec.nodes[0],
      lab_kind: spec.id,
      tier: spec.tier,
      file_name: spec.fileName,
      export_name: spec.analyzeExport,
      secondary_export_name: spec.missionsExport,
      target_subdir: "src/features/deltamu/wave6Labs",
      harness_ts: buildTrack6BHarness(spec),
      messages: [
        { role: "system", content: buildTrack6BSystemPrompt() },
        { role: "user", content: userPrompt },
      ],
    };
  });
}

function main() {
  const jobs6A = buildTrack6AJobs();
  const jobs6B = buildTrack6BJobs();
  const allJobs = [...jobs6A, ...jobs6B];

  mkdirSync(outDir, { recursive: true });
  const jsonl = allJobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");
  console.log(`Exported ${allJobs.length} Wave 6 jobs to: ${outFile}`);
  console.log(`  - Track 6A (Wave 4 Forensic Audits): ${jobs6A.length} jobs`);
  console.log(`  - Track 6B (Pure *LabMath.ts Engines): ${jobs6B.length} jobs`);
  console.log(`  - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

main();
