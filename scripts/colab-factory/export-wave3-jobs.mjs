#!/usr/bin/env node
/**
 * Wave 3 Exporter — Malex Curriculum Expansion (63 -> 90 Math Academy Nodes)
 *
 * Exports 29 neuro-symbolic reasoning jobs for Meta Muse Glimmer 1.5 (30B, xhigh)
 * on Google Colab into:
 *   scripts/colab-factory/out/wave3_jobs.jsonl
 *
 * Jobs 1..27: Brand-new Math Academy nodes (#64..#90) spanning Algebra II, Precalc,
 *             Probability/Discrete Math, Calculus I/II, Differential Equations, and
 *             University Linear Algebra + Multivariable Foundations.
 *             Each job produces:
 *               - KnowledgeNode definition (idea, formula, calculusBridge, prereqs)
 *               - Weighted FIRe encompassing links (enum-constrained acyclic IDs!)
 *               - 3 progressive Knowledge Points (Warm-up / Core / Mastery)
 *               - 3 answerCheck.ts-compatible procedural generator specs
 *               - Digit-free non-spoiling Mentor Mode mistakePatterns
 *               - Executable Python SymPy verification suite run LIVE inside Colab!
 * Job 28:     Wave 1 completion fill for `definite-integrals` (reaches 90/90 coverage!).
 * Job 29:     Full 90-node Global DAG + FIRe Hub + Tier Sentinel Boss Cluster audit.
 */

import { createRequire } from "node:module";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const outFile = join(outDir, "wave3_jobs.jsonl");

export const FORMAT_CONSTRAINTS = [
  "none",
  "simplified-fraction",
  "decimal",
  "place-sum",
  "canceled-quotient",
  "factored-product",
  "expanded-polynomial",
  "standard-complex",
  "simplified-radical",
  "exact-trig",
  "exact-radian",
  "evaluated-exponent",
  "evaluated-integer",
  "evaluated-decimal",
];

/**
 * 27 brand-new Math Academy curriculum nodes expanding Malex from 63 -> 90 nodes.
 * Every tier (1..10) and domain matches src/features/deltamu/types.ts 100% cleanly.
 * Every seedPrerequisite is strictly lower-or-equal tier and acyclic.
 */
