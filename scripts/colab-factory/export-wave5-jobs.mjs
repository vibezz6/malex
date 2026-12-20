#!/usr/bin/env node
/**
 * Wave 5 Exporter — Concept Lab 30s Playable Mission Packs (16 Existing Labs)
 * + 7 Pure Deterministic `*LabMath.ts` Engines for Malex Sprint 3 (P2.3).
 *
 * Outputs 23 closed-loop live-tested TypeScript jobs into:
 *   scripts/colab-factory/out/wave5_jobs.jsonl
 *
 * Each job embeds its own bespoke Vitest + KaTeX + mathematical-invariant
 * `harness_ts` so Colab V4 verifies every single module live with:
 *   1. 5ms Pre-`tsc` contract guard
 *   2. `npx tsc --noEmit` (strict TypeScript against real Malex types)
 *   3. `npx eslint --max-warnings 0`
 *   4. `npx vitest run` (real `conceptLabMath.ts` calls + real `katex` + math invariants)
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const outFile = join(outDir, "wave5_jobs.jsonl");
const conceptLabMathPath = join(root, "src/features/deltamu/conceptLabMath.ts");

const conceptLabLines = readFileSync(conceptLabMathPath, "utf8").split("\n");

function sliceConceptLab(startLine, endLine) {
  return conceptLabLines.slice(startLine - 1, endLine).join("\n").trim();
}

function toCamelCase(kebab) {
  const pascal = kebab
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join("");
  return pascal ? pascal[0].toLowerCase() + pascal.slice(1) : "";
}

function toConstPrefix(kebab) {
  return kebab.replace(/-/g, "_").toUpperCase();
}

/** Shared KaTeX + hygiene assertion block embedded inside every Vitest harness. */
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
    expect(math.startsWith(" "), \`\${label}: no leading space after opening $ ("\${math}")\`).toBe(false);
    expect(math.endsWith(" "), \`\${label}: no trailing space before closing $ ("\${math}")\`).toBe(false);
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
// TRACK 5A — 16 Existing Concept Lab Playable Mission Packs
// ============================================================================

const WAVE5A_LABS = [
  {
    kind: "slope",
    tier: 5,
    nodes: ["slope-intercept", "graphing-lines"],
    slice: [89, 144],
    importsFromParent: ["analyzeLinear"],
    paramsType: "{ m: number; b: number }",
    boundsDoc: "m in [-4, 4] step 0.5; b in [-5, 5] step 0.5",
    boundsCheckTs: `
function assertBounds(p: { m: number; b: number }, label: string): void {
  expect(p.m >= -4 && p.m <= 4 && Math.abs(p.m * 2 - Math.round(p.m * 2)) < 1e-9, label + " m").toBe(true);
  expect(p.b >= -5 && p.b <= 5 && Math.abs(p.b * 2 - Math.round(p.b * 2)) < 1e-9, label + " b").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): tune slope and intercept to hit a specific x-intercept or rising line. M2 (Target): create a falling line passing through a specific point or matching a given rise/run. M3 (Mastery): zero-slope horizontal line or steep negative slope with exact x-intercept.",
  },
  {
    kind: "parabola",
    tier: 5,
    nodes: ["factoring-quadratics", "quadratic-formula"],
    slice: [148, 244],
    importsFromParent: ["analyzeParabola", "PARABOLA_A_VALUES"],
    paramsType: "{ a: number; b: number; c: number }",
    boundsDoc: "a in [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2]; b in [-6, 6] integer; c in [-6, 6] integer",
    boundsCheckTs: `
const VALID_A = new Set([-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2]);
function assertBounds(p: { a: number; b: number; c: number }, label: string): void {
  expect(VALID_A.has(p.a), label + " a").toBe(true);
  expect(Number.isInteger(p.b) && p.b >= -6 && p.b <= 6, label + " b").toBe(true);
  expect(Number.isInteger(p.c) && p.c >= -6 && p.c <= 6, label + " c").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): tune a, b, c to get exactly 1 real root (tangent to x-axis, discriminant = 0). M2 (Target): open downward with a specific vertex (vx, vy). M3 (Mastery): produce two distinct integer real roots with specific sum/product or zero real roots (discriminant < 0).",
  },
  {
    kind: "unit-circle",
    tier: 8,
    nodes: ["unit-circle-radians", "trig-identities-equations"],
    slice: [268, 311],
    importsFromParent: ["analyzeUnitCircle"],
    paramsType: "{ degrees: number }",
    boundsDoc: "degrees in [0, 360] step 5 (special presets: 0, 30, 45, 60, 90, 135, 180, 270)",
    boundsCheckTs: `
function assertBounds(p: { degrees: number }, label: string): void {
  expect(p.degrees >= 0 && p.degrees <= 360 && p.degrees % 5 === 0, label + " degrees").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): match an exact Quadrant I special angle where sin or cos equals a target ratio. M2 (Target): enter Quadrant II or III where cos is negative and sin matches a target sign/magnitude. M3 (Mastery): hit an axis angle where tan is undefined or cos = -1, sin = 0.",
  },
  {
    kind: "limits",
    tier: 9,
    nodes: ["limits-continuity"],
    slice: [315, 363],
    importsFromParent: ["analyzeRemovableLimit"],
    paramsType: "{ a: number; x: number }",
    boundsDoc: "a in [-3, 3] integer; x in [a - 1.5, a + 1.5] with offset (x - a) in [-1.5, 1.5] step 0.05",
    boundsCheckTs: `
function assertBounds(p: { a: number; x: number }, label: string): void {
  expect(Number.isInteger(p.a) && p.a >= -3 && p.a <= 3, label + " a").toBe(true);
  const offset = p.x - p.a;
  expect(offset >= -1.5 - 1e-6 && offset <= 1.5 + 1e-6, label + " x offset").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): slide x right onto the removable hole at x = a so f(x) is undefined while the limit exists. M2 (Target): approach a chosen hole from the left within |x - a| <= 0.1 without landing on the hole. M3 (Mastery): choose a so the limit value L = 2a hits a specific target and bring |f(x) - L| < 0.1 while x != a.",
  },
  {
    kind: "secant-tangent",
    tier: 9,
    nodes: ["derivatives-power-chain"],
    slice: [367, 420],
    importsFromParent: ["analyzeSecantTangent"],
    paramsType: "{ x0: number; h: number }",
    boundsDoc: "x0 in [-2, 2] step 0.5; h in [-2, 2] step 0.05",
    boundsCheckTs: `
function assertBounds(p: { x0: number; h: number }, label: string): void {
  expect(p.x0 >= -2 && p.x0 <= 2 && Math.abs(p.x0 * 2 - Math.round(p.x0 * 2)) < 1e-9, label + " x0").toBe(true);
  expect(p.h >= -2 && p.h <= 2 && Math.abs(p.h * 20 - Math.round(p.h * 20)) < 1e-6, label + " h").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): shrink h close enough to 0 (with h != 0) so the secant slope is within 0.05 of the tangent slope. M2 (Target): move x0 so the tangent slope hits a target negative or positive value. M3 (Mastery): collapse h to 0 at a chosen x0 so secant equals exact tangent.",
  },
  {
    kind: "extrema",
    tier: 9,
    nodes: ["derivative-applications"],
    slice: [424, 465],
    importsFromParent: ["analyzeExtremaParabola"],
    paramsType: "{ x: number }",
    boundsDoc: "x in [0.5, 5.5] step 0.25 (curve f(x) = x^2 - 6x + 5, f'(x) = 2x - 6)",
    boundsCheckTs: `
function assertBounds(p: { x: number }, label: string): void {
  expect(p.x >= 0.5 && p.x <= 5.5 && Math.abs(p.x * 4 - Math.round(p.x * 4)) < 1e-9, label + " x").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): locate the exact stationary minimum where f'(x) = 0. M2 (Target): move to an interval where f is strictly decreasing with a specific negative slope. M3 (Mastery): find the exact right x-intercept where f(x) = 0 and f'(x) > 0.",
  },
  {
    kind: "riemann",
    tier: 9,
    nodes: ["definite-integrals"],
    slice: [469, 548],
    importsFromParent: ["analyzeRiemannSum"],
    paramsType: '{ curveId: "2x" | "x2"; a: number; b: number; n: number; rule: "left" | "midpoint" | "right" }',
    boundsDoc: 'curveId in ["2x", "x2"]; a in [0, 3] step 0.5; b in [a + 0.5, 4] step 0.5; n in [2, 32] step 2; rule in ["left", "midpoint", "right"]',
    boundsCheckTs: `
function assertBounds(p: { curveId: "2x" | "x2"; a: number; b: number; n: number; rule: "left" | "midpoint" | "right" }, label: string): void {
  expect(["2x", "x2"].includes(p.curveId), label + " curveId").toBe(true);
  expect(["left", "midpoint", "right"].includes(p.rule), label + " rule").toBe(true);
  expect(p.a >= 0 && p.a <= 3 && Math.abs(p.a * 2 - Math.round(p.a * 2)) < 1e-9, label + " a").toBe(true);
  expect(p.b >= p.a + 0.5 && p.b <= 4 && Math.abs(p.b * 2 - Math.round(p.b * 2)) < 1e-9, label + " b").toBe(true);
  expect(Number.isInteger(p.n) && p.n >= 2 && p.n <= 32 && p.n % 2 === 0, label + " n").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): switch to the Midpoint rule on f(x) = 2x to hit zero error immediately. M2 (Target): increase n on f(x) = x^2 so Riemann error drops below 0.25 on [0, 3]. M3 (Mastery): construct an exact definite integral area (e.g., exactArea = 9 on x^2) with tight approximation error.",
  },
  {
    kind: "fraction-bars",
    tier: 2,
    nodes: ["fraction-meaning", "fraction-add-sub", "fraction-mul-div"],
    slice: [590, 626],
    importsFromParent: ["analyzeFractionBars"],
    paramsType: "{ n: number; d: number; k: number }",
    boundsDoc: "d in [1, 12] integer; n in [0, d] integer; k in [1, 6] integer",
    boundsCheckTs: `
function assertBounds(p: { n: number; d: number; k: number }, label: string): void {
  expect(Number.isInteger(p.d) && p.d >= 1 && p.d <= 12, label + " d").toBe(true);
  expect(Number.isInteger(p.n) && p.n >= 0 && p.n <= p.d, label + " n").toBe(true);
  expect(Number.isInteger(p.k) && p.k >= 1 && p.k <= 6, label + " k").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): build an equivalent fraction to 1/2 using a larger denominator/multiplier k. M2 (Target): match a specific decimal value like 0.75 with scaled parts. M3 (Mastery): create a scaled equivalent of 2/3 whose scaled denominator is 12 or 18.",
  },
  {
    kind: "number-line",
    tier: 1,
    nodes: ["integers-negatives", "signed-arithmetic"],
    slice: [627, 660],
    importsFromParent: ["analyzeNumberLine"],
    paramsType: "{ start: number; jump: number }",
    boundsDoc: "start in [-12, 12] integer; jump in [-12, 12] integer",
    boundsCheckTs: `
function assertBounds(p: { start: number; jump: number }, label: string): void {
  expect(Number.isInteger(p.start) && p.start >= -12 && p.start <= 12, label + " start").toBe(true);
  expect(Number.isInteger(p.jump) && p.jump >= -12 && p.jump <= 12, label + " jump").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): use a negative jump from a positive start to cross zero and land at a target negative integer. M2 (Target): pair opposite integers (start != 0) that cancel to exact 0. M3 (Mastery): start below zero and leap right past zero by an exact total distance to land on a target positive integer.",
  },
  {
    kind: "ratio-tape",
    tier: 3,
    nodes: ["ratios-rates", "proportions", "percent-basics", "percent-change"],
    slice: [661, 767],
    importsFromParent: ["analyzeRatioTape"],
    paramsType: '{ a: number; b: number; scale: number; mode: "ratio" | "percent" | "change" }',
    boundsDoc: 'mode="ratio": a,b in [1,12], scale in [1,8]; mode="percent": a in [0,100], b in [1,200], scale in [1,5]; mode="change": a in [-100,200], b in [1,200], scale in [1,4] (all integers)',
    boundsCheckTs: `
function assertBounds(p: { a: number; b: number; scale: number; mode: "ratio" | "percent" | "change" }, label: string): void {
  expect(["ratio", "percent", "change"].includes(p.mode), label + " mode").toBe(true);
  expect(Number.isInteger(p.a) && Number.isInteger(p.b) && Number.isInteger(p.scale), label + " ints").toBe(true);
  if (p.mode === "ratio") {
    expect(p.a >= 1 && p.a <= 12 && p.b >= 1 && p.b <= 12 && p.scale >= 1 && p.scale <= 8, label).toBe(true);
  } else if (p.mode === "percent") {
    expect(p.a >= 0 && p.a <= 100 && p.b >= 1 && p.b <= 200 && p.scale >= 1 && p.scale <= 5, label).toBe(true);
  } else {
    expect(p.a >= -100 && p.a <= 200 && p.b >= 1 && p.b <= 200 && p.scale >= 1 && p.scale <= 4, label).toBe(true);
  }
}`,
    pedagogyHint:
      "M1 (Warm-up, ratio): scale a 2:3 ratio tape to reach a target total whole (e.g., 25). M2 (Target, percent): tune percent and base to yield an exact target part. M3 (Mastery, change): apply a percent decrease/increase to land on a specific ending value.",
  },
  {
    kind: "balance-scale",
    tier: 5,
    nodes: ["one-step-equations", "two-step-equations", "multi-step-equations"],
    slice: [768, 874],
    importsFromParent: ["initialBalance", "applyBalanceOp"],
    paramsType: '{ a: number; b: number; c: number; ops: ReadonlyArray<{ op: "add" | "subtract" | "multiply" | "divide"; value: number }> }',
    boundsDoc: "a in [-9, 9] nonzero integer; b in [-30, 30] integer; c in [-80, 80] integer; initialParams MUST have ops: []; solutionParams MUST have 1-3 ops that isolate x cleanly via ops.reduce(applyBalanceOp, initialBalance(a, b, c))",
    boundsCheckTs: `
function assertBounds(p: { a: number; b: number; c: number; ops: ReadonlyArray<{ op: string; value: number }> }, label: string): void {
  expect(Number.isInteger(p.a) && p.a >= -9 && p.a <= 9 && p.a !== 0, label + " a").toBe(true);
  expect(Number.isInteger(p.b) && p.b >= -30 && p.b <= 30, label + " b").toBe(true);
  expect(Number.isInteger(p.c) && p.c >= -80 && p.c <= 80, label + " c").toBe(true);
  expect(Array.isArray(p.ops), label + " ops").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): 1-step isolation (e.g., x + b = c). M2 (Target): 2-step isolation (e.g., 3x - 5 = 16 -> add 5, divide 3). M3 (Mastery): negative coefficient isolation (e.g., -2x + 7 = 15 -> subtract 7, divide -2). checkWin MUST verify the reduced BalanceState has isolated === true AND solution matches the target!",
  },
  {
    kind: "systems-lines",
    tier: 5,
    nodes: ["linear-systems", "graphing-systems"],
    slice: [875, 946],
    importsFromParent: ["analyzeSystemsLines"],
    paramsType: "{ m1: number; b1: number; m2: number; b2: number }",
    boundsDoc: "m1, m2 in [-4, 4] step 0.5; b1, b2 in [-6, 6] step 0.5",
    boundsCheckTs: `
function assertBounds(p: { m1: number; b1: number; m2: number; b2: number }, label: string): void {
  for (const m of [p.m1, p.m2]) {
    expect(m >= -4 && m <= 4 && Math.abs(m * 2 - Math.round(m * 2)) < 1e-9, label + " m").toBe(true);
  }
  for (const b of [p.b1, p.b2]) {
    expect(b >= -6 && b <= 6 && Math.abs(b * 2 - Math.round(b * 2)) < 1e-9, label + " b").toBe(true);
  }
}`,
    pedagogyHint:
      "M1 (Warm-up): intersect two lines at a specific lattice point (x, y). M2 (Target): create a parallel system (no solution, equal slopes, distinct intercepts). M3 (Mastery): make both lines coincident (infinitely many solutions) with a specific negative slope.",
  },
  {
    kind: "right-triangle",
    tier: 6,
    nodes: ["right-triangle-trig"],
    slice: [950, 1070],
    importsFromParent: ["analyzeRightTriangle"],
    paramsType: '{ degrees: number; preset?: "3-4-5" | "30" | "45" | "60" | null }',
    boundsDoc: 'degrees in [20, 70] integer; optional preset in ["3-4-5", "30", "45", "60", null]',
    boundsCheckTs: `
function assertBounds(p: { degrees: number; preset?: "3-4-5" | "30" | "45" | "60" | null }, label: string): void {
  expect(Number.isInteger(p.degrees) && p.degrees >= 20 && p.degrees <= 70, label + " degrees").toBe(true);
  if (p.preset !== undefined && p.preset !== null) {
    expect(["3-4-5", "30", "45", "60"].includes(p.preset), label + " preset").toBe(true);
  }
}`,
    pedagogyHint:
      "M1 (Warm-up): find the angle where opposite equals adjacent (tan = 1, 45°). M2 (Target): reach sin(theta) = 0.5 (30°). M3 (Mastery): dial a steep angle where tan(theta) > 1.7 (60°+) or match the 3-4-5 Pythagorean ratio.",
  },
  {
    kind: "exp-log",
    tier: 7,
    nodes: ["exponentials-logarithms"],
    slice: [1074, 1198],
    importsFromParent: ["analyzeExpLog"],
    paramsType: '{ x: number; base: 2 | "e" | 10 }',
    boundsDoc: 'x in [-2, 2] step 0.5; base in [2, "e", 10]',
    boundsCheckTs: `
function assertBounds(p: { x: number; base: 2 | "e" | 10 }, label: string): void {
  expect(p.x >= -2 && p.x <= 2 && Math.abs(p.x * 2 - Math.round(p.x * 2)) < 1e-9, label + " x").toBe(true);
  expect([2, "e", 10].includes(p.base), label + " base").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): tune x with base 2 so b^x = 4 (mirror point (4, 2) on log_2). M2 (Target): hit the universal anchor point (0, 1) where b^0 = 1 and log_b(1) = 0. M3 (Mastery): use a negative exponent (x = -2) with base 2 to see b^x = 0.25 reflected across y = x.",
  },
  {
    kind: "composition",
    tier: 8,
    nodes: ["function-composition-inverses"],
    slice: [1202, 1265],
    importsFromParent: ["analyzeComposition"],
    paramsType: '{ x: number; preset: "scale" | "shifts" | "twice" | "inverse" }',
    boundsDoc: 'x in [-2, 6] integer; preset in ["scale", "shifts", "twice", "inverse"]',
    boundsCheckTs: `
function assertBounds(p: { x: number; preset: "scale" | "shifts" | "twice" | "inverse" }, label: string): void {
  expect(Number.isInteger(p.x) && p.x >= -2 && p.x <= 6, label + " x").toBe(true);
  expect(["scale", "shifts", "twice", "inverse"].includes(p.preset), label + " preset").toBe(true);
}`,
    pedagogyHint:
      "M1 (Warm-up): switch to the inverse preset so f(g(x)) = x and g(f(x)) = x (zero order gap). M2 (Target): on the scale preset, see non-commutativity where f(g(x)) != g(f(x)) and hit a target output. M3 (Mastery): on shifts or twice, achieve a specific composed value.",
  },
  {
    kind: "radical-rational",
    tier: 7,
    nodes: ["rational-radical-expressions"],
    slice: [1528, 1664],
    importsFromParent: ["analyzeRadical", "analyzeRationalCancel"],
    paramsType:
      '{ mode: "radical"; k: number; leftover: number } | { mode: "rational"; p: number; preset: "difference" | "square"; probeX: number }',
    boundsDoc: 'mode="radical": k in [2, 7] integer, leftover in [1, 2, 3, 5, 6, 7, 10]; mode="rational": p in [2, 8] integer, preset in ["difference", "square"], probeX in [-8, 8] integer',
    boundsCheckTs: `
const VALID_LEFTOVERS = new Set([1, 2, 3, 5, 6, 7, 10]);
function assertBounds(
  p: { mode: "radical"; k: number; leftover: number } | { mode: "rational"; p: number; preset: "difference" | "square"; probeX: number },
  label: string,
): void {
  if (p.mode === "radical") {
    expect(Number.isInteger(p.k) && p.k >= 2 && p.k <= 7, label + " k").toBe(true);
    expect(VALID_LEFTOVERS.has(p.leftover), label + " leftover").toBe(true);
  } else {
    expect(Number.isInteger(p.p) && p.p >= 2 && p.p <= 8, label + " p").toBe(true);
    expect(["difference", "square"].includes(p.preset), label + " preset").toBe(true);
    expect(Number.isInteger(p.probeX) && p.probeX >= -8 && p.probeX <= 8, label + " probeX").toBe(true);
  }
}`,
    pedagogyHint:
      "M1 (Warm-up, radical): build a radicand whose square factor pulls out cleanly (e.g., sqrt(72) = 6*sqrt(2) or sqrt(50) = 5*sqrt(2)). M2 (Target, rational): probe directly on the removable hole where raw expression is undefined while simplified value exists. M3 (Mastery, rational square): hit the negative hole x = -p on (x+p)^2/(x+p).",
  },
];

