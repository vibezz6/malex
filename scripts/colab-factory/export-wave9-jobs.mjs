#!/usr/bin/env node
/**
 * Wave 9 Exporter — Foundations -> Calculus 1 (Tiers 1..9) Reverse-Transfer Mastery Part 2
 *
 * Outputs 20 closed-loop live-tested TypeScript jobs into:
 *   scripts/colab-factory/out/wave9_jobs.jsonl
 *
 *   - Track 9A (14 jobs, `wave9-transfer-generator`, `src/features/deltamu/wave9Transfer/`):
 *       Next 14 highest-leverage Tiers 1..8 Foundations -> Precalculus Reverse-Transfer
 *       & Conceptual Mastery hubs (complementing Wave 8A's 14 hubs with zero overlap):
 *         1. factorsMultiplesTransfer.ts       (T1 · factors-multiples)
 *         2. fractionMulDivTransfer.ts         (T2 · fraction-mul-div)
 *         3. proportionsTransfer.ts            (T3 · proportions)
 *         4. exponentsRootsTransfer.ts         (T4 · exponents-roots)
 *         5. twoStepEquationsTransfer.ts       (T5 · two-step-equations)
 *         6. linearInequalitiesTransfer.ts     (T5 · linear-inequalities)
 *         7. perimeterAreaTransfer.ts          (T6 · perimeter-area)
 *         8. pythagoreanTheoremTransfer.ts     (T6 · pythagorean-theorem)
 *         9. similarTrianglesTransfer.ts       (T6 · similar-triangles)
 *        10. polynomialOpsTransfer.ts          (T7 · polynomial-operations)
 *        11. rationalRadicalTransfer.ts        (T7 · rational-radical-expressions)
 *        12. sequencesSeriesTransfer.ts        (T7 · sequences-series)
 *        13. trigIdentitiesTransfer.ts         (T8 · trig-identities-equations)
 *        14. domainRangeAsymptotesTransfer.ts  (T8 · domain-range-asymptotes)
 *
 *   - Track 9B (6 jobs, `wave9-calc1-transfer-generator`, `src/features/deltamu/wave9Transfer/`):
 *       Flagship Tier 9 Calculus 1 Conceptual & Reverse-Transfer Mastery hubs closing the
 *       top of the Foundations -> Calculus 1 Spine:
 *        15. limitsContinuityTransfer.ts       (T9 · limits-continuity)
 *        16. derivativesPowerChainTransfer.ts  (T9 · derivatives-power-chain)
 *        17. productQuotientTransfer.ts        (T9 · product-quotient-rules)
 *        18. derivativeApplicationsTransfer.ts (T9 · derivative-applications)
 *        19. definiteIntegralsTransfer.ts      (T9 · definite-integrals)
 *        20. uSubIntegralsTransfer.ts          (T9 · u-substitution-integrals)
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
const outFile = join(outDir, "wave9_jobs.jsonl");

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
`;

// ============================================================================
// TRACK 9A — 14 Foundations -> Precalculus Reverse-Transfer Hubs (Tiers 1..8)
// ============================================================================

const WAVE9A_TRANSFER_SPECS = [
  {
    nodeId: "factors-multiples",
    tier: 1,
    slug: "factors-multiples-transfer",
    fileName: "factorsMultiplesTransfer.ts",
    exportName: "createFactorsMultiplesTransferGenerator",
    title: "Tier I · Factors, Multiples, GCF & LCM Reverse-Transfer",
    spec: `All 3 levels test structural divisibility and reverse GCF/LCM reasoning (exact integers):
- Level 1 (difficulty 1, patternId "transfer-factors-multiples-d1"): Reverse number from GCF & LCM identity — given positive integer \`a = g * p\` (with coprime integers \`p, q\` chosen from clean coprime pairs like \`(2,3),(2,5),(3,4),(3,5),(3,7),(4,5),(5,6)\` and \`g\` in \`[2, 7]\`), \`gcd(a, b) = g\`, and \`lcm(a, b) = g * p * q\`, find \`b = g * q\` using \`a * b = gcd(a, b) * lcm(a, b)\`. Catch returning \`g * p * q\` (LCM itself) or \`lcm / g\` (forgetting to multiply back by \`g\` or dividing by \`p\` wrong). Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-factors-multiples-d2"): Prime-power exponent transfer — given \`N = 2^a * 3^b\` and \`M = 2^c * 3^d\` (with small exponents in \`[1, 4]\` and \`a !== c\`, \`b !== d\`), find the exact integer value of \`gcd(N, M)\` OR the total number of positive divisors \`(a + 1)(b + 1)\` of \`2^a * 3^b\`. Catch multiplying \`a * b\` instead of \`(a + 1)(b + 1)\` or taking max exponents instead of min exponents for GCF! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-factors-multiples-d3"): Spot-the-flaw LCM vs product trap — a student claimed \`lcm(a, b) = a * b\` for two non-coprime multiples \`a = g * p, b = g * q\` (with \`g >= 2\` and coprime \`p, q\`); ask for the true exact \`lcm(a, b) = g * p * q\`, or how much smaller the true LCM is than \`a * b\` (\`g * p * q * (g - 1)\` -> even cleaner: ask for the true exact \`lcm(a, b)\` directly!). Catch returning \`a * b\` (forgetting to divide out the shared factor) or \`g\` (confusing GCF with LCM). Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "fraction-mul-div",
    tier: 2,
    slug: "fraction-mul-div-transfer",
    fileName: "fractionMulDivTransfer.ts",
    exportName: "createFractionMulDivTransferGenerator",
    title: "Tier II · Fraction Multiplication & Division Reverse-Transfer",
    spec: `All 3 levels test multiplicative scaling, reciprocals, and reverse missing-factor fractions:
- Level 1 (difficulty 1, patternId "transfer-fraction-mul-div-d1"): Reverse missing numerator in fraction division — find the exact positive integer \`k\` so that \`(k / d1) / (n2 / d2) = target\` where \`target\` is a clean integer or reduced fraction (engineer \`k = m * n2\`, \`d1 = d2\`, so \`(k / d1) / (n2 / d1) = m\` -> vary \`n2\` in \`[2, 6]\`, \`m\` in \`[2, 7]\`, \`d1\` in \`[3, 9]\` coprime to \`n2\`, ask for \`k = m * n2\`). Catch multiplying \`m\` by the denominator instead of the numerator or dividing \`m\` by \`n2\`. Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-fraction-mul-div-d2"): Compound reciprocal scaling — evaluate \`(a / b) / (c / d) * (e / f)\` engineered to reduce cleanly via \`tools.formatFrac\`, with varied small integers in \`[2, 9]\` so answers vary widely across reduced fractions (skip cases where reduced denominator is 1 if you want strictly simplified-fraction, OR allow reduced fractions and use \`formatConstraint: "simplified-fraction"\` ONLY when \`den > 1\` and \`"evaluated-integer"\` when \`den === 1\`, OR even better: ensure \`den > 1\` by picking a prime factor in the denominator not present in numerator!). Catch flipping the first fraction instead of the divisor! Format: \`simplified-fraction\`.
- Level 3 (difficulty 3, patternId "transfer-fraction-mul-div-d3"): Spot-the-flaw multiply-vs-divide inversion — a student computed \`(a / b) / (c / d)\` by multiplying straight across \`(a * c) / (b * d)\` instead of multiplying by the reciprocal; engineer \`a, b, c, d\` so the true quotient \`(a * d) / (b * c)\` is an exact integer \`q\` (pick \`a = q * c\`, \`b = d\` -> too trivial; pick \`d = k * b\` and \`a = m * c\` with \`k, m\` in \`[2, 5]\` so true answer is \`k * m\`!). Catch returning \`(a * c) / (b * d)\` or flipping both fractions! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "proportions",
    tier: 3,
    slug: "proportions-transfer",
    fileName: "proportionsTransfer.ts",
    exportName: "createProportionsTransferGenerator",
    title: "Tier III · Proportions & Scaling Invariance Reverse-Transfer",
    spec: `All 3 levels test multiplicative invariance vs additive fallacies (exact integers):
- Level 1 (difficulty 1, patternId "transfer-proportions-d1"): Reverse missing offset inside a proportion — find the exact integer \`k\` so that \`(k + c) / b = a / d\` where \`a / d\` simplifies cleanly and \`b = m * d\` so \`k + c = m * a\` and \`k = m * a - c\` (exact integer!). Catch adding \`c\` instead of subtracting \`c\`, or cross-multiplying the wrong diagonal. Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-proportions-d2"): Direct vs inverse proportion transfer — a fixed job takes \`w1\` workers \`t1\` hours (so total worker-hours is \`W = w1 * t1\`); if \`w2\` workers (a clean divisor of \`W\`, \`w2 !== w1\`) do the same job at the same rate, how many hours does it take? Answer is \`W / w2\`. Catch applying direct proportion (\`t1 * w2 / w1\` when divisible, or \`t1 + (w1 - w2)\`) instead of inverse proportion! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-proportions-d3"): Spot-the-flaw additive-shift proportion fallacy — a student argued that adding \`s\` to both parts of ratio \`a : b\` keeps it proportional, writing \`a / b = (a + s) / (b + s)\`; if the first quantity increases from \`a\` to \`a * m\` (where \`s = a * (m - 1)\`), what must the second quantity become to preserve the true ratio \`a : b\`? True answer is \`b * m\`, while the additive-fallacy trap is \`b + s\`. Ensure \`a !== b\` so \`b * m !== b + s\` ALWAYS! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "exponents-roots",
    tier: 4,
    slug: "exponents-roots-transfer",
    fileName: "exponentsRootsTransfer.ts",
    exportName: "createExponentsRootsTransferGenerator",
    title: "Tier IV · Exponents & Roots Reverse-Transfer",
    spec: `All 3 levels test root/power inversion and non-linearity of radicals (exact integers):
- Level 1 (difficulty 1, patternId "transfer-exponents-roots-d1"): Reverse radicand parameter — find the exact positive integer \`k\` so that \`sqrt(a * k + b) = r\` (engineer \`r\` in \`[4, 11]\`, \`a\` in \`[2, 6]\`, \`k\` in \`[2, 9]\`, \`b = r^2 - a * k\`, ensuring \`b !== 0\`). Catch forgetting to square \`r\` (solving \`a * k + b = r\`) or doubling \`r\` instead of squaring! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-exponents-roots-d2"): Nested root-power bridge — evaluate \`sqrt(b^(2*n)) + (sqrt(m^2))^p\` or find the exact integer \`k\` such that \`(sqrt(k))^3 = m^3\` (i.e. \`k = m^2\`) or \`sqrt(a^2 * b^2) = a * b\` combined with a power term \`a * b - c\`. Catch halving the base instead of the exponent on \`sqrt(b^(2n))\`, or adding exponents instead of dividing by two. Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-exponents-roots-d3"): Spot-the-flaw radical sum fallacy — a student claimed \`sqrt(a^2 + b^2) = a + b\` on a Pythagorean triple \`(a, b, c)\` (use scaled triples from \`(3,4,5),(5,12,13),(8,15,17),(7,24,25)\` with scale \`s\` in \`[1, 3]\`); ask for the true exact value of \`sqrt(a^2 + b^2)\` (= \`c\`). Include \`a + b\` as the signature MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "two-step-equations",
    tier: 5,
    slug: "two-step-equations-transfer",
    fileName: "twoStepEquationsTransfer.ts",
    exportName: "createTwoStepEquationsTransferGenerator",
    title: "Tier V · Two-Step Equations Reverse-Transfer",
    spec: `All 3 levels test equation-structure inversion and solution preservation (exact integers):
- Level 1 (difficulty 1, patternId "transfer-two-step-d1"): Reverse parameter for target root — find the exact integer \`k\` so that the equation \`a * x + k = c\` has solution \`x = x0\` (pick \`a\` in \`[2, 7]\`, \`x0\` in \`[-5, 6]\` nonzero, \`k\` in \`[-12, 12]\` nonzero, \`c = a * x0 + k\`). Catch adding \`a * x0\` to \`c\` instead of subtracting, or solving for \`x\` incorrectly! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-two-step-d2"): Shared-solution equation chain — if \`a * x + b = c\` has solution \`x = x0\`, evaluate the new expression \`p * x0 + q\` (engineer exact integer \`x0\`). Catch stopping at \`x0\` without substituting into \`p * x + q\`, or reversing the sign of \`b\` when solving! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-two-step-d3"): Spot-the-flaw partial-division error — a student tried to solve \`a * x + b = c\` by dividing ONLY \`a * x\` and \`c\` by \`a\` (forgetting to divide \`b\`, writing \`x + b = c / a\`); engineer \`c\` divisible by \`a\` AND \`b\` divisible by \`a\` so BOTH the true answer \`(c - b) / a\` and the student's wrong answer \`c / a - b\` are distinct exact integers (with \`a >= 2, b !== 0\`)! Ask for the true exact solution \`x\`. Include \`c / a - b\` as a MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "linear-inequalities",
    tier: 5,
    slug: "linear-inequalities-transfer",
    fileName: "linearInequalitiesTransfer.ts",
    exportName: "createLinearInequalitiesTransferGenerator",
    title: "Tier V · Linear Inequalities & Sign-Flip Reverse-Transfer",
    spec: `All 3 levels test negative-multiplier direction reversal and integer boundary control (exact integers):
- Level 1 (difficulty 1, patternId "transfer-inequalities-d1"): Strict vs inclusive boundary integer — find the GREATEST integer \`x\` satisfying \`-a * x + b > c\` (engineer \`(b - c) / a = m\` exact integer so \`x < m\`, making the greatest integer \`m - 1\`!) OR LEAST integer satisfying \`-a * x + b <= c\` (so \`x >= m\`, least integer \`m\`). Catch forgetting to flip the sign (\`m + 1\`) or confusing strict vs inclusive (\`m\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-inequalities-d2"): Compound inequality integer count — how many integers \`x\` satisfy \`L <= a * x + b <= R\` where \`L = a * xMin + b\` and \`R = a * xMax + b\` (with \`xMax - xMin\` in \`[3, 9]\`), giving exact integer count \`xMax - xMin + 1\`! Catch forgetting the \`+ 1\` endpoint count (\`xMax - xMin\`) or forgetting to divide the interval width by \`a\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-inequalities-d3"): Reverse parameter from solution ray — find the exact integer \`k\` so that \`-a * x + k >= c\` has the solution set \`x <= m\` (so \`k - c = a * m => k = c + a * m\`). Catch forgetting the sign flip or computing \`c - a * m\`! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "perimeter-area",
    tier: 6,
    slug: "perimeter-area-transfer",
    fileName: "perimeterAreaTransfer.ts",
    exportName: "createPerimeterAreaTransferGenerator",
    title: "Tier VI · Perimeter & Area Structural Reverse-Transfer",
    spec: `All 3 levels test perimeter/area independence and quadratic area scaling (exact integers):
- Level 1 (difficulty 1, patternId "transfer-perimeter-area-d1"): Reverse missing dimension from perimeter -> area — a rectangle has perimeter \`P = 2 * (w + h)\` and width \`w\`; find its exact area \`w * h\`! Catch computing \`(P - w) * w\` (forgetting to halve the perimeter first!) or returning \`h\` instead of the area! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-perimeter-area-d2"): Same-perimeter area comparison — a square and a non-square rectangle BOTH have perimeter \`P = 4 * s\`; if the rectangle has width \`s - d\` (and length \`s + d\`, with \`1 <= d < s\`), how much GREATER is the square's area than the rectangle's area? Exact integer \`s^2 - (s^2 - d^2) = d^2\` (pick varied \`d\` in \`[2, 7]\` and \`s\` in \`[d + 2, d + 6]\`)! Catch assuming same perimeter implies same area (\`0\`) or returning \`2 * d\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-perimeter-area-d3"): Spot-the-flaw linear vs quadratic area scaling — a student claimed that scaling every side of a polygon (or triangle/rectangle) of area \`A0\` by factor \`k\` (in \`[2, 5]\`) multiplies the area by \`k\`; find the true new area \`A0 * k^2\`. Include \`A0 * k\` (linear scaling trap) and \`A0 + k^2\` as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "pythagorean-theorem",
    tier: 6,
    slug: "pythagorean-theorem-transfer",
    fileName: "pythagoreanTheoremTransfer.ts",
    exportName: "createPythagoreanTheoremTransferGenerator",
    title: "Tier VI · Pythagorean Theorem Reverse-Transfer",
    spec: `All 3 levels use exact scaled Pythagorean triples \`(a, b, c)\` (exact integers):
- Level 1 (difficulty 1, patternId "transfer-pythagorean-d1"): Reverse leg -> perimeter or area — a right triangle has hypotenuse \`c\` and one leg \`a\` from a scaled Pythagorean triple \`(a, b, c)\`; find its exact AREA \`(a * b) / 2\` (always an exact integer since every Pythagorean triple has at least one even leg!). Catch using the hypotenuse as a leg (\`(a * c) / 2\` when even, or \`a * b\` forgetting to divide by two) or stopping at leg \`b\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-pythagorean-d2"): Diagonal of a rectangle / coordinate distance transfer — a rectangle has width \`a\` and diagonal \`c\` (from a scaled Pythagorean triple); find its perimeter \`2 * (a + b)\`! Catch adding \`2 * (a + c)\` (treating the diagonal as a side) or computing \`a + b\` (half-perimeter)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-pythagorean-d3"): Spot-the-flaw hypotenuse-leg addition error — a student found the missing leg of a right triangle with hypotenuse \`c\` and leg \`a\` by writing \`x^2 = c^2 + a^2\` instead of \`c^2 - a^2\`; ask for the true value of \`x^2\` (or true exact leg \`b\`!). Make it ask for the true missing leg \`b\` (with \`c - a\` as the linear-subtraction trap and \`c + a\` as the addition trap, or ask for \`x^2 = b^2\` with \`c^2 + a^2\` as the exact MistakePattern!). Asking for \`x^2 = c^2 - a^2\` OR asking for exact \`b\` with \`Math.abs(c - a)\` and \`Math.round(Math.sqrt(c*c + a*a))\` — actually asking for \`b\` with traps \`c - a\` (forgot to square!), \`c + a\`, and \`b * 2\` is super crisp AND asking for the square of the missing leg \`b^2\` catches \`c^2 + a^2\` verbatim! Pick exact leg \`b\` with traps \`c - a\` (linear subtraction without squaring), \`c + a\`, and \`Math.abs(a - b) || b + 1\`. Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "similar-triangles",
    tier: 6,
    slug: "similar-triangles-transfer",
    fileName: "similarTrianglesTransfer.ts",
    exportName: "createSimilarTrianglesTransferGenerator",
    title: "Tier VI · Similar Triangles & Ratio Transfer",
    spec: `All 3 levels test multiplicative similarity ratios across lengths, perimeters, and areas (exact integers):
- Level 1 (difficulty 1, patternId "transfer-similar-triangles-d1"): Reverse scale factor from perimeter ratio — two similar triangles have perimeters \`P1\` and \`P2 = k * P1\` (with integer \`k\` in \`[2, 5]\`); if a side of the smaller triangle has length \`s\`, find the corresponding side \`k * s\` of the larger triangle. Catch adding the perimeter difference \`P2 - P1\` to \`s\` instead of multiplying by \`k\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-similar-triangles-d2"): Area ratio -> side ratio inversion — two similar triangles have areas \`A1\` and \`A2 = k^2 * A1\` (with integer \`k\` in \`[2, 5]\`); if a side of the smaller triangle is \`s\`, find the corresponding side \`k * s\` of the larger triangle! Catch multiplying \`s\` by \`k^2\` (forgetting to take the square root of the area ratio!)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-similar-triangles-d3"): Spot-the-flaw nested parallel-line trap — in triangle \`ABC\`, a line parallel to \`BC\` cuts \`AB\` at \`D\` with \`AD = p\` and \`DB = q\` (NOT \`AB = q\`!), and \`DE = r\` (choose \`r = m * p\` so \`BC = m * (p + q)\` is an exact integer!). A student used \`AD / DB = DE / BC\` instead of \`AD / AB = DE / BC\`; find the true exact length \`BC = m * (p + q)\`. Include \`m * q\` (using segment \`DB\` instead of full side \`AB\`) as the signature MistakePattern! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "polynomial-operations",
    tier: 7,
    slug: "polynomial-ops-transfer",
    fileName: "polynomialOpsTransfer.ts",
    exportName: "createPolynomialOpsTransferGenerator",
    title: "Tier VII · Polynomial Operations & Remainder Reverse-Transfer",
    spec: `All 3 levels test polynomial structure, Remainder Theorem, and cross-term traps (exact integers):
- Level 1 (difficulty 1, patternId "transfer-polynomial-ops-d1"): Reverse missing coefficient via factor/root — find the exact integer \`k\` so that \`(x - r)\` is a factor of \`P(x) = x^2 + k * x + c\` (pick distinct nonzero integers \`r, s\`, set \`c = r * s\`, so \`P(r) = 0 => r^2 + k*r + r*s = 0 => k = -(r + s)\` exact integer!). Catch forgetting the minus sign (\`r + s\`) or setting \`k = r * s\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-polynomial-ops-d2"): Coefficient extraction in binomial product — find the exact integer coefficient of \`x\` in the expanded product \`(a * x + b)(c * x + d)\` (answer \`a * d + b * c\`, with varied small nonzero integers). Catch multiplying only \`a * c\` or \`b * d\`, or subtracting \`a * d - b * c\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-polynomial-ops-d3"): Spot-the-flaw Freshman's Dream — a student expanded \`(a * x + b)^2\` as \`a^2 * x^2 + b^2\`, dropping the middle term \`2 * a * b * x\`; evaluated at \`x = x0\` (positive integer in \`[1, 4]\`), how much GREATER is the true value \`(a * x0 + b)^2\` than the student's wrong value \`a^2 * x0^2 + b^2\`? Exact integer answer \`2 * a * b * x0\`! Catch returning \`a * b * x0\` (missing the factor of two) or \`0\`! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "rational-radical-expressions",
    tier: 7,
    slug: "rational-radical-transfer",
    fileName: "rationalRadicalTransfer.ts",
    exportName: "createRationalRadicalTransferGenerator",
    title: "Tier VII · Rational & Radical Expressions Reverse-Transfer",
    spec: `All 3 levels test domain restrictions, valid cancellation, and radical equation checks (exact integers):
- Level 1 (difficulty 1, patternId "transfer-rational-radical-d1"): Excluded domain value -> simplified value — given \`f(x) = (x^2 - r^2) / (x - r)\` (or \`((x - r)(x + s)) / (x - r)\`), first identify the excluded value \`x = r\`, then evaluate the simplified expression at \`x = x0\` (\`x0 !== r\`), OR find the exact integer \`k\` so that \`(x - r)\` cancels out of \`(x^2 + k * x - r * s) / (x - r)\` (giving \`k = s - r\`). Make Level 1 ask for the exact integer \`k\` so \`(x - r)\` is a factor of the numerator \`x^2 + k*x - r*s\` (where \`r, s\` are distinct positive integers in \`[2, 7]\`, so \`r^2 + k*r - r*s = 0 => k = s - r\`). Catch flipping the sign to \`r - s\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-rational-radical-d2"): Radical equation reverse check — solve \`sqrt(a * x + b) = c\` (or \`sqrt(x + b) + d = e\` with \`e > d\`) for exact integer \`x\` (engineer \`e - d = r\` in \`[3, 8]\`, \`x = r^2 - b\`). Catch squaring \`e\` and \`d\` separately (\`e^2 - d^2 - b\`) or forgetting to square \`r\` (\`r - b\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-rational-radical-d3"): Spot-the-flaw additive cancellation — a student simplified \`(x + a) / (x + b)\` by "cancelling" \`x\` to get \`a / b\`; at \`x = x0\` (chosen so \`(x0 + a) / (x0 + b) = q\` is an exact integer \`q\` in \`[2, 6]\`, e.g. pick \`m\` in \`[2, 5]\`, \`q\` in \`[2, 5]\`, \`x0\` in \`[2, 6]\`, set \`b = m - x0\` or pick \`x0 + b = d\` in \`[2, 5]\`, \`b\` in \`[1, 4]\`, \`x0 = d - b\` wait ensure \`x0 >= 2\`: pick \`x0\` in \`[2, 6]\`, \`b\` in \`[2, 5]\`, let \`d = x0 + b\`, pick \`q\` in \`[2, 5]\`, set \`a = q * d - x0\` -> then \`(x0 + a) / (x0 + b) = q\` exact integer, and \`a > b > 0\`!). Catch returning \`Math.floor(a / b)\` or \`a - b\`! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "sequences-series",
    tier: 7,
    slug: "sequences-series-transfer",
    fileName: "sequencesSeriesTransfer.ts",
    exportName: "createSequencesSeriesTransferGenerator",
    title: "Tier VII · Sequences & Series Reverse-Transfer",
    spec: `All 3 levels test arithmetic/geometric structure from non-adjacent terms (exact integers):
- Level 1 (difficulty 1, patternId "transfer-sequences-series-d1"): Common difference from non-adjacent terms — an arithmetic sequence has \`a_m = valM\` and \`a_n = valN\` (with \`2 <= m < n <= 9\`, \`n - m >= 2\`, engineered with integer common difference \`d\` in \`[-5, 6]\` nonzero); find the exact integer first term \`a_1 = valM - (m - 1) * d\` (or \`d\` itself — asking for \`a_1\` or \`a_k\` tests both finding \`d\` AND avoiding off-by-one!). Catch dividing by \`n - m + 1\` or using \`m * d\` instead of \`(m - 1) * d\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-sequences-series-d2"): Arithmetic partial sum reverse engineering — the sum of the first \`n\` terms of an arithmetic sequence with first term \`a1\` is \`S_n = n * (a1 + a_n) / 2\`; given \`n\` (even integer in \`[4, 10]\`), \`a1\`, and \`S_n\`, find the exact integer last term \`a_n = (2 * S_n) / n - a1\`! Catch forgetting the factor of two (\`S_n / n - a1\`) or adding \`a1\` instead of subtracting! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-sequences-series-d3"): Spot-the-flaw geometric vs arithmetic growth — a student assumed a sequence starting \`a_1 = c, a_2 = c * r\` (\`r\` in \`[2, 3]\`, \`c\` in \`[2, 5]\`) was arithmetic and added \`c * (r - 1)\` each step; if the sequence is actually GEOMETRIC, find the true \`4\`th term \`c * r^3\`! Include the student's arithmetic prediction \`c + 3 * c * (r - 1)\` and \`c * r^4\` (off-by-one exponent!) as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "trig-identities-equations",
    tier: 8,
    slug: "trig-identities-transfer",
    fileName: "trigIdentitiesTransfer.ts",
    exportName: "createTrigIdentitiesTransferGenerator",
    title: "Tier VIII · Trig Identities & Quadrant Sign Reverse-Transfer",
    spec: `All 3 levels use exact Pythagorean triples \`(3,4,5), (5,12,13), (8,15,17)\` so every trig ratio is an exact reduced rational (ZERO decimal approximation!):
- Level 1 (difficulty 1, patternId "transfer-trig-identities-d1"): Pythagorean identity with quadrant sign control — given \`sin(theta) = a / c\` (or \`-a / c\`) and \`theta\` in Quadrant II or III (where \`cos(theta) < 0\`), find the exact reduced fraction \`cos(theta) = -b / c\` via \`tools.formatFrac(-b, c)\` (ALWAYS \`den > 1\` since \`gcd(b, c) = 1\`!). Catch dropping the quadrant minus sign (\`tools.formatFrac(b, c)\`) or using \`1 - sin(theta)\` (\`tools.formatFrac(c - a, c)\`)! Format: \`simplified-fraction\`.
- Level 2 (difficulty 2, patternId "transfer-trig-identities-d2"): Double-angle identity evaluation — given acute \`theta\` with \`sin(theta) = a / c\` and \`cos(theta) = b / c\` from a Pythagorean triple \`(a, b, c)\`, compute the exact integer \`c^2 * sin(2 * theta) = 2 * a * b\` (or \`c^2 * cos(2 * theta) = b^2 - a^2\`)! Multiplying by \`c^2\` guarantees an exact integer with wide variety across triples and signs! Catch omitting the factor of two in \`sin(2*theta) = 2*sin*cos\` (\`a * b\`) or adding \`b^2 + a^2\` instead of subtracting for \`cos(2*theta)\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-trig-identities-d3"): Spot-the-flaw identity collapse — a student expanded \`(a * sin(x) + b * cos(x))^2\` as \`a^2 * sin^2(x) + b^2 * cos^2(x)\` or simplified \`a * sin^2(x) + a * cos^2(x) + k\` as \`2 * a + k\`; give \`f(x) = m * (sin^2(x) + cos^2(x)) + n * (1 + tan^2(x) - sec^2(x)) + p\` (since \`sin^2 + cos^2 = 1\` and \`1 + tan^2 - sec^2 = 0\`, the exact constant value is \`m + p\` for all valid \`x\`!). Catch adding \`2 * m + p\` or \`m + n + p\`! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "domain-range-asymptotes",
    tier: 8,
    slug: "domain-range-asymptotes-transfer",
    fileName: "domainRangeAsymptotesTransfer.ts",
    exportName: "createDomainRangeAsymptotesTransferGenerator",
    title: "Tier VIII · Domain, Range & Asymptotes Reverse-Transfer",
    spec: `All 3 levels test structural control over rational/radical domain boundaries and asymptotes (exact integers):
- Level 1 (difficulty 1, patternId "transfer-domain-asymptotes-d1"): Reverse vertical asymptote parameter — find the exact integer \`k\` so that \`f(x) = (x + a) / (b * x - k)\` has a vertical asymptote at \`x = v\` (ensure \`v !== -a\`, \`b\` in \`[2, 5]\`, \`v\` in \`[-5, 6]\` nonzero, so \`k = b * v\`). Catch setting \`k = v\` (forgetting coefficient \`b\`) or flipping the sign to \`-b * v\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-domain-asymptotes-d2"): Horizontal asymptote parameter transfer — find the exact integer \`k\` so that \`f(x) = (k * x^2 + a * x + b) / (c * x^2 + d)\` has horizontal asymptote \`y = L\` (with \`c\` in \`[2, 5]\`, \`L\` in \`[-4, 6]\` nonzero, so \`k = c * L\`). Catch returning \`L\` itself (forgetting to multiply by the denominator's leading coefficient \`c\`) or using constant terms \`b / d\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-domain-asymptotes-d3"): Spot-the-flaw hole vs vertical asymptote — given \`f(x) = ((x - h)(x + a)) / ((x - h)(x - v))\` written in expanded form \`(x^2 + B*x + C) / (x^2 + D*x + E)\` (with distinct integers \`h, v\` and \`v !== -a\`), a student claimed BOTH \`x = h\` and \`x = v\` are vertical asymptotes; ask for the exact \`x\`-coordinate of the ONLY true vertical asymptote (= \`v\`)! Include \`h\` (the removable hole!) and \`-v\` (sign flip!) as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
];

// ============================================================================
// TRACK 9B — 6 Tier IX Calculus 1 Conceptual & Reverse-Transfer Mastery Hubs
// ============================================================================

const WAVE9B_CALC1_TRANSFER_SPECS = [
  {
    nodeId: "limits-continuity",
    tier: 9,
    slug: "limits-continuity-transfer",
    fileName: "limitsContinuityTransfer.ts",
    exportName: "createLimitsContinuityTransferGenerator",
    title: "Tier IX · Limits & Continuity Reverse-Transfer",
    spec: `All 3 levels test piecewise continuity, removable holes vs function values, and limit laws (exact integers):
- Level 1 (difficulty 1, patternId "transfer-limits-continuity-d1"): Piecewise continuity parameter — find the exact integer \`k\` so that \`f(x) = a * x + k\` for \`x < c\` and \`f(x) = b * x + d\` for \`x >= c\` is continuous at \`x = c\` (so \`a * c + k = b * c + d => k = (b - a) * c + d\`). Catch setting \`a = b\` or ignoring \`c\` (\`d\`) or flipping the sign of \`a * c\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-limits-continuity-d2"): Limit laws reverse composition — given \`lim_{x -> c} f(x) = L\` and \`lim_{x -> c} g(x) = M\`, find the exact integer \`k\` such that \`lim_{x -> c} (a * f(x) + k * g(x)) = T\` (engineer \`M !== 0\`, \`T = a * L + k * M\`). Catch dividing by \`L\` instead of \`M\` or adding \`a * L\` instead of subtracting! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-limits-continuity-d3"): Spot-the-flaw hole value vs limit — a piecewise function defines \`f(x) = (x^2 - r^2) / (x - r)\` for \`x !== r\` and \`f(r) = w\` (where \`w !== 2 * r\`); a student claimed \`lim_{x -> r} f(x) = w\` because \`f(r) = w\`. Ask for the true exact value of \`lim_{x -> r} f(x) = 2 * r\`. Include \`w\` (confusing the point value with the limit!) and \`r\` (missing the factor of two) as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "derivatives-power-chain",
    tier: 9,
    slug: "derivatives-power-chain-transfer",
    fileName: "derivativesPowerChainTransfer.ts",
    exportName: "createDerivativesPowerChainTransferGenerator",
    title: "Tier IX · Power & Chain Rule Reverse-Transfer",
    spec: `All 3 levels test reverse derivative parameter solving and Chain Rule structure (exact integers):
- Level 1 (difficulty 1, patternId "transfer-deriv-power-chain-d1"): Reverse coefficient from target slope — given \`f(x) = k * x^2 + b * x + c\`, find the exact integer \`k\` so that \`f'(x0) = m\` (engineer \`x0\` in \`[1, 4]\`, \`k\` in \`[2, 7]\`, \`m = 2 * k * x0 + b\`). Catch forgetting the power-rule factor of two (solving \`k * x0 + b = m\`) or plugging into \`f(x0)\` instead of \`f'(x0)\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-deriv-power-chain-d2"): Horizontal tangent parameter — find the exact integer \`k\` so that \`f(x) = a * x^2 - k * x + c\` has a horizontal tangent line at \`x = x0\` (so \`2 * a * x0 - k = 0 => k = 2 * a * x0\`). Catch forgetting the factor of two (\`a * x0\`) or flipping the sign (\`-2 * a * x0\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-deriv-power-chain-d3"): Spot-the-flaw missing inner derivative — a student differentiated \`h(x) = (a * x + b)^2\` as \`2 * (a * x + b)\` (omitting the inner derivative \`a\`); at \`x = x0\` (pick \`a\` in \`[2, 5]\`, \`x0\` in \`[1, 3]\`, \`b\` in \`[1, 5]\` so \`u0 = a * x0 + b > 0\`), find the true exact value of \`h'(x0) = 2 * a * (a * x0 + b)\`. Include \`2 * (a * x0 + b)\` (dropped inner derivative!) and \`a * (a * x0 + b)\` (dropped outer exponent!) as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "product-quotient-rules",
    tier: 9,
    slug: "product-quotient-transfer",
    fileName: "productQuotientTransfer.ts",
    exportName: "createProductQuotientTransferGenerator",
    title: "Tier IX · Product & Quotient Rules Conceptual Transfer",
    spec: `All 3 levels test tabular Product/Quotient Rule mastery and classic rule-breaking flaws (exact integers):
- Level 1 (difficulty 1, patternId "transfer-product-quotient-d1"): Tabular Product Rule — given \`f(a) = f0, f'(a) = fp, g(a) = g0, g'(a) = gp\` (small nonzero integers), evaluate \`(f * g)'(a) = fp * g0 + f0 * gp\` (ensure \`fp * gp !== fp * g0 + f0 * gp\`!). Catch multiplying derivatives directly (\`fp * gp\`) or subtracting instead of adding (\`fp * g0 - f0 * gp\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-product-quotient-d2"): Tabular Quotient Rule — given \`f(a) = f0, f'(a) = fp, g(a) = g0, g'(a) = gp\` engineered with \`g0\` in \`[2, 3]\` and \`fp * g0 - f0 * gp\` a clean multiple of \`g0^2\` (pick \`q\` in \`[-6, 7]\` nonzero, \`f0 = m * g0\`, \`gp\` in \`[1, 4]\`, and solve \`fp * g0 - f0 * gp = q * g0^2 => fp = q * g0 + m * gp\` so \`(f / g)'(a) = q\` is ALWAYS an exact integer!), evaluate \`(f / g)'(a)\`. Catch reversing the numerator sign (\`-q\`) or forgetting to square \`g(a)\` (\`q * g0\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-product-quotient-d3"): Reverse Product Rule unknown derivative — given \`f(a) = f0, g(a) = g0, g'(a) = gp\`, and \`(f * g)'(a) = T\` (engineered with exact integer \`fp\`, \`T = fp * g0 + f0 * gp\`), find the exact integer value of \`f'(a)\`! Catch dividing \`T\` by \`gp\` (assuming \`(fg)' = f'g'\`) or adding \`f0 * gp\` instead of subtracting! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "derivative-applications",
    tier: 9,
    slug: "derivative-applications-transfer",
    fileName: "derivativeApplicationsTransfer.ts",
    exportName: "createDerivativeApplicationsTransferGenerator",
    title: "Tier IX · Derivative Applications & Extrema Conceptual Transfer",
    spec: `All 3 levels test critical points, concavity/inflection, and Mean Value Theorem structure (exact integers):
- Level 1 (difficulty 1, patternId "transfer-deriv-apps-d1"): Critical point -> local extremum classification — given \`f'(x) = a * (x - r1) * (x - r2)\` (or \`f'(x) = 3 * x^2 - 3 * k^2\` with \`r1 = -k < r2 = k\`, positive leading coefficient \`a > 0\`), where \`f'(x)\` changes from positive to negative at \`r1\` (local MAX) and negative to positive at \`r2\` (local MIN), ask for the exact \`x\`-coordinate of the local MAXIMUM (= \`r1\`) or local MINIMUM (= \`r2\`). Catch swapping local max and local min (\`r2\` vs \`r1\`) or returning the midpoint \`(r1 + r2) / 2\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-deriv-apps-d2"): Inflection point of a cubic — given \`f(x) = x^3 - 3 * h * x^2 + b * x + c\` (so \`f''(x) = 6 * x - 6 * h = 0\` at exact integer \`x = h\`, with \`h\` in \`[-5, 6]\` nonzero), find the exact \`x\`-coordinate of the inflection point (= \`h\`). Catch flipping the sign (\`-h\`) or differentiating only once / returning \`3 * h\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-deriv-apps-d3"): Mean Value Theorem exact \`c\` — for \`f(x) = a * x^2 + b * x + d\` on \`[p, q]\` where \`p + q\` is even (so the MVT point is ALWAYS the exact integer midpoint \`c = (p + q) / 2\`!), find the exact value of \`c\` guaranteed by the Mean Value Theorem where \`f'(c) = (f(q) - f(p)) / (q - p)\`. Catch returning the average rate of change itself or \`q - p\` instead of \`c\`! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "definite-integrals",
    tier: 9,
    slug: "definite-integrals-transfer",
    fileName: "definiteIntegralsTransfer.ts",
    exportName: "createDefiniteIntegralsTransferGenerator",
    title: "Tier IX · Definite Integrals & FTC Conceptual Transfer",
    spec: `All 3 levels test integral linearity, bound reversal, interval splitting, and FTC Part 1 (exact integers):
- Level 1 (difficulty 1, patternId "transfer-definite-integrals-d1"): Interval-splitting & bound-reversal property — given \`int_a^c f(x) dx = I1\` and \`int_b^c f(x) dx = I2\` (with \`a < b < c\`), find \`int_a^b f(x) dx = I1 - I2\` OR \`int_b^a f(x) dx = I2 - I1\`. Catch adding \`I1 + I2\` instead of subtracting, or forgetting the minus sign when reversing limits! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-definite-integrals-d2"): Linearity + constant-function integral — given \`int_a^b f(x) dx = I\`, evaluate \`int_a^b (m * f(x) + k) dx = m * I + k * (b - a)\` (with \`b - a >= 2\` so \`k * (b - a) !== k\`!). Catch adding \`k\` instead of \`k * (b - a)\` (forgetting to integrate the constant over the interval width!) or forgetting to multiply \`I\` by \`m\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-definite-integrals-d3"): Fundamental Theorem of Calculus Part 1 — let \`F(x) = int_a^x (p * t^2 + q * t + r) dt\`; evaluate \`F'(x0) = p * x0^2 + q * x0 + r\` directly without integrating! Catch differentiating the integrand (\`2 * p * x0 + q\`) instead of applying FTC Part 1, or subtracting the lower bound \`a\` (\`p*x0^2 + q*x0 + r - (p*a^2 + q*a + r)\`)! Format: \`evaluated-integer\`.`,
  },
  {
    nodeId: "u-substitution-integrals",
    tier: 9,
    slug: "u-sub-integrals-transfer",
    fileName: "uSubIntegralsTransfer.ts",
    exportName: "createUSubIntegralsTransferGenerator",
    title: "Tier IX · u-Substitution & Change-of-Limits Transfer",
    spec: `All 3 levels test conceptual u-substitution bound transformation and scaling (exact integers):
- Level 1 (difficulty 1, patternId "transfer-usub-d1"): Abstract change-of-limits u-substitution — given that \`int_{u1}^{u2} f(u) du = I\` (choose \`I\` a multiple of \`a\` with \`a\` in \`[2, 5]\`), evaluate \`int_{x1}^{x2} f(a * x + b) dx\` where \`u1 = a * x1 + b\` and \`u2 = a * x2 + b\`, giving exact integer \`I / a\`! Catch returning \`I\` (forgetting the \`1 / a\` factor from \`du = a dx\`) or \`a * I\` (multiplying instead of dividing by \`a\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-usub-d2"): Polynomial u-substitution definite integral — evaluate \`int_0^b 2 * a * (a * x + c) dx = (a * b + c)^2 - c^2\` (ALWAYS an exact integer for any integers \`a\` in \`[2, 4]\`, \`b\` in \`[1, 3]\`, \`c\` in \`[1, 5]\`!). Catch forgetting to subtract the lower endpoint \`c^2\` (returning \`(a * b + c)^2\`) or dropping the \`du\` scaling (returning \`2 * ((a * b + c)^2 - c^2)\` or \`((a * b + c)^2 - c^2) / 2\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-usub-d3"): Spot-the-flaw untransformed bounds — a student substituted \`u = a * x + b\` into \`int_0^h f(a * x + b) dx\` (or into \`int_0^h 3 * a * (a * x + b)^2 dx = (a * h + b)^3 - b^3\`) and forgot to change the limits \`0\` and \`h\` to \`u(0) = b\` and \`u(h) = a * h + b\`; engineer \`int_0^h 2 * a * (a * x + b) dx\` or \`int_0^h 3 * a * (a * x + b)^2 dx\` (with small \`a\` in \`[2, 3]\`, \`b\` in \`[1, 3]\`, \`h\` in \`[1, 2]\`) so the true exact value \`(a * h + b)^3 - b^3\` is distinct from the student's untransformed-bounds error \`h^3\`! Include \`h^3\` (kept original \`x\`-limits!) and \`(a * h + b)^3\` (forgot lower bound!) as MistakePatterns! Format: \`evaluated-integer\`.`,
  },
];

// ============================================================================
// HARDENED V5 SYSTEM PROMPT (ELIMINATES ALL 7 WAVE 8A COMPILER/LINTER TRAPS)
// ============================================================================

function buildWave9SystemPrompt(trackLabel, targetSubdir) {
  return `You are a Principal TypeScript & Math Academy Curriculum Engineer building closed-book **${trackLabel}** for **Malex** (Foundations -> Calculus 1 mastery engine).

YOUR OUTPUT WILL BE COMPILED AND STRESS-TESTED LIVE ACROSS 100 PROBLEMS (25 seeds x 4 difficulty modes):
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript, zero errors)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying on ALL 100 live generated problems:
    - Canonical \`answer\` grades TRUE under Malex's REAL \`checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint)\`
    - \`acceptableAnswers\` is a \`string[]\` that ALWAYS includes \`answer\`
    - \`choices\` has length 4, all 4 distinct, includes \`answer\`, ZERO \`" · alt "\`, ZERO \`$\` inside \`answer\` or \`choices\`, and ALL 3 distractors grade FALSE under \`checkMathAnswer\`
    - Distinct \`patternId\` per difficulty level (1, 2, 3) AND non-constant answers across 25 seeds (>= 3 distinct answers per difficulty level!)
    - \`mistakePatterns\` has >= 1 entry (aim for 2-3), every \`mistakePattern\` has exact keys \`{ id, answer, diagnosis }\`, every \`mistakePattern.answer\` grades FALSE under \`checkMathAnswer\`, and EVERY \`mistakePattern.diagnosis\` has **ZERO digits (0-9)** — not even inside exponents like \`x^2\`! Write words ("squared", "doubled", "the inner factor") instead of digits in diagnoses!
    - Every \`prompt\`, \`hint\`, \`steps[*]\`, and \`mistakePatterns[*].diagnosis\` passes REAL \`katex.renderToString(...)\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO leading/trailing spaces inside \`$...$\`, and ZERO test-prep framing (no GED/SAT/ACT/AP).

EXACT IMPORTS & TYPE CONTRACTS (file lives in \`${targetSubdir}/\`):
\`\`\`ts
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";
// Also import FormatConstraint from "../types" ONLY if you annotate a variable with it (zero unused imports!).

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
\`\`\`

HARD ANTI-PATTERN CHECKLIST (DO NOT MAKE ANY OF THESE 7 COMPILER/LINTER MISTAKES):
1. NEVER import from \`"./tools"\`, \`"./helpers"\`, or any invented path — ONLY import from \`"../calcExpansionGenerators"\`, \`"../difficulty"\`, and \`"../types"\`.
2. NEVER invent \`formatConstraint\` values like \`"whole-number"\`, \`"integer"\`, or type it as \`string\`. The ONLY valid literals are:
   \`"evaluated-integer" | "simplified-fraction" | "decimal" | "evaluated-decimal" | "factored-product" | "expanded-polynomial" | "standard-complex" | "simplified-radical" | "exact-trig" | "exact-radian" | "evaluated-exponent"\`.
3. NEVER use \`wrongAnswer\` or \`message\` on \`MistakePattern\` — the ONLY valid keys are \`{ id: string; answer: string; diagnosis: string }\`.
4. NEVER use \`solution\` or \`explanation\` on \`ProblemDraft\` — the ONLY valid keys are \`prompt\`, \`answer\`, \`acceptableAnswers\`, \`choices\`, \`hint\`, \`steps\`, \`formatConstraint\`.
5. ALWAYS call \`tools.attachMentor(patternId, draft, mistakes)\` with ALL THREE arguments (patternId string, ProblemDraft object, MistakePattern[] array).
6. ALWAYS dispatch difficulty with this EXACT one-liner because \`DifficultyLevel\` is strictly \`1 | 2 | 3\`:
   \`const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);\`
   and branch strictly on \`if (level === 1) ... else if (level === 2) ... else ...\`!
7. NEVER write the two characters \`$$\` ANYWHERE in your TypeScript source (not even \`$\${x}\` in a template literal!), NEVER write backslash-paren or backslash-bracket, NEVER call \`Math.random()\`, NEVER put \`$\` in \`answer\` / \`choices\` / \`mistakePatterns[*].answer\`, and NEVER put ANY digit \`0-9\` in \`mistakePatterns[*].diagnosis\`.
   ALWAYS define and use \`function tex(math: string): string { return "$" + math.trim() + "$"; }\` for ALL inline math spans!

CANONICAL VERIFIED REFERENCE PATTERN (copy this exact clean structure):
\`\`\`ts
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: readonly number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  for (const w of [...wrongs, ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans - 3, -ans]) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 6) break;
  }
  return out;
}

export function createExampleTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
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
        "transfer-example-d1",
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
    }
    if (level === 2) {
      // ...
    }
    // level === 3 ...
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
        const p = gen(makeRng(seed * 109 + ${spec.tier} * 41 + (level ?? 9)), level);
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

function buildJobs(specs, jobType, jobPrefix, trackLabel) {
  const targetSubdir = "src/features/deltamu/wave9Transfer";
  const sys = buildWave9SystemPrompt(trackLabel, targetSubdir);
  return specs.map((spec) => {
    const userPrompt = `Write the production Malex Reverse-Transfer & Conceptual Mastery Generator for node \`${spec.nodeId}\`:

REQUIRED EXPORT SIGNATURE:
- File: \`${targetSubdir}/${spec.fileName}\`
- Export name: \`export function ${spec.exportName}(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft\`
- Focus: **${spec.title}** (Tier ${spec.tier}, node \`${spec.nodeId}\`)

DESIGN SPECIFICATION:
${spec.spec}

PRE-FLIGHT CHECKS:
1. Import ONLY from \`"../calcExpansionGenerators"\`, \`"../difficulty"\`, and \`"../types"\` (zero unused imports!).
2. Dispatch strictly with \`const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);\` and branches for \`1\`, \`2\`, \`3\`.
3. Use \`tex(math)\` (\`return "$" + math.trim() + "$"\`) for ALL inline math so the source file contains ZERO \`$$\` substrings and ZERO leading/trailing spaces inside math spans.
4. Ensure \`difficulty === 1\`, \`2\`, \`3\` each have a distinct \`patternId\`, include \`acceptableAnswers: [ans]\`, produce >= 3 distinct answers across seeds, and pass distinct non-colliding distractors to \`tools.makeChoices\`.
5. Ensure EVERY \`mistakePatterns[*]\` uses exact keys \`{ id, answer, diagnosis }\` with **ZERO digits (0-9)** in \`diagnosis\` and every \`mistakePattern.answer\` grading FALSE.
6. Strictly Foundations -> Calculus 1 (NO Calc 2 series/Taylor/IBP). Keep clean, readable, and under ~260 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`;

    return {
      job_id: `${jobPrefix}:${spec.nodeId}`,
      type: jobType,
      node_id: spec.nodeId,
      tier: spec.tier,
      file_name: spec.fileName,
      export_name: spec.exportName,
      target_subdir: targetSubdir,
      harness_ts: buildGeneratorHarness(
        spec,
        `Wave 9 ${trackLabel}: ${spec.nodeId}`,
      ),
      messages: [
        { role: "system", content: sys },
        { role: "user", content: userPrompt },
      ],
    };
  });
}

function main() {
  const jobs9A = buildJobs(
    WAVE9A_TRANSFER_SPECS,
    "wave9-transfer-generator",
    "wave9a:transfer",
    "Reverse-Transfer & Conceptual Mastery Generators",
  );
  const jobs9B = buildJobs(
    WAVE9B_CALC1_TRANSFER_SPECS,
    "wave9-calc1-transfer-generator",
    "wave9b:calc1-transfer",
    "Calculus 1 Conceptual & Reverse-Transfer Mastery Generators",
  );
  const allJobs = [...jobs9A, ...jobs9B];

  const uniqueIds = new Set(allJobs.map((j) => j.job_id));
  const uniqueNodes = new Set(allJobs.map((j) => j.node_id));
  const uniqueFiles = new Set(allJobs.map((j) => j.file_name));
  if (
    jobs9A.length !== 14 ||
    jobs9B.length !== 6 ||
    uniqueIds.size !== 20 ||
    uniqueNodes.size !== 20 ||
    uniqueFiles.size !== 20
  ) {
    throw new Error(
      `Expected 14 Track 9A + 6 Track 9B = 20 unique jobs/nodes/files, got ${jobs9A.length} + ${jobs9B.length}`,
    );
  }

  mkdirSync(outDir, { recursive: true });
  const jsonl = allJobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");
  console.log(`Exported ${allJobs.length} Wave 9 jobs to: ${outFile}`);
  console.log(`  - Track 9A (14 Foundations -> Precalculus Reverse-Transfer Hubs, Tiers 1-8): ${jobs9A.length} jobs`);
  console.log(`  - Track 9B (6 Calculus 1 Conceptual & Reverse-Transfer Hubs, Tier 9):        ${jobs9B.length} jobs`);
  console.log(`  - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

main();