export const WAVE3_NODE_SEEDS = [
  // --- Algebra & Precalculus Bridges (6 nodes) ---
  {
    id: "absolute-value-equations",
    title: "Absolute Value Equations & Inequalities",
    shortTitle: "Abs. Value Eq & Ineq",
    tier: 5,
    domain: "linear-algebra",
    targetSeconds: 45,
    xpValue: 25,
    seedPrerequisites: ["signed-arithmetic", "multi-step-equations", "linear-inequalities"],
    pedagogicalScope:
      "KP1 Warm-up: $|x - a| = c$ (distance on number line; ask for larger root or sum of solutions as integer). " +
      "KP2 Core: $k|ax + b| + d = m$ (isolate absolute value first; check no-solution negative RHS case; ask for sum/product of roots or larger root). " +
      "KP3 Mastery: $|ax + b| < c$ or $|ax + b| >= c$ (compound inequality distance interpretation; ask for integer solution count or upper/lower endpoint, OR single-bound inequality `x > k`).",
  },
  {
    id: "completing-the-square",
    title: "Completing the Square & Vertex Form",
    shortTitle: "Completing the Square",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 55,
    xpValue: 30,
    seedPrerequisites: ["factoring-quadratics", "quadratic-formula"],
    pedagogicalScope:
      "KP1 Warm-up: Find constant $c$ making $x^2 + bx + c$ a perfect square (even $b$, integer answer). " +
      "KP2 Core: Rewrite $y = x^2 + bx + c$ into vertex form $y = (x - h)^2 + k$ and give the vertex $(h, k)$ (ordered pair answer). " +
      "KP3 Mastery: Leading coefficient $a \\neq 1$ ($y = ax^2 + bx + c$) rewritten as $a(x - h)^2 + k$; ask for minimum/maximum value $k$ or exact vertex $(h, k)$.",
  },
  {
    id: "polynomial-division-roots",
    title: "Polynomial Division, Remainder & Factor Theorems",
    shortTitle: "Poly Division & Roots",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 60,
    xpValue: 30,
    seedPrerequisites: ["polynomial-operations", "factoring-quadratics"],
    pedagogicalScope:
      "KP1 Warm-up: Remainder Theorem — find remainder when $P(x)$ is divided by $(x - r)$ via $P(r)$ (integer answer). " +
      "KP2 Core: Synthetic division of cubic $P(x)$ by $(x - r)$ with zero remainder — find quotient polynomial $Q(x)$ (`expanded-polynomial`). " +
      "KP3 Mastery: Factor Theorem & unknown parameter $k$ such that $(x - r)$ divides $P(x)$ (or find remaining integer root of a cubic given one root; integer/reduced fraction answer).",
  },
  {
    id: "law-of-sines-cosines",
    title: "Law of Sines, Law of Cosines & Triangle Area",
    shortTitle: "Law of Sines/Cosines",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 65,
    xpValue: 35,
    seedPrerequisites: ["right-triangle-trig", "unit-circle-radians", "angles-triangles"],
    pedagogicalScope:
      "KP1 Warm-up: Triangle area $A = \\frac{1}{2}ab\\sin C$ using special angles $30^\\circ, 45^\\circ, 60^\\circ, 120^\\circ, 150^\\circ$ (exact integer or `simplified-radical`). " +
      "KP2 Core: Law of Cosines $c^2 = a^2 + b^2 - 2ab\\cos C$ with $C \\in \\{60^\\circ, 120^\\circ\\}$ producing exact integer/simplified radical $c$ OR exact rational $\\cos C$ from 3 sides (`simplified-fraction`). " +
      "KP3 Mastery: Law of Sines $\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$ with special angles ($30^\\circ, 45^\\circ, 60^\\circ, 120^\\circ, 135^\\circ$) returning exact `simplified-radical` or exact integer side length.",
  },
  {
    id: "conic-sections",
    title: "Conic Sections: Parabolas, Ellipses & Hyperbolas",
    shortTitle: "Conic Sections",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 65,
    xpValue: 35,
    seedPrerequisites: ["completing-the-square", "distance-midpoint", "circles"],
    pedagogicalScope:
      "KP1 Warm-up: Parabola $(x - h)^2 = 4p(y - k)$ — find focus coordinates $(h, k + p)$ or directrix constant (ordered pair / integer). " +
      "KP2 Core: Ellipse $\\frac{(x-h)^2}{a^2} + \\frac{(y-k)^2}{b^2} = 1$ using Pythagorean triples $(3,4,5), (5,12,13), (8,15,17)$ — find focal distance $c$ or eccentricity $c/a$ (`evaluated-integer` or `simplified-fraction`). " +
      "KP3 Mastery: Hyperbola $\\frac{(x-h)^2}{a^2} - \\frac{(y-k)^2}{b^2} = 1$ or general form requiring completing the square — find center $(h, k)$, positive asymptote slope $b/a$, or focal distance $c$.",
  },
  {
    id: "parametric-polar-curves",
    title: "Parametric Equations & Polar Coordinates",
    shortTitle: "Parametric & Polar",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 60,
    xpValue: 35,
    seedPrerequisites: ["vectors-polar-intro", "trig-identities-equations", "unit-circle-radians"],
    pedagogicalScope:
      "KP1 Warm-up: Convert polar $(r, \\theta)$ at special angles to Cartesian $(x, y)$ or evaluate $(x(t), y(t))$ at integer $t$ (ordered pair answer). " +
      "KP2 Core: Eliminate parameter $t$ from linear/quadratic parametric equations to find $y$ as a function of $x$ (`expanded-polynomial` or equation `y = ...`). " +
      "KP3 Mastery: Polar-Cartesian conversion of $r = 2a\\cos\\theta$ or $r = 2b\\sin\\theta$ (find circle center/radius) OR parametric slope $\\frac{dy}{dx}$ at a point for polynomial curves (`simplified-fraction` or integer).",
  },

  // --- Probability, Combinatorics & Discrete Math (6 nodes) ---
  {
    id: "counting-permutations-combinations",
    title: "Counting Principle, Permutations & Combinations",
    shortTitle: "Permutations & Combos",
    tier: 6,
    domain: "geometry-data",
    targetSeconds: 50,
    xpValue: 25,
    seedPrerequisites: ["stats-probability", "multi-digit-ops", "fraction-mul-div"],
    pedagogicalScope:
      "KP1 Warm-up: Fundamental Counting Principle & $P(n, k)$ ordered arrangements with small integers (`evaluated-integer`). " +
      "KP2 Core: Combinations $\\binom{n}{k}$ choosing committees/subsets where order does not matter (`evaluated-integer`). " +
      "KP3 Mastery: Constrained counting — complementary counting ('at least one') or choosing from two disjoint groups $\\binom{m}{a}\\binom{n}{b}$ (`evaluated-integer`).",
  },
  {
    id: "conditional-probability-bayes",
    title: "Conditional Probability, Independence & Bayes' Theorem",
    shortTitle: "Conditional & Bayes",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 60,
    xpValue: 30,
    seedPrerequisites: ["stats-probability", "counting-permutations-combinations", "fraction-mul-div"],
    pedagogicalScope:
      "KP1 Warm-up: Compute $P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}$ from exact contingency counts or fractions (`simplified-fraction`). " +
      "KP2 Core: Two-stage dependent draws without replacement (law of total probability / multiplication rule; `simplified-fraction`). " +
      "KP3 Mastery: Bayes' Theorem reverse-conditioning $P(H \\mid E) = \\frac{P(E \\mid H)P(H)}{P(E \\mid H)P(H) + P(E \\mid H^c)P(H^c)}$ with clean exact rational probabilities (`simplified-fraction`).",
  },
  {
    id: "binomial-probability-theorem",
    title: "Binomial Theorem & Binomial Distributions",
    shortTitle: "Binomial Theorem/Dist",
    tier: 7,
    domain: "algebra-2",
    targetSeconds: 60,
    xpValue: 30,
    seedPrerequisites: ["counting-permutations-combinations", "polynomial-operations", "conditional-probability-bayes"],
    pedagogicalScope:
      "KP1 Warm-up: Find coefficient of $x^k$ in $(x + a)^n$ using $\\binom{n}{k} a^{n-k}$ (`evaluated-integer`). " +
      "KP2 Core: Compute exact binomial probability $P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}$ for rational $p \\in \\{1/2, 1/3, 1/4, 2/3\\}$ (`simplified-fraction`). " +
      "KP3 Mastery: General binomial expansion coefficient of $x^k$ in $(ax + b)^n$ OR cumulative 'at least $n-1$ successes' binomial probability (`evaluated-integer` or `simplified-fraction`).",
  },
  {
    id: "expected-value-variance",
    title: "Random Variables, Expected Value & Variance",
    shortTitle: "Expected Value & Var",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 65,
    xpValue: 35,
    seedPrerequisites: ["conditional-probability-bayes", "binomial-probability-theorem", "sequences-series"],
    pedagogicalScope:
      "KP1 Warm-up: Compute $E[X] = \\sum x_i p_i$ for a 3-outcome discrete distribution (`simplified-fraction` or `evaluated-integer`). " +
      "KP2 Core: Linearity of expectation $E[aX + bY + c]$ and Binomial mean/variance $\\mu = np, \\sigma^2 = np(1-p)$ (`simplified-fraction` or integer). " +
      "KP3 Mastery: Compute exact variance $\\mathrm{Var}(X) = E[X^2] - (E[X])^2$ and $\\mathrm{Var}(aX + b) = a^2\\mathrm{Var}(X)$ (`simplified-fraction`).",
  },
  {
    id: "logic-sets-proofs",
    title: "Sets, Inclusion-Exclusion & Mathematical Induction",
    shortTitle: "Sets & Induction",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 60,
    xpValue: 35,
    seedPrerequisites: ["sequences-series", "counting-permutations-combinations", "algebra-expressions"],
    pedagogicalScope:
      "KP1 Warm-up: 2-set Inclusion-Exclusion $|A \\cup B| = |A| + |B| - |A \\cap B|$ and power-set cardinality $|\\mathcal{P}(S)| = 2^n$ (`evaluated-integer`). " +
      "KP2 Core: 3-set Inclusion-Exclusion counting multiples of $a, b, c$ up to $N$ or survey sets (`evaluated-integer`). " +
      "KP3 Mastery: Closed-form induction sums ($\\sum_{k=1}^n k$, $\\sum_{k=1}^n k^2$, $\\sum_{k=1}^n (ak+b)$) & telescoping sums — evaluate for concrete $n$ or verify induction step difference $S(n+1) - S(n)$ (`evaluated-integer` or `expanded-polynomial`).",
  },
  {
    id: "modular-arithmetic-number-theory",
    title: "Divisibility, Euclidean Algorithm & Modular Arithmetic",
    shortTitle: "Modular Arithmetic",
    tier: 8,
    domain: "trig-precalc",
    targetSeconds: 60,
    xpValue: 35,
    seedPrerequisites: ["factors-multiples", "signed-arithmetic", "logic-sets-proofs"],
    pedagogicalScope:
      "KP1 Warm-up: Compute canonical least nonnegative residue $a \\bmod m$ including negative $a$ and sums/products mod $m$ (`evaluated-integer`). " +
      "KP2 Core: Modular exponentiation $a^k \\bmod m$ using cycles / Fermat's Little Theorem (`evaluated-integer`). " +
      "KP3 Mastery: Modular inverse $a^{-1} \\bmod m$ via Extended Euclidean Algorithm & solving linear congruences $ax \\equiv b \\pmod m$ for $0 \\le x < m$ (`evaluated-integer`).",
  },

  // --- Calculus I Depth, Calculus II & ODEs (10 nodes) ---
  {
    id: "mean-value-theorem-curve-sketching",
    title: "Mean Value Theorem, Concavity & Inflection Points",
    shortTitle: "MVT & Concavity",
    tier: 9,
    domain: "calculus",
    targetSeconds: 65,
    xpValue: 35,
    seedPrerequisites: ["limits-continuity", "derivative-applications"],
    pedagogicalScope:
      "KP1 Warm-up: Find exact $c \\in (a, b)$ guaranteed by Mean Value Theorem $f'(c) = \\frac{f(b)-f(a)}{b-a}$ for a quadratic (`simplified-fraction` or integer). " +
      "KP2 Core: Find the inflection point $x$-coordinate of a cubic $f(x) = ax^3 + bx^2 + cx + d$ via $f''(x) = 0$ (`simplified-fraction` or integer). " +
      "KP3 Mastery: Second Derivative Test classification & MVT on a cubic/rational function (`simplified-fraction` or `evaluated-integer`).",
  },
  {
    id: "linear-approximation-differentials",
    title: "Linear Approximation, Differentials & Newton's Method",
    shortTitle: "Linear Approx & Newton",
    tier: 9,
    domain: "calculus",
    targetSeconds: 65,
    xpValue: 35,
    seedPrerequisites: ["derivatives-power-chain", "slope-intercept", "derivative-applications"],
    pedagogicalScope:
      "KP1 Warm-up: Tangent-line linearization $L(x) = f(a) + f'(a)(x - a)$ for a polynomial or $\\sqrt{x}$ evaluated at $a + \\Delta x$ (`simplified-fraction` or `evaluated-decimal`). " +
      "KP2 Core: Differentials $dy = f'(x)\\,dx$ estimating volume/area error $\\Delta V \\approx V'(r)\\,dr$ (`simplified-fraction` or `evaluated-decimal`). " +
      "KP3 Mastery: Perform 1 step of Newton's Method $x_1 = x_0 - \\frac{f(x_0)}{f'(x_0)}$ for a clean polynomial (`simplified-fraction`).",
  },
  {
    id: "integration-by-parts",
    title: "Integration by Parts (LIATE & Tabular Method)",
    shortTitle: "Integration by Parts",
    tier: 9,
    domain: "calculus",
    targetSeconds: 75,
    xpValue: 40,
    seedPrerequisites: ["u-substitution-integrals", "product-quotient-rules", "exponentials-logarithms"],
    pedagogicalScope:
      "KP1 Warm-up: Definite integral $\\int_0^1 a x e^x\\,dx$ or $\\int_1^e a\\ln(x)\\,dx$ returning clean exact integer (recall $\\int_0^1 x e^x\\,dx = 1$, $\\int_1^e \\ln x\\,dx = 1$!). " +
      "KP2 Core: Definite integral $\\int_0^{\\pi/2} a x\\cos(x)\\,dx$ or $\\int_0^1 x e^{kx}\\,dx$ or IVP antiderivative $F(x)$ with $F(0)=0$ evaluated at $x=1$ (exact expression or integer/fraction). " +
      "KP3 Mastery: Two-step Tabular Method $\\int_0^1 x^2 e^x\\,dx = e - 2$ or $\\int_1^e x^k \\ln x\\,dx$ returning exact expression (`e - 2`, `(e^2 + 1)/4`, etc. — NO `+ C`!).",
  },
  {
    id: "partial-fractions-integration",
    title: "Integration by Partial Fractions",
    shortTitle: "Partial Fractions",
    tier: 9,
    domain: "calculus",
    targetSeconds: 75,
    xpValue: 40,
    seedPrerequisites: [
      "u-substitution-integrals",
      "rational-radical-expressions",
      "polynomial-division-roots",
      "linear-systems",
    ],
    pedagogicalScope:
      "KP1 Warm-up: Heaviside cover-up — find coefficient $A$ in $\\frac{px + q}{(x - r_1)(x - r_2)} = \\frac{A}{x - r_1} + \\frac{B}{x - r_2}$ (`evaluated-integer` or `simplified-fraction`). " +
      "KP2 Core: Evaluate definite integral $\\int_a^b \\frac{c}{(x - r_1)(x - r_2)}\\,dx$ where log terms combine into a single exact expression like `ln(2)` or `2*ln(3)` (never `+ C`). " +
      "KP3 Mastery: Repeated linear factor $\\frac{px+q}{(x-r)^2}$ definite integral OR improper rational function requiring polynomial division first (`simplified-fraction` or exact `a + b*ln(k)` expression).",
  },
  {
    id: "trig-integrals-substitution",
    title: "Trigonometric Integrals & Trigonometric Substitution",
    shortTitle: "Trig Integrals & Sub",
    tier: 9,
    domain: "calculus",
    targetSeconds: 80,
    xpValue: 40,
    seedPrerequisites: ["u-substitution-integrals", "trig-identities-equations", "right-triangle-trig"],
    pedagogicalScope:
      "KP1 Warm-up: Odd-power trig integral $\\int_0^{\\pi/2} \\sin^3(x)\\,dx$ or $\\int_0^{\\pi/2} \\sin^k(x)\\cos(x)\\,dx$ (`simplified-fraction`). " +
      "KP2 Core: Even-power half-angle integral $\\int_0^{\\pi} a\\sin^2(x)\\,dx$ or $\\int_0^{\\pi} a\\cos^2(x)\\,dx$ (`exact-radian` like `2pi` or `3pi/2`). " +
      "KP3 Mastery: Trig substitution definite integral $\\int_0^a \\sqrt{a^2 - x^2}\\,dx = \\frac{\\pi a^2}{4}$ or $\\int_0^a \\frac{1}{a^2 + x^2}\\,dx = \\frac{\\pi}{4a}$ (`exact-radian`).",
  },
  {
    id: "improper-integrals",
    title: "Improper Integrals & Convergence",
    shortTitle: "Improper Integrals",
    tier: 9,
    domain: "calculus",
    targetSeconds: 70,
    xpValue: 40,
    seedPrerequisites: ["definite-integrals", "u-substitution-integrals", "lhopital-indeterminate-limits"],
    pedagogicalScope:
      "KP1 Warm-up: Type I $p$-integral $\\int_1^\\infty \\frac{c}{x^p}\\,dx = \\frac{c}{p-1}$ for integer $p \\ge 2$ (`simplified-fraction` or integer). " +
      "KP2 Core: Exponential decay improper integral $\\int_0^\\infty c e^{-kx}\\,dx = \\frac{c}{k}$ and Type II vertical-asymptote integral $\\int_0^a \\frac{c}{\\sqrt{x}}\\,dx$ (`simplified-fraction` or integer). " +
      "KP3 Mastery: Combined u-sub / arctan improper integral $\\int_0^\\infty \\frac{a}{x^2 + b^2}\\,dx = \\frac{a\\pi}{2b}$ or $\\int_1^\\infty \\frac{1}{x(\\ln x)^p}\\,dx$ (`exact-radian` or `simplified-fraction`).",
  },
  {
    id: "area-between-curves-volumes",
    title: "Area Between Curves & Volumes of Revolution",
    shortTitle: "Areas & Volumes",
    tier: 9,
    domain: "calculus",
    targetSeconds: 75,
    xpValue: 40,
    seedPrerequisites: ["definite-integrals", "u-substitution-integrals", "circles", "surface-area-volume"],
    pedagogicalScope:
      "KP1 Warm-up: Area between linear and quadratic curves $y = mx$ and $y = ax^2$ on $[0, b]$ (`simplified-fraction` or integer). " +
      "KP2 Core: Disk Method volume $V = \\pi \\int_a^b [f(x)]^2\\,dx$ about the $x$-axis (`exact-radian` / exact $\\pi$ multiple like `8pi/3`). " +
      "KP3 Mastery: Washer Method $V = \\pi\\int_a^b (R^2 - r^2)\\,dx$ or Cylindrical Shells $V = 2\\pi\\int_a^b x f(x)\\,dx$ about the $y$-axis (exact $\\pi$ multiple like `16pi/15`).",
  },
  {
    id: "infinite-series-convergence",
    title: "Infinite Series & Convergence Tests",
    shortTitle: "Infinite Series",
    tier: 9,
    domain: "calculus",
    targetSeconds: 70,
    xpValue: 40,
    seedPrerequisites: ["sequences-series", "limits-continuity", "improper-integrals", "lhopital-indeterminate-limits"],
    pedagogicalScope:
      "KP1 Warm-up: Exact sum of convergent geometric series $\\sum_{n=0}^\\infty a r^n = \\frac{a}{1-r}$ with $|r| < 1$ (`simplified-fraction`). " +
      "KP2 Core: Exact sum of telescoping series $\\sum_{n=1}^\\infty \\left(\\frac{c}{n} - \\frac{c}{n+k}\\right)$ (`simplified-fraction` or integer). " +
      "KP3 Mastery: Ratio Test limit $L = \\lim_{n\\to\\infty} |a_{n+1}/a_n|$ or radius of convergence $R$ of $\\sum \\frac{c^n x^n}{n^k}$ (`simplified-fraction` or integer).",
  },
  {
    id: "taylor-maclaurin-series",
    title: "Taylor & Maclaurin Polynomials and Power Series",
    shortTitle: "Taylor Series",
    tier: 9,
    domain: "calculus",
    targetSeconds: 75,
    xpValue: 40,
    seedPrerequisites: [
      "infinite-series-convergence",
      "derivatives-power-chain",
      "linear-approximation-differentials",
    ],
    pedagogicalScope:
      "KP1 Warm-up: Find degree-2 Maclaurin polynomial $P_2(x)$ of $e^{kx}$, $\\cos(kx)$, or $\\frac{1}{1-kx}$ (`expanded-polynomial`). " +
      "KP2 Core: Find exact coefficient $c_n = \\frac{f^{(n)}(a)}{n!}$ of $(x - a)^n$ in the Taylor series of $e^{kx}$, $\\ln(1+x)$, or $\\sin(x)$ (`simplified-fraction`). " +
      "KP3 Mastery: Evaluate a limit using Maclaurin expansion (e.g. $\\lim_{x\\to 0}\\frac{e^{kx} - 1 - kx}{x^2}$) OR substitute into known series to find a specific power-series coefficient (`simplified-fraction`).",
  },
  {
    id: "separable-first-order-odes",
    title: "Separable & First-Order Linear Differential Equations",
    shortTitle: "First-Order ODEs",
    tier: 9,
    domain: "calculus",
    targetSeconds: 80,
    xpValue: 40,
    seedPrerequisites: [
      "u-substitution-integrals",
      "implicit-logarithmic-diff",
      "exponentials-logarithms",
      "integration-by-parts",
    ],
    pedagogicalScope:
      "KP1 Warm-up: Exponential growth/decay IVP $\\frac{dy}{dx} = ky, y(0) = y_0$ — find $y(x)$ (`y0*e^(k*x)`) or exact value $y(\\ln a)$ (`evaluated-integer`). " +
      "KP2 Core: Separable IVP $\\frac{dy}{dx} = \\frac{ax^m}{y}$ with $y(0) = y_0 > 0$ — find exact value $y(b)$ (`evaluated-integer` or `simplified-radical`). " +
      "KP3 Mastery: First-order linear ODE $\\frac{dy}{dx} + py = q$ with integrating factor $\\mu(x) = e^{px}$ and initial condition $y(0) = y_0$ — find equilibrium limit $\\lim_{x\\to\\infty} y(x)$ or exact $y(x)$ (`simplified-fraction` or algebraic expression).",
  },

  // --- University Linear Algebra & Multivariable Foundations (5 nodes) ---
  {
    id: "gaussian-elimination-rref",
    title: "Gaussian Elimination, RREF & Matrix Rank",
    shortTitle: "Gaussian Elim & RREF",
    tier: 10,
    domain: "matrices-linear-algebra",
    targetSeconds: 70,
    xpValue: 40,
    seedPrerequisites: ["matrix-operations", "linear-systems"],
    pedagogicalScope:
      "KP1 Warm-up: Perform 1 row operation ($R_2 \\leftarrow R_2 - kR_1$) on a $2\\times 3$ augmented matrix and report the resulting entry $(2,3)$ (`evaluated-integer`). " +
      "KP2 Core: Compute exact rank of a $3\\times 3$ matrix (with 0, 1, or 2 dependent rows) or nullity via Rank-Nullity Theorem (`evaluated-integer`). " +
      "KP3 Mastery: Solve a $3\\times 3$ triangular/row-reducible system or find parameter $k$ making a $3\\times 3$ matrix rank-deficient (`evaluated-integer` or ordered triple/pair).",
  },
  {
    id: "vector-spaces-span-basis",
    title: "Linear Independence, Span, Basis & Dimension",
    shortTitle: "Span, Basis & Dim",
    tier: 10,
    domain: "matrices-linear-algebra",
    targetSeconds: 70,
    xpValue: 40,
    seedPrerequisites: ["gaussian-elimination-rref", "determinants-inverses", "vectors-polar-intro"],
    pedagogicalScope:
      "KP1 Warm-up: Express target vector $\\mathbf{b}$ as linear combination $c_1\\mathbf{v}_1 + c_2\\mathbf{v}_2$ in $\\mathbb{R}^2$; return coordinate pair $(c_1, c_2)$ (ordered pair). " +
      "KP2 Core: Find parameter $k$ making two/three vectors linearly dependent (`evaluated-integer` or `simplified-fraction`). " +
      "KP3 Mastery: Dimension of column space / null space / subspace defined by linear constraints via $\\dim(\\mathrm{Col}\\,A) + \\dim(\\mathrm{Nul}\\,A) = n$ (`evaluated-integer`).",
  },
  {
    id: "orthogonality-projections",
    title: "Orthogonality, Gram-Schmidt & Least Squares",
    shortTitle: "Orthogonality & Proj",
    tier: 10,
    domain: "matrices-linear-algebra",
    targetSeconds: 75,
    xpValue: 40,
    seedPrerequisites: ["vector-spaces-span-basis", "vectors-polar-intro", "matrix-operations"],
    pedagogicalScope:
      "KP1 Warm-up: Find parameter $k$ so two vectors in $\\mathbb{R}^3$ are orthogonal ($\\mathbf{u}\\cdot\\mathbf{v}=0$) (`evaluated-integer` or `simplified-fraction`). " +
      "KP2 Core: Orthogonal projection $\\mathrm{proj}_{\\mathbf{u}}(\\mathbf{v}) = \\frac{\\mathbf{v}\\cdot\\mathbf{u}}{\\mathbf{u}\\cdot\\mathbf{u}}\\mathbf{u}$ in $\\mathbb{R}^2$ (integer ordered pair `(x, y)`). " +
      "KP3 Mastery: One Gram-Schmidt orthogonalization step $\\mathbf{w}_2 = \\mathbf{v}_2 - \\mathrm{proj}_{\\mathbf{v}_1}(\\mathbf{v}_2)$ OR 1D least-squares best-fit scalar $\\hat{x} = \\frac{\\mathbf{a}^T\\mathbf{b}}{\\mathbf{a}^T\\mathbf{a}}$ (ordered pair or `simplified-fraction`).",
  },
  {
    id: "diagonalization-matrix-powers",
    title: "Diagonalization & Powers of Matrices",
    shortTitle: "Diagonalization",
    tier: 10,
    domain: "matrices-linear-algebra",
    targetSeconds: 80,
    xpValue: 40,
    seedPrerequisites: ["eigenvalues-transformations", "vector-spaces-span-basis", "determinants-inverses"],
    pedagogicalScope:
      "KP1 Warm-up: Given $A = P D P^{-1}$ with diagonal $D = \\mathrm{diag}(\\lambda_1, \\lambda_2)$, compute trace or determinant of $A^k$ (`evaluated-integer`). " +
      "KP2 Core: Find the $(1,1)$ entry of $A^k = P D^k P^{-1}$ for a clean upper-triangular or $2\\times 2$ integer-eigenvalue matrix (`evaluated-integer`). " +
      "KP3 Mastery: Compute $A^k \\mathbf{v}$ by decomposing $\\mathbf{v} = c_1\\mathbf{u}_1 + c_2\\mathbf{u}_2$ into eigenvectors (`(x, y)` ordered pair).",
  },
  {
    id: "partial-derivatives-gradients",
    title: "Partial Derivatives, Gradients & Directional Derivatives",
    shortTitle: "Gradients & Partials",
    tier: 10,
    domain: "matrices-linear-algebra",
    targetSeconds: 70,
    xpValue: 40,
    seedPrerequisites: [
      "derivatives-power-chain",
      "product-quotient-rules",
      "vectors-polar-intro",
      "linear-approximation-differentials",
    ],
    pedagogicalScope:
      "KP1 Warm-up: Evaluate first partial derivative $f_x(a, b)$ or $f_y(a, b)$ for a multivariable polynomial (`evaluated-integer`). " +
      "KP2 Core: Compute gradient vector $\\nabla f(a, b) = (f_x(a, b), f_y(a, b))$ and mixed second partial $f_{xy}(a, b)$ (ordered pair `(u, v)` or integer). " +
      "KP3 Mastery: Directional derivative $D_{\\mathbf{u}} f(a, b) = \\nabla f(a, b) \\cdot \\mathbf{u}$ along a Pythagorean-triple unit vector $\\mathbf{u} = (3/5, 4/5)$ or $(5/13, 12/13)$ (`simplified-fraction` or integer).",
  },
];