function buildWave5AMissionHarness(spec, exportName) {
  return `import katex from "katex";
import { describe, expect, it } from "vitest";
import { ${exportName} } from "./__GEN_STEM__";

${KATEX_HELPER_TS}
${spec.boundsCheckTs.trim()}

describe("Wave 5A Mission Pack: ${spec.kind}", () => {
  it("exports 3 escalating, solvable, KaTeX-clean playable missions", () => {
    expect(Array.isArray(${exportName})).toBe(true);
    expect(${exportName}.length).toBe(3);

    const seenIds = new Set<string>();
    const diffs = ${exportName}.map((m) => m.difficulty);
    expect(diffs).toEqual([1, 2, 3]);

    for (const mission of ${exportName}) {
      expect(mission.id.trim().length).toBeGreaterThan(2);
      expect(seenIds.has(mission.id)).toBe(false);
      seenIds.add(mission.id);
      expect(mission.xpBonus).toBe(15);

      assertValidMathText(mission.title, \`\${mission.id}.title\`);
      assertValidMathText(mission.prompt, \`\${mission.id}.prompt\`);
      assertValidMathText(mission.hint, \`\${mission.id}.hint\`);
      assertValidMathText(mission.insightBridge, \`\${mission.id}.insightBridge\`);

      assertBounds(mission.initialParams, \`\${mission.id}.initialParams\`);
      assertBounds(mission.solutionParams, \`\${mission.id}.solutionParams\`);

      expect(
        mission.checkWin(mission.initialParams),
        \`\${mission.id}: initialParams must NOT already satisfy checkWin\`,
      ).toBe(false);
      expect(
        mission.checkWin(mission.solutionParams),
        \`\${mission.id}: solutionParams MUST satisfy checkWin\`,
      ).toBe(true);
    }
  });
});
`;
}

