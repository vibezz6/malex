#!/usr/bin/env node
/**
 * Wave 8 Exporter — Foundations -> Calculus 1 (Tiers 1..9) Deep Mastery Packs
 *
 * Outputs 20 closed-loop live-tested TypeScript jobs into:
 *   scripts/colab-factory/out/wave8_jobs.jsonl
 *
 *   - Track 8A (14 jobs, `wave8-transfer-generator`, `src/features/deltamu/wave8Transfer/`):
 *       Reverse-Transfer & Conceptual / Spot-the-Flaw Mastery Generators for the
 *       14 highest-leverage Tiers 1..8 hub nodes so learners prove deep structural
 *       transfer (solving backward for missing parameters, translating across
 *       representations, and catching signature flaws) rather than mechanical forward drills:
 *         1. orderOfOpsTransfer.ts          (T1 · order-of-ops)
 *         2. fractionAddSubTransfer.ts      (T2 · fraction-add-sub)
 *         3. signedArithmeticTransfer.ts    (T2 · signed-arithmetic)
 *         4. percentChangeTransfer.ts       (T3 · percent-change)
 *         5. integerExponentsTransfer.ts    (T4 · integer-exponents)
 *         6. likeTermsDistributiveTransfer.ts (T4 · like-terms-distributive)
 *         7. slopeInterceptTransfer.ts      (T5 · slope-intercept)
 *         8. linearSystemsTransfer.ts       (T5 · linear-systems)
 *         9. factoringQuadraticsTransfer.ts (T5 · factoring-quadratics)
 *        10. rightTriangleTrigTransfer.ts   (T6 · right-triangle-trig)
 *        11. quadraticFormulaTransfer.ts    (T7 · quadratic-formula)
 *        12. expLogTransfer.ts              (T7 · exponentials-logarithms)
 *        13. unitCircleTransfer.ts          (T8 · unit-circle-radians)
 *        14. compositionInversesTransfer.ts (T8 · function-composition-inverses)
 *
 *   - Track 8B (6 jobs, `wave8-bridge-generator`, `src/features/deltamu/wave8Bridges/`):
 *       Cross-Tier Foundations -> Calculus 1 Bridge Generators fusing core prerequisite
 *       skills directly into Calculus 1 moves:
 *         1. bridgeExponentsToPowerRule.ts     (T4 -> T9 · Reciprocals/Radicals -> Power Rule)
 *         2. bridgeFactoringToLimits.ts        (T5/T7 -> T9 · Factoring/Rationals -> 0/0 Limits)
 *         3. bridgeCompositionToChainUsub.ts   (T8 -> T9 · Composition -> Chain Rule & u-Sub)
 *         4. bridgeLinearToTangentApprox.ts    (T5 -> T9 · Slope-Intercept -> Tangent Lines & Linearization)
 *         5. bridgeTrigToCalcTrig.ts           (T8 -> T9 · Unit Circle & Identities -> Trig Derivatives & Integrals)
 *         6. bridgeGeometryToOptRelatedRates.ts (T6 -> T9 · Area/Pythagoras/Circles -> Optimization & Related Rates)
 *
 * Every job embeds a 100-problem live Vitest harness (25 seeds x 4 difficulty modes)
 * checked against Malex's real `checkMathAnswer`, real `katex`, distinct non-colliding
 * distractors, non-constant answers per difficulty level, and strictly digit-free Mentor diagnoses.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
const outFile = join(outDir, "wave8_jobs.jsonl");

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
`.trim();

// ============================================================================
// TRACK 8A — 14 Reverse-Transfer & Conceptual / Spot-the-Flaw Hub Generators
// ============================================================================

const WAVE8A_TRANSFER_SPECS = [
  {
    nodeId: "order-of-ops",
    tier: 1,
    slug: "order-of-ops-transfer",
    fileName: "orderOfOpsTransfer.ts",
    exportName: "createOrderOfOpsTransferGenerator",
    title: "Tier I · Order of Operations Reverse-Transfer",
    spec: `All 3 levels test structural mastery of PEMDAS (never plain forward plug-and-chug):
- Level 1 (difficulty 1, patternId "transfer-order-of-ops-d1"): Reverse missing parameter — given \`a + b * k = target\` or \`a * (k + b) - c = target\` engineered with an exact integer \`k\`, solve for \`k\`. Catch the left-to-right grouping slip as a MistakePattern. Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-order-of-ops-d2"): Grouping comparison — compute the difference between the grouped expression \`(a + b) * c\` and the ungrouped expression \`a + b * c\` (exact non-zero integer \`(a + b)*c - (a + b*c) = a*(c - 1)\` with varied \`a, b, c >= 2\`). Catch computing the sum instead of the difference or dropping parentheses. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-order-of-ops-d3"): Spot-the-flaw correction — a student evaluated \`a - b * (c - d) + e\` left-to-right or distributed without the minus sign; state the student's flawed step and ask for the true exact integer value of the expression. Catch both the left-to-right trap and the dropped-negative trap as MistakePatterns. Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "fraction-add-sub",
    tier: 2,
    slug: "fraction-add-sub-transfer",
    fileName: "fractionAddSubTransfer.ts",
    exportName: "createFractionAddSubTransferGenerator",
    title: "Tier II · Fraction Addition & Subtraction Reverse-Transfer",
    spec: `All 3 levels test deep common-denominator & structural reasoning:
- Level 1 (difficulty 1, patternId "transfer-fraction-add-sub-d1"): Missing fraction addend — given \`p/q + x = r/s\` with unlike denominators (e.g. \`q, s\` in \`[2, 3, 4, 5, 6, 8]\`, \`q !== s\`), find the exact reduced fraction \`x\` via \`tools.formatFrac\`. Catch adding instead of subtracting or subtracting numerators and denominators straight across. Format: \`simplified-fraction\`.
- Level 2 (difficulty 2, patternId "transfer-fraction-add-sub-d2"): Missing numerator — given \`k/a + b/c = num/den\` where \`a\` and \`c\` are coprime or distinct, recover the exact integer numerator \`k\`. Catch adding \`b\` to \`num\` directly without common denominators. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-fraction-add-sub-d3"): Spot-the-flaw — a student claimed \`p/q + r/s = (p + r)/(q + s)\`; ask for the exact reduced value of \`p/q + r/s\` (or the difference between the true sum and the flawed mediant) via \`tools.formatFrac\`. Include \`formatFrac(p + r, q + s)\` as a MistakePattern when distinct from the answer. Format: \`simplified-fraction\`.`,
  },
  {
    nodeId: "signed-arithmetic",
    tier: 2,
    slug: "signed-arithmetic-transfer",
    fileName: "signedArithmeticTransfer.ts",
    exportName: "createSignedArithmeticTransferGenerator",
    title: "Tier II · Signed Arithmetic & Absolute Value Reverse-Transfer",
    spec: `All 3 levels test signed number-line & absolute-value reasoning:
- Level 1 (difficulty 1, patternId "transfer-signed-arithmetic-d1"): Missing signed shift — given \`-a - k = -b\` (or \`a - (-k) = c\`), find the exact integer \`k\` (can be negative or positive). Catch the double-negative sign flip. Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-signed-arithmetic-d2"): Distance / midpoint transfer — find the exact integer distance \`|(-a) - b|\` minus \`|-a| - |b|\`, OR find the smaller integer \`x\` such that \`|x - c| = r\` with \`c\` negative and \`r >= 2\`. Catch returning \`c + r\` or confusing \`|a - b|\` with \`|a| - |b|\`. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-signed-arithmetic-d3"): Spot-the-flaw sign reasoning — a student evaluated \`-a^2 + (-b)^2\` as \`a^2 + b^2\` (treating \`-a^2\` as \`(-a)^2\`); ask for the true exact integer value of \`-a^2 + (-b)^2 - c\`. Catch \`a^2 + b^2 - c\` and \`-a^2 - b^2 - c\` as MistakePatterns. Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "percent-change",
    tier: 3,
    slug: "percent-change-transfer",
    fileName: "percentChangeTransfer.ts",
    exportName: "createPercentChangeTransferGenerator",
    title: "Tier III · Percent Change Reverse-Transfer",
    spec: `All 3 levels test reverse-base recovery & multiplicative compounding with exact integer answers:
- Level 1 (difficulty 1, patternId "transfer-percent-change-d1"): Reverse original price/quantity — after a clean \`p%\` increase (e.g. \`10%, 20%, 25%, 50%\`) or \`d%\` discount (\`20%, 25%, 50%\`), a quantity equals \`finalVal\` (engineered from an integer original \`orig\`); find the original value \`orig\`. Catch applying \`p%\` to \`finalVal\` instead of dividing by the scale factor! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-percent-change-d2"): Required reverse percent — a quantity rises by \`p%\` (choose \`p\` in \`[25, 60, 100]\` or \`[20, 25, 50, 100]\` where \`100*p/(100+p)\` is an exact integer, e.g. \`25% -> 20%\`, \`100% -> 50%\`, or use a fixed starting base \`B\` that rises by \`p%\` and ask for the exact integer net value after a \`q%\` drop). Even better for varied answers: pick base \`B\` from clean multiples of \`100\` and clean \`p, q\` so \`B*(1 + p/100)*(1 - q/100)\` is an exact integer and differs from \`B*(1 + (p - q)/100)\`; ask for the exact final value or exact difference from the starting base \`B\`. Catch naive additive percent \`p - q\`. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-percent-change-d3"): Spot-the-flaw successive change — a student claims raising a base \`B\` by \`p%\` and then lowering it by \`p%\` returns to \`B\`; compute the exact integer amount lost (\`B - B*(1 + p/100)*(1 - p/100) = B*p^2/10000\`, choosing \`B\` a multiple of \`100\` and \`p\` in \`[10, 20, 30, 40, 50]\` so the loss is a positive exact integer!). Catch returning \`0\` or computing \`B*p/100\`. Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "integer-exponents",
    tier: 4,
    slug: "integer-exponents-transfer",
    fileName: "integerExponentsTransfer.ts",
    exportName: "createIntegerExponentsTransferGenerator",
    title: "Tier IV · Exponent Rules Reverse-Transfer",
    spec: `All 3 levels test structural exponent laws (including zero and negative exponents):
- Level 1 (difficulty 1, patternId "transfer-integer-exponents-d1"): Missing exponent — given \`(b^m * b^k) / b^n = b^t\` (or \`(b^k)^m = b^t\` with \`t\` a clean multiple of \`m\`), find the exact integer \`k\`. Catch multiplying exponents when adding or adding when multiplying. Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-integer-exponents-d2"): Base conversion transfer — rewrite \`(base^a) / (smallBase^b) = smallBase^k\` where \`base = smallBase^2\` or \`smallBase^3\` (e.g. \`4^a / 2^b = 2^k\` or \`9^a / 3^b = 3^k\` or \`8^a / 2^b = 2^k\`) and find the exact integer exponent \`k\`. Catch subtracting \`a - b\` without converting bases first! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-integer-exponents-d3"): Spot-the-flaw negative & zero exponent — a student rewrites \`a * b^(-n) + c * d^0\` by making the first term negative (\`-a * b^n\`) or treating \`d^0\` as \`0\`; ask for the exact reduced fraction value of \`a * b^(-n) + c * d^0\` via \`tools.formatFrac\`. Catch the negative-base slip and the zero-exponent slip. Format: \`simplified-fraction\`.`,
  },
  {
    nodeId: "like-terms-distributive",
    tier: 4,
    slug: "like-terms-distributive-transfer",
    fileName: "likeTermsDistributiveTransfer.ts",
    exportName: "createLikeTermsDistributiveTransferGenerator",
    title: "Tier IV · Like Terms & Distributive Property Reverse-Transfer",
    spec: `All 3 levels test coefficient matching & sign-distribution integrity:
- Level 1 (difficulty 1, patternId "transfer-like-terms-d1"): Missing multiplier — given that \`k(ax + b) + cx = dx + e\` is an identity for all \`x\` (engineered from integer \`k, a, b, c\`), find the exact integer \`k\`. Catch dividing \`d/a\` without subtracting \`c\` first. Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-like-terms-d2"): Coefficient matching across equivalence — given \`a(bx - c) - d(x - e) = Px + Q\` for all \`x\`, find \`P + Q\` (or find \`Q\`, the constant term after distributing both signs cleanly). Catch dropping the negative sign on \`-d * (-e)\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-like-terms-d3"): Spot-the-flaw sign distribution — a student simplified \`p(x + q) - r(x - s)\` into \`(p - r)x + (pq - rs)\` (forgetting to distribute the minus sign to \`-s\`); ask for the true constant term \`pq + rs\` (or evaluate the difference between the true expression and the student's expression, \`2*r*s\`, which is independent of \`x\`!). Ensure varied exact integers across seeds. Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "slope-intercept",
    tier: 5,
    slug: "slope-intercept-transfer",
    fileName: "slopeInterceptTransfer.ts",
    exportName: "createSlopeInterceptTransferGenerator",
    title: "Tier V · Slope-Intercept & Coordinate Geometry Reverse-Transfer",
    spec: `All 3 levels test geometric-algebraic transfer on lines:
- Level 1 (difficulty 1, patternId "transfer-slope-intercept-d1"): Missing coordinate from slope — a line with integer slope \`m\` passes through \`(x1, y1)\` and \`(x2, k)\`; find the exact integer \`k\` (or find the \`y\`-intercept \`b\` from two points). Catch inverting rise/run or flipping the sign of \`m\`. Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-slope-intercept-d2"): Parallel / perpendicular intercept transfer — a line is parallel (or perpendicular, using clean reciprocal slopes like \`m = 1/2 -> -2\` or \`m = -1/3 -> 3\`) to a given line and passes through integer point \`(x0, y0)\`; find its exact integer \`y\`-intercept \`b\`. Catch using the opposite-sign slope without taking the reciprocal (or vice versa). Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-slope-intercept-d3"): Spot-the-flaw standard-form conversion — a student rewrote \`Ax + By = C\` as \`y = Ax + C\` (or read slope as \`A/B\` instead of \`-A/B\`); given \`Ax + By = C\` engineered so both slope \`-A/B\` and \`y\`-intercept \`C/B\` are integers (or clean fractions), find the exact slope (or \`x\`-intercept \`C/A\`). Catch reading \`+A/B\` instead of \`-A/B\`. Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "linear-systems",
    tier: 5,
    slug: "linear-systems-transfer",
    fileName: "linearSystemsTransfer.ts",
    exportName: "createLinearSystemsTransferGenerator",
    title: "Tier V · Linear Systems Structural Transfer",
    spec: `All 3 levels test structural properties of 2x2 systems (no solution, infinite solutions, parameter recovery):
- Level 1 (difficulty 1, patternId "transfer-linear-systems-d1"): Parameter from known intersection — the system \`ax + by = c\` and \`dx + ky = e\` has solution \`(x0, y0)\` with \`y0 !== 0\`; find the exact integer coefficient \`k\`. Catch swapping \`x0\` and \`y0\` when substituting! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-linear-systems-d2"): Parallel lines / no-solution parameter — find the exact integer \`k\` so that \`a1*x + b1*y = c1\` and \`k*x + b2*y = c2\` have NO solution (parallel distinct lines, where \`b2 = s * b1\` so \`k = s * a1\` and \`c2 !== s * c1\`). Catch inverting the ratio or matching the constants instead of slopes. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-linear-systems-d3"): Spot-the-flaw elimination — a student tried to eliminate \`y\` from \`a1*x + b*y = c1\` and \`a2*x + b*y = c2\` by ADDING the equations instead of subtracting, or forgot to multiply the right-hand side by the scale factor; ask for the exact integer value of \`x\` (or \`x + y\`) of the true solution. Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "factoring-quadratics",
    tier: 5,
    slug: "factoring-quadratics-transfer",
    fileName: "factoringQuadraticsTransfer.ts",
    exportName: "createFactoringQuadraticsTransferGenerator",
    title: "Tier V · Factoring Quadratics Reverse-Transfer",
    spec: `All 3 levels test reverse-engineering quadratics from roots/factors and spotting factoring illusions:
- Level 1 (difficulty 1, patternId "transfer-factoring-quadratics-d1"): Missing constant or middle term from a known factor — if \`(x - r1)\` is a factor of \`x^2 + bx + k\` (or \`x^2 + kx + c\`), find the exact integer \`k\` using Vieta / Factor Theorem. Catch flipping the sign of the root \`r1\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-factoring-quadratics-d2"): Complete the square / vertex-to-roots bridge — given \`x^2 + 2px + q = 0\` with two integer roots \`r1, r2\`, find the value of \`c\` that makes \`x^2 + 2px + c\` a perfect square trinomial, OR given \`(x - r1)(x - r2) = x^2 + bx + c\`, find \`b + c\`. Ensure clean varied integer answers. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-factoring-quadratics-d3"): Spot-the-flaw nonzero RHS trap — a student solved \`(x - a)(x - b) = m\` by setting \`x - a = m\` and \`x - b = m\` instead of expanding and setting equal to zero! Engineer \`(x - a)(x - b) = m\` so \`x^2 - (a+b)x + (ab - m) = 0\` factors cleanly into two distinct integers \`r1 < r2\`; ask for the larger true root \`r2\`. Catch returning \`a + m\` or \`b + m\` as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "right-triangle-trig",
    tier: 6,
    slug: "right-triangle-trig-transfer",
    fileName: "rightTriangleTrigTransfer.ts",
    exportName: "createRightTriangleTrigTransferGenerator",
    title: "Tier VI · Right-Triangle Trigonometry Reverse-Transfer",
    spec: `All 3 levels test trig-ratio transfer across angles and triples (exact integers / reduced fractions):
- Level 1 (difficulty 1, patternId "transfer-right-trig-d1"): Ratio-to-ratio transfer — in a right triangle built from a Pythagorean triple \`(a, b, c)\`, given \`sin(theta) = a/c\`, find the exact reduced fraction \`tan(theta)\` (or \`cos(theta)\`) via \`tools.formatFrac\`. Catch flipping opposite/adjacent or using \`a/b\` vs \`b/c\` inconsistently. Format: \`simplified-fraction\`.
- Level 2 (difficulty 2, patternId "transfer-right-trig-d2"): Complementary angle transfer — in right triangle \`ABC\` with right angle at \`C\`, given \`sin(A) = p/r\` and hypotenuse length \`k*r\`, find the exact integer length of the side ADJACENT to angle \`B\` (which equals the side OPPOSITE \`A\`, i.e., \`k*p\`, OR ask for \`cos(B)\` = \`sin(A)\` — better: ask for the exact integer length of side \`AC\` or \`BC\` using scaled triples so answers vary widely!). Catch confusing opposite and adjacent across complementary angles. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-right-trig-d3"): Spot-the-flaw inverse/reciprocal confusion — a student claims \`cos(theta) = 1 - sin(theta)\` given \`sin(theta) = a/c\` from a Pythagorean triple \`(a, b, c)\`; compute the true exact reduced value of \`cos(theta)\` via \`tools.formatFrac\`. Include \`formatFrac(c - a, c)\` as a MistakePattern! Format: \`simplified-fraction\`.`,
  },
  {
    nodeId: "quadratic-formula",
    tier: 7,
    slug: "quadratic-formula-transfer",
    fileName: "quadraticFormulaTransfer.ts",
    exportName: "createQuadraticFormulaTransferGenerator",
    title: "Tier VII · Discriminant & Quadratic Formula Reverse-Transfer",
    spec: `All 3 levels test discriminant control, Vieta structure, and formula traps:
- Level 1 (difficulty 1, patternId "transfer-quadratic-formula-d1"): Tangency / repeated-root parameter — find the exact integer \`k\` so that \`a*x^2 + b*x + k = 0\` has exactly ONE real repeated root (discriminant \`b^2 - 4*a*k = 0\`, engineered with \`b = 2*a*m\` so \`k = a*m^2\` is an exact integer!). Catch solving \`b^2 - a*k = 0\` (forgetting the factor of four) or flipping the sign. Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-quadratic-formula-d2"): Discriminant-to-root-gap transfer — for \`x^2 + bx + c = 0\` engineered with integer roots \`r1 < r2\`, use the discriminant \`Delta = b^2 - 4c = (r2 - r1)^2\` (or find \`r1^2 + r2^2 = (r1 + r2)^2 - 2*r1*r2\` via Vieta's formulas). Exact integer answer. Catch computing \`b^2 + 4c\` or \`(r1 + r2)^2\` directly! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-quadratic-formula-d3"): Spot-the-flaw formula errors — a student applied the quadratic formula to \`a*x^2 + b*x + c = 0\` with \`c < 0\` and wrote \`b^2 - 4ac\` by subtracting \`4*a*|c|\` instead of adding (sign slip on \`-4ac\`), OR divided only \`-b\` by \`2a\` instead of the whole numerator; ask for the true larger integer root (engineered with exact integer roots!). Catch the sign-flipped discriminant or un-divided radical error. Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "exponentials-logarithms",
    tier: 7,
    slug: "exp-log-transfer",
    fileName: "expLogTransfer.ts",
    exportName: "createExpLogTransferGenerator",
    title: "Tier VII · Exponentials & Logarithms Reverse-Transfer",
    spec: `All 3 levels test log-exponential inversion and law-breaking flaws:
- Level 1 (difficulty 1, patternId "transfer-exp-log-d1"): Missing base or inner argument — given \`log_b(M) = n\` (with \`M = b^n\`), find the exact integer base \`b\`, OR given \`log_b(a*x - c) = n\`, solve for the exact integer \`x\`. Catch setting \`a*x - c = b * n\` instead of \`b^n\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-exp-log-d2"): Change-of-base & law compression — evaluate \`log_b(b^p) + log_b(b^q) - log_b(b^r)\` written in collapsed product/quotient form, e.g. \`log_2(2^p * 4^q / 8^r)\` or \`log_3(9^p / 3^q)\` yielding an exact integer (can be positive or negative). Catch multiplying exponents or forgetting to rewrite \`4 = 2^2\` / \`9 = 3^2\`. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-exp-log-d3"): Spot-the-flaw log-sum illusion — a student claimed \`log_b(A) + log_b(B) = log_b(A + B)\` (or \`log_b(A)/log_b(B) = log_b(A - B)\`); engineer clean powers \`A = b^p, B = b^q\` (e.g. \`log_2(4) + log_2(8)\` or \`log_b(b^p) + log_b(b^q)\` inside a combined expression like \`k * (log_b(b^p) + log_b(b^q)) - log_b(b^r)\`) so the true exact integer value is distinct from multiplying \`p*q\`. Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "unit-circle-radians",
    tier: 8,
    slug: "unit-circle-transfer",
    fileName: "unitCircleTransfer.ts",
    exportName: "createUnitCircleTransferGenerator",
    title: "Tier VIII · Unit Circle & Radians Reverse-Transfer",
    spec: `All 3 levels test quadrant sign control, coterminal/reference angles, and exact values:
- Level 1 (difficulty 1, patternId "transfer-unit-circle-d1"): Coterminal & degree-radian conversion transfer — convert \`k * pi / d\` (reduced fraction of \`pi\`) to degrees in \`(0, 720)\` and find the exact integer coterminal angle in \`[0, 360)\` (choose varied clean multiples of \`30, 45, 60\` degrees beyond \`360\`, e.g. \`13pi/6 -> 30\`, \`11pi/4 -> 135\`, \`10pi/3 -> 240\`, etc.). Catch forgetting to subtract a full turn or inverting \`180/pi\`. Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-unit-circle-d2"): Quadrant-signed coordinate transfer — given an angle \`theta\` in Quadrant II, III, or IV (e.g. \`2pi/3, 3pi/4, 5pi/6, 7pi/6, 4pi/3, 5pi/3, 7pi/4, 11pi/6\`) and a circle of radius \`R\` (chosen as an even integer \`2k\` so \`R*cos(theta)\` or \`R*sin(theta)\` is an exact integer whenever \`cos(theta) = +-1/2\` or \`sin(theta) = +-1/2\` or \`0, +-1\`), find the exact integer \`x\`- or \`y\`-coordinate \`R*cos(theta)\` or \`R*sin(theta)\`. Catch dropping the quadrant minus sign or swapping sine and cosine! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-unit-circle-d3"): Spot-the-flaw reference-angle sign error — a student evaluated \`a*cos(theta) + b*sin(phi)\` using Quadrant I positive values for a Quadrant II/III/IV angle where \`cos(theta) = -1/2\` or \`sin(phi) = -1/2\` or \`cos(pi) = -1\`; ask for the true exact integer value (choose even \`a, b\` so result is an exact integer). Catch the Quadrant-I positive-sign slip as a MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "function-composition-inverses",
    tier: 8,
    slug: "composition-inverses-transfer",
    fileName: "compositionInversesTransfer.ts",
    exportName: "createCompositionInversesTransferGenerator",
    title: "Tier VIII · Function Composition & Inverses Reverse-Transfer",
    spec: `All 3 levels test order-sensitivity of composition and true inversion (not reciprocation):
- Level 1 (difficulty 1, patternId "transfer-composition-inverses-d1"): Reverse input through composition — given linear \`f(x) = a*x + b\` and \`g(x) = c*x + d\` engineered so \`f(g(k)) = target\` for an exact integer \`k\`, find \`k\`. Catch reversing the order to \`g(f(k)) = target\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-composition-inverses-d2"): Composition non-commutativity gap — given \`f(x) = a*x + b\` and \`g(x) = x^2 + c\`, evaluate \`f(g(x0)) - g(f(x0))\` at an integer \`x0\` (choose parameters so \`f(g(x0)) !== g(f(x0))\`). Catch returning \`0\` (assuming composition commutes) or reversing the order! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-composition-inverses-d3"): Spot-the-flaw inverse vs reciprocal — a student claimed \`f^(-1)(y) = 1 / f(y)\` (confusing inverse notation with a multiplicative reciprocal) or reversed the undo steps when inverting \`f(x) = a*x + b\`; given \`f(x) = a*x + b\` and \`y0 = a*x0 + b\`, compute \`f^(-1)(y0) + g^(-1)(z0)\` (or \`f^(-1)(g(x0))\`) yielding an exact integer. Catch computing \`a*y0 + b\` (applying \`f\` instead of \`f^(-1)\`) or dividing before subtracting \`b\`. Format: \`evaluated-integer\`.`,
  },
];

// ============================================================================
// TRACK 8B — 6 Cross-Tier Foundations -> Calculus 1 Bridge Generators
// ============================================================================

const WAVE8B_BRIDGE_SPECS = [
  {
    slug: "bridge-exponents-to-power-rule",
    tier: 9,
    fileName: "bridgeExponentsToPowerRule.ts",
    exportName: "createBridgeExponentsToPowerRuleGenerator",
    prereqNodes: ["integer-exponents", "exponents-roots"],
    calcNode: "derivatives-power-chain",
    title: "Bridge · Exponent Laws -> Calculus 1 Power Rule",
    spec: `Explicitly bridges Tier IV exponent/radical algebra into Tier IX Power Rule differentiation:
- Level 1 (difficulty 1, patternId "bridge-exp-power-d1"): Reciprocal rewrite -> derivative: given \`f(x) = a / x^n\` (choose \`n\` in \`[1, 2]\`, \`x0\` in \`[1, 2]\`, and \`a\` a multiple of \`x0^(n+1)\` so \`f'(x0) = -a*n / x0^(n+1)\` is an exact negative integer!), rewrite as \`a*x^(-n)\` and evaluate \`f'(x0)\`. Catch differentiating the denominator directly (\`a / (n*x^(n-1))\`) or dropping the negative sign from the negative exponent! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-exp-power-d2"): Radical rewrite -> derivative: given \`f(x) = a * sqrt(x) + b * x\` evaluated at a perfect square \`x0 = m^2\` (choose \`a = 2 * k * m\` so \`f'(x0) = k + b\` is an exact integer!), rewrite \`sqrt(x) = x^(1/2)\` and evaluate \`f'(x0)\`. Catch forgetting the factor of \`1/2\` or differentiating \`sqrt(x)\` as \`1/sqrt(x)\`. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-exp-power-d3"): Quotient split via exponent subtraction -> derivative: given \`f(x) = (a*x^3 + b*x^2 + c) / x\` (rewrites to \`a*x^2 + b*x + c*x^(-1)\`), choose \`x0 = 1\` or \`x0 = 2\` with \`c\` a multiple of \`x0^2\` so \`f'(x0) = 2*a*x0 + b - c/x0^2\` is an exact integer. Catch taking derivative of numerator over derivative of denominator! Format: \`evaluated-integer\`.`,
  },
  {
    slug: "bridge-factoring-to-limits",
    tier: 9,
    fileName: "bridgeFactoringToLimits.ts",
    exportName: "createBridgeFactoringToLimitsGenerator",
    prereqNodes: ["factoring-quadratics", "rational-radical-expressions"],
    calcNode: "limits-continuity",
    title: "Bridge · Factoring & Rationals -> Calculus 1 0/0 Limits",
    spec: `Explicitly bridges Tier V/VII factoring & rational simplification into Tier IX indeterminate 0/0 limits:
- Level 1 (difficulty 1, patternId "bridge-factor-limit-d1"): Difference-of-squares hole: evaluate \`lim_{x -> a} (x^2 - a^2) / (x - a)\` scaled by \`k\`, i.e. \`lim_{x -> a} k*(x^2 - a^2) / (x - a) = 2*k*a\` (exact integer). Catch returning \`0\` (from \`0/0\`) or \`k*a\` (missing the factor of two). Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-factor-limit-d2"): Factored quadratic removable discontinuity: evaluate \`lim_{x -> r1} (x^2 + b*x + c) / (x - r1)\` where \`x^2 + b*x + c = (x - r1)(x - r2)\` with distinct integers \`r1, r2\` -> exact integer \`r1 - r2\`. Catch returning \`0\` or \`r1 + r2\` (sign slip on the surviving factor). Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-factor-limit-d3"): Two-sided rational cancellation + continuity patch: find the exact integer \`L\` that makes \`f(x) = (a*x^2 + b*x + c) / (x - r1)\` continuous at \`x = r1\`, where the numerator equals \`(x - r1)(p*x + q)\` so \`L = p*r1 + q\` (with \`p >= 2\`). Catch plugging \`r1\` into the wrong factor or dropping the leading coefficient \`p\`. Format: \`evaluated-integer\`.`,
  },
  {
    slug: "bridge-composition-to-chain-usub",
    tier: 9,
    fileName: "bridgeCompositionToChainUsub.ts",
    exportName: "createBridgeCompositionToChainUsubGenerator",
    prereqNodes: ["function-composition-inverses", "algebra-expressions"],
    calcNode: "u-substitution-integrals",
    title: "Bridge · Function Composition -> Chain Rule & u-Substitution",
    spec: `Explicitly bridges Tier VIII inner/outer function decomposition into Tier IX Chain Rule & u-Substitution:
- Level 1 (difficulty 1, patternId "bridge-comp-chain-d1"): Inner/outer Chain Rule derivative: given \`h(x) = (a*x + b)^2\` (or \`(a*x + b)^3\` with small integers), identify inner \`g(x) = a*x + b\` and outer \`f(u) = u^2\`, then evaluate \`h'(x0) = 2*a*(a*x0 + b)\` (exact integer). Catch omitting the inner derivative factor \`a\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-comp-chain-d2"): Tabular Chain Rule composition: given values \`g(x0) = u0\`, \`g'(x0) = m\`, and \`f'(u0) = n\` (plus a distractor value \`f'(x0) = p\` with \`p !== n\`), compute \`(f o g)'(x0) = f'(g(x0)) * g'(x0) = n * m\`. Catch multiplying \`f'(x0) * g'(x0) = p * m\` or forgetting to multiply by \`g'(x0)\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-comp-chain-d3"): Reverse Chain Rule (u-Substitution definite integral): evaluate \`int_0^b 2*a*x * (a*x^2 + c) dx\` or \`int_0^b a * (a*x + c)^2 dx\` where letting \`u = a*x + c\` gives \`[(u^3)/3]\` — choose \`a, b, c\` so \`((a*b + c)^3 - c^3) / 3\` is an exact integer (e.g. \`b = 1\` and \`a\` a multiple of \`3\`, or \`int_0^b 2*k*x*(k*x^2 + m) dx = ((k*b^2 + m)^2 - m^2)/2\`, always an exact integer whenever \`k*b^2\` is even or \`(k*b^2)*(k*b^2 + 2m)\` is even — even simpler, \`int_0^b 2*a*(a*x + c) dx = (a*b + c)^2 - c^2\`, ALWAYS an exact integer for any integers \`a, b, c\`!). Catch forgetting the \`1/a\` scaling or forgetting to substitute the lower limit \`c^2\`! Format: \`evaluated-integer\`.`,
  },
  {
    slug: "bridge-linear-to-tangent-approx",
    tier: 9,
    fileName: "bridgeLinearToTangentApprox.ts",
    exportName: "createBridgeLinearToTangentApproxGenerator",
    prereqNodes: ["slope-intercept", "two-step-equations"],
    calcNode: "derivative-applications",
    title: "Bridge · Slope-Intercept Lines -> Tangent Lines & Linearization",
    spec: `Explicitly bridges Tier V slope-intercept geometry into Tier IX tangent lines & linear approximation:
- Level 1 (difficulty 1, patternId "bridge-linear-tangent-d1"): Tangent line y-intercept: for \`f(x) = a*x^2 + b*x + c\` at \`x = x0\`, find slope \`m = f'(x0)\` and point \`(x0, f(x0))\`, then compute the tangent line's \`y\`-intercept \`y0 - m*x0\` (exact integer). Catch returning \`c\` (the curve's y-intercept) or \`y0 + m*x0\` (sign slip)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-linear-tangent-d2"): Linear approximation \`L(x1)\`: construct the tangent line \`L(x) = f(x0) + f'(x0)*(x - x0)\` for \`f(x) = a*x^2 + b*x + c\` at \`x0\`, and evaluate \`L(x0 + h)\` for integer step \`h\` in \`[-2, -1, 1, 2]\` (exact integer). Catch computing \`f(x0 + h)\` (exact curve value instead of linear approximation) or \`f(x0) + f'(x0)*x1\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-linear-tangent-d3"): Parallel tangent point: find the exact integer \`x\`-coordinate where the tangent line to \`f(x) = a*x^2 + b*x + c\` is parallel to the line \`y = m*x + d\` (engineer \`m = 2*a*xStar + b\` so \`xStar\` is an exact integer!). Catch setting \`f(x) = m\` instead of \`f'(x) = m\`, or using the line's intercept \`d\` instead of its slope \`m\`. Format: \`evaluated-integer\`.`,
  },
  {
    slug: "bridge-trig-to-calc-trig",
    tier: 9,
    fileName: "bridgeTrigToCalcTrig.ts",
    exportName: "createBridgeTrigToCalcTrigGenerator",
    prereqNodes: ["unit-circle-radians", "trig-identities-equations"],
    calcNode: "derivatives-power-chain",
    title: "Bridge · Unit Circle & Identities -> Calculus 1 Trig Derivatives & Integrals",
    spec: `Explicitly bridges Tier VIII unit-circle values & trig identities into Tier IX trig derivatives and definite integrals:
- Level 1 (difficulty 1, patternId "bridge-trig-calc-d1"): Derivative + unit circle evaluation: given \`f(x) = a*sin(x) + b*cos(x)\`, evaluate \`f'(theta)\` at \`theta\` in \`[0, pi/2, pi]\` (or \`pi/6, pi/3\` with even \`a, b\` so result is an exact integer!). Catch forgetting the minus sign in \`d/dx[cos(x)] = -sin(x)\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-trig-calc-d2"): Identity simplification BEFORE differentiating/integrating: simplify \`f(x) = a*(sin^2(x) + cos^2(x)) + b*x\` (or \`f(x) = k*sin(x)*cos(x) = (k/2)*sin(2x)\` at \`x = 0\`, where \`f'(0) = k\`) using Pythagorean or double-angle identity and evaluate \`f'(0)\` (exact integer!). Catch treating \`sin^2(x) + cos^2(x)\` as variable or dropping the chain factor on \`sin(2x)\`. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-trig-calc-d3"): Definite trig integral via unit circle endpoints: evaluate \`int_0^(pi/2) (a*sin(x) + b*cos(x)) dx = a + b\` OR \`int_0^pi a*sin(x) dx = 2*a\` OR \`int_0^(pi/3) 2*a*sin(x) dx = a\` (combine with varied \`a, b\` so answers vary widely across exact integers!). Catch flipping the sign of the antiderivative of \`sin(x)\` or forgetting to subtract the lower endpoint \`cos(0) = 1\`! Format: \`evaluated-integer\`.`,
  },
  {
    slug: "bridge-geometry-to-opt-related-rates",
    tier: 9,
    fileName: "bridgeGeometryToOptRelatedRates.ts",
    exportName: "createBridgeGeometryToOptRelatedRatesGenerator",
    prereqNodes: ["perimeter-area", "circles", "pythagorean-theorem", "similar-triangles"],
    calcNode: "related-rates-optimization",
    title: "Bridge · Geometry Formulas -> Optimization & Related Rates",
    spec: `Explicitly bridges Tier VI perimeter/area/Pythagoras/circle formulas into Tier IX optimization & related rates:
- Level 1 (difficulty 1, patternId "bridge-geo-opt-d1"): Perimeter-constrained rectangle optimization: a rectangle (or three-sided fence along a wall!) has fixed perimeter \`P = 4*s\` (or \`2*x + y = 4*s\`); write area \`A(x)\`, set \`A'(x) = 0\`, and find the exact integer maximum area (e.g. \`s^2\` or \`2*s^2\`). Catch failing to halve the perimeter before squaring or returning the side length instead of the area! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-geo-opt-d2"): Expanding square or circle related rate: a square's side length \`s\` grows at rate \`ds/dt = v\` (so \`dA/dt = 2*s*v\`), OR a cube's edge grows at \`v\` (so \`dV/dt = 3*s^2*v\`); find the exact integer rate of change of area/volume at \`s = s0\`. Catch plugging \`v\` directly into the area formula (\`v^2\`) or dropping the factor from differentiating \`s^2\` / \`s^3\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-geo-opt-d3"): Pythagorean sliding-ladder related rate: a ladder of length \`L = 5*k\` (or \`13*k\` from a Pythagorean triple \`(a, b, c)\`) rests against a wall; when the base is at \`x = a\` (so \`y = b\`) and slides outward at \`dx/dt = b * m\` (chosen as a multiple of \`b\` so \`dy/dt = -(x/y)*(dx/dt) = -a * m\` is an exact negative integer!), find \`dy/dt\`. Catch dropping the minus sign (ladder moving down!) or inverting \`y/x\`! Format: \`evaluated-integer\`.`,
  },
];

// ============================================================================
// HIGH-VERIFICATION SYSTEM PROMPT (INLINED TYPES + ZERO-$$ HELPER + EXAMPLE)
// ============================================================================

function buildWave8SystemPrompt(trackLabel, targetSubdir) {
  return `You are a Principal TypeScript & Math Academy Curriculum Engineer building closed-book **${trackLabel}** for **Malex** (Foundations -> Calculus 1 mastery engine).

YOUR OUTPUT WILL BE COMPILED AND STRESS-TESTED LIVE ACROSS 100 PROBLEMS (25 seeds x 4 difficulty modes):
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript, zero errors)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying on ALL 100 live generated problems:
    - Canonical \`answer\` grades TRUE under Malex's REAL \`checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint)\`
    - \`acceptableAnswers\` is a \`string[]\` that ALWAYS includes \`answer\`
    - \`choices\` has length 4, all 4 distinct, includes \`answer\`, ZERO \`" · alt "\`, ZERO \`$\` inside \`answer\` or \`choices\`, and ALL 3 distractors grade FALSE under \`checkMathAnswer\`
    - Distinct \`patternId\` per difficulty level (1, 2, 3) AND non-constant answers across 25 seeds (>= 3 distinct answers per difficulty level!)
    - \`mistakePatterns\` has >= 1 entry (aim for 2-3), every \`mistakePattern\` has required \`id\`, \`answer\`, and \`diagnosis\`, every \`mistakePattern.answer\` grades FALSE under \`checkMathAnswer\`, and EVERY \`mistakePattern.diagnosis\` has **ZERO digits (0-9)** — not even inside exponents like \`x^2\`! Write words ("squared", "doubled", "the inner factor") instead of digits in diagnoses!
    - Every \`prompt\`, \`hint\`, \`steps[*]\`, and \`mistakePatterns[*].diagnosis\` passes REAL \`katex.renderToString(...)\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO leading/trailing spaces inside \`$...$\`, and ZERO test-prep framing (no GED/SAT/ACT/AP).

EXACT INLINED TYPE CONTRACTS (file lives in \`${targetSubdir}/\`):
\`\`\`ts
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { FormatConstraint, GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

// Reference (already declared in ../types and ../calcExpansionGenerators — DO NOT redeclare):
// interface MistakePattern { id: string; answer: string; diagnosis: string; }
// type FormatConstraint = "simplified-fraction" | "evaluated-integer" | "evaluated-decimal" | ...;
// ProblemDraft REQUIRED fields:
//   prompt: string;
//   answer: string;
//   acceptableAnswers: string[];
//   choices: string[];
//   hint: string;
//   steps: string[];
// ProblemDraft OPTIONAL fields:
//   formatConstraint?: FormatConstraint;
//   patternId?: string;
//   mistakePatterns?: MistakePattern[];
// CalcExpansionTools methods:
//   randInt(rng: Rng, min: number, max: number): number;
//   pick<T>(rng: Rng, items: readonly T[]): T;
//   makeChoices(rng: Rng, answer: string, distractors: string[]): string[];
//   attachMentor(patternId: string, draft: ProblemDraft, mistakes: MistakePattern[]): ProblemDraft;
//   formatFrac(num: number, den: number): string;
//   formatLinear(coeff: number, constant: number): string;
\`\`\`

CRITICAL STATIC-PRECHECK RULES (READ CAREFULLY!):
1. NEVER write the two characters \`$$\` ANYWHERE in your TypeScript source! Even writing a template literal starting with \`$\` immediately before \`\${expr}\` creates \`$$\` in source code and fails the static precheck!
   ALWAYS define and use this tiny helper for ALL inline math spans:
   \`\`\`ts
   function tex(math: string): string {
     return "$" + math.trim() + "$";
   }
   \`\`\`
   Example: \`"Solve " + tex(a + "x + " + b + " = " + c) + " for " + tex("x") + "."\` -> ZERO \`$$\` in source, ALWAYS balanced \`$...$\`, ZERO leading/trailing spaces!
2. NEVER write backslash-paren or backslash-bracket anywhere in your TypeScript source (not even in comments or regexes).
3. NEVER call \`Math.random()\` — use ONLY \`rng\` via \`tools.randInt\` / \`tools.pick\`.
4. NEVER put \`$\` inside \`answer\`, \`acceptableAnswers\`, \`choices\`, or \`mistakePatterns[*].answer\`.
5. NEVER put ANY digit \`0-9\` inside \`mistakePatterns[*].diagnosis\` (not even inside LaTeX like \`x^2\` — write "squared" or "the exponent" in prose!).
6. NEVER emit duplicate distractors or distractors equivalent to \`answer\` — build a small \`distinctIntDistractors(ans, candidates)\` or \`distinctFracDistractors(ans, candidates)\` helper so \`tools.makeChoices\` ALWAYS receives >= 5 distinct wrong strings and NEVER falls back to \`" · alt "\`.

CANONICAL MINIMAL WORKING EXAMPLE (follow this exact clean style):
\`\`\`ts
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  for (const w of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3]) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 4) break;
  }
  return out;
}

export function createExampleGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    const a = tools.randInt(rng, 2, 6);
    const k = tools.randInt(rng, 2, 7);
    const target = a * k + 3;
    const ans = String(k);
    const mistakes: MistakePattern[] = [
      {
        id: "forgot-subtract-constant",
        answer: String(k + 1),
        diagnosis: "Subtract the constant term before dividing by the coefficient.",
      },
    ];
    return tools.attachMentor(
      level === 1 ? "example-d1" : level === 2 ? "example-d2" : "example-d3",
      {
        prompt: "Find " + tex("k") + " if " + tex(a + "k + 3 = " + target) + ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(k, [k + 1, k - 1, -k, a + k])),
        hint: "Isolate the term with " + tex("k") + " first, then divide.",
        steps: [
          "Subtract " + tex("3") + " from both sides to get " + tex(a + "k = " + (target - 3)) + ".",
          "Divide by " + tex(String(a)) + " to obtain " + tex("k = " + k) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
\`\`\`

Output ONLY ONE complete fenced \`\`\`ts ... \`\`\` code block with ZERO prose outside it.`;
}

// ============================================================================
// SHARED 100-PROBLEM LIVE VITEST HARNESS
// ============================================================================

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
        const p = gen(makeRng(seed * 107 + ${spec.tier} * 37 + (level ?? 9)), level);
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

function buildTrack8AJobs() {
  const sys = buildWave8SystemPrompt(
    "Reverse-Transfer & Conceptual Mastery Generators",
    "src/features/deltamu/wave8Transfer",
  );
  return WAVE8A_TRANSFER_SPECS.map((spec) => {
    const userPrompt = `Write the production Malex Reverse-Transfer & Conceptual Mastery Generator for node \`${spec.nodeId}\`:

REQUIRED EXPORT SIGNATURE:
- File: \`src/features/deltamu/wave8Transfer/${spec.fileName}\`
- Export name: \`export function ${spec.exportName}(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft\`
- Focus: **${spec.title}** (Tier ${spec.tier}, node \`${spec.nodeId}\`)

DESIGN SPECIFICATION:
${spec.spec}

PRE-FLIGHT CHECKS:
1. Import ONLY from \`"../calcExpansionGenerators"\`, \`"../difficulty"\`, and \`"../types"\` (only import types you actually use so ESLint has 0 unused imports!).
2. Use the \`tex(math)\` helper (\`return "$" + math.trim() + "$"\`) for ALL inline math so the source file contains ZERO \`$$\` substrings and ZERO leading/trailing spaces inside math spans.
3. Ensure \`difficulty === 1\`, \`2\`, \`3\` each have a distinct \`patternId\`, include \`acceptableAnswers: [ans]\`, produce >= 3 distinct answers across seeds, and pass distinct non-colliding distractors to \`tools.makeChoices\`.
4. Ensure EVERY \`mistakePatterns[*]\` has \`id\`, \`answer\`, \`diagnosis\` with **ZERO digits (0-9)** in \`diagnosis\` (not even inside LaTeX exponents!) and every \`mistakePattern.answer\` grades FALSE.
5. Keep clean, readable, and under ~240 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`;

    return {
      job_id: `wave8a:transfer:${spec.nodeId}`,
      type: "wave8-transfer-generator",
      node_id: spec.nodeId,
      tier: spec.tier,
      file_name: spec.fileName,
      export_name: spec.exportName,
      target_subdir: "src/features/deltamu/wave8Transfer",
      harness_ts: buildGeneratorHarness(
        spec,
        `Wave 8A Transfer Generator: ${spec.nodeId}`,
      ),
      messages: [
        { role: "system", content: sys },
        { role: "user", content: userPrompt },
      ],
    };
  });
}

function buildTrack8BJobs() {
  const sys = buildWave8SystemPrompt(
    "Foundations -> Calculus 1 Bridge Generators",
    "src/features/deltamu/wave8Bridges",
  );
  return WAVE8B_BRIDGE_SPECS.map((spec) => {
    const userPrompt = `Write the production Malex Cross-Tier Foundations -> Calculus 1 Bridge Generator:

REQUIRED EXPORT SIGNATURE:
- File: \`src/features/deltamu/wave8Bridges/${spec.fileName}\`
- Export name: \`export function ${spec.exportName}(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft\`
- Focus: **${spec.title}**
- Prerequisite Nodes Bridged: \`${spec.prereqNodes.join("`, `")}\` -> Calculus 1 Node: \`${spec.calcNode}\`

BRIDGE DESIGN SPECIFICATION:
${spec.spec}

PRE-FLIGHT CHECKS:
1. Import ONLY from \`"../calcExpansionGenerators"\`, \`"../difficulty"\`, and \`"../types"\` (zero unused imports!).
2. Use the \`tex(math)\` helper (\`return "$" + math.trim() + "$"\`) for ALL inline math so the source file contains ZERO \`$$\` substrings and ZERO leading/trailing spaces inside math spans.
3. Ensure \`difficulty === 1\`, \`2\`, \`3\` each have a distinct \`patternId\`, include \`acceptableAnswers: [ans]\`, produce >= 3 distinct answers across seeds, and pass distinct non-colliding distractors to \`tools.makeChoices\`.
4. Ensure EVERY \`mistakePatterns[*]\` has \`id\`, \`answer\`, \`diagnosis\` with **ZERO digits (0-9)** in \`diagnosis\` (not even inside LaTeX exponents!) and every \`mistakePattern.answer\` grades FALSE.
5. Strictly Foundations -> Calculus 1 (NO Calc 2 series/Taylor/IBP). Keep clean, readable, and under ~240 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`;

    return {
      job_id: `wave8b:bridge:${spec.slug}`,
      type: "wave8-bridge-generator",
      node_id: spec.calcNode,
      prereq_nodes: spec.prereqNodes,
      tier: spec.tier,
      file_name: spec.fileName,
      export_name: spec.exportName,
      target_subdir: "src/features/deltamu/wave8Bridges",
      harness_ts: buildGeneratorHarness(
        spec,
        `Wave 8B Calculus 1 Bridge Generator: ${spec.slug}`,
      ),
      messages: [
        { role: "system", content: sys },
        { role: "user", content: userPrompt },
      ],
    };
  });
}

function main() {
  const jobs8A = buildTrack8AJobs();
  const jobs8B = buildTrack8BJobs();
  const allJobs = [...jobs8A, ...jobs8B];

  // Self-verify unique job IDs, unique file names, and exact 14 + 6 = 20 split
  const uniqueIds = new Set(allJobs.map((j) => j.job_id));
  const uniqueFiles = new Set(allJobs.map((j) => j.file_name));
  if (jobs8A.length !== 14 || jobs8B.length !== 6 || uniqueIds.size !== 20 || uniqueFiles.size !== 20) {
    throw new Error(
      `Expected 14 Track 8A + 6 Track 8B = 20 unique jobs, got ${jobs8A.length} + ${jobs8B.length}`,
    );
  }

  mkdirSync(outDir, { recursive: true });
  const jsonl = allJobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");
  console.log(`Exported ${allJobs.length} Wave 8 jobs to: ${outFile}`);
  console.log(`  - Track 8A (14 Reverse-Transfer & Conceptual Mastery Hubs, Tiers 1-8): ${jobs8A.length} jobs`);
  console.log(`  - Track 8B (6 Cross-Tier Foundations -> Calculus 1 Bridges, Tier 9):    ${jobs8B.length} jobs`);
  console.log(`  - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

main();