async function loadExistingCurriculum() {
  const dir = mkdtempSync(join(tmpdir(), "malex-wave3-"));
  const entryFile = join(dir, "entry.ts");
  const outBundle = join(dir, "bundle.mjs");

  writeFileSync(
    entryFile,
    `export { KNOWLEDGE_GRAPH } from "${join(root, "src/features/deltamu/graph.ts")}";\n` +
      `export { generateProblemBatch } from "${join(root, "src/features/deltamu/generators.ts")}";\n`,
    "utf8",
  );

  try {
    await esbuild.build({
      absWorkingDir: root,
      entryPoints: [entryFile],
      bundle: true,
      format: "esm",
      platform: "node",
      outfile: outBundle,
      logLevel: "silent",
      alias: { "@": join(root, "src") },
    });
    return await import(pathToFileURL(outBundle).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function validateAndIndexAll90Nodes(existingGraph) {
  const existingIds = new Set(existingGraph.map((n) => n.id));
  const seenNew = new Set();
  for (const seed of WAVE3_NODE_SEEDS) {
    if (existingIds.has(seed.id)) {
      throw new Error(`Wave 3 seed collides with existing nodeId: ${seed.id}`);
    }
    if (seenNew.has(seed.id)) {
      throw new Error(`Duplicate Wave 3 seed id: ${seed.id}`);
    }
    seenNew.add(seed.id);
  }

  const allNodes = [
    ...existingGraph.map((n) => ({
      id: n.id,
      title: n.title,
      shortTitle: n.shortTitle,
      tier: n.tier,
      domain: n.domain,
      prerequisites: [...n.prerequisites],
      isWave3: false,
    })),
    ...WAVE3_NODE_SEEDS.map((s) => ({
      id: s.id,
      title: s.title,
      shortTitle: s.shortTitle,
      tier: s.tier,
      domain: s.domain,
      prerequisites: [...s.seedPrerequisites],
      isWave3: true,
    })),
  ];

  const byId = new Map(allNodes.map((n) => [n.id, n]));
  const inDegree = new Map(allNodes.map((n) => [n.id, 0]));
  const adj = new Map(allNodes.map((n) => [n.id, []]));

  for (const n of allNodes) {
    for (const p of n.prerequisites) {
      const parent = byId.get(p);
      if (!parent) throw new Error(`Node ${n.id} references unknown prereq ${p}`);
      if (parent.tier > n.tier) {
        throw new Error(`Upward prereq edge: ${n.id} (T${n.tier}) -> ${p} (T${parent.tier})`);
      }
      adj.get(p).push(n.id);
      inDegree.set(n.id, inDegree.get(n.id) + 1);
    }
  }

  // Kahn topological cycle check
  const q = [];
  for (const [id, deg] of inDegree) if (deg === 0) q.push(id);
  let visited = 0;
  while (q.length > 0) {
    const u = q.shift();
    visited += 1;
    for (const v of adj.get(u)) {
      const nextDeg = inDegree.get(v) - 1;
      inDegree.set(v, nextDeg);
      if (nextDeg === 0) q.push(v);
    }
  }
  if (visited !== allNodes.length) {
    const stuck = [...inDegree.entries()].filter(([, d]) => d > 0).map(([id]) => id);
    throw new Error(`Cycle detected in 90-node seed DAG: ${stuck.join(", ")}`);
  }

  // Precompute descendants for each node so per-node allowed enums forbid cycles!
  const descendantsOf = (startId) => {
    const desc = new Set();
    const stack = [...(adj.get(startId) ?? [])];
    while (stack.length > 0) {
      const cur = stack.pop();
      if (desc.has(cur)) continue;
      desc.add(cur);
      for (const nxt of adj.get(cur) ?? []) stack.push(nxt);
    }
    return desc;
  };

  return { allNodes, byId, descendantsOf };
}

function buildCompactCatalog90(allNodes) {
  return allNodes
    .map(
      (n) =>
        `- ${n.id} | T${n.tier} | ${n.domain} | "${n.title}"${n.isWave3 ? " [NEW-W3]" : ""} | prereqs:[${n.prerequisites.join(",")}]`,
    )
    .join("\n");
}

function buildWave3NodeSchema(seed, allowedTargetIds) {
  return {
    type: "object",
    additionalProperties: false,
    required: [
      "nodeId",
      "title",
      "shortTitle",
      "tier",
      "domain",
      "targetSeconds",
      "xpValue",
      "idea",
      "formula",
      "calculusBridge",
      "prerequisites",
      "encompassing",
      "knowledgePoints",
      "generatorSpecs",
      "sympyVerificationCode",
    ],
    properties: {
      nodeId: { type: "string", enum: [seed.id] },
      title: { type: "string" },
      shortTitle: { type: "string" },
      tier: { type: "integer", enum: [seed.tier] },
      domain: { type: "string", enum: [seed.domain] },
      targetSeconds: { type: "integer", minimum: 30, maximum: 120 },
      xpValue: { type: "integer", enum: [25, 30, 35, 40] },
      idea: { type: "string" },
      formula: { type: "string" },
      calculusBridge: { type: "string" },
      prerequisites: {
        type: "array",
        minItems: 2,
        maxItems: 5,
        items: { type: "string", enum: allowedTargetIds },
      },
      encompassing: {
        type: "array",
        minItems: 4,
        maxItems: 8,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["targetNodeId", "weight", "reason"],
          properties: {
            targetNodeId: { type: "string", enum: allowedTargetIds },
            weight: { type: "number", minimum: 0.08, maximum: 1.0 },
            reason: { type: "string" },
          },
        },
      },
      knowledgePoints: {
        type: "array",
        minItems: 3,
        maxItems: 3,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["kp", "label", "title", "intuition", "workedExample", "commonTrap", "quickCheck"],
          properties: {
            kp: { type: "integer", enum: [1, 2, 3] },
            label: { type: "string", enum: ["Warm-up", "Core", "Mastery"] },
            title: { type: "string" },
            intuition: { type: "string" },
            workedExample: {
              type: "object",
              additionalProperties: false,
              required: ["title", "prompt", "steps", "answer", "revealPrompt"],
              properties: {
                title: { type: "string" },
                prompt: { type: "string" },
                steps: { type: "array", minItems: 2, maxItems: 5, items: { type: "string" } },
                answer: { type: "string" },
                revealPrompt: { type: "string" },
              },
            },
            commonTrap: {
              type: "object",
              additionalProperties: false,
              required: ["title", "wrongMove", "whyItFails", "fix"],
              properties: {
                title: { type: "string" },
                wrongMove: { type: "string" },
                whyItFails: { type: "string" },
                fix: { type: "string" },
              },
            },
            quickCheck: {
              type: "object",
              additionalProperties: false,
              required: ["prompt", "answer", "hint"],
              properties: {
                prompt: { type: "string" },
                answer: { type: "string" },
                hint: { type: "string" },
              },
            },
          },
        },
      },
      generatorSpecs: {
        type: "array",
        minItems: 3,
        maxItems: 3,
        items: {
          type: "object",
          additionalProperties: false,
          required: [
            "difficulty",
            "patternId",
            "formatConstraint",
            "parameterSpec",
            "promptTemplate",
            "canonicalAnswerFormula",
            "acceptableAnswerNotes",
            "distractorFormulas",
            "hintTemplate",
            "stepsTemplate",
            "mistakePatterns",
          ],
          properties: {
            difficulty: { type: "string", enum: ["warmup", "core", "mastery"] },
            patternId: { type: "string" },
            formatConstraint: { type: "string", enum: FORMAT_CONSTRAINTS },
            parameterSpec: { type: "string" },
            promptTemplate: { type: "string" },
            canonicalAnswerFormula: { type: "string" },
            acceptableAnswerNotes: { type: "string" },
            distractorFormulas: {
              type: "array",
              minItems: 3,
              maxItems: 3,
              items: { type: "string" },
            },
            hintTemplate: { type: "string" },
            stepsTemplate: {
              type: "array",
              minItems: 2,
              maxItems: 5,
              items: { type: "string" },
            },
            mistakePatterns: {
              type: "array",
              minItems: 2,
              maxItems: 3,
              items: {
                type: "object",
                additionalProperties: false,
                required: ["id", "wrongAnswerFormula", "diagnosis"],
                properties: {
                  id: { type: "string" },
                  wrongAnswerFormula: { type: "string" },
                  diagnosis: { type: "string" },
                },
              },
            },
          },
        },
      },
      sympyVerificationCode: { type: "string" },
    },
  };
}

function buildWave1FillSchema(nodeId, allowedTargetIds) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["nodeId", "encompassing", "prerequisiteAudit", "knowledgePoints", "generatorAlignmentAudit"],
    properties: {
      nodeId: { type: "string", enum: [nodeId] },
      encompassing: {
        type: "array",
        minItems: 4,
        maxItems: 8,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["targetNodeId", "weight", "reason"],
          properties: {
            targetNodeId: { type: "string", enum: allowedTargetIds },
            weight: { type: "number", minimum: 0.08, maximum: 1.0 },
            reason: { type: "string" },
          },
        },
      },
      prerequisiteAudit: {
        type: "object",
        additionalProperties: false,
        required: ["keepPrerequisites", "addPrerequisites", "removePrerequisites", "notes"],
        properties: {
          keepPrerequisites: { type: "array", items: { type: "string", enum: allowedTargetIds } },
          addPrerequisites: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["nodeId", "reason"],
              properties: {
                nodeId: { type: "string", enum: allowedTargetIds },
                reason: { type: "string" },
              },
            },
          },
          removePrerequisites: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["nodeId", "reason"],
              properties: {
                nodeId: { type: "string", enum: allowedTargetIds },
                reason: { type: "string" },
              },
            },
          },
          notes: { type: "string" },
        },
      },
      knowledgePoints: {
        type: "array",
        minItems: 3,
        maxItems: 3,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["kp", "label", "title", "intuition", "workedExample", "commonTrap", "quickCheck"],
          properties: {
            kp: { type: "integer", enum: [1, 2, 3] },
            label: { type: "string", enum: ["Warm-up", "Core", "Mastery"] },
            title: { type: "string" },
            intuition: { type: "string" },
            workedExample: {
              type: "object",
              additionalProperties: false,
              required: ["title", "prompt", "steps", "answer", "revealPrompt"],
              properties: {
                title: { type: "string" },
                prompt: { type: "string" },
                steps: { type: "array", minItems: 2, maxItems: 5, items: { type: "string" } },
                answer: { type: "string" },
                revealPrompt: { type: "string" },
              },
            },
            commonTrap: {
              type: "object",
              additionalProperties: false,
              required: ["title", "wrongMove", "whyItFails", "fix"],
              properties: {
                title: { type: "string" },
                wrongMove: { type: "string" },
                whyItFails: { type: "string" },
                fix: { type: "string" },
              },
            },
            quickCheck: {
              type: "object",
              additionalProperties: false,
              required: ["prompt", "answer", "hint"],
              properties: {
                prompt: { type: "string" },
                answer: { type: "string" },
                hint: { type: "string" },
              },
            },
          },
        },
      },
      generatorAlignmentAudit: {
        type: "array",
        maxItems: 5,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["severity", "difficulty", "issue", "recommendation"],
          properties: {
            severity: { type: "string", enum: ["high", "medium", "low"] },
            difficulty: { type: "string", enum: ["warmup", "core", "mastery", "overall"] },
            issue: { type: "string" },
            recommendation: { type: "string" },
          },
        },
      },
    },
  };
}