function buildWave5ASystemPrompt() {
  return `You are a Principal TypeScript & Math Academy Curriculum Engineer building 30-second interactive Concept Lab Playable Missions for **Malex**.

YOUR OUTPUT WILL BE COMPILED AND TESTED LIVE IMMEDIATELY:
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript against real \`../conceptLabMath\`)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying:
    - Exactly 3 missions with \`difficulty: 1\`, \`2\`, \`3\` and unique \`id\`s
    - \`xpBonus: 15\` on every mission
    - \`initialParams\` and \`solutionParams\` stay strictly inside the real UI slider bounds
    - \`checkWin(initialParams) === false\` (never starts solved!)
    - \`checkWin(solutionParams) === true\` (provably solved via real \`../conceptLabMath\` functions!)
    - Every \`title\`, \`prompt\`, \`hint\`, \`insightBridge\` passes real \`katex.renderToString(...)\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO \`$$\`, ZERO leading/trailing space inside \`$...$\` (NEVER write \`$ x = 2$\`), ZERO test-prep names (no GED/SAT/ACT/AP).

STRICT OUTPUT RULES:
- Output ONLY ONE complete fenced \`\`\`ts ... \`\`\` code block and ZERO prose outside it.
- NEVER call \`Math.random()\`.
- Import ONLY the needed functions from \`"../conceptLabMath"\`.
- Define \`export interface LabMission<P>\` inline in the module (do not import missing files).
- Use floating-point tolerances like \`Math.abs(a - b) < 1e-6\` when comparing non-integer floats from analysis results.`;
}

