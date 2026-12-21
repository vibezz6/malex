#!/usr/bin/env node
/**
 * Wave 11 Exporter — 100% Foundations -> Algebra II (Tiers I-VII, 47/47) + Core Precalc & Calc 1
 *
 * Outputs 20 closed-loop live-tested TypeScript jobs into:
 *   scripts/colab-factory/out/wave_11_jobs.jsonl
 *
 * NOTE on `_11` filename: `malex_colab_subagent.ipynb` uses lexicographic reverse-sort
 * (`sorted(glob("*_jobs.jsonl"), reverse=True)`) for `JOBS_FILENAME = "AUTO"`.
 * `wave_11_jobs.jsonl` sorts strictly BEFORE `wave_10_jobs.jsonl` and `wave9_jobs.jsonl`..
 * `wave1_jobs.jsonl`, and pairs automatically to `wave_11_results.jsonl`.
 *
 *   - Track 11A (10 jobs, `wave11-foundations-transfer-generator`, `src/features/deltamu/wave11Transfer/`):
 *       Completes 100% Reverse-Transfer Mastery across ALL Tiers I-VI (37/37 nodes):
 *         1. fractionsDecimalsConvTransfer.ts   (T2 · fractions-decimals-conv)
 *         2. wordProblemModelingTransfer.ts     (T3 · word-problem-modeling)
 *         3. scientificNotationTransfer.ts      (T4 · scientific-notation)
 *         4. graphingLinesTransfer.ts           (T5 · graphing-lines)
 *         5. graphingSystemsTransfer.ts         (T5 · graphing-systems)
 *         6. absoluteValueTransfer.ts           (T5 · absolute-value-equations)
 *         7. statsProbabilityTransfer.ts        (T6 · stats-probability)
 *         8. parallelTransversalsTransfer.ts    (T6 · parallel-transversals)
 *         9. surfaceAreaVolumeTransfer.ts       (T6 · surface-area-volume)
 *        10. countingPermCombTransfer.ts        (T6 · counting-permutations-combinations)
 *
 *   - Track 11B (4 jobs, `wave11-alg2-transfer-generator`, `src/features/deltamu/wave11Transfer/`):
 *       Completes 100% Reverse-Transfer Mastery across ALL Tier VII Algebra II (10/10 -> 47/47 Tiers I-VII):
 *        11. completingSquareTransfer.ts        (T7 · completing-the-square)
 *        12. polynomialDivisionRootsTransfer.ts (T7 · polynomial-division-roots)
 *        13. binomialTheoremTransfer.ts         (T7 · binomial-probability-theorem)
 *        14. conditionalBayesTransfer.ts        (T7 · conditional-probability-bayes)
 *
 *   - Track 11C (6 jobs, `wave11-precalc-calc1-transfer-generator`, `src/features/deltamu/wave11Transfer/`):
 *       Completes Core Precalculus/Trig (Tier VIII) & remaining Core Calculus 1 (Tier IX):
 *        15. vectorsPolarTransfer.ts            (T8 · vectors-polar-intro)
 *        16. conicSectionsTransfer.ts           (T8 · conic-sections)
 *        17. lawSinesCosinesTransfer.ts         (T8 · law-of-sines-cosines)
 *        18. mvtCurveSketchingTransfer.ts       (T9 · mean-value-theorem-curve-sketching)
 *        19. linearApproxTransfer.ts            (T9 · linear-approximation-differentials)
 *        20. areaBetweenCurvesTransfer.ts       (T9 · area-between-curves-volumes)
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
const outFile = join(outDir, "wave_11_jobs.jsonl");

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
// TRACK 11A — 10 Remaining Tiers II-VI Foundations, Algebra I & Geometry Hubs
// ============================================================================

const WAVE11A_FOUNDATIONS_SPECS = [
  {
    nodeId: "fractions-decimals-conv",
    tier: 2,
    slug: "fractions-decimals-conv-transfer",
    fileName: "fractionsDecimalsConvTransfer.ts",
    exportName: "createFractionsDecimalsConvTransferGenerator",
    title: "Tier II · Fractions <-> Decimals Equivalence Reverse-Transfer",
    spec: `All 3 levels test exact fraction-decimal conversion structure with integer answers:
- Level 1 (difficulty 1, patternId "transfer-frac-dec-d1"): Exact numerator recovery from terminating decimal — if \`n / d = dec\` where \`d\` is in \`[4, 5, 8, 20, 25]\` and \`n\` is a positive integer coprime to \`d\` (e.g. \`n / 8 = 0.375\`, \`n / 4 = 0.75\`, \`n / 20 = 0.35\`, \`n / 25 = 0.28\`, \`n / 5 = 0.6\`, pick from >= 8 clean coprime pairs or scaled exact decimals so answers vary widely across seeds!), find the exact integer numerator \`n\`. Catch reading the digits after the decimal directly (e.g. \`375\` or \`75\`) or dividing instead of multiplying! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-frac-dec-d2"): Reduced fraction sum from terminating decimal — write a terminating two-decimal-place number \`0.dd\` (from curated pairs like \`0.15 -> 3/20\`, \`0.35 -> 7/20\`, \`0.45 -> 9/20\`, \`0.65 -> 13/20\`, \`0.12 -> 3/25\`, \`0.28 -> 7/25\`, \`0.36 -> 9/25\`, \`0.44 -> 11/25\`, \`0.64 -> 16/25\`, \`0.16 -> 4/25\`) in lowest terms \`a / b\` and find \`a + b\` (exact integer!). Catch failing to simplify (returning \`dd + 100\`) or subtracting \`b - a\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-frac-dec-d3"): Spot-the-flaw digit-for-fraction fallacy — a student wrote \`0.d = 1 / d\` (or converted \`a / 8\` as \`0.a8\`); given a clean exact decimal \`m / 8\` or \`m / 4\` scaled by \`40\` or \`80\` (e.g. find exact integer \`80 * dec\` vs student's truncated \`0.d\`, or simpler: if \`x / 25 = 0.dd\` where \`dd = 4 * k\` for \`k\` in \`[2, 22]\` coprime to 25, a student wrote \`x = dd\` without dividing by \`4\`; ask for the true integer \`x = k\` and catch \`4 * k\` as the signature MistakePattern!). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "word-problem-modeling",
    tier: 3,
    slug: "word-problem-modeling-transfer",
    fileName: "wordProblemModelingTransfer.ts",
    exportName: "createWordProblemModelingTransferGenerator",
    title: "Tier III · Word Problem Translation & Equation Modeling Transfer",
    spec: `All 3 levels test translating constraints into clean algebraic equations (exact integers):
- Level 1 (difficulty 1, patternId "transfer-word-model-d1"): Fixed fee + unit rate reverse count — a studio charges a fixed setup fee of \`F\` plus \`r\` per hour; if the total bill is \`F + r * h\` (choose \`F\` in \`[15, 60]\`, \`r\` in \`[6, 18]\`, \`h\` in \`[3, 12]\`), how many hours \`h\` were booked? Catch dividing the entire total by \`r\` (forgetting to subtract \`F\`) or adding \`F\` instead of subtracting! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-word-model-d2"): Sum-and-difference modeling — two numbers sum to \`2 * s + d\` and the larger is \`d\` more than the smaller (pick \`s\` in \`[8, 25]\`, \`d\` in \`[4, 16]\` even); find the LARGER number \`s + d\`. Catch returning the smaller number \`s\` or dividing the sum by two without accounting for \`d\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-word-model-d3"): Spot-the-flaw "less than" order reversal — "b less than a times a number x equals c" translates to \`a * x - b = c\`, NOT \`b - a * x = c\`; pick \`a\` in \`[2, 5]\`, \`x\` in \`[4, 12]\`, \`b\` in \`[3, 11]\` so \`c = a * x - b > 0\`, and verify the student's reversed equation \`b - a * x = c\` would give a different/negative value. Ask for the true integer \`x\` and catch \`(c - b) / a\` (if integer) or \`x - b\` or adding/subtracting \`b\` wrong! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "scientific-notation",
    tier: 4,
    slug: "scientific-notation-transfer",
    fileName: "scientificNotationTransfer.ts",
    exportName: "createScientificNotationTransferGenerator",
    title: "Tier IV · Scientific Notation Normalization & Order-of-Magnitude Transfer",
    spec: `All 3 levels test exponent normalization and order-of-magnitude arithmetic (exact integers):
- Level 1 (difficulty 1, patternId "transfer-sci-not-d1"): Exponent shift after product normalization — compute the normalized exponent \`k\` when \`(a * 10^m) * (b * 10^n)\` is written in proper scientific notation \`c * 10^k\` with \`1 <= c < 10\`, choosing \`a, b\` from \`[3, 4, 5, 6, 7, 8, 9]\` so \`10 <= a * b < 100\` (forcing an extra carry \`k = m + n + 1\`!). Pick \`m, n\` in \`[2, 9]\`. Catch forgetting the carry (\`m + n\`) or multiplying exponents (\`m * n\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-sci-not-d2"): Quotient order-of-magnitude exponent — when \`(a * 10^m) / (b * 10^n)\` is written in proper scientific notation \`c * 10^k\` with \`1 <= c < 10\`, choose \`a < b\` (e.g. \`(a, b)\` in \`[(2, 4), (3, 6), (2, 5), (3, 5), (4, 8), (1, 2), (4, 5)]\` so \`a / b\` is in \`(0.1, 1)\`, forcing a borrow \`k = m - n - 1\`!). Pick \`m\` in \`[7, 15]\`, \`n\` in \`[2, 5]\`. Catch forgetting the borrow (\`m - n\`) or adding exponents (\`m + n\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-sci-not-d3"): Spot-the-flaw unnormalized mantissa — a student simplified an answer to \`(10 * d) * 10^p\` (or \`(100 * d) * 10^p\`, pick shift \`s\` in \`[1, 2]\` and digit \`d\` in \`[2, 9]\`, \`p\` in \`[3, 11]\`) and claimed the scientific-notation exponent is \`p\`; find the true exponent \`p + s\` once the mantissa is normalized into \`[1, 10)\`. Catch returning \`p\` (no shift) or \`p - s\` (shifted the wrong direction)! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "graphing-lines",
    tier: 5,
    slug: "graphing-lines-transfer",
    fileName: "graphingLinesTransfer.ts",
    exportName: "createGraphingLinesTransferGenerator",
    title: "Tier V · Linear Graphs, Intercepts & Coordinate Area Reverse-Transfer",
    spec: `All 3 levels test slope-intercept geometry, x/y intercepts, and collinearity (exact integers):
- Level 1 (difficulty 1, patternId "transfer-graphing-lines-d1"): Reverse x-intercept from standard form — a line \`a * x + b * y = a * b * k\` (or \`a * x + b * y = c\` with \`c = p * a\` and \`p\` in \`[2, 9]\`, \`a\` in \`[2, 6]\`, \`b\` in \`[2, 6]\`); find the exact integer x-intercept \`p = c / a\`. Catch finding the y-intercept (\`c / b\`, when integer) or returning \`c\` without dividing by \`a\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-graphing-lines-d2"): Area of triangle formed with coordinate axes — a line crosses the positive x-axis at \`(x0, 0)\` and positive y-axis at \`(0, y0)\` (given in standard form \`y0 * x + x0 * y = x0 * y0\` with even \`x0 * y0\` — pick even \`x0\` in \`[2, 10]\`, \`y0\` in \`[3, 9]\`); find the exact integer area \`(x0 * y0) / 2\` of the triangle formed with the axes! Catch forgetting the factor of one-half (\`x0 * y0\`) or adding \`x0 + y0\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-graphing-lines-d3"): Spot-the-flaw swapped run/rise slope — a line passes through \`(x1, y1)\` with slope \`m\` (pick \`m\` in \`[2, 5]\`, \`dx\` in \`[2, 5]\`, \`x1\` in \`[1, 6]\`, \`y1\` in \`[1, 8]\`, set \`x2 = x1 + dx\` so true \`y2 = y1 + m * dx\`); a student moved \`m\` units horizontally and \`1\` unit vertically instead of rise/run! Ask for the true y-coordinate \`y2\` when \`x = x2\` and catch \`y1 + dx\` (slope=1 trap) or \`y1 - m * dx\` (wrong sign)! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "graphing-systems",
    tier: 5,
    slug: "graphing-systems-transfer",
    fileName: "graphingSystemsTransfer.ts",
    exportName: "createGraphingSystemsTransferGenerator",
    title: "Tier V · Graphical Systems, Parallelism & Intersection Reverse-Transfer",
    spec: `All 3 levels test geometric intersection & parallelism of linear systems (exact integers):
- Level 1 (difficulty 1, patternId "transfer-graphing-systems-d1"): Reverse parameter \`k\` for parallel lines (no intersection) — find the exact integer \`k\` so the lines \`y = m * x + b1\` and \`k * x - d * y = c\` are parallel (choose \`d\` in \`[2, 5]\`, \`m\` in \`[2, 6]\`, so \`k = m * d\` makes slope \`k / d = m\`, ensuring \`-c / d !== b1\` so they are strictly parallel and NOT coincident!). Catch returning \`m\` (forgetting to scale by \`d\`) or \`-m * d\` (sign flip)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-graphing-systems-d2"): Coordinate sum of intersection — lines \`y = m1 * x + b1\` and \`y = m2 * x + b2\` intersect at exact integers \`(x0, y0)\` (pick \`x0\` in \`[2, 8]\`, \`y0\` in \`[2, 12]\`, \`m1\` in \`[2, 5]\`, \`m2\` in \`[-3, 1]\` with \`m1 !== m2\`, compute \`b1 = y0 - m1 * x0\`, \`b2 = y0 - m2 * x0\`); find \`x0 + y0\`. Catch returning only \`x0\` or only \`y0\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-graphing-systems-d3"): Spot-the-flaw parallel vs coincident — given \`a * x + b * y = c\` and \`(t * a) * x + (t * b) * y = k\` (pick \`a, b\` in \`[2, 5]\`, \`c\` in \`[3, 9]\`, \`t\` in \`[2, 4]\`), what exact integer \`k = t * c\` makes the two lines COINCIDENT (infinitely many solutions, not parallel)? Catch returning \`c\` (forgetting to multiply the right side by \`t\`) or \`c + t\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "absolute-value-equations",
    tier: 5,
    slug: "absolute-value-transfer",
    fileName: "absoluteValueTransfer.ts",
    exportName: "createAbsoluteValueTransferGenerator",
    title: "Tier V · Absolute Value Distance & Symmetry Reverse-Transfer",
    spec: `All 3 levels test absolute value as distance from a center (exact integers):
- Level 1 (difficulty 1, patternId "transfer-abs-val-d1"): Sum of both solutions via symmetry — solve \`|x - a| = c\` (pick \`a\` in \`[3, 14]\`, \`c\` in \`[2, 9]\`) and find the SUM of both solutions (\`(a + c) + (a - c) = 2 * a\`!). Catch returning only the larger solution \`a + c\` or returning \`a\` instead of \`2 * a\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-abs-val-d2"): Reverse center from two roots — an equation \`|x - h| = r\` has solutions \`x = r1\` and \`x = r2\` (pick \`h\` in \`[2, 12]\`, \`r\` in \`[3, 9]\`, set \`r1 = h - r\`, \`r2 = h + r\`); find the center \`h = (r1 + r2) / 2\`. Catch returning the radius \`r = (r2 - r1) / 2\` or the full sum \`r1 + r2\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-abs-val-d3"): Spot-the-flaw splitting before isolating — for \`k * |x - a| + b = d\` (pick \`k\` in \`[2, 4]\`, \`r\` in \`[2, 6]\`, \`a\` in \`[3, 10]\`, \`b\` in \`[2, 8]\`, set \`d = k * r + b\`), find the SMALLER solution \`a - r\`. A student forgot to subtract \`b\` or divide by \`k\` before splitting; catch \`a + r\` (larger root) and \`a - (d - b)\` (forgot to divide by \`k\`) as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "stats-probability",
    tier: 6,
    slug: "stats-probability-transfer",
    fileName: "statsProbabilityTransfer.ts",
    exportName: "createStatsProbabilityTransferGenerator",
    title: "Tier VI · Mean, Median & Weighted Average Reverse-Transfer",
    spec: `All 3 levels test statistical invariants and weighted averages (exact integers):
- Level 1 (difficulty 1, patternId "transfer-stats-prob-d1"): Missing score for target mean — a learner scored \`s1, s2, s3\` on three trials and wants an average of \`target\` across four trials (engineer \`s1, s2, s3\` and \`target\` so \`x = 4 * target - (s1 + s2 + s3)\` is a clean positive integer in \`[60, 100]\` or \`[10, 40]\`). Catch multiplying \`target\` by three instead of four, or taking the mean of the three scores! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-stats-prob-d2"): Combined group total -> weighted mean — Group A has \`n1\` numbers with mean \`m1\` and Group B has \`n2\` numbers with mean \`m2\` (engineer \`n1 !== n2\` and exact integer combined mean \`M = (n1 * m1 + n2 * m2) / (n1 + n2)\`, e.g. pick \`m1\` in \`[10, 20]\`, step \`d\` in \`[3, 8]\`, ratios \`(n1, n2)\` in \`[(1, 3), (3, 1), (1, 2), (2, 1), (2, 3), (3, 2)]\` multiplied by \`2\` or \`3\` and \`m2 = m1 + (n1 + n2) * step\` so weighted mean is exact integer and differs from unweighted \`(m1 + m2) / 2\`!). Catch the unweighted average trap! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-stats-prob-d3"): Spot-the-flaw outlier effect on median vs mean — a sorted list of five integers \`[a, b, m, c, d]\` has median \`m\` and mean \`mu\`; if the largest value \`d\` increases by \`5 * k\` (pick \`k\` in \`[2, 9]\`), by how much does the MEAN increase? Exact integer \`k\`! Catch claiming it increases by \`5 * k\` (forgetting to divide by five) or \`0\` (confusing mean with median)! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "parallel-transversals",
    tier: 6,
    slug: "parallel-transversals-transfer",
    fileName: "parallelTransversalsTransfer.ts",
    exportName: "createParallelTransversalsTransferGenerator",
    title: "Tier VI · Parallel Lines & Transversal Angle Reverse-Transfer",
    spec: `All 3 levels test algebraic parallel-transversal angle relationships (exact integers):
- Level 1 (difficulty 1, patternId "transfer-parallel-trans-d1"): Same-side (co-interior) supplementary equation — two parallel lines cut by a transversal form same-side interior angles \`(a * x + b)^\circ\` and \`(c * x + d)^\circ\` summing to \`180^\circ\`; engineer \`x\` in \`[8, 28]\`, \`a, c\` in \`[2, 5]\`, \`b\` in \`[5, 25]\`, set \`d = 180 - (a + c) * x - b\` (keeping both angles strictly between \`20\` and \`160\` degrees and avoiding raw `+ -`!). Solve for \`x\`. Catch setting them equal instead of summing to \`180\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-parallel-trans-d2"): Alternate interior angles -> adjacent supplementary angle — alternate interior angles measure \`(a * x + b)^\circ\` and \`(c * x + d)^\circ\` (equal! Engineer exact integer \`x\` and acute angle \`theta\` in \`[35, 80]\`), then ask for the SUPPLEMENTARY linear-pair angle \`180 - theta\`! Catch returning \`theta\` (the angle itself) or \`x\` instead of \`180 - theta\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-parallel-trans-d3"): Spot-the-flaw auxiliary parallel crook (zig-zag angle) — two parallel horizontal rays have an interior bend between them with top alternate angle \`alpha\` (in \`[25, 65]\`) and bottom alternate angle \`beta\` (in \`[25, 65]\`, \`alpha !== beta\`); drawing an auxiliary parallel line through the vertex proves the interior bend angle is \`alpha + beta\`! A student subtracted \`|alpha - beta|\` or took \`180 - alpha - beta\`. Catch \`Math.abs(alpha - beta)\` and \`180 - alpha - beta\` as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "surface-area-volume",
    tier: 6,
    slug: "surface-area-volume-transfer",
    fileName: "surfaceAreaVolumeTransfer.ts",
    exportName: "createSurfaceAreaVolumeTransferGenerator",
    title: "Tier VI · 3D Surface Area, Volume & Scaling Cube-Law Transfer",
    spec: `All 3 levels test reverse 3D measurements and scaling cube-vs-square laws (exact integers):
- Level 1 (difficulty 1, patternId "transfer-sa-vol-d1"): Reverse height from rectangular prism surface area — a box with base \`l\` by \`w\` has total surface area \`SA = 2 * l * w + 2 * (l + w) * h\` (pick \`l, w, h\` in \`[2, 9]\`); find the missing height \`h\`. Catch dividing \`SA\` by \`l * w\` (confusing surface area with volume) or forgetting to subtract \`2 * l * w\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-sa-vol-d2"): Similarity scaling cube law for volume — a solid has volume \`V0\` (in \`[3, 12]\`); if every linear dimension is multiplied by scale factor \`k\` (in \`[2, 4]\`), what is the new volume \`V0 * k^3\`? Catch linear scaling \`V0 * k\` and area scaling \`V0 * k^2\` as MistakePatterns! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-sa-vol-d3"): Spot-the-flaw volume-to-surface-area scaling — two similar prisms have volume ratio \`k^3 : 1\` (pick \`k\` in \`[2, 5]\`, small surface area \`S0\` in \`[10, 30]\`); a student multiplied the small surface area by \`k^3\` instead of \`k^2\`. Ask for the true larger surface area \`S0 * k^2\` and catch \`S0 * k^3\` and \`S0 * k\` as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "counting-permutations-combinations",
    tier: 6,
    slug: "counting-perm-comb-transfer",
    fileName: "countingPermCombTransfer.ts",
    exportName: "createCountingPermCombTransferGenerator",
    title: "Tier VI · Permutations, Combinations & Complement Counting Transfer",
    spec: `All 3 levels test order-sensitivity, combinations, and complement counting (exact integers):
- Level 1 (difficulty 1, patternId "transfer-counting-d1"): Combinations vs permutations choice — how many 2-person teams (order does NOT matter) can be chosen from \`n\` people (pick \`n\` in \`[5, 14]\`, exact integer \`n * (n - 1) / 2\`)? Catch forgetting to divide by two (\`n * (n - 1)\`, permutation count!) or computing \`n^2\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-counting-d2"): Reverse group size from ordered pairs — a club chooses a president and vice-president (two distinct ordered roles) in \`n * (n - 1)\` ways (pick \`n\` in \`[5, 12]\`, give total \`P = n * (n - 1)\`); how many members \`n\` are in the club? Catch returning \`n - 1\` or dividing \`P\` by two! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-counting-d3"): Spot-the-flaw complement counting ("at least one") — a code has length \`3\` using digits from a set of \`m\` symbols (pick \`m\` in \`[4, 7]\`, total codes \`m^3\`, codes avoiding one forbidden symbol \`(m - 1)^3\`); how many codes contain the special symbol AT LEAST ONCE? Exact integer \`m^3 - (m - 1)^3\`. Catch claiming \`3 * m^2\` (overcounting overlaps!) or returning \`(m - 1)^3\` (the complement instead of subtracting from total)! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
];

// ============================================================================
// TRACK 11B — 4 Remaining Tier VII Algebra II Hubs (100% of Tiers I-VII!)
// ============================================================================

const WAVE11B_ALG2_SPECS = [
  {
    nodeId: "completing-the-square",
    tier: 7,
    slug: "completing-square-transfer",
    fileName: "completingSquareTransfer.ts",
    exportName: "createCompletingSquareTransferGenerator",
    title: "Tier VII · Completing the Square & Vertex Form Reverse-Transfer",
    spec: `All 3 levels test algebraic square completion and leading-coefficient balancing (exact integers):
- Level 1 (difficulty 1, patternId "transfer-comp-sq-d1"): Vertex y-coordinate via monic completion — rewrite \`x^2 + 2 * b * x + c\` in vertex form \`(x + b)^2 + k\` (pick \`b\` in \`[2, 8]\`, \`c\` in \`[1, 30]\` with \`c !== b^2\`) and find the exact integer \`k = c - b^2\`. Catch adding \`b^2\` instead of subtracting (\`c + b^2\`) or forgetting to square \`b\` (\`c - 2 * b\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-comp-sq-d2"): Reverse constant for a perfect square trinomial — find the exact integer \`c\` so that \`a * x^2 + 2 * a * h * x + c\` equals \`a * (x + h)^2\` (pick \`a\` in \`[2, 5]\`, \`h\` in \`[2, 6]\`, so \`c = a * h^2\`). Catch returning \`h^2\` (forgetting to multiply by \`a\`) or \`(a * h)^2\` (squaring \`a\` too)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-comp-sq-d3"): Spot-the-flaw leading-coefficient balance error — when rewriting \`a * x^2 - 2 * a * h * x + d = a * (x - h)^2 + k\` (pick \`a\` in \`[2, 5]\`, \`h\` in \`[2, 5]\`, \`d\` in \`[1, 20]\`), a student subtracted only \`h^2\` outside instead of \`a * h^2\`. Find the true exact integer \`k = d - a * h^2\` and include \`d - h^2\` and \`d + a * h^2\` as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "polynomial-division-roots",
    tier: 7,
    slug: "polynomial-division-roots-transfer",
    fileName: "polynomialDivisionRootsTransfer.ts",
    exportName: "createPolynomialDivisionRootsTransferGenerator",
    title: "Tier VII · Remainder & Factor Theorems Reverse-Transfer",
    spec: `All 3 levels test Remainder Theorem & Factor Theorem without brute long division (exact integers):
- Level 1 (difficulty 1, patternId "transfer-poly-div-d1"): Instant remainder via Remainder Theorem — find the remainder when \`P(x) = a * x^3 + b * x^2 + c * x + d\` is divided by \`(x - r)\` (pick \`r\` in \`[1, 3]\`, small integers \`a, b, c, d\` so \`P(r)\` is clean and differs from \`P(-r)\`!). Catch plugging in \`-r\` instead of \`r\` (\`P(-r)\`) or returning constant term \`d\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-poly-div-d2"): Reverse parameter \`k\` via Factor Theorem — find the exact integer \`k\` so that \`(x - r)\` is an exact factor of \`P(x) = x^2 + k * x + c\` (pick \`r\` in \`[2, 6]\`, \`k\` in \`[-9, 9]\` nonzero, set \`c = -(r^2 + k * r)\` so \`P(r) = 0\`!). Catch solving \`P(-r) = 0\` (wrong sign on \`r\`) or forgetting to negate! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-poly-div-d3"): Spot-the-flaw divisor sign flip — a student divided \`P(x) = a * x^2 + b * x + c\` by \`(x + r)\` and evaluated \`P(r)\` instead of \`P(-r)\`; pick \`a\` in \`[1, 3]\`, \`b\` in \`[2, 7]\`, \`c\` in \`[1, 9]\`, \`r\` in \`[2, 4]\` (ensuring \`P(-r) !== P(r)\`). Ask for the true remainder \`P(-r)\` and catch \`P(r)\` as the signature MistakePattern! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "binomial-probability-theorem",
    tier: 7,
    slug: "binomial-theorem-transfer",
    fileName: "binomialTheoremTransfer.ts",
    exportName: "createBinomialTheoremTransferGenerator",
    title: "Tier VII · Binomial Theorem Expansion & Coefficient Invariants Transfer",
    spec: `All 3 levels test binomial expansion coefficients & coefficient-sum invariants (exact integers):
- Level 1 (difficulty 1, patternId "transfer-binomial-d1"): Coefficient of a specific term — find the exact integer coefficient of \`x^2\` in \`(a * x + b)^3\` (equals \`3 * a^2 * b\`, pick \`a\` in \`[2, 5]\`, \`b\` in \`[1, 5]\`) or \`x^2\` in \`(x + b)^4\` (equals \`6 * b^2\`)! Catch dropping the binomial factor \`3\` (giving \`a^2 * b\`) or forgetting to square \`a\` (giving \`3 * a * b\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-binomial-d2"): Sum of all coefficients via \`x = 1\` — find the sum of all coefficients in the expansion of \`(a * x + b)^n\` without expanding (equals \`(a + b)^n\`; pick \`a\` in \`[1, 3]\`, \`b\` in \`[1, 3]\`, \`n\` in \`[3, 4]\` so \`(a + b)^n\` is a clean integer!). Catch computing \`a^n + b^n\` (Freshman's Dream!) or \`n * (a + b)\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-binomial-d3"): Spot-the-flaw Freshman's Dream middle term — a student claimed \`(a * x + b)^2 = a^2 * x^2 + b^2\`; when evaluated at \`x = x0\` (pick \`a\` in \`[2, 4]\`, \`b\` in \`[2, 5]\`, \`x0\` in \`[2, 4]\`), how much LARGER is the true value \`(a * x0 + b)^2\` than the student's \`a^2 * x0^2 + b^2\`? Exact integer \`2 * a * b * x0\`! Catch dropping the factor of two (\`a * b * x0\`) or returning the full square \`(a * x0 + b)^2\`! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "conditional-probability-bayes",
    tier: 7,
    slug: "conditional-bayes-transfer",
    fileName: "conditionalBayesTransfer.ts",
    exportName: "createConditionalBayesTransferGenerator",
    title: "Tier VII · Conditional Probability & Bayes Inversion Reverse-Transfer",
    spec: `All 3 levels test conditioning denominator reduction and Bayes' reversal using exact integer percentages (0 to 100):
- Level 1 (difficulty 1, patternId "transfer-cond-bayes-d1"): Two-way table conditional percentage — in a cohort, \`a\` items have BOTH property A and B, while \`b\` items have property B without A (engineer \`a + b\` to divide \`100\` cleanly — e.g. \`a + b\` in \`[10, 20, 25, 50]\`, and total cohort \`N = 100\` with \`c\` having A without B); find \`P(A | B)\` as an exact integer PERCENT (\`(100 * a) / (a + b)\`)! Catch dividing by total cohort \`N = 100\` (joint probability \`a\`%) instead of the conditioned subset \`a + b\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-cond-bayes-d2"): Bayes inversion on a 200-item test cohort — out of 200 items, \`nPos\` are truly defective and \`200 - nPos\` are good; a sensor catches \`tp\` true positives and raises \`fp\` false positives (engineer \`tp + fp\` to divide \`100\` cleanly, e.g. \`tp + fp\` in \`[20, 25, 40, 50]\`, ensuring \`(100 * tp) % (tp + fp) === 0\`!); given the sensor flagged an item, what is the exact integer PERCENT chance it is truly defective (\`(100 * tp) / (tp + fp)\`)? Catch confusing sensitivity \`P(flag | defective)\` with posterior \`P(defective | flag)\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-cond-bayes-d3"): Spot-the-flaw prosecutor's fallacy (\`P(A|B)\` vs \`P(B|A)\`) — in a table of 100 students, \`ab\` study both Math and Music, \`aOnly\` study Math only, and \`bOnly\` study Music only (engineer BOTH \`ab + aOnly\` and \`ab + bOnly\` to divide \`100\` cleanly and be DISTINCT, e.g. \`ab + bOnly = 25\`, \`ab + aOnly = 50\`, \`ab = 10\` -> \`P(Math|Music) = 40%\` while \`P(Music|Math) = 20%\`; vary across >= 6 clean distinct tables!). A student computed \`P(Music | Math)\` when asked for \`P(Math | Music)\`; ask for true exact integer percent \`P(Math | Music)\` and include \`P(Music | Math)\` as the signature MistakePattern! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
];

// ============================================================================
// TRACK 11C — 3 Core Precalc Tier VIII + 3 Core Calculus 1 Tier IX Hubs
// ============================================================================

const WAVE11C_PRECALC_CALC1_SPECS = [
  {
    nodeId: "vectors-polar-intro",
    tier: 8,
    slug: "vectors-polar-transfer",
    fileName: "vectorsPolarTransfer.ts",
    exportName: "createVectorsPolarTransferGenerator",
    title: "Tier VIII · Vectors, Dot Product & Orthogonal Reverse-Transfer",
    spec: `All 3 levels test component arithmetic, dot-product orthogonality, and vector magnitudes (exact integers):
- Level 1 (difficulty 1, patternId "transfer-vectors-polar-d1"): Reverse component for orthogonality — find the exact integer \`k\` so vectors \`u = <a, b>\` and \`v = <c, k>\` are perpendicular (\`a * c + b * k = 0\`; pick \`b\` in \`[2, 5]\`, \`q\` in \`[2, 6]\`, \`a\` in \`[2, 5]\`, set \`c = b * q\` so \`k = -a * q\` is ALWAYS an exact negative integer!). Catch flipping the sign (\`a * q\`) or computing cross-product \`a * k - b * c = 0\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-vectors-polar-d2"): Pythagorean magnitude of resultant vector — given \`u = <x1, y1>\` and \`v = <x2, y2>\` engineered so \`u + v = <p, q>\` is a clean Pythagorean leg pair (from scaled triples \`(3,4,5), (5,12,13), (6,8,10), (8,15,17), (9,12,15), (12,16,20)\`), find the exact integer magnitude \`||u + v||\`. Catch adding coordinates \`|p| + |q|\` instead of taking \`sqrt(p^2 + q^2)\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-vectors-polar-d3"): Spot-the-flaw triangle-inequality magnitude sum — two perpendicular vectors \`u = <a, 0>\` and \`v = <0, b>\` (where \`(a, b, c)\` is a Pythagorean triple like \`(3,4,5), (6,8,10), (5,12,13), (9,12,15), (8,15,17), (12,16,20)\`) are added; a student claimed \`||u + v|| = ||u|| + ||v|| = a + b\`. Ask for the true exact integer \`||u + v|| = c\` and catch \`a + b\` and \`a^2 + b^2\` as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "conic-sections",
    tier: 8,
    slug: "conic-sections-transfer",
    fileName: "conicSectionsTransfer.ts",
    exportName: "createConicSectionsTransferGenerator",
    title: "Tier VIII · Conic Sections, Circles & Ellipse Foci Reverse-Transfer",
    spec: `All 3 levels test standard conic equations, completing squares for circles, and ellipse focal distance (exact integers):
- Level 1 (difficulty 1, patternId "transfer-conics-d1"): Circle radius from general form — rewrite \`x^2 - 2 * h * x + y^2 - 2 * k * y = C\` (pick \`h, k\` in \`[1, 5]\`, radius \`r\` in \`[3, 9]\`, set \`C = r^2 - h^2 - k^2\`) and find the exact integer radius \`r\`. Catch forgetting to add \`h^2 + k^2\` or returning \`r^2\` instead of \`r\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-conics-d2"): Ellipse focal distance \`c\` — for \`x^2 / a^2 + y^2 / b^2 = 1\` where \`(c, b, a)\` is a Pythagorean triple (curated pool: \`(3,4,5), (5,12,13), (6,8,10), (8,15,17), (9,12,15), (12,16,20), (7,24,25)\`, with \`a > b\`), find the focal distance \`c = sqrt(a^2 - b^2)\`. Catch subtracting \`a - b\` directly or forgetting the square root (\`a^2 - b^2\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-conics-d3"): Spot-the-flaw hyperbola vs ellipse focal formula — for an ellipse \`x^2 / a^2 + y^2 / b^2 = 1\` (using Pythagorean triples where \`c = sqrt(a^2 - b^2)\` is integer), a student used the hyperbola formula \`c^2 = a^2 + b^2\` instead of \`c^2 = a^2 - b^2\`. Ask for the exact integer distance \`2 * c\` between the two foci (the focal length!) and catch \`c\` (half-distance!) and \`2 * (a - b)\` as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "law-of-sines-cosines",
    tier: 8,
    slug: "law-sines-cosines-transfer",
    fileName: "lawSinesCosinesTransfer.ts",
    exportName: "createLawSinesCosinesTransferGenerator",
    title: "Tier VIII · Law of Sines & Law of Cosines Reverse-Transfer",
    spec: `All 3 levels test non-right triangle laws with exact special angles (\`30^\circ, 60^\circ, 120^\circ\`) giving exact integers:
- Level 1 (difficulty 1, patternId "transfer-law-sc-d1"): Law of Sines exact side recovery — in a triangle with \`A = 30^\circ\` (so \`sin A = 1/2\`) and \`B = 90^\circ\` (or two angles with known sine ratio: e.g. \`sin A = 1/2\`, side \`a = s\` in \`[4, 15]\`, and \`sin B = 3/4\` or \`B = 90^\circ\` giving \`b = 2 * s\`; even richer: give \`a\` opposite \`30^\circ\` and \`sin B = p / q\` with \`a\` divisible by \`q\` so \`b = 2 * a * p / q\` is ALWAYS an exact integer!). Catch forgetting the factor of two from \`1 / sin(30^\circ) = 2\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-law-sc-d2"): Law of Cosines with \`60^\circ\` (\`cos 60^\circ = 1/2\`) — find exact integer side \`c = sqrt(a^2 + b^2 - a * b)\` from curated integer \`60^\circ\` triples scaled by \`k\` in \`[1, 3]\`: \`(3, 8, 7), (5, 8, 7), (7, 15, 13), (8, 15, 13), (5, 21, 19), (16, 21, 19)\` (verify: \`3^2+8^2-24=49=7^2\`, \`5^2+8^2-40=49=7^2\`, \`7^2+15^2-105=169=13^2\`, \`8^2+15^2-120=169=13^2\`, \`5^2+21^2-105=361=19^2\` — ALL exact!). Catch returning \`c^2\` or adding \`+ a * b\` instead of subtracting! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-law-sc-d3"): Spot-the-flaw Pythagorean theorem on an obtuse \`120^\circ\` triangle — a triangle has sides \`a, b\` with included angle \`120^\circ\` (so \`cos 120^\circ = -1/2\`, giving \`c^2 = a^2 + b^2 + a * b\`; curated exact triples scaled by \`k\` in \`[1, 3]\`: \`(3, 5, 7), (7, 8, 13), (5, 16, 19), (3, 7, ... no: 9+49+21=79)\`, also \`(6, 10, 14), (9, 15, 21), (14, 16, 26), (11, 24, ... no: 121+576+264=961=31^2! YES (11, 24, 31)!)\`). A student forgot the sign of \`cos 120^\circ\` and computed \`c^2 = a^2 + b^2 - a * b\` or \`a^2 + b^2\`. Ask for the exact integer third side \`c\` and catch \`c^2\` and \`a + b\` as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "mean-value-theorem-curve-sketching",
    tier: 9,
    slug: "mvt-curve-sketching-transfer",
    fileName: "mvtCurveSketchingTransfer.ts",
    exportName: "createMvtCurveSketchingTransferGenerator",
    title: "Tier IX · Mean Value Theorem & Curve Sketching Reverse-Transfer",
    spec: `All 3 levels test MVT guarantee point \`c\`, inflection points, and Rolle vs MVT pitfalls (exact integers):
- Level 1 (difficulty 1, patternId "transfer-mvt-d1"): Exact MVT point on a quadratic — for \`f(x) = a * x^2 + b * x + d\` on \`[p, q]\` where \`p, q\` have the same parity (pick \`p\` in \`[1, 5]\`, \`halfSpan\` in \`[2, 5]\`, set \`q = p + 2 * halfSpan\`), the unique MVT point where \`f'(c) = (f(q) - f(p)) / (q - p)\` is ALWAYS the midpoint \`c = p + halfSpan\` (exact integer!). Catch returning the average slope \`a * (p + q) + b\` instead of \`c\`, or returning \`q - p\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-mvt-d2"): Inflection point recovery — for the cubic \`f(x) = a * x^3 - 3 * a * h * x^2 + k * x + d\` (pick \`a\` in \`[1, 3]\`, \`h\` in \`[2, 8]\`, \`k\` in \`[2, 9]\`, \`d\` in \`[1, 7]\`), find the exact integer x-coordinate where concavity changes (\`f''(x) = 6 * a * x - 6 * a * h = 0 => x = h\`)! Catch setting \`f'(x) = 0\` or forgetting the factor of two when taking the second derivative (\`3 * h\` or \`-h\`)! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-mvt-d3"): Spot-the-flaw setting \`f'(c) = 0\` instead of secant slope — for \`f(x) = x^2 - 2 * v * x + d\` on \`[p, q]\` (pick vertex \`v\` in \`[1, 4]\`, \`p = v + 1\`, \`q = v + 1 + 2 * step\` with \`step\` in \`[2, 5]\`, so true MVT point \`c = p + step > v\` while student's Rolle-Theorem mistake \`f'(c) = 0\` gives \`v\`!). Ask for the true MVT value \`c\` and include \`v\` (solved \`f'(c) = 0\`) as the signature MistakePattern! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "linear-approximation-differentials",
    tier: 9,
    slug: "linear-approx-transfer",
    fileName: "linearApproxTransfer.ts",
    exportName: "createLinearApproxTransferGenerator",
    title: "Tier IX · Linear Approximation & Differentials Reverse-Transfer",
    spec: `All 3 levels test tangent-line linearization \`L(x) = f(a) + f'(a)(x - a)\` and differentials (exact integers):
- Level 1 (difficulty 1, patternId "transfer-lin-approx-d1"): Exact tangent-line estimate — given \`f(a) = y0\` and \`f'(a) = m\` (pick \`a\` in \`[2, 8]\`, \`y0\` in \`[5, 25]\`, \`m\` in \`[2, 7]\`, \`dx\` in \`[2, 5]\`), compute the linear approximation \`L(a + dx) = y0 + m * dx\`. Catch multiplying \`m * (a + dx)\` instead of \`m * dx\`, or forgetting to add \`y0\` (returning only \`m * dx\`)! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-lin-approx-d2"): Reverse derivative from linear approximation — if the tangent-line approximation to \`f\` at \`x = a\` gives \`L(a + dx) = y1\` while \`f(a) = y0\` (engineer \`y1 = y0 + m * dx\` with \`m\` in \`[-6, 8]\` nonzero, \`dx\` in \`[2, 5]\`), find the exact integer slope \`f'(a) = m\`. Catch returning \`y1 - y0\` (forgot to divide by \`dx\`) or dividing \`y1\` by \`dx\`! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-lin-approx-d3"): Spot-the-flaw differential \`dy\` vs total linearized value \`L(x)\` — for \`f(x) = x^2 + c\` linearized at \`x = a\` (pick \`a\` in \`[3, 8]\`, \`c\` in \`[2, 10]\`, \`dx\` in \`[2, 4]\`), a student reported only the differential \`dy = f'(a) * dx = 2 * a * dx\` instead of \`L(a + dx) = f(a) + 2 * a * dx\`! Ask for the true linear approximation \`L(a + dx) = a^2 + c + 2 * a * dx\` and catch \`2 * a * dx\` (reported \`dy\` only!) and \`(a + dx)^2 + c\` (computed exact nonlinear \`f(a + dx)\` instead of tangent linearization!) as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
  {
    nodeId: "area-between-curves-volumes",
    tier: 9,
    slug: "area-between-curves-transfer",
    fileName: "areaBetweenCurvesTransfer.ts",
    exportName: "createAreaBetweenCurvesTransferGenerator",
    title: "Tier IX · Area Between Curves & Disk/Washer Volumes Reverse-Transfer",
    spec: `All 3 levels test top-minus-bottom area integrals and washer/disk volume cross-sections (exact integers):
- Level 1 (difficulty 1, patternId "transfer-area-vol-d1"): Exact area between two linear functions — find the area enclosed between \`y = m1 * x + b1\` (top) and \`y = m2 * x + b2\` (bottom) on \`[0, w]\` (pick even \`w\` in \`[2, 8]\`, \`m1 > m2\` in \`[1, 6]\`, \`b1 >= b2\` in \`[1, 8]\`, so exact integer area is \`(m1 - m2) * w^2 / 2 + (b1 - b2) * w\`)! Catch integrating \`bottom - top\` (negative sign!) or forgetting the constant vertical gap \`(b1 - b2) * w\`! Format: \`evaluated-integer\`.
- Level 2 (difficulty 2, patternId "transfer-area-vol-d2"): Area between parabola and line — compute the exact integer area enclosed between \`y = 3 * k * x\` and \`y = 3 * x^2\` on \`[0, k]\` (pick even \`k\` in \`[2, 6]\` -> \`int_0^k (3 * k * x - 3 * x^2) dx = (3/2) * k^3 - k^3 = k^3 / 2\`, ALWAYS an exact integer: \`4, 32, 108\`; or even wider variety: \`int_0^b (6 * a * x - 3 * x^2) dx\` with \`b <= 2 * a\`, equals \`3 * a * b^2 - b^3\` ALWAYS an exact positive integer for ANY \`a\` in \`[2, 6]\`, \`b\` in \`[2, 2 * a]\`!). Catch integrating \`x^2 - 2ax\` (wrong sign) or forgetting to subtract the lower curve! Format: \`evaluated-integer\`.
- Level 3 (difficulty 3, patternId "transfer-area-vol-d3"): Spot-the-flaw washer volume \`(R - r)^2\` vs \`R^2 - r^2\` — a flat region between horizontal lines \`y = R\` and \`y = r\` (\`R > r >= 1\`, pick \`r\` in \`[2, 5]\`, \`R\` in \`[r + 2, r + 5]\`) on \`[0, h]\` (\`h\` in \`[2, 6]\`) is revolved around the x-axis; find the exact integer coefficient \`K\` in \`V = K * pi\` (\`K = h * (R^2 - r^2)\`). A student computed \`h * (R - r)^2\` instead of \`h * (R^2 - r^2)\`! Include \`h * (R - r)^2\` and \`h * R^2\` as MistakePatterns! Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in every prompt!`,
  },
];

// ============================================================================
// V5+ HARDENED SYSTEM PROMPT & LIVE VERIFICATION HARNESS
// ============================================================================

function buildWave11SystemPrompt(trackLabel, targetSubdir) {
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
    - Every \`prompt\` MUST contain at least one inline \`$...$\` math span via \`tex(...)\`, and EVERY \`prompt\`, \`hint\`, \`steps[*]\`, and \`mistakePatterns[*].diagnosis\` passes REAL \`katex.renderToString(...)\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO leading/trailing spaces inside \`$...$\`, ZERO raw \`"+ -"\`, and ZERO test-prep framing (no GED/SAT/ACT/AP).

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
7. NEVER write \`$$\` ANYWHERE in your source (not even \`$\${x}\` in a template literal!), NEVER write backslash-paren or backslash-bracket, NEVER emit raw \`"+ -"\` (format signed constants cleanly!), NEVER call \`Math.random()\`, NEVER put \`$\` in \`answer\`/\`choices\`/\`mistakePatterns[*].answer\`, and NEVER put ANY digit \`0-9\` in \`mistakePatterns[*].diagnosis\`.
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
        const p = gen(makeRng(seed * 131 + ${spec.tier} * 47 + (level ?? 9)), level);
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
  const targetSubdir = "src/features/deltamu/wave11Transfer";
  const sys = buildWave11SystemPrompt(trackLabel, targetSubdir);
  return specs.map((spec) => ({
    job_id: `${jobPrefix}:${spec.nodeId}`,
    type: jobType,
    node_id: spec.nodeId,
    tier: spec.tier,
    file_name: spec.fileName,
    export_name: spec.exportName,
    target_subdir: targetSubdir,
    harness_ts: buildGeneratorHarness(spec, `Wave 11 ${trackLabel}: ${spec.nodeId}`),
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
3. Use \`tex(math)\` (\`return "$" + math.trim() + "$"\`) for ALL inline math so source has ZERO \`$$\`, ZERO spaces inside \`$...$\`, ZERO raw \`"+ -"\`, and EVERY prompt contains inline math.
4. Ensure \`difficulty === 1\`, \`2\`, \`3\` each have a distinct \`patternId\`, include \`acceptableAnswers: [ans]\`, produce >= 3 distinct answers across seeds, and pass distinct non-colliding distractors to \`tools.makeChoices\`.
5. Every \`mistakePatterns[*]\` uses exact keys \`{ id, answer, diagnosis }\` with **ZERO digits (0-9)** in \`diagnosis\`.
6. Strictly Foundations -> Calculus 1. Keep clean, readable, and under ~260 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`,
      },
    ],
  }));
}

function main() {
  const jobs11A = buildTransferJobs(
    WAVE11A_FOUNDATIONS_SPECS,
    "wave11-foundations-transfer-generator",
    "wave11a:transfer",
    "Tiers II-VI Foundations -> Geometry Reverse-Transfer Mastery",
  );
  const jobs11B = buildTransferJobs(
    WAVE11B_ALG2_SPECS,
    "wave11-alg2-transfer-generator",
    "wave11b:transfer",
    "Tier VII Algebra II Reverse-Transfer Mastery",
  );
  const jobs11C = buildTransferJobs(
    WAVE11C_PRECALC_CALC1_SPECS,
    "wave11-precalc-calc1-transfer-generator",
    "wave11c:transfer",
    "Core Precalculus & Calculus 1 Reverse-Transfer Mastery",
  );
  const allJobs = [...jobs11A, ...jobs11B, ...jobs11C];

  const uniqueIds = new Set(allJobs.map((j) => j.job_id));
  const uniqueNodes = new Set(allJobs.map((j) => j.node_id));
  const uniqueFiles = new Set(allJobs.map((j) => j.file_name));
  if (
    jobs11A.length !== 10 ||
    jobs11B.length !== 4 ||
    jobs11C.length !== 6 ||
    uniqueIds.size !== 20 ||
    uniqueNodes.size !== 20 ||
    uniqueFiles.size !== 20
  ) {
    throw new Error(
      `Expected 10 + 4 + 6 = 20 unique jobs/nodes/files, got ${jobs11A.length} + ${jobs11B.length} + ${jobs11C.length}`,
    );
  }

  mkdirSync(outDir, { recursive: true });
  const jsonl = allJobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");
  console.log(`Exported ${allJobs.length} Wave 11 jobs to: ${outFile}`);
  console.log(`  - Track 11A (10 Remaining Tiers II-VI -> 100% Tiers I-VI): ${jobs11A.length} jobs`);
  console.log(`  - Track 11B (4 Remaining Tier VII -> 100% Tiers I-VII):    ${jobs11B.length} jobs`);
  console.log(`  - Track 11C (3 Core Precalc + 3 Core Calc 1 Hubs):         ${jobs11C.length} jobs`);
  console.log(`  - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

main();