function buildGlobalAudit90Schema(allIds) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["missingCrossTierEdges", "fireHubNodes", "tierSentinelBossClusters", "executiveSummary"],
    properties: {
      missingCrossTierEdges: {
        type: "array",
        maxItems: 12,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["fromPrereq", "toNode", "severity", "reason"],
          properties: {
            fromPrereq: { type: "string", enum: allIds },
            toNode: { type: "string", enum: allIds },
            severity: { type: "string", enum: ["critical", "high", "medium"] },
            reason: { type: "string" },
          },
        },
      },
      fireHubNodes: {
        type: "array",
        minItems: 10,
        maxItems: 15,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["nodeId", "estimatedEncompassedCount", "whyHighLeverage"],
          properties: {
            nodeId: { type: "string", enum: allIds },
            estimatedEncompassedCount: { type: "integer", minimum: 1, maximum: 89 },
            whyHighLeverage: { type: "string" },
          },
        },
      },
      tierSentinelBossClusters: {
        type: "array",
        minItems: 10,
        maxItems: 10,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["tier", "sentinelName", "bossNodeIds", "synthesisChallengeFocus"],
          properties: {
            tier: { type: "integer", minimum: 1, maximum: 10 },
            sentinelName: { type: "string" },
            bossNodeIds: {
              type: "array",
              minItems: 2,
              maxItems: 5,
              items: { type: "string", enum: allIds },
            },
            synthesisChallengeFocus: { type: "string" },
          },
        },
      },
      executiveSummary: { type: "string" },
    },
  };
}