function createWave5AJob(spec) {
  const stem = `${toCamelCase(spec.kind)}Missions`;
  const fileName = `${stem}.ts`;
  const exportName = `${toConstPrefix(spec.kind)}_MISSIONS`;
  const realSlice = sliceConceptLab(spec.slice[0], spec.slice[1]);
  const importsList = spec.importsFromParent.join(", ");

  const userPrompt = `Build the 30-second Playable Mission Pack for Malex Concept Lab \`${spec.kind}\` (Tier ${spec.tier}, nodes: ${spec.nodes.join(", ")}).

EXACT REQUIRED FILE & EXPORT CONTRACT:
\`\`\`ts
import { ${importsList} } from "../conceptLabMath";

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

export type Params = ${spec.paramsType};

export const ${exportName}: readonly LabMission<Params>[] = [
  // 3 missions: difficulty 1 (Warm-up), 2 (Target), 3 (Mastery)
];
\`\`\`

REAL UI SLIDER BOUNDS (BOTH \`initialParams\` AND \`solutionParams\` MUST STAY STRICTLY WITHIN THESE):
${spec.boundsDoc}

PEDAGOGICAL DESIGN GUIDANCE:
${spec.pedagogyHint}

REAL \`src/features/deltamu/conceptLabMath.ts\` IMPLEMENTATION FOR THIS LAB:
\`\`\`ts
${realSlice}
\`\`\`

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`;

  return {
    job_id: `wave5a:missions:${spec.kind}`,
    type: "wave5-lab-missions",
    node_id: spec.nodes[0],
    lab_kind: spec.kind,
    tier: spec.tier,
    file_name: fileName,
    export_name: exportName,
    target_subdir: "src/features/deltamu/wave5Labs",
    harness_ts: buildWave5AMissionHarness(spec, exportName),
    messages: [
      { role: "system", content: buildWave5ASystemPrompt() },
      { role: "user", content: userPrompt },
    ],
  };
}

// ============================================================================
// TRACK 5B — 7 New Pure Deterministic `*LabMath.ts` Engines + Built-In Missions
// ============================================================================

