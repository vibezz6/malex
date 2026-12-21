#!/usr/bin/env node
/**
 * Wave 12 Exporter — 100% Tiers I–IX Mastery Spine (82/82) + 100% Core Calc 1 Bridges (15 Total)
 *
 * Outputs 17 closed-loop live-tested TypeScript jobs into:
 *   scripts/colab-factory/out/wave_12_jobs.jsonl
 *
 * NOTE on `_12` filename: `malex_colab_subagent.ipynb` uses lexicographic reverse-sort
 * (`sorted(glob("*_jobs.jsonl"), reverse=True)`) for `JOBS_FILENAME = "AUTO"`.
 * `wave_12_jobs.jsonl` sorts strictly BEFORE `wave_11_jobs.jsonl`, `wave_10_jobs.jsonl`,
 * and `wave9_jobs.jsonl`..`wave1_jobs.jsonl`, and pairs automatically to `wave_12_results.jsonl`.
 *
 * Strictly Foundations -> Calculus 1 Spine (Tiers I–IX, ZERO Tier 10+ expansion):
 *
 *   - Track 12A (4 jobs, `wave12-tier8-transfer-generator`, `src/features/deltamu/wave12Transfer/`):
 *       Completes 100% Reverse-Transfer Mastery across ALL Tiers I–VIII (63/63 nodes):
 *         1. parametricPolarTransfer.ts          (T8 · parametric-polar-curves)
 *         2. expectedValueVarianceTransfer.ts    (T8 · expected-value-variance)
 *         3. logicSetsProofsTransfer.ts          (T8 · logic-sets-proofs)
 *         4. modularArithmeticTransfer.ts        (T8 · modular-arithmetic-number-theory)
 *
 *   - Track 12B (6 jobs, `wave12-calc1-bridge-generator`, `src/features/deltamu/wave12Bridges/`):
 *       Expands Foundations -> Calculus 1 Cross-Tier Bridges from 9 -> 15 (100% of all 12 Core Calc 1 nodes!):
 *         5. bridgeRationalsExpToLhopital.ts             (-> lhopital-indeterminate-limits)
 *         6. bridgeQuadraticsSlopeToMvt.ts               (-> mean-value-theorem-curve-sketching)
 *         7. bridgeProportionsLinearToDifferentials.ts   (-> linear-approximation-differentials)
 *         8. bridgeGeometryQuadraticsToAreaVolumes.ts    (-> area-between-curves-volumes)
 *         9. bridgeInequalitiesAbsvalToSignCharts.ts     (-> derivative-applications)
 *        10. bridgeDomainAsymptotesToLimits.ts           (-> limits-continuity)
 *
 *   - Track 12C (7 jobs, `wave12-tier9-transfer-generator`, `src/features/deltamu/wave12Transfer/`):
 *       Completes 100% Reverse-Transfer Mastery across ALL 82 Tiers I–IX Spine nodes (82/82!):
 *        11. integrationByPartsTransfer.ts       (T9 · integration-by-parts)
 *        12. partialFractionsTransfer.ts         (T9 · partial-fractions-integration)
 *        13. trigIntegralsSubTransfer.ts         (T9 · trig-integrals-substitution)
 *        14. improperIntegralsTransfer.ts        (T9 · improper-integrals)
 *        15. infiniteSeriesTransfer.ts           (T9 · infinite-series-convergence)
 *        16. taylorMaclaurinTransfer.ts          (T9 · taylor-maclaurin-series)
 *        17. separableOdesTransfer.ts            (T9 · separable-first-order-odes)
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const outFile = join(outDir, "wave_12_jobs.jsonl");

const KATEX_HELPER_TS = `
const FORBIDDEN_FRAMING = /\\b(GED|SAT|ACT|AP\\s+Calc|AP\\s+Calculus)\\b/i;

function assertValidMathText(text: string, label: string): void {
  expect(text.trim().length, \`\${label}: non-empty\`).toBeGreaterThan(0);
  expect(FORBIDDEN_FRAMING.test(text), \`\${label}: no test-prep framing\`).toBe(false);
  expect(text.includes("$$"), \`\${label}: no display $$\`).toBe(false);
  expect(/\\\\\\(|\\\\\\)|\\\\\\[|\\\\\\]/.test(text), \`\${label}: no \\\\( or \\\\[\`).toBe(false);
  expect(text.includes("+ -"), \`\${label}: no raw "+ -" sign formatting\`).toBe(false);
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
// TRACK 12A — 4 Remaining Tier VIII Transfer Hubs (100% Tiers I–VIII = 63/63)
// ============================================================================

const WAVE12A_TIER8_SPECS = [
  {
    nodeId: "parametric-polar-curves",
    tier: 8,
    slug: "parametric-polar-transfer",
    fileName: "parametricPolarTransfer.ts",
    exportName: "createParametricPolarTransferGenerator",
    title: "Tier VIII · Parametric Curves & Polar Coordinates Reverse-Transfer",
    spec: `All 3 levels test parametric slope elimination, polar radius recovery, and parametric chain-rule pitfalls (exact integers):
- Level 1 (difficulty 1, patternId "transfer-param-polar-d1"): Parametric slope elimination — a particle follows \`x(t) = a * t + x0\` and \`y(t) = b * t + y0\` (pick \`a\` in \`[2, 5]\`, \`m\` in \`[2, 7]\`, set \`b = m * a\`, pick \`x0, y0\` in \`[1, 8]\`). Find the exact integer slope \`dy / dx = m\` of the traced line! Catch returning \`b\` without dividing by \`a\`, or returning \`m + 1\` / \`y0\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-param-polar-d2"): Polar radius from Cartesian coordinates — a point \`(x, y)\` has \`(|x|, |y|, r)\` from a curated Pythagorean triple pool \`[(3,4,5), (5,12,13), (6,8,10), (8,15,17), (9,12,15), (12,16,20), (7,24,25)]\` with randomly chosen negative signs on \`x\` or \`y\`. Find the exact positive integer polar radius \`r = sqrt(x^2 + y^2)\`. Catch adding \`|x| + |y|\` (Manhattan distance) or forgetting the square root (\`r^2\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-param-polar-d3"): Spot-the-flaw \`dy/dt\` vs \`dy/dx\` — for \`x(t) = a * t\` and \`y(t) = k * a * t^2 + c\` at \`t = t0\` (pick \`a\` in \`[2, 5]\`, \`k\` in \`[2, 5]\`, \`t0\` in \`[2, 6]\`, \`c\` in \`[1, 9]\`), a student differentiated \`y(t)\` to get \`dy/dt = 2 * k * a * t0\` and forgot to divide by \`dx/dt = a\`! Ask for the true exact integer slope \`dy/dx = 2 * k * t0\` and catch \`2 * k * a * t0\` (forgot to divide by \`dx/dt\`) and \`k * t0\` (dropped power-rule factor of two)! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "expected-value-variance",
    tier: 8,
    slug: "expected-value-variance-transfer",
    fileName: "expectedValueVarianceTransfer.ts",
    exportName: "createExpectedValueVarianceTransferGenerator",
    title: "Tier VIII · Expected Value & Variance Scaling Reverse-Transfer",
    spec: `All 3 levels test expected-value balance, variance quadratic scaling, and second-moment pitfalls (exact integers):
- Level 1 (difficulty 1, patternId "transfer-ev-var-d1"): Reverse fair-game payout — a uniform 4-sector spinner (each outcome has probability \`1/4\`) pays \`v1, v2, v3, x\`; engineer \`target\` in \`[8, 18]\`, \`v1, v2, v3\` in \`[2, 16]\` so \`x = 4 * target - (v1 + v2 + v3)\` is an exact positive integer \`>= 2\` and \`x !== target\`. Find \`x\` so \`E[X] = target\`. Catch multiplying \`target\` by three instead of four (\`3 * target - (v1 + v2 + v3)\`) or returning \`target\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-ev-var-d2"): Linear transformation of variance — a random variable \`X\` has \`Var(X) = V\` (pick \`V\` in \`[2, 9]\`, \`a\` in \`[2, 5]\`, \`b\` in \`[3, 15]\`); find the exact integer \`Var(a * X + b) = a^2 * V\`! Catch linear scaling (\`a * V\`) and adding the shift constant (\`a^2 * V + b\`) as MistakePatterns! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-ev-var-d3"): Spot-the-flaw \`E[X^2]\` vs \`(E[X])^2\` — a random variable \`X\` takes values \`m - d\` and \`m + d\` with equal probability \`1/2\` each (pick \`m\` in \`[4, 12]\`, \`d\` in \`[2, 7]\`, so \`E[X] = m\`, \`Var(X) = d^2\`, and \`E[X^2] = m^2 + d^2\`). A student claimed \`E[X^2] = (E[X])^2 = m^2\`. Ask for the true exact integer \`E[X^2] = m^2 + d^2\` and include \`m^2\` and \`m^2 - d^2\` as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "logic-sets-proofs",
    tier: 8,
    slug: "logic-sets-proofs-transfer",
    fileName: "logicSetsProofsTransfer.ts",
    exportName: "createLogicSetsProofsTransferGenerator",
    title: "Tier VIII · Sets, Inclusion-Exclusion & Induction Reverse-Transfer",
    spec: `All 3 levels test Inclusion-Exclusion, power-set cardinality, and inductive sum formulas (exact integers):
- Level 1 (difficulty 1, patternId "transfer-logic-sets-d1"): Inclusion-Exclusion intersection recovery — finite sets satisfy \`|A| = a\`, \`|B| = b\`, and \`|A union B| = u\` (pick \`overlap\` in \`[4, 16]\`, \`aOnly\` in \`[6, 18]\`, \`bOnly\` in \`[5, 17]\`, set \`a = aOnly + overlap\`, \`b = bOnly + overlap\`, \`u = aOnly + bOnly + overlap\`, ensuring \`overlap !== bOnly\` and \`overlap !== aOnly\`). Find \`|A intersect B| = a + b - u = overlap\`! Catch adding \`a + b\` or computing \`u - a\` (\`bOnly\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-logic-sets-d2"): Power-set cardinality — a finite set \`S\` has \`n\` elements where \`n\` is picked from \`[3, 5, 6, 7, 8]\` (explicitly excluding \`2\` and \`4\` so \`2^n\`, \`n^2\`, and \`2 * n\` are ALWAYS strictly distinct!). Find the exact number of subsets \`|P(S)| = 2^n\`. Catch \`n^2\` (squaring instead of exponentiating base two) and \`2 * n\` (doubling instead of taking a power of two)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-logic-sets-d3"): Spot-the-flaw triangular induction sum — a student claimed \`1 + 2 + ... + n = n(n - 1)/2\` instead of \`n(n + 1)/2\` (pick \`n\` in \`[6, 15]\`). Find the true exact integer sum \`n * (n + 1) / 2\` and include \`n * (n - 1) / 2\` and \`n * (n + 1)\` (forgot to divide by two) as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "modular-arithmetic-number-theory",
    tier: 8,
    slug: "modular-arithmetic-transfer",
    fileName: "modularArithmeticTransfer.ts",
    exportName: "createModularArithmeticTransferGenerator",
    title: "Tier VIII · Divisibility, GCD/LCM & Modular Arithmetic Transfer",
    spec: `All 3 levels test modular reduction, GCD/LCM inversion, and negative least-residue pitfalls (exact integers):
- Level 1 (difficulty 1, patternId "transfer-mod-nt-d1"): Modular product reduction — pick modulus \`m\` from \`[7, 9, 11, 13]\`, pick \`x\` in \`[2, m - 2]\`, \`y\` in \`[2, m - 2]\` such that \`x * y > m\` and \`(x * y) % m !== (x + y) % m\`, set \`a = m * q1 + x\`, \`b = m * q2 + y\` (\`q1, q2\` in \`[2, 5]\`). Find the exact least nonnegative remainder \`r = (a * b) mod m\` in \`{0, ..., m - 1}\`! Catch returning \`x * y\` (unreduced product) and \`(x + y) % m\` (added residues instead of multiplying)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-mod-nt-d2"): Euclidean GCD-LCM identity recovery — two positive integers \`a, b\` satisfy \`gcd(a, b) = g\` and \`lcm(a, b) = L\`; pick coprime \`(p, q)\` from \`[(2,3),(2,5),(3,4),(3,5),(3,7),(4,5),(5,6),(5,7)]\` and \`g\` in \`[2, 7]\`, set \`a = g * p\`, \`b = g * q\`, \`L = g * p * q\`. Given \`g\`, \`L\`, and \`a\`, find the exact integer \`b = (g * L) / a\`! Catch returning \`L / a\` (\`q\`, forgetting to multiply by \`g\`) or \`g * a\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-mod-nt-d3"): Spot-the-flaw negative modulo remainder — pick odd modulus \`m\` from \`[7, 9, 11, 13]\`, \`r\` in \`[1, m - 2]\`, \`q\` in \`[1, 3]\`, set \`k = m * q + r\`. A student dropped the minus sign and wrote \`-k === r (mod m)\` instead of the true least nonnegative residue \`m - r\`. Find the true least nonnegative integer in \`{0, ..., m - 1}\` congruent to \`-k (mod m)\`, catching \`r\` (dropped minus sign) and \`-r\` (left negative instead of adding modulus)! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
];

// ============================================================================
// TRACK 12B — 6 Cross-Tier Foundations -> Calculus 1 Bridges (9 -> 15 Bridges, 100% Core Calc 1!)
// ============================================================================

const WAVE12B_BRIDGE_SPECS = [
  {
    slug: "bridge-rationals-exp-to-lhopital",
    calcNode: "lhopital-indeterminate-limits",
    prereqNodes: ["rational-radical-expressions", "exponentials-logarithms", "derivatives-power-chain"],
    tier: 9,
    fileName: "bridgeRationalsExpToLhopital.ts",
    exportName: "createBridgeRationalsExpToLhopitalGenerator",
    title: "Bridge · Rationals & Exponentials → L'Hôpital's Rule",
    spec: `Connects algebraic cancellation, exponential chain rule, and indeterminate-form checks to L'Hôpital's Rule (exact integers):
- Level 1 (difficulty 1, patternId "bridge-lhopital-d1"): Algebraic \`0/0\` limit via L'Hôpital or factoring — evaluate \`lim_{x -> a} (k * x^2 - k * a^2) / (x - a)\` (pick \`a\` in \`[2, 7]\`, \`k\` in \`[2, 5]\`, exact integer \`2 * k * a\`!). Catch returning \`k * a\` (dropped power-rule factor of two) or \`0\` (stopped at \`0/0\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-lhopital-d2"): Exponential \`0/0\` limit via L'Hôpital — evaluate \`lim_{x -> 0} (e^(a * x) - 1) / (b * x)\` where \`b\` is in \`[2, 5]\`, \`m\` is in \`[2, 8]\`, and \`a = m * b\`, giving exact integer limit \`m = a / b\`! Catch returning \`a\` (forgot to divide by \`b\`) or \`1\` (dropped the inner chain-rule factor \`a\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-lhopital-d3"): Spot-the-flaw blind L'Hôpital on a non-indeterminate limit — evaluate \`lim_{x -> 1} (a * x^2 + b) / (x + c)\` where \`c\` is in \`[1, 4]\`, \`a\` is in \`[2, 6]\`, \`q\` is in \`[2, 9]\` with \`q !== 2 * a\`, and \`b = q * (1 + c) - a\` (ensure \`b > 0\`!). A student blindly differentiated numerator and denominator to get \`2 * a\` even though the limit is NOT \`0/0\`! Ask for the true exact integer limit \`q\` via direct substitution and catch \`2 * a\` (blind L'Hôpital) and \`a + b\` (forgot denominator)! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    slug: "bridge-quadratics-slope-to-mvt",
    calcNode: "mean-value-theorem-curve-sketching",
    prereqNodes: ["slope-intercept", "completing-the-square", "quadratic-formula"],
    tier: 9,
    fileName: "bridgeQuadraticsSlopeToMvt.ts",
    exportName: "createBridgeQuadraticsSlopeToMvtGenerator",
    title: "Bridge · Slope & Quadratics → MVT & Curve Sketching",
    spec: `Connects Algebra I slope, vertex form, and cubic concavity to the Mean Value Theorem and Curve Sketching (exact integers):
- Level 1 (difficulty 1, patternId "bridge-mvt-d1"): Secant slope to MVT derivative match — for \`f(x) = a * x^2 + b * x + c\` on \`[p, q]\` (pick \`a\` in \`[1, 4]\`, \`b\` in \`[1, 6]\`, \`c\` in \`[1, 7]\`, \`p\` in \`[1, 4]\`, \`span\` in \`[2, 5]\`, \`q = p + span\`), compute the exact integer average rate of change \`(f(q) - f(p)) / (q - p) = a * (p + q) + b\` guaranteed by MVT! Catch returning \`f(q) - f(p)\` (forgot to divide by \`q - p\`) or \`2 * a * p + b\` (slope at left endpoint instead of average)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-mvt-d2"): Vertex form to critical point — for \`f(x) = a * x^2 - 2 * a * h * x + d\` (pick \`a\` in \`[2, 5]\`, \`h\` in \`[2, 9]\`, \`d\` in \`[1, 10]\`), find the exact integer critical number \`x = h\` where \`f'(x) = 0\` (matching the completed-square vertex)! Catch returning \`-h\` (sign flip) or \`2 * a * h\` (forgot to divide by \`2 * a\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-mvt-d3"): Spot-the-flaw cubic inflection point — for \`f(x) = x^3 - 3 * h * x^2 + k * x + d\` (pick \`h\` in \`[2, 8]\`, \`k\` in \`[2, 9]\`, \`d\` in \`[1, 7]\`), a student differentiated only once or dropped the factor of two in \`f''(x) = 6 * x - 6 * h = 0\` and claimed the inflection point is at \`3 * h\`. Ask for the true exact integer inflection coordinate \`x = h\` and catch \`3 * h\` and \`-h\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    slug: "bridge-proportions-linear-to-differentials",
    calcNode: "linear-approximation-differentials",
    prereqNodes: ["proportions", "slope-intercept", "exponents-roots"],
    tier: 9,
    fileName: "bridgeProportionsLinearToDifferentials.ts",
    exportName: "createBridgeProportionsLinearToDifferentialsGenerator",
    title: "Bridge · Proportions & Roots → Differentials & Linearization",
    spec: `Connects proportional reasoning, linear slope, and square roots to differentials and tangent linearization (exact integers):
- Level 1 (difficulty 1, patternId "bridge-diff-d1"): Slope scaling to differential \`dy\` — for \`f(x) = k * x^2\` at \`x = a\` with step \`dx\` (pick \`k\` in \`[1, 4]\`, \`a\` in \`[2, 7]\`, \`dx\` in \`[2, 5]\`), compute the exact integer differential \`dy = f'(a) * dx = 2 * k * a * dx\`! Catch dropping the power-rule factor of two (\`k * a * dx\`) or computing \`k * dx^2\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-diff-d2"): Proportional percent-error propagation — a square has area \`A = s^2\`; if the side length \`s\` increases by \`p%\` (pick \`p\` in \`[2, 9]\`), use the differential relation \`dA / A = 2 * (ds / s)\` to find the approximate percent increase in area (\`2 * p\`, enter the integer number only!). Catch returning \`p\` (forgetting the power-rule factor of two) or \`p * p\` (squaring the percentage instead of doubling)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-diff-d3"): Spot-the-flaw square-root linearization — to approximate \`sqrt(a^2 + 2 * a * k)\` around \`x = a^2\` (pick \`a\` in \`[3, 9]\`, \`k\` in \`[2, 6]\`, so \`dx = 2 * a * k\`, \`f'(a^2) = 1 / (2 * a)\`, \`dy = k\`, and true tangent linearization \`L(a^2 + 2 * a * k) = a + k\` is ALWAYS an exact integer!), a student forgot the factor of two in the denominator of \`1 / (2 * sqrt(x))\` and got \`a + 2 * k\`. Ask for the true integer tangent approximation \`a + k\` and catch \`a + 2 * k\` and \`k\` (reported differential \`dy\` only)! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    slug: "bridge-geometry-quadratics-to-area-volumes",
    calcNode: "area-between-curves-volumes",
    prereqNodes: ["perimeter-area", "circles", "surface-area-volume", "factoring-quadratics"],
    tier: 9,
    fileName: "bridgeGeometryQuadraticsToAreaVolumes.ts",
    exportName: "createBridgeGeometryQuadraticsToAreaVolumesGenerator",
    title: "Bridge · Geometry & Quadratics → Area Between Curves & Volumes",
    spec: `Connects factoring intersections, circle area, and 3D cones/washers to Calculus 1 area & volume integrals (exact integers):
- Level 1 (difficulty 1, patternId "bridge-area-vol-d1"): Factoring intersection bounds -> enclosed area — the line \`y = 6 * k * x\` and parabola \`y = 3 * x^2\` intersect at \`x = 0\` and \`x = 2 * k\` (pick \`k\` in \`[2, 6]\`); find the exact integer area enclosed between them: \`int_0^{2k} (6 * k * x - 3 * x^2) dx = 12 * k^3 - 8 * k^3 = 4 * k^3\`! Catch returning \`12 * k^3\` (forgot to subtract the parabola) or \`2 * k\` (returned the intersection bound instead of area)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-area-vol-d2"): Disk method cone cross-section — revolving \`y = m * x\` on \`[0, h]\` around the x-axis gives volume \`V = pi * int_0^h m^2 * x^2 dx = ((m^2 * h^3) / 3) * pi\` (pick \`m\` in \`[1, 4]\`, \`h\` in \`[3, 6, 9]\`, so \`K = (m^2 * h^3) / 3\` is ALWAYS an exact integer!). Ask for the exact integer \`K\` in \`V = K * pi\` and catch \`m^2 * h^3\` (forgot to divide by three / treated cone as cylinder) and \`m * h^2\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-area-vol-d3"): Spot-the-flaw washer cross-section \`(R - r)^2\` vs \`R^2 - r^2\` — revolving the region between \`y = R\` and \`y = r\` on \`[a, a + w]\` (pick \`r\` in \`[2, 5]\`, \`R\` in \`[r + 2, r + 5]\`, \`a\` in \`[1, 4]\`, \`w\` in \`[2, 6]\`) around the x-axis produces volume \`V = K * pi\` with \`K = w * (R^2 - r^2)\`. A student squared the difference \`w * (R - r)^2\`. Ask for exact integer \`K\` and catch \`w * (R - r)^2\` and \`w * R^2\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    slug: "bridge-inequalities-absval-to-sign-charts",
    calcNode: "derivative-applications",
    prereqNodes: ["linear-inequalities", "absolute-value-equations", "factoring-quadratics"],
    tier: 9,
    fileName: "bridgeInequalitiesAbsvalToSignCharts.ts",
    exportName: "createBridgeInequalitiesAbsvalToSignChartsGenerator",
    title: "Bridge · Inequalities & Factoring → Derivative Sign Charts",
    spec: `Connects quadratic inequalities, sign flips, and root multiplicity to Calculus 1 First Derivative Test sign charts (exact integers):
- Level 1 (difficulty 1, patternId "bridge-sign-charts-d1"): Factored derivative decreasing interval width — given \`f'(x) = (x - r1)(x - r2)\` with \`r1 < r2\` (pick \`r1\` in \`[-3, 5]\`, \`width\` in \`[3, 10]\`, set \`r2 = r1 + width\`, avoiding raw \`+ -\`!), \`f\` is strictly decreasing on \`(r1, r2)\` where \`f'(x) < 0\`. Find the exact integer length \`r2 - r1 = width\` of the decreasing interval! Catch returning \`r1 + r2\` (guard \`r1 + r2 !== width\`!) or \`r2\` (endpoint instead of length)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-sign-charts-d2"): Leading negative sign flip -> local maximum — given \`f'(x) = -a * (x - r1)(x - r2)\` with \`a\` in \`[2, 5]\`, \`r1\` in \`[1, 6]\`, \`step\` in \`[2, 7]\`, \`r2 = r1 + step\`, \`f'(x)\` changes from positive to negative at \`x = r2\` (local maximum) and from negative to positive at \`x = r1\` (local minimum). Find the exact integer \`x\`-coordinate of the LOCAL MAXIMUM (\`r2\`)! Catch returning \`r1\` (ignored the leading minus sign that reverses the sign chart) or \`r2 - r1\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-sign-charts-d3"): Spot-the-flaw even-multiplicity root — given \`f'(x) = (x - p)^2 * (x - q)\` where \`p\` and \`q\` are distinct positive integers (pick \`p\` in \`[1, 8]\`, \`q\` in \`[2, 11]\` with \`p !== q\`), a student claimed BOTH \`p\` and \`q\` are local extrema! Because \`(x - p)^2 >= 0\` never changes sign, ONLY \`x = q\` is a local extremum. Ask for the exact integer \`x\`-coordinate of the unique local extremum \`q\` and catch \`p\` (even-multiplicity non-extremum trap) and \`p + q\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    slug: "bridge-domain-asymptotes-to-limits",
    calcNode: "limits-continuity",
    prereqNodes: ["domain-range-asymptotes", "fractions-decimals-conv", "polynomial-operations"],
    tier: 9,
    fileName: "bridgeDomainAsymptotesToLimits.ts",
    exportName: "createBridgeDomainAsymptotesToLimitsGenerator",
    title: "Bridge · Domain & Asymptotes → Limits & Continuity",
    spec: `Connects end-behavior horizontal asymptotes, removable holes, and piecewise gluing to Limits & Continuity (exact integers):
- Level 1 (difficulty 1, patternId "bridge-dom-asymp-d1"): Horizontal asymptote -> limit at infinity — evaluate \`lim_{x -> infinity} (a * x^2 + b * x + c) / (d * x^2 + e * x + f)\` where \`d\` is in \`[2, 5]\`, \`k\` is in \`[2, 9]\`, \`a = k * d\`, and \`b, c, e, f\` are positive integers in \`[1, 9]\` (ensure \`c !== k * f\` so constant ratio differs from leading ratio). Exact integer limit is \`k = a / d\`! Catch returning \`a\` (forgot to divide by \`d\`) or \`b\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "bridge-dom-asymp-d2"): Removable hole height — \`f(x) = (x^2 - (r + s) * x + r * s) / (x - r)\` has a removable hole at \`x = r\` (pick \`r\` in \`[5, 14]\`, \`s\` in \`[1, r - 2]\`, so \`r - s >= 2\` and \`r - s !== r\`, cleanly formatting signs!). Find the exact integer limit \`lim_{x -> r} f(x) = r - s\`! Catch returning \`r\` (the x-coordinate of the hole instead of the y-limit) or \`0\` (stopping at \`0/0\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "bridge-dom-asymp-d3"): Spot-the-flaw piecewise continuity gluing — a piecewise function equals \`m * x + k\` for \`x < a\` and \`x^2 + c\` for \`x >= a\` (pick \`a\` in \`[2, 6]\`, \`m\` in \`[2, 5]\`, \`c\` in \`[3, 12]\`, ensuring \`a^2 !== m * a\` so \`k = a^2 + c - m * a !== c\`!). A student equated the constant terms \`k = c\` instead of equating the left and right limits at \`x = a\`. Find the true exact integer \`k = a^2 + c - m * a\` and catch \`c\` and \`a^2 + c\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
];

// ============================================================================
// TRACK 12C — 7 Remaining Tier IX Transfer Hubs (100% Tiers I–IX Spine = 82/82!)
// ============================================================================

const WAVE12C_TIER9_SPECS = [
  {
    nodeId: "integration-by-parts",
    tier: 9,
    slug: "integration-by-parts-transfer",
    fileName: "integrationByPartsTransfer.ts",
    exportName: "createIntegrationByPartsTransferGenerator",
    title: "Tier IX · Integration by Parts & Tabular Method Transfer",
    spec: `All 3 levels test integration by parts \`int u dv = u v - int v du\` with exact integer answers:
- Level 1 (difficulty 1, patternId "transfer-ibp-d1"): Exact cancellation definite IBP — evaluate \`int_0^1 k * x * e^x dx\` (pick \`k\` in \`[3, 18]\`; antiderivative is \`k * (x - 1) * e^x\`, so at \`1\` it gives \`0\` and at \`0\` it gives \`-k\`, yielding exact integer \`k\`!). Catch returning \`-k\` (wrong sign on lower limit) or \`2 * k\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-ibp-d2"): Tabular IBP constant coefficient — integrating \`int (a * x^2 + b * x) * e^x dx = (a * x^2 + p * x + q) * e^x + C\` by repeated parts gives \`p = b - 2 * a\` and \`q = 2 * a - b\` (pick \`a\` in \`[2, 8]\`, \`b\` in \`[1, 10]\` with \`2 * a - b !== b\` and \`2 * a - b !== a\`). Ask for the exact integer constant term \`q = 2 * a - b\` inside the polynomial factor! Catch returning \`b - 2 * a\` (forgot the alternating minus sign on the second step) or \`2 * a + b\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-ibp-d3"): Spot-the-flaw \`+ int v du\` sign error — when integrating \`int (a * x + b) * e^x dx = (a * x + c) * e^x + C\` (pick \`a\` in \`[2, 8]\`, \`b\` in \`[3, 15]\` with \`b !== a\`), a student wrote \`u v + int v du\` instead of \`u v - int v du\`, getting \`c = b + a\` instead of \`b - a\`. Ask for the true exact integer \`c = b - a\` and include \`b + a\` and \`b\` (dropped \`int v du\`) as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "partial-fractions-integration",
    tier: 9,
    slug: "partial-fractions-transfer",
    fileName: "partialFractionsTransfer.ts",
    exportName: "createPartialFractionsTransferGenerator",
    title: "Tier IX · Partial Fractions Decomposition Reverse-Transfer",
    spec: `All 3 levels test Heaviside cover-up, coefficient-sum invariance, and repeated-root pitfalls (exact integers):
- Level 1 (difficulty 1, patternId "transfer-pfd-d1"): Cover-up coefficient recovery — in \`(p * x + q) / ((x - r1)(x - r2)) = A / (x - r1) + B / (x - r2)\` (pick distinct \`A, B\` in \`[2, 9]\`, \`r1\` in \`[1, 4]\`, \`r2\` in \`[r1 + 1, r1 + 4]\`, set \`p = A + B\`, \`q = -(A * r2 + B * r1)\`, formatting signs cleanly with zero \`+ -\`!), find the exact integer \`A\`! Catch returning \`B\` (substituted \`r2\` instead of \`r1\`) or \`A + B\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-pfd-d2"): Coefficient-sum invariant \`A + B = p\` — in \`(p * x + q) / ((x - r1)(x - r2)) = A / (x - r1) + B / (x - r2)\` (pick distinct \`A, B\` in \`[2, 9]\`, \`r1\` in \`[1, 4]\`, \`r2\` in \`[r1 + 1, r1 + 4]\`, set \`p = A + B\`, \`q = -(A * r2 + B * r1)\` with \`p !== r1 + r2\`), find \`A + B\` directly without solving individually! Exact integer \`p\`! Catch returning \`q\` or \`r1 + r2\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-pfd-d3"): Spot-the-flaw repeated-root cover-up — in \`(p * x + q) / (x - r)^2 = A / (x - r) + B / (x - r)^2\` (pick \`A\` in \`[2, 7]\`, \`B\` in \`[3, 12]\` with \`B !== A\`, \`r\` in \`[2, 5]\`, set \`p = A\`, \`q = B - A * r\`, ensuring \`q !== B\` and \`q !== 0\`, formatting signs cleanly!), a student read off the numerator constant \`q\` as \`B\` instead of evaluating \`p * r + q\`! Ask for the true exact integer \`B = p * r + q\` and catch \`q\` and \`p\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "trig-integrals-substitution",
    tier: 9,
    slug: "trig-integrals-sub-transfer",
    fileName: "trigIntegralsSubTransfer.ts",
    exportName: "createTrigIntegralsSubTransferGenerator",
    title: "Tier IX · Trigonometric Integrals & Trig Substitution Transfer",
    spec: `All 3 levels test odd-power u-sub, half-angle reduction, and trig-sub Jacobian cancellation (exact integers):
- Level 1 (difficulty 1, patternId "transfer-trig-int-d1"): Odd-power sine/cosine definite integral — evaluate \`int_0^{pi/2} k * sin^2(x) * cos(x) dx\` where \`k = 3 * m\` (\`m\` in \`[2, 12]\`), giving exact integer \`m = k / 3\`! Catch forgetting to divide by three (\`3 * m\`) or dividing by two! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-trig-int-d2"): Half-angle reduction — evaluate \`int_0^pi k * sin^2(x) dx = K * pi\` where \`k = 2 * m\` (\`m\` in \`[2, 12]\`), so exact integer \`K = m = k / 2\`! Catch returning \`2 * m\` (forgetting the one-half in \`(1 - cos 2x)/2\`) or \`0\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-trig-int-d3"): Spot-the-flaw trig-substitution \`dx\` Jacobian — when evaluating \`int_0^a k / sqrt(a^2 - x^2) dx = K * pi\` (pick \`m\` in \`[2, 9]\`, \`k = 2 * m\`, \`a\` in \`[2, 6]\`) using \`x = a * sin(theta)\`, \`dx = a * cos(theta) d(theta)\` cancels \`a\` completely, giving exact integer \`K = m\`! A student forgot to cancel \`a\` and multiplied by \`a\` (\`m * a\`) or forgot the factor of one-half from \`pi/2\` (\`2 * m\`). Ask for exact integer \`K = m\` and catch \`m * a\` and \`2 * m\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "improper-integrals",
    tier: 9,
    slug: "improper-integrals-transfer",
    fileName: "improperIntegralsTransfer.ts",
    exportName: "createImproperIntegralsTransferGenerator",
    title: "Tier IX · Improper Integrals & Tail Convergence Transfer",
    spec: `All 3 levels test convergent p-integrals, exponential tails, and lower-bound scaling (exact integers):
- Level 1 (difficulty 1, patternId "transfer-improper-d1"): Convergent p-integral — evaluate \`int_1^infinity k / x^p dx = k / (p - 1)\` (pick \`p\` in \`[2, 5]\`, \`m\` in \`[2, 12]\`, set \`k = m * (p - 1)\` so exact integer is \`m\`!). Catch returning \`k\` (forgot to divide by \`p - 1\`, guard \`p >= 3\` so \`k !== m\`!) or \`-m\` (wrong sign on limits)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-improper-d2"): Exponential decay tail — evaluate \`int_0^infinity k * e^{-a * x} dx = k / a\` (pick \`a\` in \`[2, 6]\`, \`m\` in \`[2, 12]\`, set \`k = a * m\`, exact integer \`m\`!). Catch multiplying \`k * a\` instead of dividing, or returning \`-m\` (wrong limit order)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-improper-d3"): Spot-the-flaw lower bound \`x = a\` vs \`x = 1\` — evaluate \`int_a^infinity k / x^2 dx = k / a\` (pick \`a\` in \`[2, 6]\`, \`m\` in \`[2, 10]\`, set \`k = a * m\`, exact integer \`m\`!). A student plugged in \`x = 1\` instead of \`x = a\` and got \`k = a * m\`. Ask for the true exact integer value \`m\` and catch \`a * m\` and \`-m\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "infinite-series-convergence",
    tier: 9,
    slug: "infinite-series-transfer",
    fileName: "infiniteSeriesTransfer.ts",
    exportName: "createInfiniteSeriesTransferGenerator",
    title: "Tier IX · Geometric & Telescoping Series Reverse-Transfer",
    spec: `All 3 levels test geometric series sums, index-shift traps, and telescoping tails (exact integers):
- Level 1 (difficulty 1, patternId "transfer-series-d1"): Geometric series starting at \`n = 0\` — evaluate \`sum_{n=0}^infinity a * (1 / r)^n = a * r / (r - 1)\` (pick \`r\` in \`[2, 5]\`, \`m\` in \`[2, 10]\`, set \`a = m * (r - 1)\` so exact integer sum is \`m * r\`!). Catch starting at \`n = 1\` (returning \`m\`) or returning \`a\` alone! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-series-d2"): Index-shift trap (\`n = 1\` start) — evaluate \`sum_{n=1}^infinity a * (1 / r)^n = a / (r - 1)\` (pick \`r\` in \`[2, 5]\`, \`m\` in \`[2, 12]\`, set \`a = m * (r - 1)\`, exact integer sum is \`m\`!). Catch using the \`n = 0\` formula (\`m * r\`, forgetting to multiply first term by \`1 / r\`) or returning \`a\` (guard \`r >= 3\` so \`a = m * (r - 1) !== m\`!)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-series-d3"): Spot-the-flaw telescoping starting index — evaluate \`sum_{n=a}^infinity k / (n * (n + 1)) = k / a\` (pick \`a\` in \`[2, 5]\`, \`m\` in \`[2, 10]\`, set \`k = a * m\`, exact integer sum is \`m\`!). A student assumed the series started at \`n = 1\` and wrote \`k = a * m\`. Ask for the true exact integer sum \`m\` and catch \`a * m\` and \`m + 1\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "taylor-maclaurin-series",
    tier: 9,
    slug: "taylor-maclaurin-transfer",
    fileName: "taylorMaclaurinTransfer.ts",
    exportName: "createTaylorMaclaurinTransferGenerator",
    title: "Tier IX · Taylor/Maclaurin Coefficients & Radius Reverse-Transfer",
    spec: `All 3 levels test Maclaurin factorial recovery, series composition, and radius of convergence scaling (exact integers):
- Level 1 (difficulty 1, patternId "transfer-taylor-d1"): Derivative recovery from Maclaurin coefficient — if the \`x^3\` term in the Maclaurin series of \`f(x)\` is \`c * x^3\` (pick \`c\` in \`[2, 12]\`), recover the exact integer third derivative \`f'''(0) = 3! * c = 6 * c\`! Catch returning \`c\` (forgetting \`3!\`) and \`3 * c\` (multiplying by \`3\` instead of \`3! = 6\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-taylor-d2"): Maclaurin composition coefficient — find the exact integer coefficient of \`x^2\` in the Maclaurin series of \`k * e^{a * x}\` where \`k = 2 * m\` (\`m\` in \`[1, 6]\`, \`a\` in \`[2, 5]\`), which equals \`(k * a^2) / 2 = m * a^2\`! Catch forgetting to divide by \`2!\` (\`2 * m * a^2\`) or forgetting to square \`a\` (\`m * a\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-taylor-d3"): Spot-the-flaw radius of convergence scaling — for the power series \`sum_{n=0}^infinity (a * x)^n / b^n\` where \`a\` is in \`[2, 5]\`, \`R\` is in \`[2, 9]\` (\`R !== a\`), and \`b = R * a\`, a student claimed the radius of convergence is \`b\` without dividing by \`a\`! Ask for the true exact integer radius of convergence \`R = b / a\` and catch \`b\` (forgot to divide by \`a\`) and \`2 * R\` (reported diameter / interval width instead of radius)! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "separable-first-order-odes",
    tier: 9,
    slug: "separable-odes-transfer",
    fileName: "separableOdesTransfer.ts",
    exportName: "createSeparableOdesTransferGenerator",
    title: "Tier IX · Separable Differential Equations & IVP Reverse-Transfer",
    spec: `All 3 levels test separable ODE integration, initial-value constants, and multiplicative-vs-additive constant pitfalls (exact integers):
- Level 1 (difficulty 1, patternId "transfer-odes-d1"): Separable exponential IVP — solve \`dy/dx = k * y\` with \`y(0) = y0\` (pick \`y0\` in \`[2, 9]\`, \`k\` in \`[2, 5]\`, \`m\` in \`[2, 6]\` with \`y0 * m !== y0 + m\`), and find the exact integer value \`y(ln(m) / k) = y0 * m\`! Catch adding \`y0 + m\` instead of multiplying, or multiplying by \`k\` (\`y0 * k * m\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-odes-d2"): Separable curve IVP \`dy/dx = x / y\` — integrating gives \`y^2 = x^2 + C\`; given \`y(0) = b\` and \`y > 0\` where \`(x0, b, y1)\` is from curated Pythagorean triples \`[(3,4,5), (4,3,5), (5,12,13), (12,5,13), (6,8,10), (8,6,10), (8,15,17), (9,12,15), (12,16,20)]\`, find the exact positive integer \`y(x0) = y1 = sqrt(x0^2 + b^2)\`! Catch adding \`x0 + b\` or forgetting the square root (\`x0^2 + b^2\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-odes-d3"): Spot-the-flaw additive vs multiplicative constant — a student solved \`dy/dx = k * y\` with \`y(0) = y0\` by writing \`y = e^{k * x} + (y0 - 1)\` instead of \`y = y0 * e^{k * x}\`! At the input \`x\` where \`e^{k * x} = m\` (pick \`y0\` in \`[3, 9]\`, \`m\` in \`[3, 7]\`, \`k\` in \`[2, 5]\`), find the true exact integer value \`y0 * m\` and catch \`m + y0 - 1\` (student's additive-constant error) and \`y0 + m\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
];

// ============================================================================
// V5+ HARDENED SYSTEM PROMPT & LIVE VERIFICATION HARNESS
// ============================================================================

function buildWave12SystemPrompt(trackLabel, targetSubdir) {
  return `You are a Principal TypeScript & Math Academy Curriculum Engineer building closed-book **${trackLabel}** for **Malex** (Foundations -> Calculus 1 mastery engine).

YOUR OUTPUT WILL BE COMPILED AND STRESS-TESTED LIVE ACROSS 100 PROBLEMS (25 seeds x 4 difficulty modes):
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript, zero errors)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying on ALL 100 live generated problems:
    - Canonical \`answer\` grades TRUE under Malex's REAL \`checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint)\`
    - \`acceptableAnswers\` is a \`string[]\` that ALWAYS includes \`answer\`
    - \`choices\` has length 4, all 4 distinct, includes \`answer\`, ZERO \`" · alt "\`, ZERO \`$\` inside \`answer\` or \`choices\`, and ALL 3 distractors grade FALSE under \`checkMathAnswer\`
    - Distinct \`patternId\` per difficulty level (1, 2, 3) AND non-constant answers across 25 seeds (>= 3 distinct answers per difficulty level!)
    - \`mistakePatterns\` has >= 1 entry (aim for 2-3), every \`mistakePattern\` has exact keys \`{ id, answer, diagnosis }\` (NEVER \`description\`!), every \`mistakePattern.answer\` grades FALSE under \`checkMathAnswer\`, and EVERY \`mistakePattern.diagnosis\` has **ZERO digits (0-9)** — not even inside exponents like \`x^2\`!
    - Every \`prompt\` MUST contain at least one inline \`$...$\` math span via \`tex(...)\`, and EVERY \`prompt\`, \`hint\`, \`steps[*]\`, and \`mistakePatterns[*].diagnosis\` passes REAL \`katex.renderToString(...)\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO leading/trailing spaces inside \`$...$\`, ZERO raw \`"+ -"\`, and ZERO test-prep framing (no GED/SAT/ACT/AP).

EXACT IMPORTS & TYPE CONTRACTS (file lives in \`${targetSubdir}/\`):
\`\`\`ts
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
\`\`\`

HARD ANTI-PATTERN CHECKLIST (DO NOT MAKE ANY OF THESE 8 MISTAKES):
1. NEVER import from \`"./tools"\`, \`"./helpers"\`, or any invented path — ONLY import from \`"../calcExpansionGenerators"\`, \`"../difficulty"\`, and \`"../types"\`.
2. NEVER invent \`formatConstraint\` values like \`"whole-number"\` or \`"integer"\`. The ONLY valid literals are \`"evaluated-integer" | "simplified-fraction" | "decimal" | "evaluated-decimal" | "factored-product" | "expanded-polynomial" | "standard-complex" | "simplified-radical" | "exact-trig" | "exact-radian" | "evaluated-exponent"\`.
3. NEVER use \`wrongAnswer\`, \`message\`, or \`description\` on \`MistakePattern\` — ONLY \`{ id: string; answer: string; diagnosis: string }\`.
4. NEVER use \`solution\`, \`explanation\`, \`latex\`, or \`distractors\` on \`ProblemDraft\` — ONLY \`prompt\`, \`answer\`, \`acceptableAnswers\`, \`choices\`, \`hint\`, \`steps\`, \`formatConstraint\`.
5. ALWAYS include \`choices: tools.makeChoices(rng, ans, distractors)\` AND return \`tools.attachMentor(patternId, draft, mistakes)\` with ALL THREE arguments.
6. ALWAYS dispatch difficulty with:
   \`const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);\`
   and branch strictly on \`if (level === 1) ... else if (level === 2) ... else ...\`!
7. NEVER write \`$$\` ANYWHERE in your source (not even \`$\${x}\` in a template literal!), NEVER write backslash-paren or backslash-bracket, NEVER emit raw \`"+ -"\`, NEVER call \`Math.random()\`, NEVER put \`$\` in \`answer\`/\`choices\`/\`mistakePatterns[*].answer\`, and NEVER put ANY digit \`0-9\` in \`mistakePatterns[*].diagnosis\`.
8. ALWAYS define \`function tex(math: string): string { return "$" + math.trim() + "$"; }\` and compose prompts using string concatenation (\`"..." + tex("...") + "..."\`) rather than storing \`tex(...)\` in variables inside template literals, so zero stray \`$\` delimiters ever appear in static source checks!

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
        const p = gen(makeRng(seed * 149 + ${spec.tier} * 53 + (level ?? 9)), level);
        const tag = \`${spec.slug} d=\${level ?? "any"} seed=\${seed}\`;

        expect(p.prompt.includes("$"), tag + ": prompt must contain inline LaTeX math").toBe(true);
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
  const targetSubdir = "src/features/deltamu/wave12Transfer";
  const sys = buildWave12SystemPrompt(trackLabel, targetSubdir);
  return specs.map((spec) => ({
    job_id: `${jobPrefix}:${spec.nodeId}`,
    type: jobType,
    node_id: spec.nodeId,
    tier: spec.tier,
    file_name: spec.fileName,
    export_name: spec.exportName,
    target_subdir: targetSubdir,
    harness_ts: buildGeneratorHarness(spec, `Wave 12 ${trackLabel}: ${spec.nodeId}`),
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
3. Define \`function tex(math: string): string { return "$" + math.trim() + "$"; }\` and compose prompts with string concatenation (\`"..." + tex(...) + "..."\`) so source has ZERO \`$$\`, ZERO spaces inside \`$...$\`, ZERO raw \`"+ -"\`, and EVERY prompt contains inline math.
4. Ensure \`difficulty === 1\`, \`2\`, \`3\` each have a distinct \`patternId\`, include \`acceptableAnswers: [ans]\`, \`choices: tools.makeChoices(rng, ans, distractors)\`, produce >= 3 distinct answers across seeds, and return \`tools.attachMentor(patternId, draft, mistakes)\`.
5. Every \`mistakePatterns[*]\` uses exact keys \`{ id, answer, diagnosis }\` with **ZERO digits (0-9)** in \`diagnosis\`.
6. Strictly Tiers I–IX (Foundations -> Calculus 1 Spine). Keep clean, readable, and under ~260 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`,
      },
    ],
  }));
}

function buildBridgeJobs(specs) {
  const targetSubdir = "src/features/deltamu/wave12Bridges";
  const sys = buildWave12SystemPrompt("Foundations -> Calculus 1 Bridge Generators", targetSubdir);
  return specs.map((spec) => ({
    job_id: `wave12b:bridge:${spec.slug}`,
    type: "wave12-calc1-bridge-generator",
    node_id: spec.calcNode,
    prereq_nodes: spec.prereqNodes,
    tier: spec.tier,
    file_name: spec.fileName,
    export_name: spec.exportName,
    target_subdir: targetSubdir,
    harness_ts: buildGeneratorHarness(spec, `Wave 12B Calculus 1 Bridge: ${spec.slug}`),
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
3. Define \`function tex(math: string): string { return "$" + math.trim() + "$"; }\` and compose prompts with string concatenation (\`"..." + tex(...) + "..."\`) so source has ZERO \`$$\`, ZERO spaces inside \`$...$\`, ZERO raw \`"+ -"\`, and EVERY prompt contains inline math.
4. Ensure \`difficulty === 1\`, \`2\`, \`3\` each have a distinct \`patternId\`, include \`acceptableAnswers: [ans]\`, \`choices: tools.makeChoices(rng, ans, distractors)\`, produce >= 3 distinct answers across seeds, and return \`tools.attachMentor(patternId, draft, mistakes)\`.
5. Every \`mistakePatterns[*]\` uses exact keys \`{ id, answer, diagnosis }\` with **ZERO digits (0-9)** in \`diagnosis\`.
6. Strictly Foundations -> Calculus 1 (Tiers I–IX). Keep clean, readable, and under ~260 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`,
      },
    ],
  }));
}

function validateGraphMembership(allJobs) {
  const graphSrc =
    readFileSync(join(root, "src/features/deltamu/graph.ts"), "utf8") +
    "\n" +
    readFileSync(join(root, "src/features/deltamu/wave4Nodes.generated.ts"), "utf8");
  const knownIds = new Set([...graphSrc.matchAll(/"?id"?:\s*"([^"]+)"/g)].map((m) => m[1]));

  for (const job of allJobs) {
    if (job.tier > 9) {
      throw new Error(`Invariant violation: job ${job.job_id} has tier ${job.tier} > 9 (no Tier 10+ expansion!)`);
    }
    if (!knownIds.has(job.node_id)) {
      throw new Error(`Unknown node_id "${job.node_id}" in job ${job.job_id}`);
    }
    for (const prereq of job.prereq_nodes ?? []) {
      if (!knownIds.has(prereq)) {
        throw new Error(`Unknown prereq node_id "${prereq}" in job ${job.job_id}`);
      }
    }
  }
}

function main() {
  const jobs12A = buildTransferJobs(
    WAVE12A_TIER8_SPECS,
    "wave12-tier8-transfer-generator",
    "wave12a:transfer",
    "Tier VIII Precalc & Discrete Reverse-Transfer Mastery",
  );
  const jobs12B = buildBridgeJobs(WAVE12B_BRIDGE_SPECS);
  const jobs12C = buildTransferJobs(
    WAVE12C_TIER9_SPECS,
    "wave12-tier9-transfer-generator",
    "wave12c:transfer",
    "Tier IX Calculus Reverse-Transfer Mastery",
  );
  const allJobs = [...jobs12A, ...jobs12B, ...jobs12C];

  const uniqueIds = new Set(allJobs.map((j) => j.job_id));
  const uniqueFiles = new Set(allJobs.map((j) => j.file_name));
  const uniqueTransferNodes = new Set([...jobs12A, ...jobs12C].map((j) => j.node_id));
  if (
    jobs12A.length !== 4 ||
    jobs12B.length !== 6 ||
    jobs12C.length !== 7 ||
    uniqueIds.size !== 17 ||
    uniqueFiles.size !== 17 ||
    uniqueTransferNodes.size !== 11
  ) {
    throw new Error(
      `Expected 4 + 6 + 7 = 17 unique jobs/files (11 transfer nodes + 6 bridges), got ${jobs12A.length} + ${jobs12B.length} + ${jobs12C.length}`,
    );
  }

  validateGraphMembership(allJobs);

  mkdirSync(outDir, { recursive: true });
  const jsonl = allJobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");
  console.log(`Exported ${allJobs.length} Wave 12 jobs to: ${outFile}`);
  console.log(`  - Track 12A (4 Remaining Tier VIII -> 100% Tiers I–VIII):       ${jobs12A.length} jobs`);
  console.log(`  - Track 12B (6 Foundations -> Calc 1 Bridges -> 15 total):      ${jobs12B.length} jobs`);
  console.log(`  - Track 12C (7 Remaining Tier IX -> 100% Tiers I–IX Spine):     ${jobs12C.length} jobs`);
  console.log(`  - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

main();
