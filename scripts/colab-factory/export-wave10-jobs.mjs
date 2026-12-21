#!/usr/bin/env node
/**
 * Wave 10 Exporter — 100% Calculus 1 Reverse-Transfer + 3 Calc 1 Bridges + 14 Spine Hubs
 *
 * Outputs 20 closed-loop live-tested TypeScript jobs into:
 *   scripts/colab-factory/out/wave_10_jobs.jsonl
 *
 * NOTE on `_10` filename: `malex_colab_subagent.ipynb` uses lexicographic reverse-sort
 * (`sorted(glob("*_jobs.jsonl"), reverse=True)`) for `JOBS_FILENAME = "AUTO"`.
 * Because ASCII `'_'` (95) > `'9'` (57), `wave_10_jobs.jsonl` sorts strictly BEFORE
 * `wave9_jobs.jsonl`..`wave1_jobs.jsonl` and pairs automatically to `wave_10_results.jsonl`.
 *
 *   - Track 10A (3 jobs, `wave10-calc1-transfer-generator`, `src/features/deltamu/wave10Transfer/`):
 *       Completes 9/9 (100%) Tier IX Calculus 1 Reverse-Transfer Mastery:
 *         1. implicitLogDiffTransfer.ts   (T9 · implicit-logarithmic-diff)
 *         2. lhopitalTransfer.ts          (T9 · lhopital-indeterminate-limits)
 *         3. relatedRatesOptTransfer.ts   (T9 · related-rates-optimization)
 *
 *   - Track 10B (3 jobs, `wave10-bridge-generator`, `src/features/deltamu/wave10Bridges/`):
 *       Expands Foundations -> Calculus 1 Bridges from 6 -> 9:
 *         4. bridgeAlgebraToProductQuotient.ts (T7 -> T9 · Polynomials/Rationals -> Product & Quotient Rules)
 *         5. bridgeLogsToImplicitLogDiff.ts    (T7/T5 -> T9 · Logs/Lines -> Implicit & Log Differentiation)
 *         6. bridgeAreaToDefiniteIntegrals.ts  (T6/T2/T7 -> T9 · Signed Area/Polygons/Sums -> Definite Integrals)
 *
 *   - Track 10C (14 jobs, `wave10-transfer-generator`, `src/features/deltamu/wave10Transfer/`):
 *       Next 14 Tiers I..VII Foundations -> Algebra II Reverse-Transfer Hubs
 *       (completes 5/5 Tier I and 6/6 Tier VII; zero overlap with Wave 8A or Wave 9):
 *         7. placeValueTransfer.ts        (T1 · place-value)
 *         8. multiDigitOpsTransfer.ts     (T1 · multi-digit-ops)
 *         9. integersNegativesTransfer.ts (T1 · integers-negatives)
 *        10. fractionMeaningTransfer.ts   (T2 · fraction-meaning)
 *        11. decimalPlaceOpsTransfer.ts   (T2 · decimal-place-ops)
 *        12. ratiosRatesTransfer.ts       (T3 · ratios-rates)
 *        13. percentBasicsTransfer.ts     (T3 · percent-basics)
 *        14. algebraExpressionsTransfer.ts(T4 · algebra-expressions)
 *        15. oneStepEquationsTransfer.ts  (T5 · one-step-equations)
 *        16. multiStepEquationsTransfer.ts(T5 · multi-step-equations)
 *        17. circlesTransfer.ts           (T6 · circles)
 *        18. anglesTrianglesTransfer.ts   (T6 · angles-triangles)
 *        19. distanceMidpointTransfer.ts  (T6 · distance-midpoint)
 *        20. complexNumbersTransfer.ts    (T7 · complex-numbers)
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
const outFile = join(outDir, "wave_10_jobs.jsonl");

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
`;

// ============================================================================
// TRACK 10A — 3 Remaining Tier IX Calculus 1 Reverse-Transfer Hubs (9/9 = 100%)
// ============================================================================

const WAVE10A_CALC1_SPECS = [
  {
    nodeId: "implicit-logarithmic-diff",
    tier: 9,
    slug: "implicit-log-diff-transfer",
    fileName: "implicitLogDiffTransfer.ts",
    exportName: "createImplicitLogDiffTransferGenerator",
    title: "Tier IX · Implicit & Logarithmic Differentiation Reverse-Transfer",
    spec: `All 3 levels test implicit dy/dx control and logarithmic differentiation structure (exact integers):
- Level 1 (difficulty 1, patternId "transfer-implicit-log-d1"): Circle/ellipse implicit slope at an exact point — for \`a * x^2 + y^2 = C\` at a point \`(x0, y0)\` with \`y0 > 0\` and \`a * x0\` divisible by \`y0\` (pick \`m\` in \`[1, 5]\`, \`y0\` in \`[2, 4]\`, \`a\` in \`[1, 3]\`, \`x0 = m * y0\` -> then \`dy/dx = -(a * x0) / y0 = -a * m\` is ALWAYS an exact negative integer, and \`C = a * x0^2 + y0^2\`!), evaluate \`dy/dx\` at \`(x0, y0)\`. Catch dropping the minus sign (\`a * m\`) or inverting \`-y0 / (a * x0)\` or forgetting the \`2\` cancels cleanly! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-implicit-log-d2"): Product-term implicit differentiation — for \`x * y + k * x = C\` at \`(x0, y0)\` where \`y0 + k\` is divisible by \`x0\` (pick \`x0\` in \`[2, 5]\`, \`q\` in \`[2, 6]\`, \`k\` in \`[1, 5]\`, set \`y0 = q * x0 - k\` ensuring \`y0 !== 0\` and \`C = x0 * y0 + k * x0\`), differentiate implicitly (\`y + x * dy/dx + k = 0 => dy/dx = -(y0 + k) / x0 = -q\`, ALWAYS an exact negative integer!). Catch forgetting the product-rule \`y\` term (giving \`-k / x0\`) or flipping the sign to \`q\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-implicit-log-d3"): Logarithmic derivative \`f'(x) / f(x)\` — for \`f(x) = (x + 1)^a * (x + 2)^b\` at \`x = 0\` (or \`f(x) = (x + 1)^a * e^(b * x)\` at \`x = 0\`, where \`ln(f(x)) = a * ln(x + 1) + b * x\`, so \`f'(x) / f(x) = a / (x + 1) + b\`, and at \`x = 0\` BOTH \`f(0) = 1\` AND \`f'(0) = a + b\` are exact integers!), find \`f'(0)\` (choose \`a\` in \`[2, 7]\`, \`b\` in \`[2, 7]\` so \`f'(0) = a + b\`). Catch multiplying \`a * b\` instead of adding \`a + b\`, or forgetting the exponential term's derivative (\`a\`)! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "lhopital-indeterminate-limits",
    tier: 9,
    slug: "lhopital-transfer",
    fileName: "lhopitalTransfer.ts",
    exportName: "createLhopitalTransferGenerator",
    title: "Tier IX · L'Hopital's Rule & Indeterminate Forms Transfer",
    spec: `All 3 levels test when L'Hopital applies, reverse parameters for 0/0 limits, and non-indeterminate guardrails (exact integers):
- Level 1 (difficulty 1, patternId "transfer-lhopital-d1"): Exponential/trig 0/0 limit via L'Hopital — evaluate \`lim_{x -> 0} (e^(a * x) - 1) / (b * x)\` where \`a = m * b\` (\`m\` in \`[2, 7]\`, \`b\` in \`[2, 4]\`, exact integer \`m\`) OR \`lim_{x -> 0} (a * sin(k * x)) / x = a * k\`! Catch forgetting the inner chain factor (\`1\` or \`a\`) or evaluating \`0 / 0\` as \`0\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-lhopital-d2"): Reverse parameter for finite 0/0 limit — find the exact integer \`k\` so that \`lim_{x -> 0} (e^(k * x) - 1 - a * x) / x^2\`... even cleaner: find exact integer \`k\` so that \`lim_{x -> 0} (e^(a * x) - k) / x\` is FINITE (always \`k = 1\` — too constant!) -> instead, find the exact integer \`k\` so that \`lim_{x -> 0} (k * sin(a * x) + b * x) / x = T\` (pick \`a\` in \`[2, 4]\`, \`k\` in \`[2, 6]\`, \`b\` in \`[1, 5]\`, set \`T = k * a + b\`, so L'Hopital gives \`k * a + b = T => k\`). Catch dropping the chain factor \`a\` (giving \`T - b\`) or subtracting wrong (\`T + b\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-lhopital-d3"): Spot-the-flaw L'Hopital on a NON-indeterminate quotient — a student blindly applied L'Hopital's Rule to \`lim_{x -> 0} (a * x + c) / (b * x + d)\` (where \`c !== 0, d !== 0\`, NOT \`0/0\`!) and got \`a / b\`; engineer \`c = q * d\` (\`q\` in \`[2, 7]\`, \`d\` in \`[2, 4]\`, \`a = p * b\` with \`p !== q\`) so the true direct-substitution limit is exact integer \`q\` while the illegal L'Hopital trap is exact integer \`p\`! Include \`p\` as the signature MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "related-rates-optimization",
    tier: 9,
    slug: "related-rates-opt-transfer",
    fileName: "relatedRatesOptTransfer.ts",
    exportName: "createRelatedRatesOptTransferGenerator",
    title: "Tier IX · Related Rates & Optimization Reverse-Transfer",
    spec: `All 3 levels test constrained optimization and coupled rates (exact integers):
- Level 1 (difficulty 1, patternId "transfer-related-rates-opt-d1"): Sum-constrained product maximization — two positive numbers satisfy \`x + y = 2 * s\` (with \`s\` in \`[3, 10]\`); maximize the weighted product \`P = x * y\` (max is \`s^2\`) OR \`2 * x + y = 4 * s\` maximizing \`A = x * y\` (max at \`x = s, y = 2 * s\` giving \`2 * s^2\`). Catch returning the optimal \`x\` (\`s\`) instead of the maximum product, or failing to substitute the constraint! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-related-rates-opt-d2"): Reverse rate from changing area — a square's area \`A = s^2\` grows at \`dA/dt = 2 * s0 * v\` when side length is \`s0\` (pick \`s0\` in \`[3, 8]\`, \`v\` in \`[2, 6]\`, give \`dA/dt = 2 * s0 * v\`), find the exact integer side growth rate \`ds/dt = v\`! Catch forgetting the power-rule factor of two (giving \`2 * v\`) or dividing by \`s0^2\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-related-rates-opt-d3"): Spot-the-flaw freezing variables too early — in a right triangle with fixed base \`b = 6\`... even better: a rectangle has width \`x\` growing at \`dx/dt = u\` and height \`y\` growing at \`dy/dt = v\`; a student claimed \`dA/dt = (dx/dt) * (dy/dt) = u * v\` instead of the Product Rule \`dA/dt = x * (dy/dt) + y * (dx/dt)\`; at \`x = x0, y = y0\` (positive integers in \`[2, 7]\`, \`u, v\` in \`[2, 5]\`), find the true exact integer \`dA/dt = x0 * v + y0 * u\`. Include \`u * v\` (multiplied rates directly!) and \`x0 * u + y0 * v\` (paired each side with its own rate!) as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
];

// ============================================================================
// TRACK 10B — 3 New Foundations -> Calculus 1 Bridges (6 -> 9 Total Bridges)
// ============================================================================

const WAVE10B_BRIDGE_SPECS = [
  {
    slug: "bridge-algebra-to-product-quotient",
    tier: 9,
    fileName: "bridgeAlgebraToProductQuotient.ts",
    exportName: "createBridgeAlgebraToProductQuotientGenerator",
    prereqNodes: ["polynomial-operations", "rational-radical-expressions"],
    calcNode: "product-quotient-rules",
    title: "Bridge · Polynomials & Rationals -> Product & Quotient Rules",
    spec: `Explicitly bridges Tier VII polynomial/rational algebra into Tier IX Product & Quotient Rule differentiation (exact integers):
- Level 1 (difficulty 1, patternId "bridge-alg-pq-d1"): Expand-vs-Product-Rule equivalence check — for \`f(x) = (a * x + b)(c * x + d)\`, differentiate using the Product Rule (or by expanding first) and evaluate \`f'(x0) = 2 * a * c * x0 + (a * d + b * c)\` (exact integer!). Catch differentiating each factor separately and multiplying (\`a * c\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-alg-pq-d2"): Quotient Rule on linear-over-linear rational — for \`f(x) = (a * x + b) / (x + c)\` evaluated at \`x0 = 1 - c\` (so denominator \`x0 + c = 1\`, making \`f'(x0) = (a * c - b) / 1^2 = a * c - b\` ALWAYS an exact integer for any integers \`a, b, c\` with \`a * c !== b\`!). Catch reversing numerator subtraction (\`b - a * c\`) or taking derivative of top over derivative of bottom (\`a\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-alg-pq-d3"): Simplify-before-Quotient-Rule move — for \`f(x) = (a * x^2 + (b - a * r) * x - b * r) / (x - r)\` which algebraically factors as \`((x - r)(a * x + b)) / (x - r) = a * x + b\` for \`x !== r\`, simplify the rational expression first and find \`f'(x0) = a\` (or for \`((x - r)(a * x^2 + b * x)) / (x - r) = a * x^2 + b * x\`, evaluate \`f'(x0) = 2 * a * x0 + b\` so answers vary widely across \`a, b, x0\`!). Catch applying derivative of numerator over derivative of denominator! Format: \`evaluated-integer\`.`,
  },
  {
    slug: "bridge-logs-to-implicit-log-diff",
    tier: 9,
    fileName: "bridgeLogsToImplicitLogDiff.ts",
    exportName: "createBridgeLogsToImplicitLogDiffGenerator",
    prereqNodes: ["exponentials-logarithms", "slope-intercept"],
    calcNode: "implicit-logarithmic-diff",
    title: "Bridge · Log Laws & Slope -> Implicit & Logarithmic Differentiation",
    spec: `Explicitly bridges Tier VII log expansion & Tier V line slope into Tier IX implicit & logarithmic differentiation (exact integers):
- Level 1 (difficulty 1, patternId "bridge-logs-imp-d1"): Log-law expansion before differentiating — given \`g(x) = ln((x + 1)^a * (x + 2)^b)\` (or \`g(x) = ln(e^(a * x) * (x + 1)^b)\` = \`a * x + b * ln(x + 1)\`), expand using log rules before differentiating and evaluate \`g'(0) = a + b\`! Catch multiplying \`a * b\` or forgetting the chain derivative of \`ln(x + 1)\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-logs-imp-d2"): Implicit tangent-line y-intercept — for the curve \`x^2 + y^2 = r^2\` (or \`a * x^2 + y^2 = C\` with \`x0 = m * y0\`) at \`(x0, y0)\`, find implicit slope \`mTan = dy/dx = -a * m\` and compute the tangent line's \`y\`-intercept \`b = y0 - mTan * x0\` (exact integer!). Catch adding \`mTan * x0\` instead of subtracting or flipping the slope sign! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-logs-imp-d3"): Power-exponential logarithmic differentiation — for \`f(x) = (x + 1)^a * e^(b * x)\` (where \`ln(f(x)) = a * ln(x + 1) + b * x\`, \`f(0) = 1\`), find the exact integer \`f'(0) = a + b\`, OR for \`f(x) = k * (x + 1)^a * e^(b * x)\` find \`f'(0) = k * (a + b)\` (choose \`k\` in \`[2, 5]\`, \`a\` in \`[2, 5]\`, \`b\` in \`[1, 5]\` so \`f'(0) = k * (a + b)\`!). Catch returning \`a + b\` (forgetting to multiply back by \`f(0) = k\`!) or \`k * a * b\`! Format: \`evaluated-integer\`.`,
  },
  {
    slug: "bridge-area-to-definite-integrals",
    tier: 9,
    fileName: "bridgeAreaToDefiniteIntegrals.ts",
    exportName: "createBridgeAreaToDefiniteIntegralsGenerator",
    prereqNodes: ["perimeter-area", "signed-arithmetic", "sequences-series"],
    calcNode: "definite-integrals",
    title: "Bridge · Geometry Area & Sums -> Definite Integrals",
    spec: `Explicitly bridges Tier VI polygon area, Tier II signed arithmetic, and Tier VII sums into Tier IX definite integrals (exact integers):
- Level 1 (difficulty 1, patternId "bridge-area-int-d1"): Trapezoid/triangle geometry -> definite integral — evaluate \`int_0^b (m * x + c) dx\` geometrically as a trapezoid of width \`b\` and heights \`c\` and \`m * b + c\` (choose even \`b\` in \`[2, 8]\`, \`m\` in \`[1, 4]\`, \`c\` in \`[1, 6]\`, so \`b * (2 * c + m * b) / 2\` is ALWAYS an exact integer!). Catch computing rectangle area \`b * (m * b + c)\` (forgetting the triangle half!) or only the triangle \`m * b^2 / 2\` (forgetting \`c\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-area-int-d2"): Signed area cancellation across the x-axis — for \`f(x) = m * (x - r)\` on \`[0, b]\` where \`0 < r < b\` (choose even \`m\` in \`[2, 6]\` so BOTH negative triangle \`-m * r^2 / 2\` and positive triangle \`m * (b - r)^2 / 2\` are exact integers, and net integral is \`(m / 2) * ((b - r)^2 - r^2)\`, ensuring \`b !== 2 * r\` so answer is nonzero!), find the exact SIGNED definite integral \`int_0^b m * (x - r) dx\`. Catch adding both areas positively (\`(m / 2) * ((b - r)^2 + r^2)\`) instead of treating area below the axis as negative! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-area-int-d3"): Right-endpoint Riemann sum -> exact arithmetic sum — compute the exact right-endpoint Riemann sum \`R_n\` for \`f(x) = a * x + c\` on \`[0, n]\` with \`n\` equal subintervals of width \`dx = 1\` (so \`R_n = sum_{k=1}^n (a * k + c) = a * n * (n + 1) / 2 + c * n\`, ALWAYS an exact integer for \`n\` in \`[3, 7]\`, \`a\` in \`[2, 5]\`, \`c\` in \`[1, 5]\`!). Catch using left endpoints \`L_n = a * (n - 1) * n / 2 + c * n\` or forgetting to multiply \`c\` by \`n\`! Format: \`evaluated-integer\`.`,
  },
];

// ============================================================================
// TRACK 10C — 14 Next Foundations -> Algebra II Spine Hubs (Tiers 1..7)
// ============================================================================

const WAVE10C_TRANSFER_SPECS = [
  {
    nodeId: "place-value",
    tier: 1,
    slug: "place-value-transfer",
    fileName: "placeValueTransfer.ts",
    exportName: "createPlaceValueTransferGenerator",
    title: "Tier I · Place Value & Expanded Form Reverse-Transfer",
    spec: `All 3 levels test base-ten positional value and digit-swap reasoning (exact integers):
- Level 1 (difficulty 1, patternId "transfer-place-value-d1"): Missing digit from expanded sum — find the single digit \`d\` (in \`[1, 9]\`) so that \`a * 1000 + d * 100 + b * 10 + c = N\`. Catch returning \`d * 100\` (place value instead of the digit itself) or confusing tens and hundreds! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-place-value-d2"): Digit-swap difference transfer — a three-digit number has hundreds digit \`h\`, tens digit \`t\`, and ones digit \`u\` (with \`h > u\`); if you swap the hundreds and ones digits, by how much does the number DECREASE? Exact integer \`99 * (h - u)\`! Catch returning \`h - u\` (ignoring place value) or \`100 * (h - u)\` (forgetting the ones place increased)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-place-value-d3"): Spot-the-flaw positional ratio — a student claimed the digit \`d\` in the thousands place is worth \`10\` times as much as the digit \`d\` in the tens place (instead of \`100\` times!); find the exact difference between the value of \`d\` in the thousands place and \`d\` in the tens place (= \`990 * d\`, vary \`d\` in \`[2, 9]\`)! Catch returning \`900 * d\` or \`90 * d\`! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "multi-digit-ops",
    tier: 1,
    slug: "multi-digit-ops-transfer",
    fileName: "multiDigitOpsTransfer.ts",
    exportName: "createMultiDigitOpsTransferGenerator",
    title: "Tier I · Multi-Digit Arithmetic Reverse-Transfer",
    spec: `All 3 levels test inverse operations, remainder division, and regrouping flaws (exact integers):
- Level 1 (difficulty 1, patternId "transfer-multi-digit-d1"): Reverse division with remainder — a positive integer \`N\` divided by \`d\` gives quotient \`q\` and remainder \`r\` (with \`1 <= r < d\`); find \`N = d * q + r\`. Catch subtracting \`r\` (\`d * q - r\`) or multiplying \`d * (q + r)\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-multi-digit-d2"): Distributive mental-math bridge — given \`a * b = P\`, compute \`a * (b + k)\` (exact integer \`P + a * k\`, without redoing full multiplication!). Catch adding \`k\` instead of \`a * k\` (\`P + k\`) or adding \`b * k\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-multi-digit-d3"): Spot-the-flaw borrow/regroup error — when computing \`A - B\` where the ones digit of \`A\` is smaller than the ones digit of \`B\` (e.g. \`A = 100 * h + 10 * t + u1\`, \`B = 10 * t2 + u2\` with \`u1 < u2\`, \`t > t2\`), a student subtracted smaller from larger in the ones column without borrowing (getting \`(A - B) + 2 * (u2 - u1)\`? Wait: simpler — compute \`A - B\` cleanly, and catch the classic no-borrow bug \`100 * h + 10 * (t - t2) + (u2 - u1)\`!). Ask for the true exact difference \`A - B\` and include the no-borrow value as a MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "integers-negatives",
    tier: 1,
    slug: "integers-negatives-transfer",
    fileName: "integersNegativesTransfer.ts",
    exportName: "createIntegersNegativesTransferGenerator",
    title: "Tier I · Integers & Number-Line Distance Reverse-Transfer",
    spec: `All 3 levels test directed distance, midpoint, and negative ordering on the number line (exact integers):
- Level 1 (difficulty 1, patternId "transfer-integers-negatives-d1"): Number-line distance across zero — find the exact positive distance between \`-a\` and \`b\` (\`a, b\` in \`[3, 18]\`), which is \`a + b\`! Catch subtracting \`Math.abs(b - a)\` (treating both as same side of zero) or returning \`-(a + b)\` (negative distance)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-integers-negatives-d2"): Reverse point from midpoint — the midpoint between \`-a\` and an unknown integer \`x\` is \`m\` (pick \`a\` in \`[4, 15]\`, \`m\` in \`[-3, 6]\`, so \`x = 2 * m + a\` exact integer!). Catch computing \`m + a\` (forgetting to double the midpoint) or \`2 * m - a\` (sign slip on \`-a\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-integers-negatives-d3"): Spot-the-flaw temperature drop/rise reversal — temperature starts at \`-a\` degrees, rises by \`r\`, then drops by \`d\` (so final is \`-a + r - d\`); a student ignored the starting negative sign and computed \`a + r - d\`. Ask for the true final temperature \`-a + r - d\` and include \`a + r - d\` and \`-a - r + d\` as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "fraction-meaning",
    tier: 2,
    slug: "fraction-meaning-transfer",
    fileName: "fractionMeaningTransfer.ts",
    exportName: "createFractionMeaningTransferGenerator",
    title: "Tier II · Fraction Equivalence & Part-Whole Reverse-Transfer",
    spec: `All 3 levels test equivalence scaling and whole-recovery reasoning (exact integers):
- Level 1 (difficulty 1, patternId "transfer-fraction-meaning-d1"): Reverse whole from fractional part — if \`a / b\` of an unknown number \`W\` equals \`part\` (engineer \`W = k * b\` so \`part = k * a\`, with \`a < b\`, \`gcd(a, b) = 1\`, \`k\` in \`[3, 9]\`), find the whole \`W = k * b\`! Catch multiplying \`part * a\` instead of dividing by \`a\` and multiplying by \`b\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-fraction-meaning-d2"): Reverse missing term in equivalent fraction — find the exact integer \`x\` so that \`(x + c) / (k * b) = a / b\` (with \`k\` in \`[2, 5]\`, so \`x = k * a - c\`). Catch adding \`c\` instead of subtracting, or adding \`(k - 1) * b\` to the numerator! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-fraction-meaning-d3"): Spot-the-flaw additive equivalent-fraction fallacy — a student claimed adding \`m\` to both numerator and denominator of \`a / b\` preserves the fraction; if the denominator increases from \`b\` to \`b * k\` (adding \`m = b * (k - 1)\`), what must the new numerator be to keep the fraction equivalent to \`a / b\`? True answer is \`a * k\`, while the additive trap is \`a + m\` (ensure \`a !== b\` so \`a * k !== a + m\`!). Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "decimal-place-ops",
    tier: 2,
    slug: "decimal-place-ops-transfer",
    fileName: "decimalPlaceOpsTransfer.ts",
    exportName: "createDecimalPlaceOpsTransferGenerator",
    title: "Tier II · Decimal Place Value & Scaling Reverse-Transfer",
    spec: `All 3 levels test power-of-ten decimal scaling into exact integers (Format: \`evaluated-integer\` so zero floating-point rounding bugs!):
- Level 1 (difficulty 1, patternId "transfer-decimal-ops-d1"): Exact quotient by decimal divisor — evaluate \`(a * d) / (d / 10)\` written as decimal division \`N / (0.d)\` = \`10 * a\` (pick \`d\` in \`[2, 9]\`, \`a\` in \`[3, 14]\`, so dividend is \`(a * d)\` exact integer or tenths decimal divided by \`0.d\` giving exact integer \`10 * a\`!). Catch forgetting to shift the decimal point (\`a\`) or shifting the wrong way! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-decimal-ops-d2"): Reverse power-of-ten factor — if \`0.0a * k = m * a\` (e.g. \`0.04 * k = 12\` -> \`k = 300\`), pick \`d\` in \`[2, 9]\`, \`m\` in \`[2, 8]\`, so \`(d / 100) * k = m * d => k = 100 * m\` (exact integer!). Catch shifting by one place instead of two (\`10 * m\`) or dividing by \`100\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-decimal-ops-d3"): Spot-the-flaw decimal-shift product error — given \`a * b = P\` (two-digit integers with \`P\` divisible by \`100\`, e.g. \`a = 25 * p, b = 4 * q\` or \`a = 10 * p, b = 10 * q\` -> pick \`a = 2 * p, b = 5 * q\` with \`p, q\` in \`[2, 9]\` so \`(a / 10) * (b * 10) = a * b\` AND \`(a / 10) * (b / 10) = p * q / 10\` -> even cleaner: pick \`a = 20 * p\`, \`b = 5 * q\` so \`a * b = 100 * p * q\`, then \`(a / 10) * (b / 10) = p * q\` is ALWAYS an exact integer!). A student shifted the decimal only ONCE instead of TWICE (getting \`10 * p * q\`); ask for the true exact integer product \`p * q\` and include \`10 * p * q\` as a MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "ratios-rates",
    tier: 3,
    slug: "ratios-rates-transfer",
    fileName: "ratiosRatesTransfer.ts",
    exportName: "createRatiosRatesTransferGenerator",
    title: "Tier III · Ratios, Part-to-Whole & Average Speed Transfer",
    spec: `All 3 levels test part-to-whole ratios and harmonic average speed vs arithmetic mean (exact integers):
- Level 1 (difficulty 1, patternId "transfer-ratios-rates-d1"): Part-to-whole reverse split — a mixture splits ingredients in ratio \`a : b\` (coprime integers in \`[2, 7]\`) with total volume \`k * (a + b)\` (\`k\` in \`[3, 9]\`); find the exact amount of the first ingredient \`k * a\`! Catch dividing the total by \`a\` instead of \`a + b\` or returning \`k * b\` (the second part)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-ratios-rates-d2"): Combined work/flow rate — Pipe A fills \`r1\` liters/min and Pipe B fills \`r2\` liters/min; how many minutes do BOTH pipes together take to fill \`(r1 + r2) * t\` liters? Exact integer \`t\`! Catch averaging the rates or using only one pipe's rate! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-ratios-rates-d3"): Spot-the-flaw average-speed trap — a traveler drives a distance \`D\` out at speed \`v1\` and returns the SAME distance \`D\` at speed \`v2\` (choose clean harmonic pairs \`(v1, v2)\` whose harmonic mean \`2*v1*v2/(v1+v2)\` is an exact integer: \`(20, 60) -> 30\`, \`(30, 60) -> 40\`, \`(40, 120) -> 60\`, \`(24, 40) -> 30\`, \`(15, 30) -> 20\`, \`(30, 70) -> 42\`, \`(45, 90) -> 60\`, \`(20, 30) -> 24\`, \`(12, 36) -> 18\`!). A student averaged \`(v1 + v2) / 2\`; ask for the true average speed \`2 * v1 * v2 / (v1 + v2)\` and include \`(v1 + v2) / 2\` as the signature MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "percent-basics",
    tier: 3,
    slug: "percent-basics-transfer",
    fileName: "percentBasicsTransfer.ts",
    exportName: "createPercentBasicsTransferGenerator",
    title: "Tier III · Percent-of-Whole Reverse-Transfer",
    spec: `All 3 levels test finding the base whole, percent-of-percent composition, and symmetry traps (exact integers):
- Level 1 (difficulty 1, patternId "transfer-percent-basics-d1"): Reverse whole from percent — if \`p%\` of an unknown number \`W\` is \`part\` (pick \`p\` in \`[10, 20, 25, 40, 50, 75, 80]\` and \`W\` a clean multiple of \`20\` so \`part = (p * W) / 100\` is an exact integer), find \`W\`! Catch taking \`p%\` of \`part\` instead of dividing by \`p / 100\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-percent-basics-d2"): Compound percent of percent — find \`p1%\` of \`p2%\` of \`W\` (choose \`p1, p2\` from \`[10, 20, 25, 40, 50, 60, 80]\` and \`W = 100 * k\` with \`k\` in \`[2, 8]\` so \`(p1 * p2 * W) / 10000\` is ALWAYS an exact integer!). Catch adding \`(p1 + p2)%\` instead of multiplying \`(p1 * p2) / 100\`%! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-percent-basics-d3"): Spot-the-flaw percent complement — \`p%\` of a group of \`W\` items are red and the rest are blue; a student computed \`p%\` of \`W\` when asked how many are BLUE. Engineer clean integer \`W\` so \`(100 - p) * W / 100\` is an exact integer (with \`p !== 50\`) and include \`(p * W) / 100\` as the signature MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "algebra-expressions",
    tier: 4,
    slug: "algebra-expressions-transfer",
    fileName: "algebraExpressionsTransfer.ts",
    exportName: "createAlgebraExpressionsTransferGenerator",
    title: "Tier IV · Algebraic Expressions & Substitution Reverse-Transfer",
    spec: `All 3 levels test negative-base substitution and expression-block substitution (exact integers):
- Level 1 (difficulty 1, patternId "transfer-algebra-expressions-d1"): Block substitution transfer — given that \`a * x + b = V\` (without ever solving for \`x\`!), evaluate \`k * (a * x + b) + c\` written in expanded form \`(k * a) * x + (k * b + c)\` = \`k * V + c\` (exact integer!). Catch multiplying only \`V\` without adding \`c\`, or forgetting to multiply \`b\` by \`k\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-algebra-expressions-d2"): Negative-input quadratic evaluation — evaluate \`a * x^2 - b * x + c\` at a NEGATIVE integer \`x = -m\` (\`m\` in \`[2, 5]\`, \`a, b\` in \`[2, 6]\`, \`c\` in \`[1, 9]\`), giving \`a * m^2 + b * m + c\`! Catch writing \`(-m)^2 = -m^2\` (\`-a * m^2 + b * m + c\`) or dropping the double negative on \`-b * (-m)\` (\`a * m^2 - b * m + c\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-algebra-expressions-d3"): Reverse coefficient from expression value — find the exact integer \`k\` so that \`k * x^2 + b * x + c = T\` when \`x = x0\` (pick \`x0\` in \`[2, 4]\`, \`k\` in \`[2, 7]\`, \`b, c\` in \`[1, 6]\`, \`T = k * x0^2 + b * x0 + c\`). Catch dividing by \`x0\` instead of \`x0^2\`! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "one-step-equations",
    tier: 5,
    slug: "one-step-equations-transfer",
    fileName: "oneStepEquationsTransfer.ts",
    exportName: "createOneStepEquationsTransferGenerator",
    title: "Tier V · One-Step Equations & Inverse Operations Transfer",
    spec: `All 3 levels test signed/fractional inverse operations and reverse parameter design (exact integers):
- Level 1 (difficulty 1, patternId "transfer-one-step-d1"): Fractional-coefficient inversion — solve \`(a / b) * x = c\` where \`c = k * a\` (\`a, b\` coprime in \`[2, 7]\`, \`k\` in \`[-6, 7]\` nonzero) so \`x = k * b\` exact integer! Catch multiplying \`c\` by \`a / b\` instead of the reciprocal \`b / a\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-one-step-d2"): Subtraction-from-variable reversal — solve \`c - x = d\` (with negative or positive \`d\`, giving \`x = c - d\`), then evaluate \`2 * x\` or find \`k\` such that \`k - x = d\` has solution \`x = x0\` (\`k = d + x0\`). Catch computing \`d - c\` (forgetting the negative sign on \`-x\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-one-step-d3"): Spot-the-flaw add-instead-of-divide error — a student solved \`-a * x = c\` (with \`c = -a * x0\`, \`a\` in \`[2, 7]\`, \`x0\` in \`[-6, 7]\` nonzero) by ADDING \`a\` to both sides (\`c + a\`) instead of dividing by \`-a\`; ask for the true exact solution \`x0\` and include \`c + a\` and \`-x0\` as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "multi-step-equations",
    tier: 5,
    slug: "multi-step-equations-transfer",
    fileName: "multiStepEquationsTransfer.ts",
    exportName: "createMultiStepEquationsTransferGenerator",
    title: "Tier V · Multi-Step Equations (Both Sides) Reverse-Transfer",
    spec: `All 3 levels test identity vs no-solution structure and both-sides balancing (exact integers):
- Level 1 (difficulty 1, patternId "transfer-multi-step-d1"): Parameter for INFINITELY MANY solutions — find the exact integer \`k\` so that \`a * (x + b) = a * x + k\` (or \`a * x + k = c * (x + d) + (a - c) * x\`) has infinitely many solutions (\`k = a * b\`!). Catch returning \`b\` (forgetting to distribute \`a\`) or \`a + b\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-multi-step-d2"): Parameter for NO solution — find the exact integer \`k\` so that \`k * x + b = a * (c * x + d)\` (with \`b !== a * d\`) has NO solution (\`k = a * c\`, matching slopes with different intercepts!). Catch returning \`c\` (forgetting to distribute \`a\`) or \`a * d\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-multi-step-d3"): Spot-the-flaw negative-distribution error — a student solved \`a * x - b * (x - c) = T\` by writing \`a * x - b * x - b * c = T\` (dropping the double negative on \`-b * (-c)\`!); engineer \`a > b >= 2\`, \`x0\` in \`[2, 7]\`, \`T = (a - b) * x0 + b * c\`, ask for the true exact integer solution \`x0\`, and include the wrong-sign trap where \`b * c\` was added instead of subtracted! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "circles",
    tier: 6,
    slug: "circles-transfer",
    fileName: "circlesTransfer.ts",
    exportName: "createCirclesTransferGenerator",
    title: "Tier VI · Circles: Radius, Circumference & Area Transfer",
    spec: `All 3 levels express results as exact integer coefficients of \`pi\` or exact integer radii/diameters (Format: \`evaluated-integer\`, ZERO decimal pi approximations!):
- Level 1 (difficulty 1, patternId "transfer-circles-d1"): Circumference -> area coefficient transfer — a circle has circumference \`C = 2 * r * pi\` (written as \`(2 * r) * pi\` with \`r\` in \`[3, 11]\`); if its area is \`k * pi\`, find the exact integer \`k = r^2\`! Catch squaring the diameter (\`4 * r^2\`) or returning \`2 * r\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-circles-d2"): Area -> diameter inversion — a circle has area \`r^2 * pi\` (\`r\` in \`[3, 12]\`); find its exact DIAMETER \`2 * r\`! Catch stopping at the radius \`r\` or halving \`r^2\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-circles-d3"): Spot-the-flaw annulus (ring) area — a student computed the area between concentric circles of outer radius \`R\` and inner radius \`r\` (\`R > r >= 2\`) as \`(R - r)^2 * pi\` instead of \`(R^2 - r^2) * pi\`; if the true ring area is \`k * pi\`, find the exact integer \`k = R^2 - r^2\`. Include \`(R - r)^2\` as the signature MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "angles-triangles",
    tier: 6,
    slug: "angles-triangles-transfer",
    fileName: "anglesTrianglesTransfer.ts",
    exportName: "createAnglesTrianglesTransferGenerator",
    title: "Tier VI · Angles & Triangle Properties Reverse-Transfer",
    spec: `All 3 levels test triangle-sum, exterior-angle theorem, and isosceles apex/base inversion (exact integers in degrees):
- Level 1 (difficulty 1, patternId "transfer-angles-triangles-d1"): Exterior-angle theorem transfer — a triangle has two remote interior angles \`a\` and \`b\` (in \`[25, 75]\`); find the exterior angle at the third vertex \`a + b\`! Catch computing the third interior angle \`180 - a - b\` instead of its supplement \`a + b\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-angles-triangles-d2"): Algebraic triangle angles — a triangle's angles are \`x\`, \`2 * x\`, and \`3 * x\`... vary cleanly: angles are \`(a * x)\`, \`(b * x)\`, and \`c\` degrees where \`180 - c\` is divisible by \`a + b\` (pick \`a, b\` in \`[1, 4]\`, \`x\` in \`[10, 30]\` so \`(a + b) * x < 160\`, set \`c = 180 - (a + b) * x\`), ask for the LARGEST angle \`Math.max(a * x, b * x, c)\` (or \`x\` itself!). Asking for \`x\` catches setting sum to \`90\` or \`360\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-angles-triangles-d3"): Spot-the-flaw isosceles apex vs base angle — an isosceles triangle has vertex (apex) angle \`v\` (even integer in \`[30, 120]\`, \`v !== 60\`); a student computed a base angle as \`180 - v\` (forgetting to divide the remaining sum by two!). Ask for the exact degree measure of one base angle \`(180 - v) / 2\` and include \`180 - v\` and \`180 - 2 * v\` (treating \`v\` as a base angle!) as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "distance-midpoint",
    tier: 6,
    slug: "distance-midpoint-transfer",
    fileName: "distanceMidpointTransfer.ts",
    exportName: "createDistanceMidpointTransferGenerator",
    title: "Tier VI · Distance & Midpoint Reverse-Transfer",
    spec: `All 3 levels test midpoint endpoint recovery and Pythagorean coordinate distance (exact integers):
- Level 1 (difficulty 1, patternId "transfer-distance-midpoint-d1"): Reverse missing endpoint from midpoint — segment \`AB\` has endpoint \`A = (x1, y1)\` and midpoint \`M = (xm, ym)\`; find the exact \`x\`-coordinate \`x2 = 2 * xm - x1\` (or \`x2 + y2\` = \`2 * (xm + ym) - (x1 + y1)\`!) of endpoint \`B\`. Catch averaging \`A\` and \`M\` instead of doubling \`M\` and subtracting \`A\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-distance-midpoint-d2"): Distance via scaled Pythagorean triple — given \`A = (x1, y1)\` and \`B = (x1 + dx, y1 + dy)\` where \`(|dx|, |dy|, d)\` is a scaled Pythagorean triple from \`(3,4,5),(5,12,13),(8,15,17)\` with negative coordinates mixed in, find the exact integer distance \`d\`! Catch adding \`|dx| + |dy|\` (Manhattan distance!) or subtracting \`|dx - dy|\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-distance-midpoint-d3"): Spot-the-flaw midpoint subtraction sign error — a student found the midpoint between \`(-a, y1)\` and \`(b, y2)\` by SUBTRACTING \`(b - (-a)) / 2\` instead of ADDING \`(b + (-a)) / 2\` (pick \`a, b\` same parity, \`a > 0, b > 0\`, \`a !== b\`); ask for the true \`x\`-coordinate of the midpoint \`(b - a) / 2\` and include \`(b + a) / 2\` and \`b - a\` as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "complex-numbers",
    tier: 7,
    slug: "complex-numbers-transfer",
    fileName: "complexNumbersTransfer.ts",
    exportName: "createComplexNumbersTransferGenerator",
    title: "Tier VII · Complex Numbers & Conjugate Structure Transfer",
    spec: `All 3 levels test i^2 = -1, conjugate norm z * conj(z) = a^2 + b^2, and powers of i (exact integers — zero string-format fragility!):
- Level 1 (difficulty 1, patternId "transfer-complex-numbers-d1"): Conjugate product (real norm squared) — evaluate \`(a + b * i)(a - b * i) = a^2 + b^2\` (with \`a\` in \`[2, 8]\`, \`b\` in \`[2, 8]\`, \`a !== b\`). Catch writing \`a^2 - b^2\` (forgetting that \`-b^2 * i^2 = +b^2\`!) or \`2 * a\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-complex-numbers-d2"): Real part of a complex product — find the exact integer REAL part of \`(a + b * i)(c + d * i)\`, which equals \`a * c - b * d\`! Catch computing \`a * c + b * d\` (forgetting \`i^2 = -1\`!) or \`a * d + b * c\` (the imaginary part instead of the real part)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-complex-numbers-d3"): Spot-the-flaw powers of \`i\` — a student evaluated \`a * i^(4 * k + 2) + b * i^(4 * m)\` by assuming every even power of \`i\` equals \`+1\` (getting \`a + b\` instead of \`-a + b\`!); pick \`a, b\` in \`[2, 9]\`, \`k, m\` in \`[2, 7]\`, ask for the true exact integer value \`-a + b\`, and include \`a + b\` and \`a - b\` as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
];

// ============================================================================
// HARDENED V5 SYSTEM PROMPT
// ============================================================================

function buildWave10SystemPrompt(trackLabel, targetSubdir) {
  return `You are a Principal TypeScript & Math Academy Curriculum Engineer building closed-book **${trackLabel}** for **Malex** (Foundations -> Calculus 1 mastery engine).

YOUR OUTPUT WILL BE COMPILED AND STRESS-TESTED LIVE ACROSS 100 PROBLEMS (25 seeds x 4 difficulty modes):
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript, zero errors)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying on ALL 100 live generated problems:
    - Canonical \`answer\` grades TRUE under Malex's REAL \`checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint)\`
    - \`acceptableAnswers\` is a \`string[]\` that ALWAYS includes \`answer\`
    - \`choices\` has length 4, all 4 distinct, includes \`answer\`, ZERO \`" · alt "\`, ZERO \`$\` inside \`answer\` or \`choices\`, and ALL 3 distractors grade FALSE under \`checkMathAnswer\`
    - Distinct \`patternId\` per difficulty level (1, 2, 3) AND non-constant answers across 25 seeds (>= 3 distinct answers per difficulty level!)
    - \`mistakePatterns\` has >= 1 entry (aim for 2-3), every \`mistakePattern\` has exact keys \`{ id, answer, diagnosis }\`, every \`mistakePattern.answer\` grades FALSE under \`checkMathAnswer\`, and EVERY \`mistakePattern.diagnosis\` has **ZERO digits (0-9)** — not even inside exponents like \`x^2\`!
    - Every \`prompt\`, \`hint\`, \`steps[*]\`, and \`mistakePatterns[*].diagnosis\` passes REAL \`katex.renderToString(...)\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO leading/trailing spaces inside \`$...$\`, and ZERO test-prep framing (no GED/SAT/ACT/AP).

EXACT IMPORTS & TYPE CONTRACTS (file lives in \`${targetSubdir}/\`):
\`\`\`ts
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
\`\`\`

HARD ANTI-PATTERN CHECKLIST (DO NOT MAKE ANY OF THESE 7 MISTAKES):
1. NEVER import from \`"./tools"\`, \`"./helpers"\`, or any invented path — ONLY import from \`"../calcExpansionGenerators"\`, \`"../difficulty"\`, and \`"../types"\`.
2. NEVER invent \`formatConstraint\` values like \`"whole-number"\` or \`"integer"\`. The ONLY valid literals are \`"evaluated-integer" | "simplified-fraction" | "decimal" | "evaluated-decimal" | "factored-product" | "expanded-polynomial" | "standard-complex" | "simplified-radical" | "exact-trig" | "exact-radian" | "evaluated-exponent"\`.
3. NEVER use \`wrongAnswer\` or \`message\` on \`MistakePattern\` — ONLY \`{ id: string; answer: string; diagnosis: string }\`.
4. NEVER use \`solution\` or \`explanation\` on \`ProblemDraft\` — ONLY \`prompt\`, \`answer\`, \`acceptableAnswers\`, \`choices\`, \`hint\`, \`steps\`, \`formatConstraint\`.
5. ALWAYS call \`tools.attachMentor(patternId, draft, mistakes)\` with ALL THREE arguments.
6. ALWAYS dispatch difficulty with:
   \`const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);\`
   and branch strictly on \`if (level === 1) ... else if (level === 2) ... else ...\`!
7. NEVER write \`$$\` ANYWHERE in your source (not even \`$\${x}\` in a template literal!), NEVER write backslash-paren or backslash-bracket, NEVER call \`Math.random()\`, NEVER put \`$\` in \`answer\`/\`choices\`/\`mistakePatterns[*].answer\`, and NEVER put ANY digit \`0-9\` in \`mistakePatterns[*].diagnosis\`.
   ALWAYS define and use \`function tex(math: string): string { return "$" + math.trim() + "$"; }\` for ALL inline math spans!

Output ONLY ONE complete fenced \`\`\`ts ... \`\`\` code block with ZERO prose outside it.`;
}

function buildGeneratorHarness(spec, describeLabel) {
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

describe("${describeLabel}", () => {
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
        const p = gen(makeRng(seed * 127 + ${spec.tier} * 43 + (level ?? 9)), level);
        const tag = \`${spec.slug} d=\${level ?? "any"} seed=\${seed}\`;

        expect(p.answer.includes("$"), tag + ": no $ in answer").toBe(false);
        expect(Array.isArray(p.acceptableAnswers), tag + ": acceptableAnswers array").toBe(true);
        expect(p.acceptableAnswers.includes(p.answer), tag + ": acceptableAnswers includes answer").toBe(true);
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
          expect(mp.id.trim().length, tag + ": mistakePattern id required").toBeGreaterThan(0);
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

function buildTransferJobs(specs, jobType, jobPrefix, trackLabel) {
  const targetSubdir = "src/features/deltamu/wave10Transfer";
  const sys = buildWave10SystemPrompt(trackLabel, targetSubdir);
  return specs.map((spec) => ({
    job_id: `${jobPrefix}:${spec.nodeId}`,
    type: jobType,
    node_id: spec.nodeId,
    tier: spec.tier,
    file_name: spec.fileName,
    export_name: spec.exportName,
    target_subdir: targetSubdir,
    harness_ts: buildGeneratorHarness(spec, `Wave 10 ${trackLabel}: ${spec.nodeId}`),
    messages: [
      { role: "system", content: sys },
      {
        role: "user",
        content: `Write the production Malex Reverse-Transfer & Conceptual Mastery Generator for node \`${spec.nodeId}\`:

REQUIRED EXPORT SIGNATURE:
- File: \`${targetSubdir}/${spec.fileName}\`
- Export name: \`export function ${spec.exportName}(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft\`
- Focus: **${spec.title}** (Tier ${spec.tier}, node \`${spec.nodeId}\`)

DESIGN SPECIFICATION:
${spec.spec}

PRE-FLIGHT CHECKS:
1. Import ONLY from \`"../calcExpansionGenerators"\`, \`"../difficulty"\`, and \`"../types"\` (zero unused imports!).
2. Dispatch strictly with \`const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);\` and branches for \`1\`, \`2\`, \`3\`.
3. Use \`tex(math)\` (\`return "$" + math.trim() + "$"\`) for ALL inline math so source has ZERO \`$$\` and ZERO spaces inside \`$...$\`.
4. Ensure \`difficulty === 1\`, \`2\`, \`3\` each have a distinct \`patternId\`, include \`acceptableAnswers: [ans]\`, produce >= 3 distinct answers across seeds, and pass distinct non-colliding distractors to \`tools.makeChoices\`.
5. Every \`mistakePatterns[*]\` uses exact keys \`{ id, answer, diagnosis }\` with **ZERO digits (0-9)** in \`diagnosis\`.
6. Strictly Foundations -> Calculus 1. Keep clean, readable, and under ~260 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`,
      },
    ],
  }));
}

function buildBridgeJobs(specs) {
  const targetSubdir = "src/features/deltamu/wave10Bridges";
  const sys = buildWave10SystemPrompt("Foundations -> Calculus 1 Bridge Generators", targetSubdir);
  return specs.map((spec) => ({
    job_id: `wave10b:bridge:${spec.slug}`,
    type: "wave10-bridge-generator",
    node_id: spec.calcNode,
    prereq_nodes: spec.prereqNodes,
    tier: spec.tier,
    file_name: spec.fileName,
    export_name: spec.exportName,
    target_subdir: targetSubdir,
    harness_ts: buildGeneratorHarness(spec, `Wave 10B Calculus 1 Bridge: ${spec.slug}`),
    messages: [
      { role: "system", content: sys },
      {
        role: "user",
        content: `Write the production Malex Cross-Tier Foundations -> Calculus 1 Bridge Generator:

REQUIRED EXPORT SIGNATURE:
- File: \`${targetSubdir}/${spec.fileName}\`
- Export name: \`export function ${spec.exportName}(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft\`
- Focus: **${spec.title}**
- Prerequisite Nodes Bridged: \`${spec.prereqNodes.join("`, `")}\` -> Calculus 1 Node: \`${spec.calcNode}\`

BRIDGE DESIGN SPECIFICATION:
${spec.spec}

PRE-FLIGHT CHECKS:
1. Import ONLY from \`"../calcExpansionGenerators"\`, \`"../difficulty"\`, and \`"../types"\` (zero unused imports!).
2. Dispatch strictly with \`const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);\` and branches for \`1\`, \`2\`, \`3\`.
3. Use \`tex(math)\` (\`return "$" + math.trim() + "$"\`) for ALL inline math so source has ZERO \`$$\` and ZERO spaces inside \`$...$\`.
4. Ensure \`difficulty === 1\`, \`2\`, \`3\` each have a distinct \`patternId\`, include \`acceptableAnswers: [ans]\`, produce >= 3 distinct answers across seeds, and pass distinct non-colliding distractors to \`tools.makeChoices\`.
5. Every \`mistakePatterns[*]\` uses exact keys \`{ id, answer, diagnosis }\` with **ZERO digits (0-9)** in \`diagnosis\`.
6. Strictly Foundations -> Calculus 1. Keep clean, readable, and under ~260 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`,
      },
    ],
  }));
}

function main() {
  const jobs10A = buildTransferJobs(
    WAVE10A_CALC1_SPECS,
    "wave10-calc1-transfer-generator",
    "wave10a:calc1-transfer",
    "Calculus 1 Conceptual & Reverse-Transfer Mastery Generators",
  );
  const jobs10B = buildBridgeJobs(WAVE10B_BRIDGE_SPECS);
  const jobs10C = buildTransferJobs(
    WAVE10C_TRANSFER_SPECS,
    "wave10-transfer-generator",
    "wave10c:transfer",
    "Reverse-Transfer & Conceptual Mastery Generators",
  );
  const allJobs = [...jobs10A, ...jobs10B, ...jobs10C];

  const uniqueIds = new Set(allJobs.map((j) => j.job_id));
  const uniqueFiles = new Set(allJobs.map((j) => j.file_name));
  if (
    jobs10A.length !== 3 ||
    jobs10B.length !== 3 ||
    jobs10C.length !== 14 ||
    uniqueIds.size !== 20 ||
    uniqueFiles.size !== 20
  ) {
    throw new Error(
      `Expected 3 + 3 + 14 = 20 unique jobs/files, got ${jobs10A.length} + ${jobs10B.length} + ${jobs10C.length}`,
    );
  }

  mkdirSync(outDir, { recursive: true });
  const jsonl = allJobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");
  console.log(`Exported ${allJobs.length} Wave 10 jobs to: ${outFile}`);
  console.log(`  - Track 10A (3 Tier IX Calculus 1 Hubs -> 9/9 = 100% Calc 1): ${jobs10A.length} jobs`);
  console.log(`  - Track 10B (3 New Foundations -> Calculus 1 Bridges -> 9):   ${jobs10B.length} jobs`);
  console.log(`  - Track 10C (14 Tiers I-VII Spine Hubs -> 5/5 T1, 6/6 T7):    ${jobs10C.length} jobs`);
  console.log(`  - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

main();