const WAVE5B_ENGINES = [
  {
    id: "exponent-power",
    fileName: "exponentPowerLabMath.ts",
    analyzeExport: "analyzeExponentPower",
    missionsExport: "EXPONENT_POWER_MISSIONS",
    tier: 4,
    nodes: ["exponents-roots", "integer-exponents", "scientific-notation"],
    contractTs: `export type ExponentLawMode = "product" | "quotient" | "power" | "negative";

export interface ExponentPowerParams {
  base: 2 | 3 | 4 | 5 | 10;
  m: number; // integer in [-4, 6]
  n: number; // integer in [-4, 6] (ignored or multiplier in power/negative)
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
}`,
    specNotes: `Compute exact exponent laws cleanly:
- "product": b^m * b^n = b^(m + n)
- "quotient": b^m / b^n = b^(m - n)
- "power": (b^m)^n = b^(m * n) (clamp n to [-3, 4] inside analysis so combinedExponent stays within [-12, 12] and exact integers stay safe!)
- "negative": b^(-|m|) = 1 / b^(|m|) where combinedExponent = -Math.abs(m)
- Ensure exactNumerator and exactDenominator are positive reduced integers (when combinedExponent >= 0: num = base^k, den = 1; when combinedExponent < 0: num = 1, den = base^|k|). Clamp combinedExponent into [-12, 12] for exactNumerator/exactDenominator safety so zero Infinity/NaN ever occurs.
- numericValue = exactNumerator / exactDenominator.
- scientificMantissa in [1, 10) and integer scientificExponent such that mantissa * 10^scientificExponent approximates numericValue.
- factorNodes: visual bars/tokens (at most 16 items) showing numerator, denominator, and canceled pairs for quotient/negative laws.
- equationLatex & simplifiedLatex: valid raw KaTeX (NO $ delimiters).`,
    invariantTestsTs: `
  it("obeys exact exponent product, quotient, power, and negative laws", () => {
    const prod = analyzeExponentPower({ base: 2, m: 3, n: 4, mode: "product" });
    expect(prod.combinedExponent).toBe(7);
    expect(prod.exactNumerator).toBe(128);
    expect(prod.exactDenominator).toBe(1);
    expect(prod.numericValue).toBeCloseTo(128, 8);
    assertValidRawLatex(prod.equationLatex, "prod.eq");
    assertValidRawLatex(prod.simplifiedLatex, "prod.simp");

    const quot = analyzeExponentPower({ base: 3, m: 2, n: 5, mode: "quotient" });
    expect(quot.combinedExponent).toBe(-3);
    expect(quot.exactNumerator).toBe(1);
    expect(quot.exactDenominator).toBe(27);
    expect(quot.numericValue).toBeCloseTo(1 / 27, 8);

    const pow = analyzeExponentPower({ base: 2, m: 3, n: 2, mode: "power" });
    expect(pow.combinedExponent).toBe(6);
    expect(pow.exactNumerator).toBe(64);

    const neg = analyzeExponentPower({ base: 5, m: 2, n: 0, mode: "negative" });
    expect(neg.combinedExponent).toBe(-2);
    expect(neg.exactNumerator).toBe(1);
    expect(neg.exactDenominator).toBe(25);
  });

  it("handles extreme and NaN/Infinity inputs without NaN/Infinity leaks", () => {
    const weird = analyzeExponentPower({ base: 10, m: Number.NaN, n: Number.POSITIVE_INFINITY, mode: "quotient" });
    assertAllFinite(weird, "weird");
  });`,
  },
  {
    id: "area-tile-factor",
    fileName: "areaTileFactorLabMath.ts",
    analyzeExport: "analyzeAreaTileFactor",
    missionsExport: "AREA_TILE_FACTOR_MISSIONS",
    tier: 5,
    nodes: ["like-terms-distributive", "factoring-quadratics", "completing-the-square"],
    contractTs: `export interface AreaTileFactorParams {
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
}`,
    specNotes: `Model the geometric area-tile identity (x + p)(x + q) = x^2 + (p + q)x + pq:
- Clamp p, q to integers in [-6, 6].
- b = p + q, c = p * q.
- roots: sorted unique roots of (x + p)(x + q) = 0 (so [-p, -q], deduplicated when p === q).
- vertexX = -b / 2, vertexY = c - (b * b) / 4.
- isPerfectSquare = p === q.
- isDifferenceOfSquares = p === -q && p !== 0.
- tiles: exactly 4 AreaTileRegion items with ids ["x2", "px", "qx", "pq"].
- factoredLatex, expandedLatex, vertexFormLatex: valid raw KaTeX (NO $ delimiters; clean signs like (x - 3)(x + 2) and x^2 - x - 6, never "+ -3" or "+ 0x").`,
    invariantTestsTs: `
  it("satisfies (x + p)(x + q) = x^2 + bx + c and vertex identity across grid", () => {
    for (const [p, q] of [[-3, 5], [4, 4], [-3, 3], [0, -2]] as const) {
      const a = analyzeAreaTileFactor({ p, q });
      expect(a.b).toBe(p + q);
      expect(a.c).toBe(p * q);
      expect(a.tiles.length).toBe(4);
      for (const x of [-4, -1, 0, 2, 5]) {
        const lhs = (x + p) * (x + q);
        const rhs = x * x + a.b * x + a.c;
        const vtx = (x - a.vertexX) ** 2 + a.vertexY;
        expect(rhs).toBeCloseTo(lhs, 8);
        expect(vtx).toBeCloseTo(lhs, 8);
      }
      assertValidRawLatex(a.factoredLatex, "factored");
      assertValidRawLatex(a.expandedLatex, "expanded");
      assertValidRawLatex(a.vertexFormLatex, "vertex");
    }
    expect(analyzeAreaTileFactor({ p: 4, q: 4 }).isPerfectSquare).toBe(true);
    expect(analyzeAreaTileFactor({ p: -3, q: 3 }).isDifferenceOfSquares).toBe(true);
  });

  it("sanitizes NaN/Infinity inputs cleanly", () => {
    const safe = analyzeAreaTileFactor({ p: Number.NaN, q: Number.NEGATIVE_INFINITY });
    assertAllFinite(safe, "safe");
  });`,
  },
  {
    id: "probability-tree",
    fileName: "probabilityTreeLabMath.ts",
    analyzeExport: "analyzeProbabilityTree",
    missionsExport: "PROBABILITY_TREE_MISSIONS",
    tier: 7,
    nodes: [
      "stats-probability",
      "counting-permutations-combinations",
      "binomial-probability-theorem",
      "conditional-probability-bayes",
      "expected-value-variance",
    ],
    contractTs: `export type ProbLabMode = "bayes" | "binomial";

export interface ProbabilityTreeParams {
  mode: ProbLabMode;
  // Bayes mode parameters (probabilities in [0.01, 0.99])
  prior: number;
  sensitivity: number;
  falsePositive: number;
  // Binomial mode parameters
  n: number; // integer in [1, 12]
  p: number; // in [0.05, 0.95]
  k: number; // integer in [0, n]
}

export interface BayesTreeBranches {
  truePositive: number;   // P(A and +)
  falseNegative: number;  // P(A and -)
  falsePositive: number;  // P(~A and +)
  trueNegative: number;   // P(~A and -)
  totalPositive: number;  // P(+)
  posteriorGivenPos: number; // P(A | +)
  posteriorGivenNeg: number; // P(A | -)
}

export interface BinomialBar {
  k: number;
  pmf: number;
  cdf: number;
}

export interface ProbabilityTreeAnalysis {
  mode: ProbLabMode;
  prior: number;
  sensitivity: number;
  falsePositive: number;
  n: number;
  p: number;
  k: number;
  bayes: BayesTreeBranches;
  binomialBars: BinomialBar[];
  pmfAtK: number;
  cdfAtK: number;
  expectedValue: number;
  variance: number;
  stdDev: number;
  formulaLatex: string;
  summaryText: string;
}`,
    specNotes: `Compute BOTH exact Bayes 2-stage probability tree AND exact Binomial distribution (so switching modes is instant and deterministic):
- Clamp prior, sensitivity, falsePositive to [0.01, 0.99].
- Bayes identities:
  truePositive = prior * sensitivity
  falseNegative = prior * (1 - sensitivity)
  falsePositiveBranch = (1 - prior) * falsePositive
  trueNegative = (1 - prior) * (1 - falsePositive)
  totalPositive = truePositive + falsePositiveBranch
  posteriorGivenPos = truePositive / totalPositive
  posteriorGivenNeg = falseNegative / (falseNegative + trueNegative)
- Clamp n to integer [1, 12], p to [0.05, 0.95], k to integer [0, n].
- Binomial identities: exact nCk * p^j * (1-p)^(n-j) for j = 0..n; expectedValue = n*p; variance = n*p*(1-p); stdDev = sqrt(variance).
- formulaLatex: valid raw KaTeX (NO $ delimiters).`,
    invariantTestsTs: `
  it("satisfies exact Bayes theorem and Binomial distribution invariants", () => {
    const res = analyzeProbabilityTree({
      mode: "bayes",
      prior: 0.1,
      sensitivity: 0.9,
      falsePositive: 0.2,
      n: 6,
      p: 0.5,
      k: 3,
    });
    const b = res.bayes;
    expect(b.truePositive + b.falseNegative + b.falsePositive + b.trueNegative).toBeCloseTo(1, 8);
    expect(b.totalPositive).toBeCloseTo(0.1 * 0.9 + 0.9 * 0.2, 8);
    expect(b.posteriorGivenPos).toBeCloseTo((0.1 * 0.9) / (0.1 * 0.9 + 0.9 * 0.2), 8);

    const bin = analyzeProbabilityTree({
      mode: "binomial",
      prior: 0.2,
      sensitivity: 0.8,
      falsePositive: 0.1,
      n: 4,
      p: 0.5,
      k: 2,
    });
    const pmfSum = bin.binomialBars.reduce((s, bar) => s + bar.pmf, 0);
    expect(pmfSum).toBeCloseTo(1, 8);
    expect(bin.pmfAtK).toBeCloseTo(6 / 16, 8);
    expect(bin.cdfAtK).toBeCloseTo(11 / 16, 8);
    expect(bin.expectedValue).toBeCloseTo(2, 8);
    expect(bin.variance).toBeCloseTo(1, 8);
    assertValidRawLatex(res.formulaLatex, "bayes.latex");
    assertValidRawLatex(bin.formulaLatex, "bin.latex");
  });

  it("handles NaN/Infinity without leaking non-finite values", () => {
    const safe = analyzeProbabilityTree({
      mode: "bayes",
      prior: Number.NaN,
      sensitivity: 5,
      falsePositive: -3,
      n: Number.POSITIVE_INFINITY,
      p: Number.NaN,
      k: 99,
    });
    assertAllFinite(safe, "safe");
  });`,
  },
  {
    id: "conics",
    fileName: "conicsLabMath.ts",
    analyzeExport: "analyzeConics",
    missionsExport: "CONICS_MISSIONS",
    tier: 8,
    nodes: ["conic-sections"],
    contractTs: `export type ConicKind = "circle" | "ellipse" | "hyperbola" | "parabola";

export interface ConicsParams {
  kind: ConicKind;
  h: number; // center/vertex x in [-4, 4] step 0.5
  k: number; // center/vertex y in [-4, 4] step 0.5
  a: number; // semi-axis x (or focal length |p| for parabola) in [1, 5] step 0.5
  b: number; // semi-axis y in [1, 5] step 0.5
}

export interface Point2D {
  x: number;
  y: number;
}

export interface ConicsAnalysis {
  kind: ConicKind;
  h: number;
  k: number;
  a: number;
  b: number;
  focalDistance: number;
  eccentricity: number;
  foci: Point2D[];
  vertices: Point2D[];
  asymptoteSlope: number | null; // b/a for hyperbola, null otherwise
  directrixY: number | null; // k - a for upward parabola (x-h)^2 = 4a(y-k), null otherwise
  curveSegments: Point2D[][]; // 1 polyline for circle/ellipse/parabola, 2 branches for hyperbola
  equationLatex: string;
  summaryText: string;
}`,
    specNotes: `Standard-position conics with clean exact geometry:
- Clamp h, k to [-4, 4]; clamp a, b to [1, 5].
- "circle": (x - h)^2 + (y - k)^2 = a^2 => focalDistance = 0, eccentricity = 0, foci = [{x:h, y:k}], 1 closed curveSegment.
- "ellipse": (x-h)^2/a^2 + (y-k)^2/b^2 = 1 => major = max(a,b), minor = min(a,b), focalDistance = sqrt(major^2 - minor^2), eccentricity = focalDistance / major (strictly in [0, 1)), foci along major axis!
- "hyperbola": (x-h)^2/a^2 - (y-k)^2/b^2 = 1 => focalDistance = sqrt(a^2 + b^2), eccentricity = focalDistance / a (> 1), foci = [(h - c, k), (h + c, k)], asymptoteSlope = b / a, 2 curveSegments (left and right branches, sampled over t in [-1.8, 1.8] using cosh/sinh).
- "parabola": (x - h)^2 = 4a(y - k) => focalDistance = a, eccentricity = 1, foci = [{x: h, y: k + a}], vertices = [{x: h, y: k}], directrixY = k - a, 1 curveSegment.
- equationLatex: valid raw KaTeX (NO $ delimiters).`,
    invariantTestsTs: `
  it("satisfies exact focal distance and eccentricity for all 4 conic sections", () => {
    const circ = analyzeConics({ kind: "circle", h: 1, k: -2, a: 3, b: 3 });
    expect(circ.eccentricity).toBeCloseTo(0, 8);
    expect(circ.focalDistance).toBeCloseTo(0, 8);
    expect(circ.curveSegments.length).toBe(1);

    const ell = analyzeConics({ kind: "ellipse", h: 0, k: 0, a: 5, b: 3 });
    expect(ell.focalDistance).toBeCloseTo(4, 8);
    expect(ell.eccentricity).toBeCloseTo(0.8, 8);
    expect(ell.foci.length).toBe(2);

    const hyp = analyzeConics({ kind: "hyperbola", h: 1, k: 2, a: 3, b: 4 });
    expect(hyp.focalDistance).toBeCloseTo(5, 8);
    expect(hyp.eccentricity).toBeCloseTo(5 / 3, 8);
    expect(hyp.asymptoteSlope).toBeCloseTo(4 / 3, 8);
    expect(hyp.curveSegments.length).toBe(2);

    const par = analyzeConics({ kind: "parabola", h: -1, k: 2, a: 2, b: 2 });
    expect(par.eccentricity).toBeCloseTo(1, 8);
    expect(par.directrixY).toBeCloseTo(0, 8);
    expect(par.foci[0]?.y).toBeCloseTo(4, 8);

    for (const c of [circ, ell, hyp, par]) {
      assertValidRawLatex(c.equationLatex, c.kind);
      assertAllFinite(c, c.kind);
    }
  });`,
  },
  {
    id: "taylor-approx",
    fileName: "taylorApproxLabMath.ts",
    analyzeExport: "analyzeTaylorApprox",
    missionsExport: "TAYLOR_APPROX_MISSIONS",
    tier: 9,
    nodes: ["taylor-maclaurin-series", "infinite-series-convergence"],
    contractTs: `export type TaylorFuncId = "sin" | "cos" | "exp" | "ln1px";

export interface TaylorApproxParams {
  funcId: TaylorFuncId;
  degree: number; // integer in [1, 9]
  probeX: number; // in [-3, 3] (clamped to [-0.85, 0.95] for ln1px)
}

export interface TaylorTerm {
  power: number;
  coeff: number;
  latexTerm: string;
}

export interface CurveSample {
  x: number;
  exactY: number;
  approxY: number;
}

export interface TaylorApproxAnalysis {
  funcId: TaylorFuncId;
  degree: number;
  probeX: number;
  exactValue: number;
  approxValue: number;
  absError: number;
  radiusOfConvergenceLabel: string;
  terms: TaylorTerm[];
  samples: CurveSample[];
  polynomialLatex: string;
  functionLatex: string;
  summaryText: string;
}`,
    specNotes: `Maclaurin series (centered at x = 0) for 4 canonical functions:
- "sin": sum_{j>=0, 2j+1<=degree} (-1)^j * x^(2j+1) / (2j+1)!  (R = infinity)
- "cos": sum_{j>=0, 2j<=degree} (-1)^j * x^(2j) / (2j)!       (R = infinity)
- "exp": sum_{k=0..degree} x^k / k!                            (R = infinity)
- "ln1px": sum_{k=1..degree} (-1)^(k-1) * x^k / k              (R = 1; clamp probeX to [-0.85, 0.95] and sample domain to [-0.85, 0.95])
- Clamp degree to integer [1, 9]; for sin/cos/exp clamp probeX to [-3, 3] and sample 41 evenly spaced points on [-3, 3].
- absError = Math.abs(exactValue - approxValue).
- polynomialLatex and functionLatex: valid raw KaTeX (NO $ delimiters).`,
    invariantTestsTs: `
  it("matches analytical Maclaurin values and shrinks truncation error with degree", () => {
    const e1 = analyzeTaylorApprox({ funcId: "exp", degree: 1, probeX: 1 });
    const e5 = analyzeTaylorApprox({ funcId: "exp", degree: 5, probeX: 1 });
    expect(e1.approxValue).toBeCloseTo(2, 8);
    expect(e5.approxValue).toBeCloseTo(1 + 1 + 0.5 + 1/6 + 1/24 + 1/120, 8);
    expect(e5.absError).toBeLessThan(e1.absError);

    const s3 = analyzeTaylorApprox({ funcId: "sin", degree: 3, probeX: 0.5 });
    expect(s3.approxValue).toBeCloseTo(0.5 - 0.125 / 6, 8);
    expect(s3.absError).toBeLessThan(0.001);

    const c4 = analyzeTaylorApprox({ funcId: "cos", degree: 4, probeX: 1 });
    expect(c4.approxValue).toBeCloseTo(1 - 0.5 + 1 / 24, 8);

    const ln3 = analyzeTaylorApprox({ funcId: "ln1px", degree: 3, probeX: 0.5 });
    expect(ln3.approxValue).toBeCloseTo(0.5 - 0.25 / 2 + 0.125 / 3, 8);

    for (const r of [e1, e5, s3, c4, ln3]) {
      assertValidRawLatex(r.polynomialLatex, r.funcId + ".poly");
      assertValidRawLatex(r.functionLatex, r.funcId + ".fn");
      assertAllFinite(r, r.funcId);
    }
  });`,
  },
  {
    id: "matrix-transform",
    fileName: "matrixTransformLabMath.ts",
    analyzeExport: "analyzeMatrixTransform",
    missionsExport: "MATRIX_TRANSFORM_MISSIONS",
    tier: 10,
    nodes: [
      "matrix-operations",
      "determinants-inverses",
      "eigenvalues-transformations",
      "diagonalization-matrix-powers",
    ],
    contractTs: `export interface MatrixTransformParams {
  a: number; // row 1 col 1 in [-4, 4] step 0.5
  b: number; // row 1 col 2 in [-4, 4] step 0.5
  c: number; // row 2 col 1 in [-4, 4] step 0.5
  d: number; // row 2 col 2 in [-4, 4] step 0.5
  vx: number; // probe vector x in [-3, 3] step 0.5
  vy: number; // probe vector y in [-3, 3] step 0.5
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface EigenPair {
  eigenvalue: number;
  eigenvector: Vec2; // unit-length vector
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
  e1Image: Vec2; // (a, c)
  e2Image: Vec2; // (b, d)
  unitSquareImage: readonly [Vec2, Vec2, Vec2, Vec2];
  probeVector: Vec2;
  transformedVector: Vec2;
  probeIsEigenvector: boolean; // true when v != 0 and |v x (Av)| < 1e-4
  eigenDiscriminant: number;
  realEigenPairs: EigenPair[];
  matrixLatex: string;
  characteristicLatex: string;
  summaryText: string;
}`,
    specNotes: `2x2 Linear Transformation & Eigen-Laser pure math engine:
- Clamp a,b,c,d to [-4, 4]; clamp vx,vy to [-3, 3].
- determinant = a*d - b*c; trace = a + d; areaScale = Math.abs(determinant); orientationFlipped = determinant < -1e-9; invertible = Math.abs(determinant) > 1e-9.
- When invertible, inverse = { a: d/det, b: -b/det, c: -c/det, d: a/det }.
- e1Image = { x: a, y: c }, e2Image = { x: b, y: d }.
- unitSquareImage = [{x:0,y:0}, e1Image, {x:a+b, y:c+d}, e2Image].
- transformedVector = { x: a*vx + b*vy, y: c*vx + d*vy }.
- probeIsEigenvector: true iff hypot(vx, vy) > 1e-6 AND Math.abs(vx * transformedVector.y - vy * transformedVector.x) < 1e-4.
- Characteristic polynomial: lambda^2 - trace*lambda + det = 0, eigenDiscriminant = trace^2 - 4*det.
- When eigenDiscriminant >= -1e-9, compute real eigenvalues and unit-length real eigenvectors (handle diagonal/scalar matrices cleanly where e1/e2 are eigenvectors!).
- matrixLatex & characteristicLatex: valid raw KaTeX (NO $ delimiters).`,
    invariantTestsTs: `
  it("satisfies det, inverse A*A^-1 = I, and Av = lambda*v eigenvector invariants", () => {
    const diag = analyzeMatrixTransform({ a: 3, b: 0, c: 0, d: -2, vx: 2, vy: 0 });
    expect(diag.determinant).toBeCloseTo(-6, 8);
    expect(diag.trace).toBeCloseTo(1, 8);
    expect(diag.areaScale).toBeCloseTo(6, 8);
    expect(diag.orientationFlipped).toBe(true);
    expect(diag.invertible).toBe(true);
    expect(diag.probeIsEigenvector).toBe(true);
    expect(diag.realEigenPairs.length).toBe(2);

    const sym = analyzeMatrixTransform({ a: 2, b: 1, c: 1, d: 2, vx: 1, vy: 1 });
    expect(sym.determinant).toBeCloseTo(3, 8);
    expect(sym.probeIsEigenvector).toBe(true);
    expect(sym.invertible).toBe(true);
    if (sym.inverse) {
      const i11 = sym.a * sym.inverse.a + sym.b * sym.inverse.c;
      const i12 = sym.a * sym.inverse.b + sym.b * sym.inverse.d;
      expect(i11).toBeCloseTo(1, 6);
      expect(i12).toBeCloseTo(0, 6);
    }
    for (const pair of sym.realEigenPairs) {
      const avx = sym.a * pair.eigenvector.x + sym.b * pair.eigenvector.y;
      const avy = sym.c * pair.eigenvector.x + sym.d * pair.eigenvector.y;
      expect(avx).toBeCloseTo(pair.eigenvalue * pair.eigenvector.x, 5);
      expect(avy).toBeCloseTo(pair.eigenvalue * pair.eigenvector.y, 5);
    }

    const rot = analyzeMatrixTransform({ a: 0, b: -1, c: 1, d: 0, vx: 1, vy: 0 });
    expect(rot.determinant).toBeCloseTo(1, 8);
    expect(rot.realEigenPairs.length).toBe(0);
    expect(rot.probeIsEigenvector).toBe(false);

    for (const r of [diag, sym, rot]) {
      assertValidRawLatex(r.matrixLatex, "mat.latex");
      assertValidRawLatex(r.characteristicLatex, "char.latex");
      assertAllFinite(r, "mat");
    }
  });`,
  },
  {
    id: "gradient-field",
    fileName: "gradientFieldLabMath.ts",
    analyzeExport: "analyzeGradientField",
    missionsExport: "GRADIENT_FIELD_MISSIONS",
    tier: 10,
    nodes: ["partial-derivatives-gradients"],
    contractTs: `export type SurfacePresetId = "paraboloid" | "saddle" | "hill" | "tilted-bowl";

export interface GradientFieldParams {
  surface: SurfacePresetId;
  x: number; // in [-3, 3] step 0.5
  y: number; // in [-3, 3] step 0.5
  angleDeg: number; // unit direction u = (cos theta, sin theta), in [0, 360] step 15
}

export interface FieldArrow {
  x: number;
  y: number;
  gx: number;
  gy: number;
  magnitude: number;
}

export interface GradientFieldAnalysis {
  surface: SurfacePresetId;
  x: number;
  y: number;
  angleDeg: number;
  fValue: number;
  dfDx: number;
  dfDy: number;
  gradMagnitude: number;
  steepestAscentDeg: number;
  unitDirX: number;
  unitDirY: number;
  directionalDerivative: number;
  isCriticalPoint: boolean;
  fieldArrows: FieldArrow[]; // 5x5 grid over [-2, -1, 0, 1, 2]
  surfaceLatex: string;
  gradientLatex: string;
  tangentPlaneLatex: string;
  summaryText: string;
}`,
    specNotes: `4 clean polynomial/smooth multivariable surfaces with exact closed-form partial derivatives:
- "paraboloid": f(x, y) = 0.5*x^2 + 0.5*y^2  => f_x = x, f_y = y
- "saddle":     f(x, y) = 0.5*x^2 - 0.5*y^2  => f_x = x, f_y = -y
- "hill":       f(x, y) = 4 - 0.5*x^2 - 0.5*y^2 => f_x = -x, f_y = -y
- "tilted-bowl": f(x, y) = 0.5*(x - 1)^2 + (y + 1)^2 => f_x = x - 1, f_y = 2*(y + 1)
- Clamp x, y to [-3, 3]; normalize angleDeg into [0, 360].
- unitDirX = Math.cos(rad), unitDirY = Math.sin(rad).
- directionalDerivative = dfDx * unitDirX + dfDy * unitDirY.
- gradMagnitude = Math.hypot(dfDx, dfDy); isCriticalPoint = gradMagnitude < 1e-6.
- steepestAscentDeg = isCriticalPoint ? 0 : ((Math.atan2(dfDy, dfDx) * 180) / Math.PI + 360) % 360.
- fieldArrows: 25 arrows on {-2, -1, 0, 1, 2} x {-2, -1, 0, 1, 2}.
- surfaceLatex, gradientLatex, tangentPlaneLatex: valid raw KaTeX (NO $ delimiters).`,
    invariantTestsTs: `
  it("matches finite-difference partials and directional derivative identity", () => {
    const eps = 1e-5;
    for (const surface of ["paraboloid", "saddle", "hill", "tilted-bowl"] as const) {
      const a = analyzeGradientField({ surface, x: 1.5, y: -1, angleDeg: 60 });
      const axp = analyzeGradientField({ surface, x: 1.5 + eps, y: -1, angleDeg: 60 });
      const axm = analyzeGradientField({ surface, x: 1.5 - eps, y: -1, angleDeg: 60 });
      const ayp = analyzeGradientField({ surface, x: 1.5, y: -1 + eps, angleDeg: 60 });
      const aym = analyzeGradientField({ surface, x: 1.5, y: -1 - eps, angleDeg: 60 });
      const numDx = (axp.fValue - axm.fValue) / (2 * eps);
      const numDy = (ayp.fValue - aym.fValue) / (2 * eps);
      expect(a.dfDx).toBeCloseTo(numDx, 4);
      expect(a.dfDy).toBeCloseTo(numDy, 4);
      expect(a.directionalDerivative).toBeCloseTo(a.dfDx * a.unitDirX + a.dfDy * a.unitDirY, 7);
      expect(Math.abs(a.directionalDerivative)).toBeLessThanOrEqual(a.gradMagnitude + 1e-7);
      expect(a.fieldArrows.length).toBe(25);
      assertValidRawLatex(a.surfaceLatex, surface + ".surf");
      assertValidRawLatex(a.gradientLatex, surface + ".grad");
      assertValidRawLatex(a.tangentPlaneLatex, surface + ".tan");
      assertAllFinite(a, surface);
    }
    const crit = analyzeGradientField({ surface: "tilted-bowl", x: 1, y: -1, angleDeg: 0 });
    expect(crit.isCriticalPoint).toBe(true);
    expect(crit.gradMagnitude).toBeCloseTo(0, 8);
  });`,
  },
];