function buildSharedWave3SystemPrompt(catalog90) {
  return `You are a Principal Mathematics Curriculum Architect & Formal Verification Engineer expanding **Malex** (a Math Academy-rigor adaptive mastery engine) from 63 to 90 knowledge nodes.
Your output will be validated AUTOMATICALLY by:
  (1) a strict JSON Schema validator (ZERO drifted/extra key names allowed),
  (2) a KaTeX parser (ZERO broken math or unbalanced $ delimiters allowed),
  (3) Malex's non-spoiling Mentor Mode test suite (ZERO digits inside mistakePatterns.diagnosis), and
  (4) LIVE Python 3 SymPy execution of your \`sympyVerificationCode\` script!

HARD ENGINEERING & PEDAGOGICAL INVARIANTS (VIOLATING ANY FAILS THE JOB):
1. **EXACT JSON KEYS ONLY — NO KEY DRIFT, NO PROSE OUTSIDE JSON:**
   Return ONE raw JSON object matching the exact skeleton below. Never rename \`intuition\` to \`keyIdea\`, never rename \`workedExample\` to \`workedExamples\`, never add extra top-level keys.
2. **NO TEST-PREP FRAMING:**
   Never mention GED, SAT, ACT, AP, or exam-prep copy. Write calm, razor-sharp, Math Academy–grade mathematics.
3. **KATEX MATH HYGIENE:**
   - Use ONLY balanced single inline \`$...$\` in prose, steps, formulas, hints, and diagnoses.
   - NEVER use \`$$\`, \`\\(...\\)\`, or \`\\[...\\]\`.
   - NEVER put \`$\` signs inside any \`answer\` field or \`canonicalAnswerFormula\`.
   - NEVER use currency \`$\` in prose (write "dollars" instead).
   - Properly double-escape LaTeX backslashes inside JSON strings (e.g. \`"\\\\frac{1}{2}"\`, \`"\\\\sqrt{3}"\`, \`"\\\\pi"\`).
4. **MALEX \`answerCheck.ts\` GRADING COMPATIBILITY:**
   Every \`workedExample.answer\`, \`quickCheck.answer\`, and \`generatorSpecs[*].canonicalAnswerFormula\` MUST be directly gradable by Malex's expression parser:
   - Supported: exact integer (\`12\`), reduced fraction (\`-3/4\`), decimal (\`2.5\`), simplified radical (\`3*sqrt(2)\`), exact trig/radian (\`sqrt(3)/2\`, \`2*pi/3\`), polynomial/algebraic expression (\`x^2 - 3*x + 2\`, \`e - 2\`, \`2*ln(3)\`), ordered pair/vector (\`(3, -2)\`), or linear inequality (\`x >= 4\`).
   - FORBIDDEN as answers: \`±\`, \`+ C\` indefinite constants, multi-row matrices, prose sentences ("diverges" / "yes"). For integration/ODEs always use definite integrals or initial-value evaluations! For matrices/RREF/projections always ask for rank, trace, pivot count, specific entry, scalar parameter, or ordered pair/triple!
5. **NON-SPOILING DIGIT-FREE MENTOR DIAGNOSES (CRITICAL):**
   Every \`generatorSpecs[*].mistakePatterns[*].diagnosis\` MUST contain **ZERO digits (\`0\`-\`9\`)**! Explain the conceptual/algebraic slip cleanly (e.g. "Reversed the subtraction order in the integration by parts formula between $uv$ and $\\\\int v\\\\,du$.") without leaking any numbers or the answer.
6. **STRICT CATALOG & DAG INTEGRITY:**
   Only use exact \`nodeId\` strings from the 90-node catalog below for \`prerequisites\` and \`encompassing[].targetNodeId\`, strictly from LOWER or EQUAL tiers (never self, never cycles, never invented IDs).
   FIRe weights in \`[0.08, 1.0]\`: 0.80-1.00 = essential every problem; 0.45-0.79 = frequent core sub-step; 0.15-0.44 = regular supporting skill; 0.08-0.14 = light implicit refresh.
7. **CONCISENESS BUDGET (SO FULL JSON NEVER TRUNCATES):**
   - \`idea\`: 1-2 crisp sentences (<= 220 chars). \`calculusBridge\`: 1 crisp sentence (<= 180 chars).
   - \`encompassing\`: 4-7 highest-signal links. \`steps\` & \`stepsTemplate\`: 3-4 short steps each.
   - Keep \`sympyVerificationCode\` clean, direct, <= 65 lines of Python using ONLY \`import sympy as sp\` (and stdlib \`math\`/\`fractions\` if needed).
8. **MANDATORY EXECUTABLE \`sympyVerificationCode\`:**
   Must symbolically verify:
   - All 3 \`knowledgePoints[*].workedExample.answer\` values,
   - All 3 \`knowledgePoints[*].quickCheck.answer\` values,
   - All 3 \`generatorSpecs\` (\`warmup\`, \`core\`, \`mastery\`) across 3 concrete valid parameter sets EACH (9 cases), asserting exact equality for \`canonicalAnswerFormula\` AND strict inequality (\`!= canonical\`) for all 3 \`distractorFormulas\` and all \`mistakePatterns[*].wrongAnswerFormula\`,
   - And end with \`print("SYMPY_OK")\`.

EXACT REQUIRED JSON SKELETON (FOLLOW THESE EXACT KEY NAMES):
{
  "nodeId": "<exact-id>",
  "title": "<Full Title>",
  "shortTitle": "<Short Title <= 22 chars>",
  "tier": 7,
  "domain": "algebra-2",
  "targetSeconds": 60,
  "xpValue": 30,
  "idea": "<1-2 crisp sentences with inline $...$>",
  "formula": "<Core formula in inline $...$>",
  "calculusBridge": "<1 crisp sentence linking upward to Calculus/Linear Algebra/Analysis>",
  "prerequisites": ["<valid-id-1>", "<valid-id-2>"],
  "encompassing": [
    {"targetNodeId": "<valid-id>", "weight": 0.75, "reason": "<brief reason>"}
  ],
  "knowledgePoints": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "<KP 1 title>",
      "intuition": "<1-2 crisp sentences>",
      "workedExample": {
        "title": "<Example title>",
        "prompt": "<Problem statement>",
        "steps": ["<step 1>", "<step 2>", "<step 3>"],
        "answer": "<plain answer without $ signs>",
        "revealPrompt": "<1 short active-recall prediction question>"
      },
      "commonTrap": {
        "title": "<Trap title>",
        "wrongMove": "<what slips>",
        "whyItFails": "<why it breaks>",
        "fix": "<how to fix>"
      },
      "quickCheck": {
        "prompt": "<1-step check problem>",
        "answer": "<plain answer without $ signs>",
        "hint": "<short non-spoiling hint>"
      }
    }
  ],
  "generatorSpecs": [
    {
      "difficulty": "warmup",
      "patternId": "<node-slug>-warmup",
      "formatConstraint": "evaluated-integer",
      "parameterSpec": "<exact integer ranges + non-degeneracy invariants>",
      "promptTemplate": "<template with {a}, {b} placeholders and inline $...$>",
      "canonicalAnswerFormula": "<exact closed-form expression in parameters>",
      "acceptableAnswerNotes": "<equivalent forms accepted by answerCheck.ts>",
      "distractorFormulas": ["<d1>", "<d2>", "<d3>"],
      "hintTemplate": "<non-spoiling hint>",
      "stepsTemplate": ["<step 1>", "<step 2>", "<step 3>"],
      "mistakePatterns": [
        {
          "id": "<kebab-mistake-id>",
          "wrongAnswerFormula": "<exact wrong formula distinct from canonical>",
          "diagnosis": "<DIGIT-FREE conceptual explanation of the slip>"
        }
      ]
    }
  ],
  "sympyVerificationCode": "import sympy as sp\\n...\\nprint('SYMPY_OK')"
}

FULL 90-NODE MALEX CURRICULUM CATALOG (63 EXISTING + 27 NEW WAVE 3 — ONLY VALID IDs):
${catalog90}`;
}

