#!/usr/bin/env node
/**
 * Wave 7 Exporter — 100% Concept Lab Coverage (Final 11 Labs -> 42 Labs / 90 of 90 Nodes / 126 Missions)
 * + 9 Foundations -> Calculus 1 Tier Sentinel Synthesis Boss Generators (Tiers 1..9)
 *
 * Outputs 20 closed-loop live-tested TypeScript jobs into:
 *   scripts/colab-factory/out/wave7_jobs.jsonl
 *
 *   - Track 7A (11 jobs, `wave7-lab-engine`):
 *       Pure deterministic `*LabMath.ts` engines + 3 built-in 30s Playable Missions
 *       covering all 30 remaining uncovered nodes (22 core + 8 Wave 4):
 *         1. placeValueZoomLabMath.ts       (T1-2 · Place Value, Decimals & Fraction Bridge)
 *         2. numberTheoryModLabMath.ts      (T1,8 · Euclidean GCD Tiling & Modular Clock)
 *         3. expressionTreeLabMath.ts       (T1,3-4 · PEMDAS Operator Tree & Rate Machine)
 *         4. inequalityIntervalLabMath.ts   (T5   · Inequality Ray & |x - c| Distance Bar)
 *         5. polygonCircleGeoLabMath.ts     (T6   · Polygon Area, Circle Unroll & Cylinder Net)
 *         6. coordinateGeoAngleLabMath.ts   (T6   · Distance, Midpoint, Pythagoras & Transversals)
 *         7. polynomialRootsLabMath.ts      (T7-8 · Polynomial Roots, Remainder & Asymptotes)
 *         8. vennInclusionLabMath.ts        (T8   · 3-Set Venn Inclusion-Exclusion & Atomic Regions)
 *         9. linearizationLhopitalLabMath.ts(T9   · Linearization, Newton's Method & L'Hopital Zoom)
 *        10. implicitRatesLabMath.ts        (T9   · Product Rule, Implicit Circle & Ladder Rates)
 *        11. integrationTechLabMath.ts      (T9   · u-Sub Stretch, IBP Area Swap & Partial Fractions)
 *
 *   - Track 7B (9 jobs, `wave7-sentinel-generator`):
 *       Dedicated multi-concept Tier Sentinel Synthesis Boss Generators for Tiers 1..9
 *       (strictly Foundations -> Calculus 1), live-verified across 100 problems each
 *       against real `checkMathAnswer`, real `katex`, distinct non-colliding choices,
 *       non-constant answers across seeds, and strictly digit-free Mentor diagnoses.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
const outFile = join(outDir, "wave7_jobs.jsonl");

// ============================================================================
// SHARED VITEST + KATEX + HYGIENE HELPERS EMBEDDED IN EVERY JOB HARNESS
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

// ============================================================================
// TRACK 7A — Final 11 Pure Deterministic `*LabMath.ts` Engines (30 Remaining Nodes)
// ============================================================================

const WAVE7A_ENGINES = [
  {
    id: "place-value-zoom",
    fileName: "placeValueZoomLabMath.ts",
    analyzeExport: "analyzePlaceValueZoom",
    missionsExport: "PLACE_VALUE_ZOOM_MISSIONS",
    tier: 1,
    nodes: ["place-value", "multi-digit-ops", "decimal-place-ops", "fractions-decimals-conv"],
    contractTs: `export interface PlaceValueZoomParams {
  whole: number; // integer in [0, 999]
  tenths: number; // integer in [0, 9]
  hundredths: number; // integer in [0, 9]
  shiftPow10: number; // integer in [-2, 2]
}

export interface PlaceContribution {
  placeName: string;
  placeValue: number;
  digit: number;
  contribution: number;
}

export interface PlaceValueZoomAnalysis {
  whole: number;
  tenths: number;
  hundredths: number;
  shiftPow10: number;
  baseValue: number;
  shiftedValue: number;
  fractionNum: number;
  fractionDen: number;
  fractionLatex: string;
  expandedLatex: string;
  contributions: PlaceContribution[];
  summaryText: string;
}`,
    specNotes: `Model base-10 place value, decimal-to-fraction equivalence, and power-of-10 shifting:
- Clamp and round whole to integer in [0, 999], tenths in [0, 9], hundredths in [0, 9], shiftPow10 in [-2, 2] (handle NaN/Infinity safely with defaults whole=12, tenths=5, hundredths=0, shiftPow10=0).
- baseValue = Number((whole + tenths * 0.1 + hundredths * 0.01).toFixed(2)).
- shiftedValue = Number((baseValue * Math.pow(10, shiftPow10)).toFixed(4)).
- Exact reduced fraction for baseValue: rawNum = whole * 100 + tenths * 10 + hundredths, rawDen = 100; divide both by gcd(rawNum, rawDen) so fractionDen >= 1. If fractionDen === 1, fractionLatex = String(fractionNum), else "\\\\dfrac{num}{den}".
- contributions: non-empty array listing place-value slots ("hundreds", "tens", "ones", "tenths", "hundredths") with their digit (0-9), placeValue (100, 10, 1, 0.1, 0.01), and exact contribution.
- expandedLatex: valid raw KaTeX showing expanded form (no $ delimiters).`,
    invariantTestsTs: `
  it("computes exact decimal, reduced fraction, power-of-10 shift, and contributions", () => {
    const res = analyzePlaceValueZoom({ whole: 34, tenths: 2, hundredths: 5, shiftPow10: 0 });
    expect(res.baseValue).toBeCloseTo(34.25, 6);
    expect(res.shiftedValue).toBeCloseTo(34.25, 6);
    expect(res.fractionNum).toBe(137);
    expect(res.fractionDen).toBe(4);
    expect(res.contributions.length).toBeGreaterThanOrEqual(5);
    assertValidRawLatex(res.fractionLatex, "fractionLatex");
    assertValidRawLatex(res.expandedLatex, "expandedLatex");
    assertAllFinite(res, "res1");

    const q = analyzePlaceValueZoom({ whole: 0, tenths: 7, hundredths: 5, shiftPow10: 1 });
    expect(q.baseValue).toBeCloseTo(0.75, 6);
    expect(q.fractionNum).toBe(3);
    expect(q.fractionDen).toBe(4);
    expect(q.shiftedValue).toBeCloseTo(7.5, 6);

    const tiny = analyzePlaceValueZoom({ whole: 1, tenths: 2, hundredths: 5, shiftPow10: -1 });
    expect(tiny.shiftedValue).toBeCloseTo(0.125, 6);
  });

  it("handles zero and NaN/Infinity inputs safely", () => {
    const z = analyzePlaceValueZoom({ whole: 0, tenths: 0, hundredths: 0, shiftPow10: 0 });
    expect(z.baseValue).toBe(0);
    expect(z.fractionNum).toBe(0);
    expect(z.fractionDen).toBe(1);
    assertValidRawLatex(z.expandedLatex, "zero.expandedLatex");
    const bad = analyzePlaceValueZoom({ whole: Number.NaN, tenths: Number.POSITIVE_INFINITY, hundredths: -5, shiftPow10: 99 });
    assertAllFinite(bad, "bad");
  });`,
  },
  {
    id: "number-theory-mod",
    fileName: "numberTheoryModLabMath.ts",
    analyzeExport: "analyzeNumberTheoryMod",
    missionsExport: "NUMBER_THEORY_MOD_MISSIONS",
    tier: 1,
    nodes: ["factors-multiples", "modular-arithmetic-number-theory"],
    contractTs: `export interface NumberTheoryModParams {
  a: number; // integer in [1, 48]
  b: number; // integer in [1, 48]
  modulus: number; // integer in [2, 16]
}

export interface EuclidStep {
  dividend: number;
  divisor: number;
  quotient: number;
  remainder: number;
}

export interface NumberTheoryModAnalysis {
  a: number;
  b: number;
  modulus: number;
  gcd: number;
  lcm: number;
  isCoprime: boolean;
  euclidSteps: EuclidStep[];
  aModM: number;
  bModM: number;
  sumModM: number;
  prodModM: number;
  modInverse: number | null; // inv in [1, modulus-1] when gcd(a, modulus) === 1, else null
  formulaLatex: string;
  summaryText: string;
}`,
    specNotes: `Model Euclidean GCD tiling, LCM, and modular clock arithmetic:
- Clamp and round a, b to integers in [1, 48] (default a=36, b=24) and modulus to integer in [2, 16] (default 7).
- Run Euclidean algorithm starting from (Math.max(a, b), Math.min(a, b)) down to remainder 0; push each step { dividend, divisor, quotient, remainder }.
- gcd = exact greatest common divisor; lcm = (a * b) / gcd; isCoprime = gcd === 1.
- aModM = a % modulus; bModM = b % modulus; sumModM = (a + b) % modulus; prodModM = (a * b) % modulus.
- modInverse: if gcd(a, modulus) === 1, return exact integer inv in [1, modulus - 1] such that (a * inv) % modulus === 1; otherwise return null.
- formulaLatex: raw KaTeX showing gcd/lcm and congruence (no $ delimiters).`,
    invariantTestsTs: `
  it("computes exact GCD, LCM, Euclidean steps, residues, and modular inverse", () => {
    const res = analyzeNumberTheoryMod({ a: 36, b: 24, modulus: 7 });
    expect(res.gcd).toBe(12);
    expect(res.lcm).toBe(72);
    expect(res.isCoprime).toBe(false);
    expect(res.aModM).toBe(1);
    expect(res.bModM).toBe(3);
    expect(res.sumModM).toBe(4);
    expect(res.prodModM).toBe(3);
    expect(res.modInverse).toBe(1);
    expect(res.euclidSteps.length).toBeGreaterThanOrEqual(2);
    expect(res.euclidSteps[res.euclidSteps.length - 1]?.remainder).toBe(0);
    assertValidRawLatex(res.formulaLatex, "res.formulaLatex");
    assertAllFinite(res, "res");

    const inv = analyzeNumberTheoryMod({ a: 5, b: 12, modulus: 12 });
    expect(inv.gcd).toBe(1);
    expect(inv.lcm).toBe(60);
    expect(inv.isCoprime).toBe(true);
    expect(inv.modInverse).toBe(5);
    expect((5 * (inv.modInverse ?? 0)) % 12).toBe(1);

    const noInv = analyzeNumberTheoryMod({ a: 6, b: 9, modulus: 12 });
    expect(noInv.modInverse).toBeNull();
  });

  it("handles NaN/Infinity safely", () => {
    const bad = analyzeNumberTheoryMod({ a: Number.NaN, b: -10, modulus: Number.POSITIVE_INFINITY });
    assertAllFinite(bad, "bad");
    expect(bad.gcd).toBeGreaterThanOrEqual(1);
    expect(bad.modulus).toBeGreaterThanOrEqual(2);
  });`,
  },
  {
    id: "expression-tree",
    fileName: "expressionTreeLabMath.ts",
    analyzeExport: "analyzeExpressionTree",
    missionsExport: "EXPRESSION_TREE_MISSIONS",
    tier: 4,
    nodes: ["order-of-ops", "algebra-expressions", "word-problem-modeling"],
    contractTs: `export type ExpressionTreeMode = "pemdas" | "nested-parens" | "linear-rate";

export interface ExpressionTreeParams {
  mode: ExpressionTreeMode;
  a: number; // integer in [-6, 6]
  b: number; // integer in [-6, 6]
  c: number; // integer in [-6, 6]
  x: number; // integer in [-5, 5]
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
  tableSamples: RateTableRow[]; // 5 integer points around x
  expressionLatex: string;
  summaryText: string;
}`,
    specNotes: `Model PEMDAS precedence, algebraic substitution, and linear rate modeling:
- Clamp/round a, b, c to integers in [-6, 6] and x to integer in [-5, 5] (default mode="pemdas", a=3, b=2, c=1, x=4).
- Exact formulas:
  * "pemdas":        correctValue = a + b * x + c;        naiveTrapValue = (a + b) * x + c.
  * "nested-parens": correctValue = a * (x + b) + c;      naiveTrapValue = a * x + b + c.
  * "linear-rate":   correctValue = a * x + b;            naiveTrapValue = b * x + a (swapping rate and fixed base).
- orderMatters = Math.abs(correctValue - naiveTrapValue) > 1e-9.
- steps: 2 or 3 ordered trace steps ending with value === correctValue.
- tableSamples: 5 integer inputs [0, 1, 2, 3, 4] (or x-2..x+2) evaluated under the active mode formula.
- expressionLatex: clean raw KaTeX (no $ delimiters, never "+ -").`,
    invariantTestsTs: `
  it("computes exact PEMDAS, nested-parens, and linear-rate values vs naive traps", () => {
    const p = analyzeExpressionTree({ mode: "pemdas", a: 3, b: 2, c: 1, x: 4 });
    expect(p.correctValue).toBe(12);
    expect(p.naiveTrapValue).toBe(21);
    expect(p.orderMatters).toBe(true);
    expect(p.steps.length).toBeGreaterThanOrEqual(2);
    expect(p.steps[p.steps.length - 1]?.value).toBe(12);
    expect(p.tableSamples.length).toBeGreaterThanOrEqual(5);
    assertValidRawLatex(p.expressionLatex, "p.latex");

    const n = analyzeExpressionTree({ mode: "nested-parens", a: 2, b: 3, c: -1, x: 4 });
    expect(n.correctValue).toBe(13);
    expect(n.naiveTrapValue).toBe(10);
    expect(n.orderMatters).toBe(true);
    assertValidRawLatex(n.expressionLatex, "n.latex");

    const r = analyzeExpressionTree({ mode: "linear-rate", a: 5, b: 4, c: 0, x: 3 });
    expect(r.correctValue).toBe(19);
    expect(r.naiveTrapValue).toBe(17);
    assertValidRawLatex(r.expressionLatex, "r.latex");
    assertAllFinite(r, "r");
  });

  it("handles NaN/Infinity safely", () => {
    const bad = analyzeExpressionTree({ mode: "pemdas", a: Number.NaN, b: Number.POSITIVE_INFINITY, c: 0, x: -99 });
    assertAllFinite(bad, "bad");
  });`,
  },
  {
    id: "inequality-interval",
    fileName: "inequalityIntervalLabMath.ts",
    analyzeExport: "analyzeInequalityInterval",
    missionsExport: "INEQUALITY_INTERVAL_MISSIONS",
    tier: 5,
    nodes: ["linear-inequalities", "absolute-value-equations"],
    contractTs: `export type InequalityIntervalMode = "linear-ineq" | "abs-less" | "abs-greater";

export interface InequalityIntervalParams {
  mode: InequalityIntervalMode;
  coeff: number; // integer in [-4, 4] excluding 0 (0 maps to 1)
  center: number; // in [-5, 5] step 0.5
  radius: number; // in [0, 6] step 0.5 (for linear-ineq acts as RHS constant in [-6, 6])
  inclusive: boolean;
}

export interface NumberLineCheck {
  x: number;
  satisfies: boolean;
}

export interface InequalityIntervalAnalysis {
  mode: InequalityIntervalMode;
  coeff: number;
  center: number;
  radius: number;
  inclusive: boolean;
  didSignFlip: boolean;
  leftEndpoint: number | null;
  rightEndpoint: number | null;
  intervalWidth: number | null; // 2*radius for abs-less and abs-greater, null for linear-ineq
  sampleChecks: NumberLineCheck[]; // integers -6..6
  inequalityLatex: string;
  intervalLatex: string;
  summaryText: string;
}`,
    specNotes: `Model linear inequalities (with negative-division sign flip) and absolute-value distance intervals:
- Sanitize coeff: clamp integer to [-4, 4]; if 0 or non-finite, use 1.
- Sanitize center to [-5, 5]. For "linear-ineq", sanitize radius (used as RHS constant) to [-6, 6]; for "abs-less"/"abs-greater", sanitize radius to [0, 6].
- Exact rules:
  * "linear-ineq": solves coeff * x + center <= radius (or < when !inclusive).
    - bound = (radius - center) / coeff.
    - didSignFlip = coeff < 0.
    - If coeff > 0: solution is x <= bound (or <) => leftEndpoint = null, rightEndpoint = bound.
    - If coeff < 0: solution is x >= bound (or >) => leftEndpoint = bound, rightEndpoint = null.
    - intervalWidth = null.
  * "abs-less": solves |x - center| <= radius (or < when !inclusive).
    - didSignFlip = false; leftEndpoint = center - radius; rightEndpoint = center + radius; intervalWidth = 2 * radius.
  * "abs-greater": solves |x - center| >= radius (or > when !inclusive).
    - didSignFlip = false; leftEndpoint = center - radius; rightEndpoint = center + radius; intervalWidth = 2 * radius.
- sampleChecks: for every integer x from -6 to 6 inclusive (13 items), compute satisfies: boolean directly from the exact inequality (using 1e-9 tolerance for inclusive, strict > 1e-9 for strict).
- inequalityLatex and intervalLatex: valid raw KaTeX (no $ delimiters).`,
    invariantTestsTs: `
  it("handles negative sign flip and exact absolute-value distance intervals", () => {
    // Clamping check (radius 10 clamps to 6): -2x + 4 <= 6 => x >= -1
    const lin = analyzeInequalityInterval({ mode: "linear-ineq", coeff: -2, center: 4, radius: 10, inclusive: true });
    expect(lin.radius).toBe(6);
    expect(lin.didSignFlip).toBe(true);
    // Exact negative sign flip: -2x + 4 <= 6 => -2x <= 2 => x >= -1
    const lin2 = analyzeInequalityInterval({ mode: "linear-ineq", coeff: -2, center: 4, radius: 6, inclusive: true });
    expect(lin2.didSignFlip).toBe(true);
    expect(lin2.leftEndpoint).toBeCloseTo(-1, 6);
    expect(lin2.rightEndpoint).toBeNull();
    expect(lin2.sampleChecks.find((p) => p.x === -1)?.satisfies).toBe(true);
    expect(lin2.sampleChecks.find((p) => p.x === -2)?.satisfies).toBe(false);
    expect(lin2.sampleChecks.find((p) => p.x === 2)?.satisfies).toBe(true);

    const less = analyzeInequalityInterval({ mode: "abs-less", coeff: 1, center: 2, radius: 3, inclusive: true });
    expect(less.leftEndpoint).toBeCloseTo(-1, 6);
    expect(less.rightEndpoint).toBeCloseTo(5, 6);
    expect(less.intervalWidth).toBeCloseTo(6, 6);
    expect(less.sampleChecks.find((p) => p.x === 2)?.satisfies).toBe(true);
    expect(less.sampleChecks.find((p) => p.x === 6)?.satisfies).toBe(false);

    const greater = analyzeInequalityInterval({ mode: "abs-greater", coeff: 1, center: 1, radius: 2, inclusive: false });
    expect(greater.sampleChecks.find((p) => p.x === 1)?.satisfies).toBe(false);
    expect(greater.sampleChecks.find((p) => p.x === 3)?.satisfies).toBe(false);
    expect(greater.sampleChecks.find((p) => p.x === 4)?.satisfies).toBe(true);
    expect(greater.sampleChecks.find((p) => p.x === -2)?.satisfies).toBe(true);
    assertValidRawLatex(less.inequalityLatex, "less.ineq");
    assertValidRawLatex(greater.intervalLatex, "greater.int");
    assertAllFinite(greater, "greater");
  });

  it("handles zero coeff and NaN safely", () => {
    const safe = analyzeInequalityInterval({ mode: "linear-ineq", coeff: 0, center: Number.NaN, radius: 2, inclusive: true });
    expect(safe.coeff).not.toBe(0);
    assertAllFinite(safe, "safe");
  });`,
  },
  {
    id: "polygon-circle-geo",
    fileName: "polygonCircleGeoLabMath.ts",
    analyzeExport: "analyzePolygonCircleGeo",
    missionsExport: "POLYGON_CIRCLE_GEO_MISSIONS",
    tier: 6,
    nodes: ["perimeter-area", "circles", "surface-area-volume"],
    contractTs: `export type GeoShapeMode = "polygon" | "circle" | "cylinder";

export interface PolygonCircleGeoParams {
  shape: GeoShapeMode;
  a: number; // base1 or radius in [1, 10] step 0.5
  b: number; // base2 (for trapezoid/rectangle) in [1, 10] step 0.5
  height: number; // height in [1, 10] step 0.5
}

export interface PolygonCircleGeoAnalysis {
  shape: GeoShapeMode;
  a: number;
  b: number;
  height: number;
  area: number; // polygon area, circle area, or cylinder base area
  perimeter: number; // polygon perimeter or circumference
  circumference: number | null;
  surfaceArea: number | null;
  volume: number | null;
  formulaLatex: string;
  summaryText: string;
}`,
    specNotes: `Model 2D polygon decomposition, circle circumference/area, and 3D cylinder surface area & volume:
- Clamp a, b, height to [1, 10] (defaults a=4, b=4, height=3).
- Exact formulas:
  * "polygon": isosceles trapezoid with bottom base a, top base b, height h (becomes a rectangle when a === b):
    - area = 0.5 * (a + b) * height
    - leg = Math.hypot((a - b) / 2, height)
    - perimeter = a + b + 2 * leg
    - circumference = null; surfaceArea = null; volume = null
  * "circle": radius r = a:
    - circumference = 2 * Math.PI * r
    - perimeter = circumference
    - area = Math.PI * r * r
    - surfaceArea = null; volume = null
  * "cylinder": radius r = a, height h = height:
    - circumference = 2 * Math.PI * r
    - perimeter = circumference
    - area = Math.PI * r * r (base area)
    - surfaceArea = 2 * Math.PI * r * (r + h)
    - volume = Math.PI * r * r * h
- formulaLatex: valid raw KaTeX (no $ delimiters).`,
    invariantTestsTs: `
  it("computes exact trapezoid/rectangle, circle, and cylinder measurements", () => {
    const rect = analyzePolygonCircleGeo({ shape: "polygon", a: 6, b: 6, height: 4 });
    expect(rect.area).toBeCloseTo(24, 6);
    expect(rect.perimeter).toBeCloseTo(20, 6);
    expect(rect.volume).toBeNull();

    const trap = analyzePolygonCircleGeo({ shape: "polygon", a: 8, b: 2, height: 4 });
    expect(trap.area).toBeCloseTo(20, 6);
    expect(trap.perimeter).toBeCloseTo(20, 6);

    const circ = analyzePolygonCircleGeo({ shape: "circle", a: 3, b: 1, height: 1 });
    expect(circ.circumference).toBeCloseTo(6 * Math.PI, 6);
    expect(circ.area).toBeCloseTo(9 * Math.PI, 6);

    const cyl = analyzePolygonCircleGeo({ shape: "cylinder", a: 3, b: 1, height: 5 });
    expect(cyl.volume).toBeCloseTo(45 * Math.PI, 6);
    expect(cyl.surfaceArea).toBeCloseTo(48 * Math.PI, 6);
    assertValidRawLatex(cyl.formulaLatex, "cyl.latex");
    assertAllFinite(cyl, "cyl");
  });

  it("handles NaN/negative inputs safely", () => {
    const safe = analyzePolygonCircleGeo({ shape: "cylinder", a: Number.NaN, b: -4, height: Number.POSITIVE_INFINITY });
    assertAllFinite(safe, "safe");
    expect(safe.area).toBeGreaterThan(0);
  });`,
  },
  {
    id: "coordinate-geo-angle",
    fileName: "coordinateGeoAngleLabMath.ts",
    analyzeExport: "analyzeCoordinateGeoAngle",
    missionsExport: "COORDINATE_GEO_ANGLE_MISSIONS",
    tier: 6,
    nodes: ["pythagorean-theorem", "distance-midpoint", "parallel-transversals"],
    contractTs: `export interface CoordinateGeoAngleParams {
  x1: number; // integer in [-5, 5]
  y1: number; // integer in [-5, 5]
  x2: number; // integer in [-5, 5]
  y2: number; // integer in [-5, 5]
  transversalDeg: number; // in [25, 155] step 5
}

export interface CoordinateGeoAngleAnalysis {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dx: number;
  dy: number;
  legA: number;
  legB: number;
  hypotenuseSq: number;
  distance: number;
  midpoint: { x: number; y: number };
  isPythagoreanTriple: boolean;
  transversalDeg: number;
  alternateInteriorDeg: number;
  coInteriorDeg: number;
  acuteAngleDeg: number;
  obtuseAngleDeg: number;
  formulaLatex: string;
  summaryText: string;
}`,
    specNotes: `Model coordinate distance/midpoint via Pythagorean leg squares alongside parallel-line transversal angles:
- Clamp/round x1, y1, x2, y2 to integers in [-5, 5] and transversalDeg to [25, 155].
- dx = x2 - x1; dy = y2 - y1; legA = Math.abs(dx); legB = Math.abs(dy).
- hypotenuseSq = dx * dx + dy * dy; distance = Math.hypot(dx, dy).
- midpoint = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 }.
- isPythagoreanTriple = legA > 0 && legB > 0 && Math.abs(distance - Math.round(distance)) < 1e-9.
- alternateInteriorDeg = transversalDeg; coInteriorDeg = 180 - transversalDeg.
- acuteAngleDeg = Math.min(transversalDeg, 180 - transversalDeg); obtuseAngleDeg = Math.max(transversalDeg, 180 - transversalDeg).
- formulaLatex: raw KaTeX showing distance/Pythagorean identity (no $ delimiters).`,
    invariantTestsTs: `
  it("computes exact Pythagorean distance, midpoint, triple detection, and transversal angles", () => {
    const res = analyzeCoordinateGeoAngle({ x1: 0, y1: 0, x2: 3, y2: 4, transversalDeg: 65 });
    expect(res.legA).toBe(3);
    expect(res.legB).toBe(4);
    expect(res.hypotenuseSq).toBe(25);
    expect(res.distance).toBeCloseTo(5, 6);
    expect(res.isPythagoreanTriple).toBe(true);
    expect(res.midpoint.x).toBeCloseTo(1.5, 6);
    expect(res.midpoint.y).toBeCloseTo(2, 6);
    expect(res.alternateInteriorDeg).toBe(65);
    expect(res.coInteriorDeg).toBe(115);
    expect(res.acuteAngleDeg + res.obtuseAngleDeg).toBeCloseTo(180, 6);
    assertValidRawLatex(res.formulaLatex, "res.latex");
    assertAllFinite(res, "res");

    const same = analyzeCoordinateGeoAngle({ x1: 2, y1: 2, x2: 2, y2: 2, transversalDeg: 90 });
    expect(same.distance).toBe(0);
    expect(same.isPythagoreanTriple).toBe(false);
  });

  it("handles NaN/Infinity safely", () => {
    const bad = analyzeCoordinateGeoAngle({ x1: Number.NaN, y1: 0, x2: 99, y2: -99, transversalDeg: Number.POSITIVE_INFINITY });
    assertAllFinite(bad, "bad");
  });`,
  },
  {
    id: "polynomial-roots",
    fileName: "polynomialRootsLabMath.ts",
    analyzeExport: "analyzePolynomialRoots",
    missionsExport: "POLYNOMIAL_ROOTS_MISSIONS",
    tier: 7,
    nodes: ["polynomial-operations", "polynomial-division-roots", "domain-range-asymptotes"],
    contractTs: `export type PolynomialRootsMode = "cubic-roots" | "rational-asymptote";

export interface PolynomialRootsParams {
  mode: PolynomialRootsMode;
  r1: number; // root or removable hole in [-4, 4] step 0.5
  r2: number; // root or numerator zero in [-4, 4] step 0.5
  r3: number; // third root or denominator pole in [-4, 4] step 0.5
  probeX: number; // evaluation probe in [-5, 5] step 0.5
}

export interface PolySamplePoint {
  x: number;
  y: number | null;
}

export interface PolynomialRootsAnalysis {
  mode: PolynomialRootsMode;
  r1: number;
  r2: number;
  r3: number;
  probeX: number;
  expandedCoeffs: [number, number, number, number]; // [1, b, c, d] for (x-r1)(x-r2)(x-r3)
  valueAtProbe: number | null; // P(probeX) or R(probeX) (null if at hole/pole)
  isRootAtProbe: boolean;
  verticalAsymptote: number | null;
  removableHoleX: number | null;
  horizontalAsymptote: number | null;
  samples: PolySamplePoint[]; // >= 41 samples over [-5, 5]
  equationLatex: string;
  summaryText: string;
}`,
    specNotes: `Model factored cubics (Remainder & Factor Theorems) and rational functions (holes vs vertical/horizontal asymptotes):
- Clamp r1, r2, r3 to [-4, 4] and probeX to [-5, 5] (defaults mode="cubic-roots", r1=-1, r2=2, r3=3, probeX=0).
- expandedCoeffs = [1, -(r1 + r2 + r3), r1 * r2 + r2 * r3 + r1 * r3, -(r1 * r2 * r3)].
- Exact rules:
  * "cubic-roots": P(x) = (x - r1)(x - r2)(x - r3).
    - valueAtProbe = (probeX - r1) * (probeX - r2) * (probeX - r3).
    - isRootAtProbe = Math.abs(valueAtProbe) < 1e-6.
    - verticalAsymptote = null; removableHoleX = null; horizontalAsymptote = null.
  * "rational-asymptote": R(x) = ((x - r1)(x - r2)) / ((x - r1)(x - r3)).
    - horizontalAsymptote = 1.
    - If Math.abs(r1 - r3) > 1e-6: removableHoleX = r1; verticalAsymptote = r3.
    - Else if Math.abs(r1 - r2) <= 1e-6: removableHoleX = r1; verticalAsymptote = null.
    - Else: removableHoleX = null; verticalAsymptote = r3.
    - At probeX: if Math.abs(probeX - r1) < 1e-6 or Math.abs(probeX - r3) < 1e-6, valueAtProbe = null; else valueAtProbe = (probeX - r2) / (probeX - r3).
    - isRootAtProbe = valueAtProbe !== null && Math.abs(valueAtProbe) < 1e-6.
- samples: 41 evenly spaced x values from -5 to 5; for rational mode set y = null when |x - r1| < 0.08 or |x - r3| < 0.12 or |y| > 20.
- equationLatex: valid raw KaTeX (no $ delimiters).`,
    invariantTestsTs: `
  it("satisfies Factor/Remainder Theorem for cubics and exact holes/asymptotes for rationals", () => {
    const cub = analyzePolynomialRoots({ mode: "cubic-roots", r1: -1, r2: 2, r3: 3, probeX: 2 });
    expect(cub.expandedCoeffs[0]).toBe(1);
    expect(cub.expandedCoeffs[1]).toBeCloseTo(-4, 6);
    expect(cub.expandedCoeffs[2]).toBeCloseTo(1, 6);
    expect(cub.expandedCoeffs[3]).toBeCloseTo(6, 6);
    expect(cub.valueAtProbe).toBeCloseTo(0, 6);
    expect(cub.isRootAtProbe).toBe(true);
    expect(cub.samples.length).toBeGreaterThanOrEqual(41);
    assertValidRawLatex(cub.equationLatex, "cub.latex");

    const cub0 = analyzePolynomialRoots({ mode: "cubic-roots", r1: -1, r2: 2, r3: 3, probeX: 0 });
    expect(cub0.valueAtProbe).toBeCloseTo(6, 6);
    expect(cub0.isRootAtProbe).toBe(false);

    const rat = analyzePolynomialRoots({ mode: "rational-asymptote", r1: 1, r2: -2, r3: 3, probeX: 5 });
    expect(rat.removableHoleX).toBeCloseTo(1, 6);
    expect(rat.verticalAsymptote).toBeCloseTo(3, 6);
    expect(rat.horizontalAsymptote).toBe(1);
    expect(rat.valueAtProbe).toBeCloseTo(3.5, 6);

    const atHole = analyzePolynomialRoots({ mode: "rational-asymptote", r1: 1, r2: -2, r3: 3, probeX: 1 });
    expect(atHole.valueAtProbe).toBeNull();
    assertValidRawLatex(rat.equationLatex, "rat.latex");
    assertAllFinite(rat, "rat");
  });

  it("handles NaN/Infinity safely", () => {
    const bad = analyzePolynomialRoots({ mode: "rational-asymptote", r1: Number.NaN, r2: 0, r3: Number.POSITIVE_INFINITY, probeX: 0 });
    assertAllFinite(bad, "bad");
  });`,
  },
  {
    id: "venn-inclusion",
    fileName: "vennInclusionLabMath.ts",
    analyzeExport: "analyzeVennInclusion",
    missionsExport: "VENN_INCLUSION_MISSIONS",
    tier: 8,
    nodes: ["logic-sets-proofs"],
    contractTs: `export interface VennInclusionParams {
  onlyA: number; // integer in [0, 12]
  onlyB: number; // integer in [0, 12]
  onlyC: number; // integer in [0, 12]
  abOnly: number; // integer in [0, 8]
  acOnly: number; // integer in [0, 8]
  bcOnly: number; // integer in [0, 8]
  abc: number; // integer in [0, 6]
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
}`,
    specNotes: `Model exact 3-set Inclusion-Exclusion parameterized by the 7 disjoint non-negative atomic Venn regions:
- Clamp/round onlyA, onlyB, onlyC to integers in [0, 12]; abOnly, acOnly, bcOnly to [0, 8]; abc to [0, 6].
- Derived cardinalities:
  * sizeA = onlyA + abOnly + acOnly + abc
  * sizeB = onlyB + abOnly + bcOnly + abc
  * sizeC = onlyC + acOnly + bcOnly + abc
  * sizeAB = abOnly + abc; sizeAC = acOnly + abc; sizeBC = bcOnly + abc
  * naiveSum = sizeA + sizeB + sizeC
  * pairwiseSum = sizeAB + sizeAC + sizeBC
  * unionSize = naiveSum - pairwiseSum + abc
  * twoSetUnionAB = sizeA + sizeB - sizeAB
  * atomicTotal = onlyA + onlyB + onlyC + abOnly + acOnly + bcOnly + abc
  * inclusionIdentityHolds = unionSize === atomicTotal
- formulaLatex: valid raw KaTeX showing the 3-set Inclusion-Exclusion count (no $ delimiters).`,
    invariantTestsTs: `
  it("always produces non-negative atomic regions satisfying exact 3-set inclusion-exclusion", () => {
    const res = analyzeVennInclusion({ onlyA: 5, onlyB: 4, onlyC: 3, abOnly: 2, acOnly: 1, bcOnly: 2, abc: 1 });
    expect(res.sizeA).toBe(9);
    expect(res.sizeB).toBe(9);
    expect(res.sizeC).toBe(7);
    expect(res.sizeAB).toBe(3);
    expect(res.sizeAC).toBe(2);
    expect(res.sizeBC).toBe(3);
    expect(res.naiveSum).toBe(25);
    expect(res.pairwiseSum).toBe(8);
    expect(res.unionSize).toBe(18);
    expect(res.twoSetUnionAB).toBe(15);
    expect(res.inclusionIdentityHolds).toBe(true);
    expect(res.unionSize).toBeLessThanOrEqual(res.naiveSum);
    assertValidRawLatex(res.formulaLatex, "res.latex");
    assertAllFinite(res, "res");
  });

  it("clamps negative and NaN region sizes safely to >= 0", () => {
    const bad = analyzeVennInclusion({ onlyA: -5, onlyB: Number.NaN, onlyC: 99, abOnly: -1, acOnly: 0, bcOnly: 0, abc: Number.POSITIVE_INFINITY });
    expect(bad.onlyA).toBe(0);
    expect(bad.inclusionIdentityHolds).toBe(true);
    assertAllFinite(bad, "bad");
  });`,
  },
  {
    id: "linearization-lhopital",
    fileName: "linearizationLhopitalLabMath.ts",
    analyzeExport: "analyzeLinearizationLhopital",
    missionsExport: "LINEARIZATION_LHOPITAL_MISSIONS",
    tier: 9,
    nodes: ["linear-approximation-differentials", "lhopital-indeterminate-limits"],
    contractTs: `export type LinearizationMode = "linearization" | "newton" | "lhopital";

export interface LinearizationLhopitalParams {
  mode: LinearizationMode;
  baseA: number; // anchor in [1, 4] step 0.5
  probeX: number; // probe in [0.5, 5] step 0.25
  k: number; // scale in [1, 4] step 0.5
}

export interface NewtonIterStep {
  step: number;
  x: number;
  fx: number;
  error: number;
}

export interface CurveSamplePoint {
  x: number;
  y: number;
}

export interface LinearizationLhopitalAnalysis {
  mode: LinearizationMode;
  baseA: number;
  probeX: number;
  k: number;
  exactValue: number;
  linearApprox: number;
  approxError: number;
  slopeAtAnchor: number;
  lhopitalLimit: number | null;
  newtonSteps: NewtonIterStep[]; // empty unless mode === "newton" (then 5 entries: steps 0..4)
  curveSamples: CurveSamplePoint[]; // >= 25 finite points
  formulaLatex: string;
  summaryText: string;
}`,
    specNotes: `Model Calculus 1 tangent linearization, Newton's method root convergence, and L'Hopital's 0/0 slope-ratio limit:
- Clamp baseA to [1, 4], probeX to [0.5, 5], k to [1, 4] (defaults mode="linearization", baseA=4, probeX=4.25, k=1).
- Exact formulas:
  * "linearization": f(x) = Math.sqrt(k * x) anchored at baseA.
    - fA = Math.sqrt(k * baseA); slopeAtAnchor = k / (2 * fA).
    - exactValue = Math.sqrt(k * probeX).
    - linearApprox = fA + slopeAtAnchor * (probeX - baseA).
    - approxError = Math.abs(exactValue - linearApprox).
    - lhopitalLimit = null; newtonSteps = [].
  * "newton": solves g(x) = x^2 - k * baseA = 0 starting at x0 = probeX for steps 0, 1, 2, 3, 4:
    - exactRoot = Math.sqrt(k * baseA).
    - x_{n+1} = 0.5 * (x_n + (k * baseA) / x_n).
    - newtonSteps has 5 entries (step 0..4) with { step, x, fx: x*x - k*baseA, error: Math.abs(x - exactRoot) }.
    - exactValue = exactRoot; linearApprox = newtonSteps[1].x; approxError = newtonSteps[4].error; slopeAtAnchor = 2 * probeX; lhopitalLimit = null.
  * "lhopital": evaluates lim_{x -> baseA} (exp(k*(x - baseA)) - 1) / (x - baseA) = k.
    - lhopitalLimit = k; slopeAtAnchor = k; linearApprox = k.
    - If Math.abs(probeX - baseA) < 1e-6: exactValue = k; else exactValue = (Math.exp(k * (probeX - baseA)) - 1) / (probeX - baseA).
    - approxError = Math.abs(exactValue - k); newtonSteps = [].
- curveSamples: >= 25 finite points over [0.5, 5] for plotting the active function.
- formulaLatex: valid raw KaTeX (no $ delimiters).`,
    invariantTestsTs: `
  it("computes exact linearization overestimate on sqrt, Newton convergence, and 0/0 L'Hopital limit", () => {
    const lin = analyzeLinearizationLhopital({ mode: "linearization", baseA: 4, probeX: 4.25, k: 1 });
    expect(lin.slopeAtAnchor).toBeCloseTo(0.25, 6);
    expect(lin.linearApprox).toBeCloseTo(2.0625, 6);
    expect(lin.exactValue).toBeCloseTo(Math.sqrt(4.25), 6);
    expect(lin.linearApprox).toBeGreaterThanOrEqual(lin.exactValue);
    expect(lin.curveSamples.length).toBeGreaterThanOrEqual(25);
    assertValidRawLatex(lin.formulaLatex, "lin.latex");

    const nw = analyzeLinearizationLhopital({ mode: "newton", baseA: 4, probeX: 1, k: 1 });
    expect(nw.newtonSteps).toHaveLength(5);
    expect(nw.exactValue).toBeCloseTo(2, 6);
    expect(nw.approxError).toBeLessThan(1e-4);

    const lh = analyzeLinearizationLhopital({ mode: "lhopital", baseA: 2, probeX: 2, k: 3 });
    expect(lh.lhopitalLimit).toBeCloseTo(3, 6);
    expect(lh.exactValue).toBeCloseTo(3, 6);
    expect(lh.approxError).toBeCloseTo(0, 6);
    assertAllFinite(lh, "lh");
  });

  it("handles NaN/Infinity safely", () => {
    const bad = analyzeLinearizationLhopital({ mode: "lhopital", baseA: Number.NaN, probeX: -10, k: Number.POSITIVE_INFINITY });
    assertAllFinite(bad, "bad");
  });`,
  },
  {
    id: "implicit-rates",
    fileName: "implicitRatesLabMath.ts",
    analyzeExport: "analyzeImplicitRates",
    missionsExport: "IMPLICIT_RATES_MISSIONS",
    tier: 9,
    nodes: ["product-quotient-rules", "implicit-logarithmic-diff", "related-rates-optimization"],
    contractTs: `export type ImplicitRatesMode = "product-rect" | "implicit-circle" | "ladder-rate";

export interface ImplicitRatesParams {
  mode: ImplicitRatesMode;
  a: number; // side u or x in [1, 6] step 0.5
  b: number; // side v or y in [1, 6] step 0.5
  rateA: number; // du/dt or dx/dt in [-3, 3] step 0.5
}

export interface ImplicitRatesAnalysis {
  mode: ImplicitRatesMode;
  a: number;
  b: number;
  rateA: number;
  area: number; // a * b
  radius: number; // Math.hypot(a, b)
  primaryRate: number; // dA/dt (product-rect), dy/dx (implicit-circle), or dy/dt (ladder-rate)
  secondaryMetric: number; // naive du*dv (product-rect), normal slope b/a (implicit-circle), or speed |dy/dt| (ladder-rate)
  constraintResidual: number; // 0 for exact geometric rate identity
  formulaLatex: string;
  summaryText: string;
}`,
    specNotes: `Model Product Rule expanding rectangle, implicit circle tangent slope, and sliding-ladder related rates:
- Clamp a, b to [1, 6] (strictly positive => zero division-by-zero!) and rateA to [-3, 3] (defaults mode="product-rect", a=4, b=3, rateA=2).
- Shared geometry: area = a * b; radius = Math.hypot(a, b).
- Exact mode rules:
  * "product-rect": rectangle u = a, v = b with du/dt = rateA, dv/dt = 1:
    - primaryRate = a * 1 + b * rateA (exact Product Rule dA/dt).
    - secondaryMetric = rateA * 1 (the naive du*dv trap).
    - constraintResidual = 0.
  * "implicit-circle": circle x^2 + y^2 = radius^2 at point (a, b):
    - primaryRate = -a / b (exact implicit tangent slope dy/dx).
    - secondaryMetric = b / a (radial normal slope).
    - constraintResidual = primaryRate * secondaryMetric + 1 (numerically 0).
  * "ladder-rate": ladder of fixed length L = radius with base x = a sliding at dx/dt = rateA, height y = b:
    - primaryRate = -(a / b) * rateA (exact related rate dy/dt).
    - secondaryMetric = Math.abs(primaryRate).
    - constraintResidual = a * rateA + b * primaryRate (numerically 0).
- formulaLatex: valid raw KaTeX (no $ delimiters).`,
    invariantTestsTs: `
  it("computes exact Product Rule, implicit circle tangent, and related-rates ladder velocities", () => {
    const prod = analyzeImplicitRates({ mode: "product-rect", a: 4, b: 3, rateA: 2 });
    expect(prod.area).toBeCloseTo(12, 6);
    expect(prod.primaryRate).toBeCloseTo(10, 6);
    expect(prod.secondaryMetric).toBeCloseTo(2, 6);
    assertValidRawLatex(prod.formulaLatex, "prod.latex");

    const circ = analyzeImplicitRates({ mode: "implicit-circle", a: 3, b: 4, rateA: 1 });
    expect(circ.radius).toBeCloseTo(5, 6);
    expect(circ.primaryRate).toBeCloseTo(-0.75, 6);
    expect(circ.constraintResidual).toBeCloseTo(0, 6);

    const lad = analyzeImplicitRates({ mode: "ladder-rate", a: 3, b: 4, rateA: 2 });
    expect(lad.radius).toBeCloseTo(5, 6);
    expect(lad.primaryRate).toBeCloseTo(-1.5, 6);
    expect(lad.constraintResidual).toBeCloseTo(0, 6);
    assertValidRawLatex(lad.formulaLatex, "lad.latex");
    assertAllFinite(lad, "lad");
  });

  it("handles NaN/negative inputs safely", () => {
    const bad = analyzeImplicitRates({ mode: "implicit-circle", a: 0, b: Number.NaN, rateA: Number.POSITIVE_INFINITY });
    assertAllFinite(bad, "bad");
    expect(bad.b).toBeGreaterThanOrEqual(1);
  });`,
  },
  {
    id: "integration-tech",
    fileName: "integrationTechLabMath.ts",
    analyzeExport: "analyzeIntegrationTech",
    missionsExport: "INTEGRATION_TECH_MISSIONS",
    tier: 9,
    nodes: [
      "u-substitution-integrals",
      "integration-by-parts",
      "partial-fractions-integration",
      "trig-integrals-substitution",
    ],
    contractTs: `export type IntegrationTechMode = "u-sub" | "ibp-area" | "partial-frac";

export interface IntegrationTechParams {
  mode: IntegrationTechMode;
  a: number; // lower bound in [0, 3] step 0.5
  b: number; // upper bound in [0.5, 4] step 0.5 (enforced b >= a + 0.5)
  k: number; // scale in [1, 3] step 0.5
}

export interface IntegralCurveSample {
  x: number;
  y: number;
}

export interface IntegrationTechAnalysis {
  mode: IntegrationTechMode;
  a: number;
  b: number;
  k: number;
  exactIntegral: number;
  componentA: number; // uLower (u-sub), uvBoundary (ibp-area), or part1Integral (partial-frac)
  componentB: number; // uUpper (u-sub), vDuIntegral (ibp-area), or part2Integral (partial-frac)
  identityResidual: number; // exact consistency check (~0)
  samples: IntegralCurveSample[]; // >= 25 finite points over [a, b]
  formulaLatex: string;
  summaryText: string;
}`,
    specNotes: `Model exact closed-form integration techniques with zero singularities:
- Clamp a to [0, 3], k to [1, 3], and clamp b to [Math.min(4, a + 0.5), 4] (if a >= 3.5, clamp a to 3 so b >= a + 0.5 always holds!).
- Exact formulas:
  * "u-sub": integral from a to b of 2*k*x*(k*x^2 + 1) dx via u = k*x^2 + 1, du = 2*k*x dx:
    - componentA = uLower = k * a * a + 1
    - componentB = uUpper = k * b * b + 1
    - exactIntegral = 0.5 * (componentB * componentB - componentA * componentA)
    - identityResidual = 0
  * "ibp-area": integral from a to b of k*x*exp(x) dx via u = k*x, dv = exp(x) dx:
    - componentA = uvBoundary = k * b * Math.exp(b) - k * a * Math.exp(a)
    - componentB = vDuIntegral = k * (Math.exp(b) - Math.exp(a))
    - exactIntegral = componentA - componentB
    - identityResidual = (exactIntegral + componentB) - componentA (numerically 0)
  * "partial-frac": integral from a to b of k / ((x + 1)(x + 2)) dx = k*(1/(x+1) - 1/(x+2)):
    - componentA = part1Integral = k * (Math.log(b + 1) - Math.log(a + 1))
    - componentB = part2Integral = -k * (Math.log(b + 2) - Math.log(a + 2))
    - exactIntegral = componentA + componentB
    - identityResidual = exactIntegral - k * Math.log(((b + 1) * (a + 2)) / ((a + 1) * (b + 2))) (numerically 0)
- samples: >= 25 evenly spaced points from a to b with exact integrand y(x).
- formulaLatex: valid raw KaTeX (no $ delimiters).`,
    invariantTestsTs: `
  it("computes exact u-sub, integration by parts, and partial-fraction integrals", () => {
    const usub = analyzeIntegrationTech({ mode: "u-sub", a: 0, b: 2, k: 1 });
    expect(usub.componentA).toBeCloseTo(1, 6);
    expect(usub.componentB).toBeCloseTo(5, 6);
    expect(usub.exactIntegral).toBeCloseTo(12, 6);
    expect(usub.samples.length).toBeGreaterThanOrEqual(25);
    assertValidRawLatex(usub.formulaLatex, "usub.latex");

    const ibp = analyzeIntegrationTech({ mode: "ibp-area", a: 0, b: 1, k: 1 });
    expect(ibp.componentA).toBeCloseTo(Math.E, 6);
    expect(ibp.componentB).toBeCloseTo(Math.E - 1, 6);
    expect(ibp.exactIntegral).toBeCloseTo(1, 6);
    expect(ibp.identityResidual).toBeCloseTo(0, 6);

    const pf = analyzeIntegrationTech({ mode: "partial-frac", a: 0, b: 1, k: 1 });
    expect(pf.exactIntegral).toBeCloseTo(Math.log(4 / 3), 6);
    expect(pf.identityResidual).toBeCloseTo(0, 6);
    assertValidRawLatex(pf.formulaLatex, "pf.latex");
    assertAllFinite(pf, "pf");
  });

  it("enforces b > a and handles NaN safely", () => {
    const inverted = analyzeIntegrationTech({ mode: "u-sub", a: 3, b: 1, k: Number.NaN });
    expect(inverted.b).toBeGreaterThan(inverted.a);
    assertAllFinite(inverted, "inverted");
  });`,
  },
];

function buildTrack7ASystemPrompt() {
  return `You are a Principal TypeScript & Math Academy Curriculum Engineer building pure deterministic interactive Concept Lab math engines + 30-second Playable Missions for **Malex** (Foundations -> Calculus 1 mastery platform).

YOUR OUTPUT WILL BE COMPILED AND TESTED LIVE IMMEDIATELY:
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript, zero errors)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying:
    - Exact exported \`analyze*\` function and \`*_MISSIONS\` array (EXACTLY 3 missions with literal \`difficulty: 1\`, \`2\`, \`3\` and \`xpBonus: 15\`)
    - Exact mathematical ground-truth invariants + zero NaN/Infinity leaks even on extreme/NaN inputs
    - \`checkWin(initialParams) === false\` and \`checkWin(solutionParams) === true\`
    - Every \`title\`, \`prompt\`, \`hint\`, \`insightBridge\`, \`summaryText\` passes real \`katex.renderToString(...)\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO \`$$\`, ZERO leading/trailing space inside \`$...$\`, ZERO test-prep names (no GED/SAT/ACT/AP).
    - Every \`*Latex\` field is raw KaTeX with ZERO \`$\` delimiters.

STRICT TYPESCRIPT & OUTPUT RULES:
- Define \`export interface LabMission<P>\` inline in the file with \`difficulty: 1 | 2 | 3;\` and \`xpBonus: number;\` (ZERO imports).
- Annotate \`export const *_MISSIONS: readonly LabMission<ParamsType>[] = [ ... ];\` so \`difficulty\` stays narrowed to \`1 | 2 | 3\`.
- Output ONLY ONE complete fenced \`\`\`ts ... \`\`\` code block and ZERO prose outside it.
- ZERO React, ZERO DOM, ZERO \`Math.random()\`, ZERO external imports.`;
}

function buildTrack7AHarness(spec) {
  return `import { describe, expect, it } from "vitest";
import katex from "katex";
import { ${spec.analyzeExport}, ${spec.missionsExport} } from "./__GEN_STEM__";

${KATEX_HELPER_TS}

describe("Wave 7A Pure Math Engine: ${spec.id}", () => {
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
      const diffCheck: 1 | 2 | 3 = m.difficulty;
      expect([1, 2, 3]).toContain(diffCheck);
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

function buildTrack7AJobs() {
  return WAVE7A_ENGINES.map((spec) => {
    const userPrompt = `Build the pure deterministic Concept Lab math engine + 3 built-in 30s Playable Missions for Malex Lab \`${spec.id}\` (Tier ${spec.tier}, nodes: ${spec.nodes.join(", ")}).

EXACT REQUIRED EXPORTS:
1. \`export interface LabMission<P> { id: string; difficulty: 1 | 2 | 3; xpBonus: number; title: string; prompt: string; hint: string; insightBridge: string; initialParams: P; solutionParams: P; checkWin: (params: P) => boolean; }\`
2. \`export function ${spec.analyzeExport}(params): ...\`
3. \`export const ${spec.missionsExport}: readonly LabMission<...>[] = [ ... ];\` (EXACTLY 3 missions: difficulty 1, 2, 3; \`xpBonus: 15\`; mission IDs prefixed with \`"${spec.id}-"\`)

EXACT TYPESCRIPT CONTRACT:
\`\`\`ts
${spec.contractTs}
\`\`\`

MATHEMATICAL SPECIFICATION:
${spec.specNotes}

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`;

    return {
      job_id: `wave7a:engine:${spec.id}`,
      type: "wave7-lab-engine",
      node_id: spec.nodes[0],
      lab_kind: spec.id,
      tier: spec.tier,
      file_name: spec.fileName,
      export_name: spec.analyzeExport,
      secondary_export_name: spec.missionsExport,
      target_subdir: "src/features/deltamu/wave7Labs",
      harness_ts: buildTrack7AHarness(spec),
      messages: [
        { role: "system", content: buildTrack7ASystemPrompt() },
        { role: "user", content: userPrompt },
      ],
    };
  });
}

// ============================================================================
// TRACK 7B — 9 Foundations -> Calculus 1 Tier Sentinel Synthesis Boss Generators
// ============================================================================

const WAVE7B_SENTINELS = [
  {
    tier: 1,
    slug: "tier1-arithmetic-sentinel",
    fileName: "tier1ArithmeticSentinel.ts",
    exportName: "createTier1ArithmeticSentinelGenerator",
    title: "Tier I · Arithmetic Fluency Synthesis",
    bossNodes: ["order-of-ops", "factors-multiples", "integers-negatives"],
    synthesisSpec: `Each problem genuinely combines AT LEAST TWO Tier I skills:
- Warm-up (difficulty 1, patternId "sentinel-t1-warmup"): Evaluate a signed expression with grouping and multiplication, e.g. \`a - b(c - d)\` where \`c - d < 0\` so subtracting a negative combines PEMDAS + signed integers. Format: \`evaluated-integer\`.
- Core (difficulty 2, patternId "sentinel-t1-core"): Find \`gcd(A, B) + lcm(C, D)\` or evaluate an expression whose operands are \`gcd(A, B)\` and a signed integer product (e.g. \`gcd(m*p, m*q) - k * (-r)\`), combining factor structure + order of operations + signed arithmetic. Format: \`evaluated-integer\`.
- Mastery (difficulty 3, patternId "sentinel-t1-mastery"): Multi-step synthesis combining GCF/LCM with nested signed PEMDAS, e.g. \`lcm(p, q) / gcd(p, q) + a * (b - c)^2\` with clean exact integer result. Format: \`evaluated-integer\`.`,
  },
  {
    tier: 2,
    slug: "tier2-rational-sentinel",
    fileName: "tier2RationalSentinel.ts",
    exportName: "createTier2RationalSentinelGenerator",
    title: "Tier II · Rational Number Synthesis",
    bossNodes: ["fractions-decimals-conv", "signed-arithmetic", "decimal-place-ops"],
    synthesisSpec: `Each problem synthesizes fractions, terminating decimals, and signed arithmetic:
- Warm-up (difficulty 1, patternId "sentinel-t2-warmup"): Convert a clean terminating decimal (e.g. \`0.25\`, \`0.75\`, \`0.2\`, \`0.4\`, \`0.6\`, \`0.8\`, \`1.25\`, \`1.5\`) and add/subtract a signed fraction with a different denominator, returning a reduced fraction via \`formatFrac\`. Format: \`simplified-fraction\`.
- Core (difficulty 2, patternId "sentinel-t2-core"): Evaluate \`|-d| - a/b\` or \`(-d) * (a/b) + c/b\` mixing negative decimals, absolute value, and fraction operations; return exact reduced fraction via \`formatFrac\`. Format: \`simplified-fraction\`.
- Mastery (difficulty 3, patternId "sentinel-t2-mastery"): Two-step rational synthesis combining decimal-to-fraction conversion, signed division of fractions, and exact reduction, e.g. \`(p/q - d) / (-r/s)\` yielding a clean reduced fraction via \`formatFrac\`. Format: \`simplified-fraction\`.`,
  },
  {
    tier: 3,
    slug: "tier3-proportional-sentinel",
    fileName: "tier3ProportionalSentinel.ts",
    exportName: "createTier3ProportionalSentinelGenerator",
    title: "Tier III · Proportional & Percent Synthesis",
    bossNodes: ["proportions", "percent-change", "word-problem-modeling"],
    synthesisSpec: `Each problem synthesizes proportions, rates, and percent change with exact integer answers:
- Warm-up (difficulty 1, patternId "sentinel-t3-warmup"): Scale a unit rate using a proportion, then apply a clean percentage increase/discount (e.g. 10%, 20%, 25%, 50%) chosen so the final result is an exact integer. Format: \`evaluated-integer\`.
- Core (difficulty 2, patternId "sentinel-t3-core"): Successive percent change (e.g. a price/quantity increases by \`p%\` and then decreases by \`q%\`, or scales proportionally and gets taxed), chosen from integer-yielding parameters. Include the classic naive-sum trap (\`p - q\`) as a MistakePattern! Format: \`evaluated-integer\`.
- Mastery (difficulty 3, patternId "sentinel-t3-mastery"): Reverse percent-change + proportion synthesis: given a post-change total after a \`p%\` discount or markup, recover the original unit rate and scale to \`k\` units (exact integer answer). Format: \`evaluated-integer\`.`,
  },
  {
    tier: 4,
    slug: "tier4-expressions-sentinel",
    fileName: "tier4ExpressionsSentinel.ts",
    exportName: "createTier4ExpressionsSentinelGenerator",
    title: "Tier IV · Pre-Algebra Expressions Synthesis",
    bossNodes: ["integer-exponents", "like-terms-distributive", "scientific-notation"],
    synthesisSpec: `Each problem synthesizes exponent laws, distributive simplification, and powers-of-ten structure:
- Warm-up (difficulty 1, patternId "sentinel-t4-warmup"): Simplify and evaluate a distributive expression combined with an integer exponent term at a given integer \`x\`, e.g. \`a(x - b) + c * x^2\`. Format: \`evaluated-integer\`.
- Core (difficulty 2, patternId "sentinel-t4-core"): Apply product/quotient/power exponent rules to simplify \`(b^m * b^n) / b^p\` and combine with a linear multiple \`k * b^q\` where \`m + n - p === q\` so like terms combine cleanly into an integer. Format: \`evaluated-integer\`.
- Mastery (difficulty 3, patternId "sentinel-t4-mastery"): Scientific-notation + exponent-law ratio: compute \`((a * 10^m)(b * 10^n)) / (c * 10^p)\` where \`(a*b)/c\` is an exact integer and \`m + n - p\` is in \`[0, 3]\`, returning the exact evaluated integer. Format: \`evaluated-integer\`.`,
  },
  {
    tier: 5,
    slug: "tier5-linear-systems-sentinel",
    fileName: "tier5LinearSystemsSentinel.ts",
    exportName: "createTier5LinearSystemsSentinelGenerator",
    title: "Tier V · Linear Systems & Quadratics Synthesis",
    bossNodes: ["linear-systems", "graphing-systems", "factoring-quadratics"],
    synthesisSpec: `Each problem synthesizes linear equations/systems, slope-intercept geometry, and quadratic factoring:
- Warm-up (difficulty 1, patternId "sentinel-t5-warmup"): Two lines \`y = m1*x + b1\` and \`y = m2*x + b2\` intersect at integer point \`(x0, y0)\`; find \`x0 + y0\` (or the slope of the line from the origin/another point through the intersection). Format: \`evaluated-integer\`.
- Core (difficulty 2, patternId "sentinel-t5-core"): Solve a 2x2 linear system to obtain integers \`(p, q)\`, then evaluate the sum or product of roots / value of the quadratic \`(x - p)(x - q)\` at a given \`x\`. Format: \`evaluated-integer\`.
- Mastery (difficulty 3, patternId "sentinel-t5-mastery"): Intersection of a parabola \`y = x^2 + bx + c\` and a horizontal or linear line \`y = mx + k\` engineered to factor into two distinct integer roots \`r1 < r2\`; ask for the larger root \`r2\` (or distance \`r2 - r1\`). Format: \`evaluated-integer\`.`,
  },
  {
    tier: 6,
    slug: "tier6-geometry-trig-sentinel",
    fileName: "tier6GeometryTrigSentinel.ts",
    exportName: "createTier6GeometryTrigSentinelGenerator",
    title: "Tier VI · Geometry, Trig & Probability Synthesis",
    bossNodes: ["pythagorean-theorem", "right-triangle-trig", "stats-probability"],
    synthesisSpec: `Each problem synthesizes Pythagorean triples, right-triangle trigonometry, and area/probability geometry:
- Warm-up (difficulty 1, patternId "sentinel-t6-warmup"): Given two legs of a scaled Pythagorean triple (e.g. \`(3k, 4k, 5k)\` or \`(5k, 12k, 13k)\` or \`(8k, 15k, 17k)\`), find the hypotenuse AND compute exact \`sin(theta)\` or \`cos(theta)\` as a reduced fraction via \`formatFrac\`. Format: \`simplified-fraction\`.
- Core (difficulty 2, patternId "sentinel-t6-core"): Similar right triangles + area synthesis: scale a Pythagorean right triangle by factor \`s\` and compute the perimeter or area of the scaled triangle (exact integer). Format: \`evaluated-integer\`.
- Mastery (difficulty 3, patternId "sentinel-t6-mastery"): Geometric probability + right-triangle / rectangle area synthesis: a right triangle (legs from a Pythagorean triple) sits inside a bounding rectangle or target grid; compute the exact probability a random point lands in the triangle or shaded complement via \`formatFrac\`. Format: \`simplified-fraction\`.`,
  },
  {
    tier: 7,
    slug: "tier7-functions-sentinel",
    fileName: "tier7FunctionsSentinel.ts",
    exportName: "createTier7FunctionsSentinelGenerator",
    title: "Tier VII · Algebra II Functions Synthesis",
    bossNodes: ["quadratic-formula", "exponentials-logarithms", "polynomial-operations"],
    synthesisSpec: `Each problem synthesizes quadratics, logarithms/exponentials, and polynomial structure:
- Warm-up (difficulty 1, patternId "sentinel-t7-warmup"): Combine log evaluation with quadratic substitution: let \`k = log_b(b^m)\` (e.g. \`log_2(8)\`, \`log_3(27)\`, etc.) and evaluate a quadratic \`P(k) = k^2 + pk + q\`. Format: \`evaluated-integer\`.
- Core (difficulty 2, patternId "sentinel-t7-core"): Solve a logarithmic/exponential equation \`b^(x - h) = b^m\` (or \`log_b(ax + c) = m\`) whose solution \`r\` is an integer, and use the Remainder Theorem to evaluate a polynomial at \`r\`. Format: \`evaluated-integer\`.
- Mastery (difficulty 3, patternId "sentinel-t7-mastery"): Solve a quadratic in \`u = log_b(x)\` or \`u = 2^x\` (e.g. \`(2^x)^2 - (p+q)*2^x + p*q = 0\` with \`p = 2^r1, q = 2^r2\`), asking for the sum of real solutions \`r1 + r2\` (exact integer). Format: \`evaluated-integer\`.`,
  },
  {
    tier: 8,
    slug: "tier8-precalc-sentinel",
    fileName: "tier8PrecalcSentinel.ts",
    exportName: "createTier8PrecalcSentinelGenerator",
    title: "Tier VIII · Precalculus Analysis Synthesis",
    bossNodes: ["trig-identities-equations", "domain-range-asymptotes", "function-composition-inverses"],
    synthesisSpec: `Each problem synthesizes unit-circle trig identities, rational asymptotes, and function composition/inverses:
- Warm-up (difficulty 1, patternId "sentinel-t8-warmup"): Evaluate a composite function \`f(g(x))\` where the inner function uses an exact unit-circle trig value (\`sin(pi/6)=1/2\`, \`cos(pi/3)=1/2\`, \`tan(pi/4)=1\`, \`cos(0)=1\`, \`sin(pi/2)=1\`) and the outer function is linear/quadratic, yielding an exact integer or reduced fraction via \`formatFrac\`. Format: \`simplified-fraction\` or \`evaluated-integer\`.
- Core (difficulty 2, patternId "sentinel-t8-core"): Given a rational function \`R(x) = (a*x + b) / (x - c)\`, find its vertical asymptote \`v = c\` and horizontal asymptote \`h = a\`, then compute \`f^(-1)(h + v)\` for an invertible linear function \`f(x)\` (or evaluate \`a*v + b\`). Exact integer answer. Format: \`evaluated-integer\`.
- Mastery (difficulty 3, patternId "sentinel-t8-mastery"): Given \`sin(theta) = p/r\` in Quadrant I from a Pythagorean triple \`(p, q, r)\`, use \`sin^2(theta) + cos^2(theta) = 1\` AND the double-angle identity \`sin(2*theta) = 2*sin(theta)*cos(theta)\` (or \`cos(2*theta) = cos^2 - sin^2\`) to return the exact reduced fraction via \`formatFrac\`. Format: \`simplified-fraction\`.`,
  },
  {
    tier: 9,
    slug: "tier9-calculus1-sentinel",
    fileName: "tier9Calculus1Sentinel.ts",
    exportName: "createTier9Calculus1SentinelGenerator",
    title: "Tier IX · Calculus 1 Core Mastery Synthesis",
    bossNodes: ["limits-continuity", "derivatives-power-chain", "derivative-applications", "definite-integrals", "u-substitution-integrals"],
    synthesisSpec: `STRICTLY Calculus 1 Core Synthesis (NO Calc 2 series/Taylor/IBP):
- Warm-up (difficulty 1, patternId "sentinel-t9-warmup"): Combine a removable-discontinuity / L'Hopital limit with tangent-line slope: find the slope \`f'(a)\` of a polynomial or power-chain function \`f(x) = (px + q)^2\` and compute the tangent-line linear approximation \`L(a + 1)\` (exact integer). Format: \`evaluated-integer\`.
- Core (difficulty 2, patternId "sentinel-t9-core"): Combine critical-point extrema + FTC definite integration: find the positive critical point \`c\` of a cubic \`f(x) = x^3 - 3*c^2*x + d\` (or quadratic vertex \`c\`), then evaluate \`int_0^c (2*k*x) dx\` (exact integer). Format: \`evaluated-integer\`.
- Mastery (difficulty 3, patternId "sentinel-t9-mastery"): Combine Chain Rule / u-Substitution with FTC: evaluate \`int_0^b 2*k*x*(k*x^2 + m) dx\` (exact integer for integer \`k, m, b\`) OR compute \`d/dx [ int_0^(a*x) (2*t + c) dt ]\` at \`x = x0\` using FTC Part 1 + Chain Rule (exact integer). Format: \`evaluated-integer\`.`,
  },
];

function buildTrack7BSystemPrompt() {
  return `You are a Principal TypeScript & Math Academy Curriculum Engineer building closed-book **Tier Sentinel Synthesis Boss Generators** for **Malex** (Foundations -> Calculus 1 mastery engine).

YOUR OUTPUT WILL BE COMPILED AND STRESS-TESTED LIVE ACROSS 100 PROBLEMS (25 seeds x 4 difficulty modes):
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript, zero errors)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying on ALL 100 live generated problems:
    - Canonical \`answer\` grades TRUE under Malex's REAL \`checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint)\`
    - \`choices\` has length 4, all 4 distinct, includes \`answer\`, ZERO \`" · alt "\`, ZERO \`$\` inside \`answer\` or \`choices\`, and ALL 3 distractors grade FALSE under \`checkMathAnswer\`
    - Distinct \`patternId\` per difficulty level (1, 2, 3) AND non-constant answers across 25 seeds (>= 3 distinct answers per difficulty level!)
    - \`mistakePatterns\` has >= 1 entry (aim for 2-3), every \`mistakePattern.answer\` grades FALSE under \`checkMathAnswer\`, and EVERY \`mistakePattern.diagnosis\` has **ZERO digits (0-9)** and is calm, specific, and non-spoiling
    - Every \`prompt\`, \`hint\`, \`steps[*]\`, and \`mistakePatterns[*].diagnosis\` passes REAL \`katex.renderToString(...)\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO \`$$\`, ZERO \`\\(\` or \`\\[\`, ZERO leading/trailing space inside \`$...$\`, ZERO test-prep framing (no GED/SAT/ACT/AP).

EXACT IMPORTS & SIGNATURE (file lives in \`src/features/deltamu/wave7Sentinels/\`):
\`\`\`ts
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
\`\`\`

RULES:
- NEVER call \`Math.random()\` — use ONLY the injected \`rng\` via \`tools.randInt\`, \`tools.pick\`, \`tools.makeChoices\`, \`tools.attachMentor\`, \`tools.formatFrac\`, \`tools.formatLinear\`.
- NEVER put raw \`$\` inside \`answer\`, \`acceptableAnswers\`, \`choices\`, or \`mistakePatterns[*].answer\`.
- NEVER put digits \`0-9\` inside \`mistakePatterns[*].diagnosis\` (write conceptual math prose, e.g. "Forgot to distribute the negative sign across the grouped difference.").
- Output ONLY ONE complete fenced \`\`\`ts ... \`\`\` code block with ZERO prose outside it.`;
}

function buildTrack7BHarness(spec) {
  return `import { describe, expect, it } from "vitest";
import katex from "katex";
import { checkMathAnswer } from "../answerCheck";
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import { formatLinear, makeChoices } from "../generators";
import type { GeneratedProblem, MistakePattern } from "../types";
import { ${spec.exportName} } from "./__GEN_STEM__";

${KATEX_HELPER_TS}

function makeRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFrac(num: number, den: number): string {
  if (den === 0) return "0";
  const sign = num * den < 0 ? -1 : 1;
  const g = gcd(num, den);
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  if (d === 1) return String(sign * n);
  return \`\${sign < 0 ? "-" : ""}\${n}/\${d}\`;
}

type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

const tools: CalcExpansionTools = {
  randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  },
  pick(rng, items) {
    return items[Math.floor(rng() * items.length)]!;
  },
  makeChoices,
  attachMentor(patternId, draft: ProblemDraft, mistakes: MistakePattern[]): ProblemDraft {
    const kept: MistakePattern[] = [];
    for (const m of mistakes) {
      if (!m.answer.trim()) continue;
      if (checkMathAnswer(m.answer, draft.answer, draft.acceptableAnswers, draft.formatConstraint)) continue;
      if (kept.some((existing) => checkMathAnswer(m.answer, existing.answer))) continue;
      kept.push(m);
    }
    return {
      ...draft,
      patternId,
      ...(kept.length > 0 ? { mistakePatterns: kept } : {}),
    };
  },
  formatFrac,
  formatLinear,
};

describe("Wave 7B Tier ${spec.tier} Sentinel Synthesis Boss Generator: ${spec.slug}", () => {
  it("passes 100 live problems (25 seeds x 4 levels) against real checkMathAnswer, KaTeX, and Mentor invariants", () => {
    const gen = ${spec.exportName}(tools);
    const levels: Array<DifficultyLevel | undefined> = [1, 2, 3, undefined];
    const patternIdsByLevel = new Map<DifficultyLevel, Set<string>>();
    const answersByLevel = new Map<DifficultyLevel, Set<string>>();

    for (const level of levels) {
      if (level !== undefined) {
        patternIdsByLevel.set(level, new Set());
        answersByLevel.set(level, new Set());
      }
      for (let seed = 1; seed <= 25; seed += 1) {
        const p = gen(makeRng(seed * 101 + ${spec.tier} * 31 + (level ?? 9)), level);
        const tag = \`${spec.slug} d=\${level ?? "any"} seed=\${seed}\`;

        expect(p.answer.includes("$"), tag + ": no $ in answer").toBe(false);
        expect(
          checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint),
          \`\${tag}: canonical answer "\${p.answer}" must self-grade true (constraint=\${p.formatConstraint})\`,
        ).toBe(true);

        expect(p.choices.length, tag + ": 4 choices").toBe(4);
        expect(new Set(p.choices).size, tag + ": 4 distinct choices").toBe(4);
        expect(p.choices.includes(p.answer), tag + ": choices include answer").toBe(true);
        for (const ch of p.choices) {
          expect(ch.includes(" · alt "), tag + ": no fallback alt choice").toBe(false);
          expect(ch.includes("$"), tag + ": no $ in choice").toBe(false);
          if (ch !== p.answer) {
            expect(
              checkMathAnswer(ch, p.answer, p.acceptableAnswers, p.formatConstraint),
              \`\${tag}: distractor "\${ch}" must grade false for "\${p.answer}"\`,
            ).toBe(false);
          }
        }

        const mps = p.mistakePatterns ?? [];
        expect(mps.length, tag + ": non-empty mistakePatterns").toBeGreaterThanOrEqual(1);
        for (const mp of mps) {
          expect(/\\d/.test(mp.diagnosis), \`\${tag}: digit leak in diagnosis "\${mp.diagnosis}"\`).toBe(false);
          expect(mp.answer.includes("$"), tag + ": no $ in mistake answer").toBe(false);
          expect(
            checkMathAnswer(mp.answer, p.answer, p.acceptableAnswers, p.formatConstraint),
            \`\${tag}: mistakePattern "\${mp.id}" must grade false\`,
          ).toBe(false);
          assertValidMathText(mp.diagnosis, \`\${tag}.mp.\${mp.id}\`);
        }

        assertValidMathText(p.prompt, tag + ".prompt");
        if (p.hint) assertValidMathText(p.hint, tag + ".hint");
        expect(p.steps.length, tag + ": non-empty steps").toBeGreaterThanOrEqual(1);
        p.steps.forEach((step, idx) => assertValidMathText(step, \`\${tag}.step[\${idx}]\`));

        if (level !== undefined) {
          expect(p.patternId, tag + ": patternId required").toBeTruthy();
          patternIdsByLevel.get(level)!.add(p.patternId!);
          answersByLevel.get(level)!.add(p.answer);
        }
      }
    }

    const p1 = [...patternIdsByLevel.get(1)!];
    const p2 = [...patternIdsByLevel.get(2)!];
    const p3 = [...patternIdsByLevel.get(3)!];
    expect(new Set([...p1, ...p2, ...p3]).size, "distinct patternIds across levels 1, 2, 3").toBeGreaterThanOrEqual(3);
    for (const lvl of [1, 2, 3] as const) {
      expect(answersByLevel.get(lvl)!.size, \`level \${lvl} must produce varied non-constant answers\`).toBeGreaterThanOrEqual(3);
    }
  });
});
`;
}

function buildTrack7BJobs() {
  return WAVE7B_SENTINELS.map((spec) => {
    const userPrompt = `Write the production Malex Tier ${spec.tier} Sentinel Synthesis Boss Generator:

REQUIRED EXPORT SIGNATURE:
- File: \`src/features/deltamu/wave7Sentinels/${spec.fileName}\`
- Export name: \`export function ${spec.exportName}(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft\`
- Tier Focus: **${spec.title}**
- Boss Nodes Synthesized: \`${spec.bossNodes.join("`, `")}\`

SYNTHESIS DESIGN SPECIFICATION:
${spec.synthesisSpec}

PRE-FLIGHT CHECKS:
1. Import ONLY from \`"../calcExpansionGenerators"\`, \`"../difficulty"\`, and \`"../types"\`.
2. Ensure \`difficulty === 1\` (Warm-up), \`2\` (Core), \`3\` (Mastery) each have a distinct \`patternId\`, produce >= 3 varied answers across seeds, and have clean non-colliding distractors (NEVER emit \`" · alt "\`).
3. Ensure EVERY \`mistakePatterns[*].diagnosis\` contains **ZERO digits (0-9)** and EVERY \`mistakePattern.answer\` is mathematically wrong.
4. Keep clean, readable, and under ~240 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`;

    return {
      job_id: `wave7b:sentinel:tier-${spec.tier}`,
      type: "wave7-sentinel-generator",
      node_id: spec.slug,
      tier: spec.tier,
      file_name: spec.fileName,
      export_name: spec.exportName,
      target_subdir: "src/features/deltamu/wave7Sentinels",
      harness_ts: buildTrack7BHarness(spec),
      messages: [
        { role: "system", content: buildTrack7BSystemPrompt() },
        { role: "user", content: userPrompt },
      ],
    };
  });
}

function main() {
  const jobs7A = buildTrack7AJobs();
  const jobs7B = buildTrack7BJobs();
  const allJobs = [...jobs7A, ...jobs7B];

  // Self-verify exact 30-node uncovered union with zero duplicates
  const coveredNodes = WAVE7A_ENGINES.flatMap((e) => e.nodes);
  const uniqueNodes = new Set(coveredNodes);
  if (coveredNodes.length !== 30 || uniqueNodes.size !== 30) {
    throw new Error(`Expected exactly 30 unique nodes in Track 7A, got ${coveredNodes.length} (${uniqueNodes.size} unique)`);
  }

  mkdirSync(outDir, { recursive: true });
  const jsonl = allJobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");
  console.log(`Exported ${allJobs.length} Wave 7 jobs to: ${outFile}`);
  console.log(`  - Track 7A (Final 11 Concept Lab Engines -> 90/90 = 100% coverage): ${jobs7A.length} jobs (${uniqueNodes.size} nodes)`);
  console.log(`  - Track 7B (Tiers 1-9 Foundations -> Calculus 1 Sentinel Bosses):   ${jobs7B.length} jobs`);
  console.log(`  - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

main();