function buildWave5BEngineHarness(engine) {
  return `import katex from "katex";
import { describe, expect, it } from "vitest";
import { ${engine.analyzeExport}, ${engine.missionsExport} } from "./__GEN_STEM__";

${KATEX_HELPER_TS}

describe("Wave 5B Pure Math Engine: ${engine.id}", () => {
${engine.invariantTestsTs}

  it("exports 3 escalating, solvable, KaTeX-clean built-in missions", () => {
    expect(Array.isArray(${engine.missionsExport})).toBe(true);
    expect(${engine.missionsExport}.length).toBe(3);
    expect(${engine.missionsExport}.map((m) => m.difficulty)).toEqual([1, 2, 3]);

    const seen = new Set<string>();
    for (const mission of ${engine.missionsExport}) {
      expect(mission.id.trim().length).toBeGreaterThan(2);
      expect(seen.has(mission.id)).toBe(false);
      seen.add(mission.id);
      expect(mission.xpBonus).toBe(15);

      assertValidMathText(mission.title, \`\${mission.id}.title\`);
      assertValidMathText(mission.prompt, \`\${mission.id}.prompt\`);
      assertValidMathText(mission.hint, \`\${mission.id}.hint\`);
      assertValidMathText(mission.insightBridge, \`\${mission.id}.insightBridge\`);

      const initAnalysis = ${engine.analyzeExport}(mission.initialParams);
      const solAnalysis = ${engine.analyzeExport}(mission.solutionParams);
      assertAllFinite(initAnalysis, \`\${mission.id}.initAnalysis\`);
      assertAllFinite(solAnalysis, \`\${mission.id}.solAnalysis\`);

      expect(
        mission.checkWin(mission.initialParams),
        \`\${mission.id}: initialParams must NOT already satisfy checkWin\`,
      ).toBe(false);
      expect(
        mission.checkWin(mission.solutionParams),
        \`\${mission.id}: solutionParams MUST satisfy checkWin\`,
      ).toBe(true);
    }
  });
});
`;
}