function sampleProblemsForNode(generateProblemBatch, nodeId) {
  const levels = [
    { key: "warmup", level: 1, seed: 101 },
    { key: "core", level: 2, seed: 202 },
    { key: "mastery", level: 3, seed: 303 },
  ];
  const samples = {};
  for (const { key, level, seed } of levels) {
    try {
      const batch = generateProblemBatch(nodeId, 2, seed, level);
      samples[key] = batch.map((p) => ({
        patternId: p.patternId ?? null,
        prompt: p.prompt,
        answer: p.answer,
        hint: p.hint,
        steps: p.steps,
        formatConstraint: p.formatConstraint ?? null,
      }));
    } catch (err) {
      samples[key] = [{ error: String(err?.message || err) }];
    }
  }
  return samples;
}

async function main() {
  const { KNOWLEDGE_GRAPH, generateProblemBatch } = await loadExistingCurriculum();
  const { allNodes, byId, descendantsOf } = validateAndIndexAll90Nodes(KNOWLEDGE_GRAPH);
  const catalog90 = buildCompactCatalog90(allNodes);
  const sharedSystemPrompt = buildSharedWave3SystemPrompt(catalog90);

  const jobs = [];

  // Topological order of Wave 3 seeds (tier ascending, preserving intra-tier dependency order)
  const orderedWave3 = [...WAVE3_NODE_SEEDS].sort((a, b) => a.tier - b.tier);
  const wave3OrderIndex = new Map(orderedWave3.map((s, idx) => [s.id, idx]));

  // Verify every seed prerequisite strictly precedes its node in wave3OrderIndex
  for (const s of orderedWave3) {
    const myIdx = wave3OrderIndex.get(s.id);
    for (const pre of s.seedPrerequisites) {
      if (wave3OrderIndex.has(pre) && wave3OrderIndex.get(pre) >= myIdx) {
        throw new Error(`Wave 3 topo order violated: ${s.id} depends on later Wave 3 node ${pre}`);
      }
    }
  }

  // Jobs 1..27: Brand-new Math Academy nodes (#64..#90)
  for (let i = 0; i < orderedWave3.length; i++) {
    const seed = orderedWave3[i];
    const desc = descendantsOf(seed.id);
    const allowedTargetIds = allNodes
      .filter((other) => {
        if (other.id === seed.id || other.tier > seed.tier || desc.has(other.id)) return false;
        // Strict forward topological constraint between Wave 3 nodes prevents cross-job mutual cycles!
        if (other.isWave3 && wave3OrderIndex.get(other.id) >= i) return false;
        return true;
      })
      .map((other) => other.id);

    const schema = buildWave3NodeSchema(seed, allowedTargetIds);
    const userPrompt = `Author Wave 3 Malex curriculum node #${64 + i} of 90:

NODE BRIEF:
- nodeId: "${seed.id}"
- title: "${seed.title}"
- shortTitle: "${seed.shortTitle}"
- tier: ${seed.tier}
- domain: "${seed.domain}"
- targetSeconds: ${seed.targetSeconds}
- xpValue: ${seed.xpValue}
- suggestedPrerequisites: ${JSON.stringify(seed.seedPrerequisites)}

PEDAGOGICAL & GENERATOR SCOPE (FOLLOW CLOSELY):
${seed.pedagogicalScope}

CHECKLIST BEFORE EMITTING FINAL JSON:
1. All \`prerequisites\` and \`encompassing[].targetNodeId\` are strictly in the 90-node catalog with tier <= ${seed.tier} and no self/cycles.
2. Exactly 3 \`knowledgePoints\` (kp 1 "Warm-up", kp 2 "Core", kp 3 "Mastery") and exactly 3 \`generatorSpecs\` ("warmup", "core", "mastery").
3. Every \`mistakePatterns[*].diagnosis\` has ZERO digits (0-9).
4. Zero \`$$\` or raw currency \`$\`; zero \`$\` inside any \`answer\` field; all answers gradable by Malex's \`answerCheck.ts\` (no \`±\`, no \`+ C\`, no raw matrices).
5. \`sympyVerificationCode\` cleanly verifies all 3 worked examples, all 3 quick checks, and 3 concrete parameter sets per generator spec (9 cases), ending with \`print("SYMPY_OK")\`.

Return ONLY the single valid JSON object matching the exact schema.`;

    jobs.push({
      job_id: `wave3-node:${seed.id}`,
      type: "wave3-new-node",
      node_id: seed.id,
      tier: seed.tier,
      messages: [
        { role: "system", content: sharedSystemPrompt },
        { role: "user", content: userPrompt },
      ],
      json_schema: schema,
    });
  }

  // Job 28: Wave 1 completion fill for `definite-integrals` (gives 90/90 total coverage!)
  const defNode = KNOWLEDGE_GRAPH.find((n) => n.id === "definite-integrals");
  if (defNode) {
    const defDesc = descendantsOf(defNode.id);
    const allowedDefIds = allNodes
      .filter((other) => !other.isWave3 && other.id !== defNode.id && other.tier <= defNode.tier && !defDesc.has(other.id))
      .map((other) => other.id);
    const defSamples = sampleProblemsForNode(generateProblemBatch, defNode.id);
    const defSystemPrompt = `You are a Principal Mathematics Pedagogy Architect upgrading an existing Malex node to full Math Academy 3-KP + FIRe rigor.
RULES:
1. Return ONE valid JSON object with EXACT keys: "nodeId", "encompassing", "prerequisiteAudit", "knowledgePoints", "generatorAlignmentAudit".
2. Inline $...$ KaTeX ONLY (zero $$, zero \\(...\\), zero $ inside answer fields, double-escape LaTeX backslashes).
3. Only use valid existing node IDs with tier <= 9 from the catalog below. Keep responses crisp so JSON never truncates (4-7 encompassing links, 3-4 steps per workedExample, <= 4 audit findings).

EXISTING 63-NODE CATALOG:
${allNodes
  .filter((n) => !n.isWave3)
  .map((n) => `- ${n.id} | T${n.tier} | "${n.title}" | prereqs:[${n.prerequisites.join(",")}]`)
  .join("\n")}`;

    jobs.push({
      job_id: "wave3-fill:definite-integrals",
      type: "node-upgrade",
      node_id: defNode.id,
      tier: defNode.tier,
      messages: [
        { role: "system", content: defSystemPrompt },
        {
          role: "user",
          content: `Upgrade existing node "definite-integrals" (completing 63/63 Wave 1 coverage):
CURRENT NODE: ${JSON.stringify({ id: defNode.id, title: defNode.title, tier: defNode.tier, prerequisites: defNode.prerequisites, idea: defNode.idea, formula: defNode.formula })}
SAMPLED PROBLEMS: ${JSON.stringify(defSamples)}
Deliver exact FIRe encompassing weights, prerequisiteAudit, 3 progressive Knowledge Points (kp 1 Warm-up, kp 2 Core, kp 3 Mastery with intuition, workedExample + revealPrompt, commonTrap, quickCheck), and concise generatorAlignmentAudit. Return ONLY the valid JSON object.`,
        },
      ],
      json_schema: buildWave1FillSchema(defNode.id, allowedDefIds),
    });
  }

  // Job 29: Full 90-node Global DAG + FIRe Hub + Tier Sentinel Boss Cluster Audit
  const allIds = allNodes.map((n) => n.id);
  const global90SystemPrompt = `You are a Principal Curriculum Architect auditing the complete 90-node Malex Math Academy Knowledge Graph (63 existing + 27 new Wave 3 nodes across Tiers 1-10).
Return ONE valid JSON object with EXACT keys: "missingCrossTierEdges", "fireHubNodes", "tierSentinelBossClusters", "executiveSummary".
Only reference exact nodeId strings from the 90-node catalog below. Keep every text field concise and razor-sharp. No GED or test-prep framing.`;

  jobs.push({
    job_id: "wave3-global:dag-audit-90",
    type: "wave3-global-audit-90",
    node_id: null,
    tier: null,
    messages: [
      { role: "system", content: global90SystemPrompt },
      {
        role: "user",
        content: `Audit the complete 90-node Malex curriculum DAG below:\n\n${catalog90}\n\nDeliver:\n1. "missingCrossTierEdges": up to 12 genuine missing prerequisite edges where a learner could hit an advanced node without a required prerequisite (strictly lower-or-equal tier, zero cycles).\n2. "fireHubNodes": 12-15 highest-leverage FIRe review hub nodes across all 90 nodes.\n3. "tierSentinelBossClusters": EXACTLY 10 Tier Sentinel Boss Checkpoints (one per Tier 1..10) naming each sentinel, selecting 2-5 capstone bossNodeIds from that tier, and defining a crisp synthesisChallengeFocus.\n4. "executiveSummary": 1 concise strategic paragraph.\n\nReturn ONLY the single valid JSON object.`,
      },
    ],
    json_schema: buildGlobalAudit90Schema(allIds),
  });

  mkdirSync(outDir, { recursive: true });
  const jsonl = jobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");

  // Also check every single node's prompt token budget!
  const bytes = Buffer.byteLength(jsonl, "utf8");
  const nodeJobs = jobs.filter((j) => j.type === "wave3-new-node");
  const avgUserChars = Math.round(
    nodeJobs.reduce((s, j) => s + j.messages[1].content.length, 0) / nodeJobs.length,
  );
  const sysChars = sharedSystemPrompt.length;
  console.log(`✅ Exported ${jobs.length} Wave 3 jobs to: ${outFile}`);
  console.log(`   - 27 brand-new Math Academy nodes (#64..#90) with per-node acyclic enum schemas + live SymPy verification`);
  console.log(`   - 1 Wave 1 recovery job (definite-integrals -> 90/90 complete coverage)`);
  console.log(`   - 1 capstone 90-node Global DAG + FIRe Hub + Tier Sentinel Boss Cluster audit`);
  console.log(`   - 90-node DAG cycle check: PASSED (0 cycles, ${allNodes.length} nodes across Tiers 1-10)`);
  console.log(`   - Shared prefix (KV-cached): ~${Math.round(sysChars / 4)} tokens | Avg user prompt: ~${Math.round(avgUserChars / 4)} tokens`);
  console.log(`   - Total JSONL size: ${(bytes / 1024).toFixed(1)} KB`);

  // Ensure byId referenced so lint is clean
  if (byId.size !== 90) throw new Error(`Expected 90 total nodes, got ${byId.size}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("❌ Wave 3 export failed:", err);
    process.exit(1);
  });
}