function buildWave5BSystemPrompt() {
  return `You are a Principal Numerical Mathematics & TypeScript Engineer writing standalone, zero-React, pure deterministic Concept Lab math engines for **Malex** (a Math Academy-rigor adaptive mastery platform).

YOUR MODULE WILL BE COMPILED AND STRESS-TESTED LIVE IMMEDIATELY:
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying:
    - Exact mathematical invariant assertions (closed-form identities, finite-difference partial derivatives, eigenvalues/determinants, Bayes theorem, conic foci/eccentricity, Taylor error decay)
    - Recursive finite-number checks across valid AND \`NaN\`/\`Infinity\` inputs (ZERO \`NaN\`, ZERO \`Infinity\`, ZERO throws!)
    - Real \`katex.renderToString(...)\` on every raw LaTeX string (NO \`$\` inside raw LaTeX fields!) and every inline \`$...$\` string in mission text (balanced \`$...$\`, NO \`$$\`, NO leading/trailing space inside \`$...$\`)
    - 3 built-in playable 30-second missions (\`difficulty: 1, 2, 3\`, \`xpBonus: 15\`, \`checkWin(initialParams) === false\`, \`checkWin(solutionParams) === true\`).

STRICT OUTPUT RULES:
- 100% standalone pure TypeScript — ZERO React imports, ZERO DOM APIs, ZERO \`eval\`/\`Function\`, ZERO \`Math.random()\`, ZERO external imports needed!
- Export the exact interfaces, exact \`analyze*\` function, and exact \`*_MISSIONS\` array from the contract.
- Never mention GED, SAT, ACT, AP Calc, or test-prep anywhere.
- Output ONLY ONE complete fenced \`\`\`ts ... \`\`\` code block with ZERO commentary outside it.`;
}

function createWave5BJob(engine) {
  const userPrompt = `Build the standalone pure deterministic Concept Lab math engine \`${engine.fileName}\` (Tier ${engine.tier}, covers nodes: ${engine.nodes.join(", ")}).

EXACT REQUIRED TYPES & EXPORTS:
\`\`\`ts
${engine.contractTs}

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

export function ${engine.analyzeExport}(params: ...): ... { ... }

export const ${engine.missionsExport}: readonly LabMission<...>[] = [
  // 3 escalating missions: difficulty 1 (Warm-up), 2 (Target), 3 (Mastery)
];
\`\`\`

MATHEMATICAL SPECIFICATION & INVARIANTS:
${engine.specNotes}

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`;

  return {
    job_id: `wave5b:engine:${engine.id}`,
    type: "wave5-lab-engine",
    node_id: engine.nodes[0],
    lab_kind: engine.id,
    tier: engine.tier,
    file_name: engine.fileName,
    export_name: engine.analyzeExport,
    secondary_export_name: engine.missionsExport,
    target_subdir: "src/features/deltamu/wave5Labs",
    harness_ts: buildWave5BEngineHarness(engine),
    messages: [
      { role: "system", content: buildWave5BSystemPrompt() },
      { role: "user", content: userPrompt },
    ],
  };
}

function main() {
  const jobs5A = WAVE5A_LABS.map(createWave5AJob);
  const jobs5B = WAVE5B_ENGINES.map(createWave5BJob);
  const allJobs = [...jobs5A, ...jobs5B];

  mkdirSync(outDir, { recursive: true });
  const jsonl = allJobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");

  console.log(`Exported ${allJobs.length} Wave 5 Colab jobs to ${outFile}`);
  console.log(`  - Wave 5A (16 Existing Lab 30s Mission Packs): ${jobs5A.length} jobs`);
  console.log(`  - Wave 5B (7 New Pure *LabMath.ts Engines):    ${jobs5B.length} jobs`);
  console.log(`  - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

main();
