/**
 * Wave 13 Multistep Synthesis Specifications (28 Tasks across Tiers IV–IX)
 *
 * Track 13A — Tier IV  (Pre-Algebra & Exponents):          4 tasks
 * Track 13B — Tier V   (Linear Algebra I & Quadratics):    5 tasks
 * Track 13C — Tier VI  (Geometry, Trig & Measurement):     5 tasks
 * Track 13D — Tier VII (Algebra II & Series):              5 tasks
 * Track 13E — Tier VIII (Precalc, Conics, Vectors & EV):   4 tasks
 * Track 13F — Tier IX  (Calculus I Core Synthesis):        5 tasks
 * Total: 28 Multistep (Part a -> b -> c) tasks, strictly Tiers IV–IX.
 */

export const WAVE13_MULTISTEP_SPECS = [
  // =========================================================================
  // TRACK 13A — TIER IV (4 Tasks)
  // =========================================================================
  {
    jobId: "wave13a:multistep:ms-t4-sci-notation-scaling",
    type: "wave13-t4-multistep",
    slug: "ms-t4-sci-notation-scaling",
    tier: 4,
    primaryNodeId: "scientific-notation",
    requiredNodeIds: ["scientific-notation", "integer-exponents", "exponents-roots"],
    estMinutes: 5,
    xpReward: 24,
    fileName: "msT4SciNotationScaling.ts",
    exportName: "createMsT4SciNotationScalingGenerator",
    title: "Scientific Notation Product & Exponent Ratio",
    subtitle: "Multiply numbers in scientific notation, combine powers of ten, and divide by a baseline scale.",
    spec: `Sequential 3-part chain on scientific notation products and quotients (all exact integers):
- Parameters: pick \`(a, b)\` from \`[[2, 3], [2, 4], [3, 2], [3, 3], [4, 2]]\` so \`m = a * b\` is ALWAYS in \`[6, 9]\` (valid single-digit mantissa) and \`a + b !== a * b\` ALWAYS. Pick \`p\` in \`[3, 7]\`, \`q\` in \`[2, 6]\` (ensure \`p + q !== p * q\`), set \`E = p + q\`, pick \`r\` in \`[1, E - 2]\`, set \`F = E - r\`.
- Setup: Consider the product \`P = (a * 10^p)(b * 10^q)\` written in scientific notation as \`m * 10^E\`, later divided by \`10^r\`.
- Part (a) ("Multiply the mantissas"): Find the exact leading digit \`m = a * b\`. Catch \`a + b\` (added mantissas instead of multiplying) and \`m + 1\`. Format: \`evaluated-integer\`.
- Part (b) ("Find the combined power of ten"): Find the exact exponent \`E = p + q\`. Catch \`p * q\` (multiplied exponents instead of adding) and \`Math.abs(p - q)\`. Format: \`evaluated-integer\`.
- Part (c) ("Divide by the baseline scale"): Dividing \`P = m * 10^E\` by \`10^r\` gives \`m * 10^F\`. Find the final exponent \`F = E - r\`. Catch \`E + r\` (added exponents when dividing) and \`r\`. Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13a:multistep:ms-t4-distributive-eval-chain",
    type: "wave13-t4-multistep",
    slug: "ms-t4-distributive-eval-chain",
    tier: 4,
    primaryNodeId: "like-terms-distributive",
    requiredNodeIds: ["like-terms-distributive", "algebra-expressions", "order-of-ops"],
    estMinutes: 5,
    xpReward: 24,
    fileName: "msT4DistributiveEvalChain.ts",
    exportName: "createMsT4DistributiveEvalChainGenerator",
    title: "Distributive Expansion & Expression Value",
    subtitle: "Expand a grouped linear expression, combine like terms, and evaluate at a target input.",
    spec: `Sequential 3-part chain on distributing, collecting like terms, and evaluating (all exact integers):
- Parameters: pick \`a\` in \`[2, 5]\`, \`b\` in \`[2, 6]\`, \`c\` in \`[2, 5]\`, \`d\` in \`[2, 7]\`, \`x0\` in \`[2, 6]\`. Set \`K = a * b + d\`, \`C = a * c\`, \`val = K * x0 + C\`.
- Setup: Simplify and evaluate the expression \`E(x) = a(b*x + c) + d*x\` at \`x = x0\`.
- Part (a) ("Find the simplified x-coefficient"): Expand \`E(x) = K*x + C\` and find the combined coefficient \`K = a*b + d\`. Catch \`b + d\` (forgot to distribute \`a\` to \`b*x\`) and \`a + b + d\` (added \`a\` and \`b\`). Format: \`evaluated-integer\`.
- Part (b) ("Find the constant term"): Find the constant term \`C = a*c\` after distributing. Catch \`c\` (forgot to distribute \`a\` to \`c\`) and \`a + c\` (added instead of multiplying; exclude \`a === 2 && c === 2\` by nudging \`c = 3\` if needed!). Format: \`evaluated-integer\`.
- Part (c) ("Evaluate the simplified expression"): Using your \`K\` and \`C\` from Parts (a) and (b), compute \`E(x0) = K*x0 + C\`. Catch \`K*x0 + c\` (used undistributed constant) and \`(K + C)*x0\` (multiplied constant by \`x0\`). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13a:multistep:ms-t4-radical-area-perimeter",
    type: "wave13-t4-multistep",
    slug: "ms-t4-radical-area-perimeter",
    tier: 4,
    primaryNodeId: "exponents-roots",
    requiredNodeIds: ["exponents-roots", "algebra-expressions", "perimeter-area"],
    estMinutes: 5,
    xpReward: 24,
    fileName: "msT4RadicalAreaPerimeter.ts",
    exportName: "createMsT4RadicalAreaPerimeterGenerator",
    title: "Square Root Side Recovery & Scaling",
    subtitle: "Recover a square's side from its area, compute perimeter, and apply quadratic area scaling.",
    spec: `Sequential 3-part chain linking square roots, perimeter, and quadratic scaling (all exact integers):
- Parameters: pick \`s\` in \`[5, 12]\`, \`k\` in \`[2, 4]\`. Set \`A = s * s\`, \`P = 4 * s\`, \`A_new = k * k * A\`.
- Setup: A square garden plot has exact area \`A\` square meters. A planned expansion scales every side length by a factor of \`k\`.
- Part (a) ("Recover the side length"): Find the exact side length \`s = sqrt(A)\`. Catch \`Math.floor(A / 2)\` (halved area instead of taking square root) and \`Math.floor(A / 4)\` (divided area by four). Because \`s >= 5\`, both mistakes are strictly distinct from \`s\`. Format: \`evaluated-integer\`.
- Part (b) ("Compute the original perimeter"): Using your side length \`s\`, find the perimeter \`P = 4*s\`. Catch \`2*s\` (added only two sides) and \`A\` (repeated area). Format: \`evaluated-integer\`.
- Part (c) ("Compute the expanded area"): When each side scales to \`k*s\`, find the expanded area \`A_new = k^2 * A\`. Catch \`k * A\` (scaled area linearly by \`k\` instead of \`k^2\`) and \`k * s\` (reported new side length instead of area). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13a:multistep:ms-t4-exponent-quotient-budget",
    type: "wave13-t4-multistep",
    slug: "ms-t4-exponent-quotient-budget",
    tier: 4,
    primaryNodeId: "integer-exponents",
    requiredNodeIds: ["integer-exponents", "exponents-roots", "algebra-expressions"],
    estMinutes: 5,
    xpReward: 24,
    fileName: "msT4ExponentQuotientBudget.ts",
    exportName: "createMsT4ExponentQuotientBudgetGenerator",
    title: "Power-of-a-Power Quotient & Evaluation",
    subtitle: "Simplify nested powers, apply the quotient rule, and evaluate the final numeric expression.",
    spec: `Sequential 3-part chain on power-of-a-power and quotient exponent rules (all exact integers):
- Parameters: pick \`p\` in \`[2, 3]\`, \`q\` in \`[3, 4]\` (so \`N = p * q\` is in \`[6, 12]\` and \`N !== p + q\` ALWAYS). Pick \`e\` in \`[2, 4]\`, set \`d = N - e\` (always \`>= 2\`). Pick base \`b\` from \`[2, 3]\` and offset \`c\` in \`[3, 15]\`. Set \`V = b ** e + c\`.
- Setup: Simplify and evaluate the numeric expression \`V = ((b^p)^q / b^d) + c\`.
- Part (a) ("Simplify the numerator exponent"): Rewrite \`(b^p)^q = b^N\`. Find the exact exponent \`N = p * q\`. Catch \`p + q\` (added instead of multiplying nested exponents) and \`p ** q\` (exponentiated the exponent). Format: \`evaluated-integer\`.
- Part (b) ("Apply the quotient rule"): Simplify \`b^N / b^d = b^e\`. Find the reduced exponent \`e = N - d\`. Catch \`N + d\` (added exponents when dividing) and \`e + 1\` (off-by-one subtraction). Format: \`evaluated-integer\`.
- Part (c) ("Evaluate the full value"): Using your reduced exponent \`e\`, compute \`V = b^e + c\`. Catch \`b * e + c\` (multiplied base by exponent; guard by ensuring \`b ** e !== b * e\`, i.e., exclude \`b === 2 && e === 2\` by setting \`e = 3\` whenever \`b === 2 && e === 2\`!) and \`b ** e\` (forgot to add \`c\`). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },

  // =========================================================================
  // TRACK 13B — TIER V (5 Tasks)
  // =========================================================================
  {
    jobId: "wave13b:multistep:ms-t5-system-intersection-area",
    type: "wave13-t5-multistep",
    slug: "ms-t5-system-intersection-area",
    tier: 5,
    primaryNodeId: "linear-systems",
    requiredNodeIds: ["linear-systems", "slope-intercept", "graphing-systems"],
    estMinutes: 6,
    xpReward: 26,
    fileName: "msT5SystemIntersectionArea.ts",
    exportName: "createMsT5SystemIntersectionAreaGenerator",
    title: "Linear System Intersection & Coordinate Area",
    subtitle: "Eliminate a variable, back-substitute for the second coordinate, and compute the axis-box area.",
    spec: `Sequential 3-part chain solving a 2x2 linear system by elimination (all exact integers):
- Parameters: pick \`x0\` in \`[4, 9]\`, \`y0\` in \`[2, 6]\` with \`y0 !== x0\`, \`a\` in \`[2, 4]\`, \`b\` in \`[2, 4]\`. Set \`c1 = a * x0 + y0\` and \`c2 = b * x0 - y0\` (always positive since \`b * x0 >= 8 > 6 >= y0\`!).
- Setup: Two lines intersect at \`(x, y)\`, satisfying \`a*x + y = c1\` and \`b*x - y = c2\`.
- Part (a) ("Eliminate y to find x"): Add the two equations to eliminate \`y\` and solve for \`x = x0\`. Catch \`c1 + c2\` (forgot to divide by \`a + b\`) and \`-x0\` (sign flip). Format: \`evaluated-integer\`.
- Part (b) ("Back-substitute to find y"): Substitute \`x = x0\` into \`a*x + y = c1\` to find \`y = y0\`. Catch \`c1 + a * x0\` (added instead of subtracting) and \`a * x0\` (forgot to subtract from \`c1\`). Format: \`evaluated-integer\`.
- Part (c) ("Compute the coordinate rectangle area"): Using \`(x0, y0)\`, compute \`x0 * y0\`. Catch \`x0 + y0\` (added coordinates instead of multiplying; since \`x0 >= 4, y0 >= 2\`, \`x0 * y0 >= 8 > 6\` -> guard \`x0 * y0 !== x0 + y0\` always true!) and \`2 * (x0 + y0)\` (computed perimeter instead of area; guard \`x0 * y0 !== 2 * (x0 + y0)\` by ensuring \`(x0 - 2) * (y0 - 2) !== 4\`!). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13b:multistep:ms-t5-parallel-line-construction",
    type: "wave13-t5-multistep",
    slug: "ms-t5-parallel-line-construction",
    tier: 5,
    primaryNodeId: "slope-intercept",
    requiredNodeIds: ["slope-intercept", "graphing-lines", "two-step-equations"],
    estMinutes: 6,
    xpReward: 26,
    fileName: "msT5ParallelLineConstruction.ts",
    exportName: "createMsT5ParallelLineConstructionGenerator",
    title: "Parallel Line from Standard Form to Forecast",
    subtitle: "Extract the slope from standard form, build a parallel line through a point, and forecast a value.",
    spec: `Sequential 3-part chain building a parallel line from standard form (all exact integers):
- Parameters: pick \`m\` in \`[2, 5]\`, \`k\` in \`[2, 4]\`, set \`A = m * k\`, \`B = k\`, pick \`C\` in \`[6, 18]\`. Pick \`x1\` in \`[2, 5]\`, \`b2\` in \`[3, 12]\`, set \`y1 = m * x1 + b2\`. Pick \`step\` in \`[2, 4]\`, set \`x2 = x1 + step\`, \`y2 = m * x2 + b2\`.
- Setup: Line \`L_1\` has equation \`A*x - B*y = C\`. A parallel line \`L_2\` passes through the point \`(x1, y1)\`.
- Part (a) ("Extract the parallel slope"): Rewrite \`L_1\` in slope-intercept form to find the exact integer slope \`m = A / B\` shared by \`L_2\`. Catch \`-m\` (dropped minus sign on \`-B*y\`) and \`A\` (forgot to divide by \`B\`). Format: \`evaluated-integer\`.
- Part (b) ("Find the y-intercept of L2"): Using slope \`m\` and point \`(x1, y1)\`, find the \`y\`-intercept \`b2\` of \`L_2\`. Catch \`y1 + m * x1\` (added instead of subtracting) and \`y1\` (used point vertical coordinate directly). Format: \`evaluated-integer\`.
- Part (c) ("Predict y on L2"): Using your equation \`y = m*x + b2\` for \`L_2\`, evaluate \`y\` when \`x = x2\`. Catch \`m * x2\` (dropped intercept \`b2\`) and \`m * x2 - b2\` (subtracted intercept instead of adding). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13b:multistep:ms-t5-inequality-boundary-count",
    type: "wave13-t5-multistep",
    slug: "ms-t5-inequality-boundary-count",
    tier: 5,
    primaryNodeId: "linear-inequalities",
    requiredNodeIds: ["linear-inequalities", "multi-step-equations", "integers-negatives"],
    estMinutes: 6,
    xpReward: 26,
    fileName: "msT5InequalityBoundaryCount.ts",
    exportName: "createMsT5InequalityBoundaryCountGenerator",
    title: "Negative-Coefficient Inequality & Integer Count",
    subtitle: "Isolate the variable term, reverse the inequality on negative division, and count integer solutions.",
    spec: `Sequential 3-part chain on linear inequalities with sign flip and inclusive integer counting (all exact integers):
- Parameters: pick \`a\` in \`[2, 5]\`, \`U\` in \`[5, 12]\`, \`r\` in \`[3, 14]\`, set \`c = a * U + r\`, \`K = r - c = -a * U\`.
- Setup: Consider the linear inequality \`c - a*x >= r\`, where \`x\` is an integer.
- Part (a) ("Isolate the variable term"): Subtract \`c\` from both sides to write \`-a*x >= K\`. Find the exact negative integer \`K = r - c\`. Catch \`r + c\` (added \`c\` instead of subtracting) and \`a * U\` (dropped the negative sign). Format: \`evaluated-integer\`.
- Part (b) ("Find the upper bound for x"): Divide both sides by \`-a\` (reversing the inequality to \`x <= U\`). Find the greatest integer \`U\` that satisfies the inequality. Catch \`-U\` (missed negative-over-negative sign rule) and \`U - 1\` (treated \`>=\` as strict \`>\`). Format: \`evaluated-integer\`.
- Part (c) ("Count integer solutions from two up to U"): How many integers \`x\` satisfy \`2 <= x <= U\`? Exact answer is \`U - 1\`. Catch \`U - 2\` (forgot the inclusive endpoint plus-one) and \`U\` (counted starting at one instead of two). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13b:multistep:ms-t5-absval-symmetry-span",
    type: "wave13-t5-multistep",
    slug: "ms-t5-absval-symmetry-span",
    tier: 5,
    primaryNodeId: "absolute-value-equations",
    requiredNodeIds: ["absolute-value-equations", "two-step-equations", "signed-arithmetic"],
    estMinutes: 6,
    xpReward: 26,
    fileName: "msT5AbsvalSymmetrySpan.ts",
    exportName: "createMsT5AbsvalSymmetrySpanGenerator",
    title: "Absolute Value Equation: Split, Solutions & Span",
    subtitle: "Isolate the absolute value, find both symmetric solutions, and compute the distance between them.",
    spec: `Sequential 3-part chain on absolute value equations (all exact integers):
- Parameters: pick \`d\` in \`[2, 6]\`, \`h\` in \`[d + 2, d + 8]\` (so \`h > d\` ALWAYS and \`h - d >= 2\`), \`k\` in \`[2, 4]\`, \`m\` in \`[3, 11]\`, set \`R = k * d + m\`.
- Setup: Consider the absolute value equation \`k|x - h| + m = R\`.
- Part (a) ("Isolate the absolute value"): Solve for \`|x - h| = d\`. What is the exact positive integer \`d\`? Catch \`k * d\` (forgot to divide by \`k\`) and \`d + m\` (did not subtract \`m\`). Format: \`evaluated-integer\`.
- Part (b) ("Find the larger solution"): Solve \`|x - h| = d\` and enter the larger solution \`x = h + d\`. Catch \`h - d\` (entered the smaller solution) and \`d\` (forgot to add center \`h\`). Format: \`evaluated-integer\`.
- Part (c) ("Find the span between both solutions"): Compute the distance \`(h + d) - (h - d) = 2 * d\` between the two solutions. Catch \`d\` (half-span from center to one solution) and \`2 * h\` (sum of solutions instead of difference; strictly distinct since \`h > d\`). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13b:multistep:ms-t5-factored-revenue-model",
    type: "wave13-t5-multistep",
    slug: "ms-t5-factored-revenue-model",
    tier: 5,
    primaryNodeId: "factoring-quadratics",
    requiredNodeIds: ["factoring-quadratics", "multi-step-equations", "like-terms-distributive"],
    estMinutes: 6,
    xpReward: 26,
    fileName: "msT5FactoredRevenueModel.ts",
    exportName: "createMsT5FactoredRevenueModelGenerator",
    title: "Factored Profit Parabola: Break-Even & Peak",
    subtitle: "Factor a downward parabola, locate the midpoint peak input, and evaluate the maximum value.",
    spec: `Sequential 3-part chain factoring a downward-opening quadratic (all exact integers):
- Parameters: pick \`m\` in \`[4, 9]\`, \`d\` in \`[2, 3]\` (so \`r1 = m - d >= 1\`, \`r2 = m + d\`, \`b = 2 * m\`, \`c = m * m - d * d > 0\`).
- Setup: A profit curve is modeled by \`P(x) = -x^2 + b*x - c\` (display expanded form only in setup!).
- Part (a) ("Find the smaller break-even point"): Solve \`P(x) = 0\` by factoring out \`-1\` and enter the smaller root \`r1 = m - d\`. Catch \`r2\` (entered larger root) and \`-r1\` (sign flip). Format: \`evaluated-integer\`.
- Part (b) ("Find the peak input x"): Use symmetry halfway between the two break-even roots to find \`m = (r1 + r2) / 2\`. Catch \`2 * m\` (sum of roots without halving) and \`r2\` (used right break-even root). Format: \`evaluated-integer\`.
- Part (c) ("Compute the peak profit"): Evaluate \`P(m) = d^2\` at your Part (b) peak input. Catch \`-(d * d)\` (dropped leading negative sign on \`-(x - r1)(x - r2)\`) and \`d\` (forgot to square half-width; since \`d >= 2\`, \`d^2 !== d\` ALWAYS!). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },

  // =========================================================================
  // TRACK 13C — TIER VI (5 Tasks)
  // =========================================================================
  {
    jobId: "wave13c:multistep:ms-t6-similar-triangles-indirect",
    type: "wave13-t6-multistep",
    slug: "ms-t6-similar-triangles-indirect",
    tier: 6,
    primaryNodeId: "similar-triangles",
    requiredNodeIds: ["similar-triangles", "proportions", "perimeter-area"],
    estMinutes: 6,
    xpReward: 28,
    fileName: "msT6SimilarTrianglesIndirect.ts",
    exportName: "createMsT6SimilarTrianglesIndirectGenerator",
    title: "Similar Triangles Scale Factor & Area Law",
    subtitle: "Find the linear scale factor, recover a corresponding height, and apply squared area scaling.",
    spec: `Sequential 3-part chain on similar triangles and quadratic area scaling (all exact integers):
- Parameters: pick \`k\` in \`[2, 5]\`, \`b1\` in \`[3, 7]\`, \`h1\` from \`[4, 6, 8, 10]\` ensuring \`h1 !== b1\`. Set \`b2 = k * b1\`, \`h2 = k * h1\`, \`A1 = (b1 * h1) / 2\`, \`A2 = k * k * A1\`.
- Setup: Triangle \`T_1\` has base \`b1\` and height \`h1\`, and similar triangle \`T_2\` has corresponding base \`b2\`.
- Part (a) ("Find the linear scale factor"): Compute the scale factor \`k = b2 / b1\` from \`T_1\` to \`T_2\`. Catch \`b2 - b1\` (subtracted lengths instead of dividing; since \`b1 >= 3, k >= 2\`, \`(k - 1)*b1 !== k\` whenever \`!(k === 2 && b1 === 2)\` — guaranteed here since \`b1 >= 3\`!) and \`k * k\`. Format: \`evaluated-integer\`.
- Part (b) ("Find the corresponding height"): Use your scale factor \`k\` to compute \`h2 = k * h1\`. Catch \`h1 + (b2 - b1)\` (added base difference instead of scaling; strictly distinct since \`h1 !== b1\`!) and \`h1 + k\`. Format: \`evaluated-integer\`.
- Part (c) ("Find the area of T2"): Compute the exact area \`A2 = k^2 * A1\` of \`T_2\`. Catch \`k * A1\` (scaled area linearly instead of by \`k^2\`) and \`b2 * h2\` (forgot the triangle one-half factor). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13c:multistep:ms-t6-circle-sector-annulus",
    type: "wave13-t6-multistep",
    slug: "ms-t6-circle-sector-annulus",
    tier: 6,
    primaryNodeId: "circles",
    requiredNodeIds: ["circles", "perimeter-area", "exponents-roots"],
    estMinutes: 6,
    xpReward: 28,
    fileName: "msT6CircleSectorAnnulus.ts",
    exportName: "createMsT6CircleSectorAnnulusGenerator",
    title: "Concentric Circles: Radius & Annulus Ring Area",
    subtitle: "Recover the inner radius from circumference, find the outer radius, and compute the ring area.",
    spec: `Sequential 3-part chain on concentric circles and annulus ring area (all exact integers):
- Parameters: pick \`r\` in \`[3, 8]\`, width \`w\` in \`[2, 5]\`, set \`R = r + w\`, \`Ccoeff = 2 * r\`, \`K = R * R - r * r\`.
- Setup: Two concentric circles form a flat ring of uniform width \`w\`. The inner circle has circumference \`(2*r)*\\pi\`.
- Part (a) ("Recover the inner radius"): Find the exact integer inner radius \`r\`. Catch \`2 * r\` (reported diameter instead of radius) and \`r * r\`. Format: \`evaluated-integer\`.
- Part (b) ("Find the outer radius"): Using your inner radius \`r\` and ring width \`w\`, find the outer radius \`R = r + w\`. Catch \`r + 2 * w\` (added width twice) and \`2 * r + w\`. Format: \`evaluated-integer\`.
- Part (c) ("Find the ring area coefficient"): The area of the ring between the circles is \`K\\pi\`. Find the exact integer \`K = R^2 - r^2\`. Catch \`(R - r) ** 2\` (squared difference instead of subtracting squares) and \`R * R\` (forgot to subtract the inner circle). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13c:multistep:ms-t6-transversal-triangle-angles",
    type: "wave13-t6-multistep",
    slug: "ms-t6-transversal-triangle-angles",
    tier: 6,
    primaryNodeId: "parallel-transversals",
    requiredNodeIds: ["parallel-transversals", "angles-triangles", "two-step-equations"],
    estMinutes: 6,
    xpReward: 28,
    fileName: "msT6TransversalTriangleAngles.ts",
    exportName: "createMsT6TransversalTriangleAnglesGenerator",
    title: "Parallel Lines, Transversal & Triangle Angle Sum",
    subtitle: "Solve supplementary consecutive interior angles, evaluate the corner angle, and close the triangle.",
    spec: `Sequential 3-part chain combining parallel-line supplementary angles and triangle angle sum (all exact integers):
- Parameters: pick \`x\` in \`[20, 30]\`, \`c\` from \`[6, 8, 10, 12, 14, 16, 18]\`, set \`d = 180 - 5 * x - c\` (always \`>= 12\` positive!). Set \`angleA = 2 * x + c\` (in \`[46, 78]\`). Pick \`angleB\` in \`[38, 62]\` ensuring \`angleB !== angleA\` and \`angleC = 180 - angleA - angleB\` satisfies \`angleC >= 35\`, \`angleC !== angleA\`, \`angleC !== angleB\`, and \`angleC !== 90 - angleA\`.
- Setup: Two parallel lines cut by a transversal form consecutive interior angles \`(2x + c)^\\circ\` and \`(3x + d)^\\circ\`. Inside an adjacent triangle, one interior angle equals \`(2x + c)^\\circ\` and a second interior angle measures \`angleB^\\circ\`.
- Part (a) ("Solve for x"): Use the fact that consecutive interior angles are supplementary (sum to \`180^\\circ\`) to find \`x\`. Catch \`180 - c - d\` (forgot to divide by five) and \`2 * x\` (doubled the variable value). Format: \`evaluated-integer\`.
- Part (b) ("Find the first triangle angle"): Substitute your \`x\` into \`(2x + c)^\\circ\` to find the angle measure in degrees. Catch \`2 * x\` (forgot to add \`c\`) and \`180 - angleA\` (found the supplementary angle instead). Format: \`evaluated-integer\`.
- Part (c) ("Find the third triangle angle"): Given the triangle's angles \`angleA^\\circ\` and \`angleB^\\circ\`, find the third angle measure \`angleC = 180 - angleA - angleB\` in degrees. Catch \`angleA + angleB\` (summed the two given angles instead of subtracting from a straight angle) and \`90 - angleA\` (subtracted from a right angle). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13c:multistep:ms-t6-cylinder-prism-scaling",
    type: "wave13-t6-multistep",
    slug: "ms-t6-cylinder-prism-scaling",
    tier: 6,
    primaryNodeId: "surface-area-volume",
    requiredNodeIds: ["surface-area-volume", "circles", "perimeter-area"],
    estMinutes: 6,
    xpReward: 28,
    fileName: "msT6CylinderPrismScaling.ts",
    exportName: "createMsT6CylinderPrismScalingGenerator",
    title: "Cylinder Base, Volume & Cube-Law Scaling",
    subtitle: "Compute the circular base area, multiply by height for volume, and scale all dimensions in 3D.",
    spec: `Sequential 3-part chain on 3D cylinder volume and cube-law scaling (all exact integers):
- Parameters: pick \`r\` in \`[3, 7]\` (excluding \`2\` so \`r^2 !== 2*r\` ALWAYS!), \`h\` in \`[3, 9]\` with \`h !== r\`, \`k\` in \`[2, 3]\`. Set \`B = r * r\`, \`V = r * r * h\`, \`V_new = k * k * k * V\`.
- Setup: A right circular cylinder has radius \`r\` and height \`h\`. Every linear dimension (both radius and height) will then be multiplied by a scale factor of \`k\`.
- Part (a) ("Find the base area coefficient"): The circular base has area \`B\\pi\`. Find the exact integer \`B = r^2\`. Catch \`2 * r\` (used circumference factor instead of squaring radius) and \`r\`. Format: \`evaluated-integer\`.
- Part (b) ("Find the cylinder volume coefficient"): Using your base area \`B\\pi\` and height \`h\`, the cylinder volume is \`V\\pi\`. Find the exact integer \`V = r^2 * h\`. Catch \`2 * r * h\` (computed lateral surface area coefficient instead of volume) and \`r * h\` (forgot to square radius). Format: \`evaluated-integer\`.
- Part (c) ("Apply 3D cube-law scaling"): When both radius and height are multiplied by \`k\`, the new volume is \`V_new\\pi\`. Find the exact integer \`V_new = k^3 * V\`. Catch \`k * V\` (scaled linearly) and \`k * k * V\` (applied area scaling instead of volume cube scaling). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13c:multistep:ms-t6-right-trig-height-ladder",
    type: "wave13-t6-multistep",
    slug: "ms-t6-right-trig-height-ladder",
    tier: 6,
    primaryNodeId: "right-triangle-trig",
    requiredNodeIds: ["right-triangle-trig", "pythagorean-theorem", "similar-triangles"],
    estMinutes: 6,
    xpReward: 28,
    fileName: "msT6RightTrigHeightLadder.ts",
    exportName: "createMsT6RightTrigHeightLadderGenerator",
    title: "Right-Triangle Trig Ratio & Scaled Projection",
    subtitle: "Recover the missing leg via Pythagoras, form the tangent fraction, and project a scaled height.",
    spec: `Sequential 3-part chain linking Pythagorean triples, exact tangent fraction, and scaled height:
- Parameters: pick coprime Pythagorean triple \`(adj, opp, hyp)\` from \`[[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]]\` and \`k\` in \`[2, 5]\`. Set \`scaledAdj = k * adj\`, \`scaledOpp = k * opp\`.
- Setup: In right triangle \`ABC\`, acute angle \`\\theta\` has adjacent leg \`adj\` and hypotenuse \`hyp\`. A larger similar right triangle shares angle \`\\theta\` and has adjacent leg \`scaledAdj\`.
- Part (a) ("Find the opposite leg"): Use the Pythagorean theorem to find the exact opposite leg \`opp = sqrt(hyp^2 - adj^2)\`. Catch \`hyp - adj\` (subtracted lengths without squaring) and \`hyp * hyp - adj * adj\` (forgot square root). Format: \`evaluated-integer\`.
- Part (b) ("Form the exact tangent ratio"): Write \`\\tan(\\theta) = opp / adj\` as a simplified fraction \`"\${opp}/\${adj}"\` (always reduced since every triple is primitive!). Catch \`"\${adj}/\${opp}"\` (inverted opposite and adjacent) and \`"\${opp}/\${hyp}"\` (formed sine instead of tangent). Format: \`simplified-fraction\`.
- Part (c) ("Project the larger opposite leg"): Using \`\\tan(\\theta)\` from Part (b) and adjacent leg \`scaledAdj\`, find the exact integer opposite leg \`scaledOpp = k * opp\`. Catch \`k * hyp\` (multiplied by hypotenuse instead of opposite) and \`opp + (scaledAdj - adj)\` (added difference instead of scaling). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },

  // =========================================================================
  // TRACK 13D — TIER VII (5 Tasks)
  // =========================================================================
  {
    jobId: "wave13d:multistep:ms-t7-polynomial-remainder-factor",
    type: "wave13-t7-multistep",
    slug: "ms-t7-polynomial-remainder-factor",
    tier: 7,
    primaryNodeId: "polynomial-division-roots",
    requiredNodeIds: ["polynomial-division-roots", "polynomial-operations", "factoring-quadratics"],
    estMinutes: 7,
    xpReward: 30,
    fileName: "msT7PolynomialRemainderFactor.ts",
    exportName: "createMsT7PolynomialRemainderFactorGenerator",
    title: "Factor Theorem Parameter & Quotient Remainder",
    subtitle: "Use the Factor Theorem to solve for an unknown constant, find the second root, and compute a remainder.",
    spec: `Sequential 3-part chain on the Factor Theorem, root division, and Remainder Theorem (all exact integers):
- Parameters: pick \`r1\` in \`[2, 5]\`, \`gap\` in \`[2, 5]\`, set \`r2 = r1 + gap\`, \`b = r1 + r2\`, \`k = r1 * r2\`, \`x0 = r2 + 2\`, \`rem = (x0 - r1) * (x0 - r2)\`.
- Setup: Consider the quadratic polynomial \`P(x) = x^2 - b*x + k\`, where \`k\` is an unknown constant and \`(x - r1)\` is an exact factor of \`P(x)\`.
- Part (a) ("Recover k via the Factor Theorem"): Since \`P(r1) = 0\`, solve for the exact integer \`k = r1 * r2\`. Catch \`-k\` (sign error when moving \`k\` across) and \`b * r1 + r1 * r1\` (added \`r1^2\` instead of subtracting). Format: \`evaluated-integer\`.
- Part (b) ("Find the other root"): Divide \`P(x)\` by \`(x - r1)\` to find the second root \`r2\`. Catch \`r1\` (repeated the first root) and \`-r2\` (sign flip). Format: \`evaluated-integer\`.
- Part (c) ("Apply the Remainder Theorem"): Using your complete polynomial \`P(x)\`, find the remainder when \`P(x)\` is divided by \`(x - x0)\`, which equals \`P(x0) = (x0 - r1)(x0 - r2)\`. Catch \`x0\` (reported the divisor root instead of the remainder; since \`gap >= 2\`, \`rem = 2*(gap + 2) >= 8\`, check \`rem !== x0\` or pick \`x0 = r2 + 3\` -> \`rem = 3*(gap + 3) >= 15\` and ensure \`rem !== x0\`!) and \`(x0 + r1) * (x0 + r2)\` (evaluated \`P(-x0)\` sign error). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13d:multistep:ms-t7-discriminant-root-sum",
    type: "wave13-t7-multistep",
    slug: "ms-t7-discriminant-root-sum",
    tier: 7,
    primaryNodeId: "quadratic-formula",
    requiredNodeIds: ["quadratic-formula", "factoring-quadratics", "completing-the-square"],
    estMinutes: 7,
    xpReward: 30,
    fileName: "msT7DiscriminantRootSum.ts",
    exportName: "createMsT7DiscriminantRootSumGenerator",
    title: "Discriminant, Quadratic Formula & Vieta Sum",
    subtitle: "Compute the discriminant, extract the larger root via the quadratic formula, and recover the second root.",
    spec: `Sequential 3-part chain on the discriminant, quadratic formula, and Vieta's root sum (all exact integers):
- Parameters: pick \`d\` in \`[2, 3]\`, pick \`h\` in \`[5, 10]\` ensuring \`h !== 3 * d\` (so \`2 * d !== h - d\` ALWAYS!). Set \`r1 = h - d\`, \`r2 = h + d\`, \`bMag = 2 * h\`, \`c = h * h - d * d\`, \`delta = 4 * d * d\`.
- Setup: Consider the quadratic equation \`x^2 - bMag*x + c = 0\`.
- Part (a) ("Compute the discriminant"): Compute \`\\Delta = b^2 - 4ac = 4d^2\`. Catch \`bMag * bMag + 4 * c\` (added \`4ac\` instead of subtracting) and \`2 * d\` (took square root prematurely). Format: \`evaluated-integer\`.
- Part (b) ("Find the larger root"): Substitute your discriminant into the quadratic formula to find the larger root \`r2 = h + d\`. Catch \`2 * r2\` (forgot to divide by \`2a\`) and \`r1\` (subtracted the radical instead of adding). Format: \`evaluated-integer\`.
- Part (c) ("Recover the smaller root via Vieta's sum"): Given root sum \`r1 + r2 = bMag\` and your larger root \`r2\`, find the smaller root \`r1 = bMag - r2\`. Catch \`-r1\` (sign error) and \`r2 - r1\` (computed difference between roots instead of \`r1\`; strictly distinct since \`h !== 3 * d\`!). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13d:multistep:ms-t7-exp-log-doubling-model",
    type: "wave13-t7-multistep",
    slug: "ms-t7-exp-log-doubling-model",
    tier: 7,
    primaryNodeId: "exponentials-logarithms",
    requiredNodeIds: ["exponentials-logarithms", "integer-exponents", "two-step-equations"],
    estMinutes: 7,
    xpReward: 30,
    fileName: "msT7ExpLogDoublingModel.ts",
    exportName: "createMsT7ExpLogDoublingModelGenerator",
    title: "Exponential Growth, Log Inversion & Horizon",
    subtitle: "Isolate the exponential factor, invert with a logarithm, and forecast one period later.",
    spec: `Sequential 3-part chain on exponential equations and logarithms (all exact integers):
- Parameters: pick \`(b, t)\` from \`[[2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [3, 4]]\` so \`ratio = b ** t\` always satisfies \`ratio / b !== t\`! Pick \`A\` in \`[3, 9]\`, set \`target = A * ratio\`, \`nextVal = target * b\`.
- Setup: A quantity grows according to \`P(t) = A \\cdot b^t\` and reaches \`P(t) = target\` at an unknown time \`t\`.
- Part (a) ("Isolate the power term"): Divide both sides by \`A\` to find the exact integer value of \`b^t = ratio\`. Catch \`target - A\` (subtracted \`A\` instead of dividing) and \`target * A\` (multiplied instead of dividing). Format: \`evaluated-integer\`.
- Part (b) ("Invert with a logarithm"): Solve \`b^t = ratio\` using \`t = \\log_b(ratio)\` to find the exact integer \`t\`. Catch \`ratio / b\` (divided by the base instead of taking the logarithm) and \`t + 1\`. Format: \`evaluated-integer\`.
- Part (c) ("Forecast one step ahead"): Compute \`P(t + 1) = target * b\`. Catch \`target + b\` (added growth factor instead of multiplying) and \`target + A\` (added initial amount instead of scaling by base). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13d:multistep:ms-t7-complex-modulus-product",
    type: "wave13-t7-multistep",
    slug: "ms-t7-complex-modulus-product",
    tier: 7,
    primaryNodeId: "complex-numbers",
    requiredNodeIds: ["complex-numbers", "polynomial-operations", "pythagorean-theorem"],
    estMinutes: 7,
    xpReward: 30,
    fileName: "msT7ComplexModulusProduct.ts",
    exportName: "createMsT7ComplexModulusProductGenerator",
    title: "Complex Conjugates, Modulus & Square Real Part",
    subtitle: "Multiply by the complex conjugate, recover the modulus, and extract the real part of z squared.",
    spec: `Sequential 3-part chain on complex numbers with Pythagorean triples (all exact integers):
- Parameters: pick \`(a, b, r)\` from \`[[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10], [8, 15, 17], [9, 12, 15]]\`. Set \`z = a + b*i\`, \`prod = r * r\`, \`reSq = a * a - b * b\`.
- Setup: Let the complex number be \`z = a + bi\` with complex conjugate \`\\bar{z} = a - bi\`.
- Part (a) ("Compute the conjugate product"): Multiply \`z \\cdot \\bar{z} = a^2 + b^2 = r^2\`. Catch \`a * a - b * b\` (treated \`i^2\` as positive one instead of negative one) and \`a + b\`. Format: \`evaluated-integer\`.
- Part (b) ("Recover the modulus"): Using Part (a), find the exact modulus \`|z| = \\sqrt{z \\cdot \\bar{z}} = r\`. Catch \`a + b\` (added components instead of Euclidean modulus) and \`r * r\` (forgot square root). Format: \`evaluated-integer\`.
- Part (c) ("Find the real part of z squared"): Expand \`z^2 = (a^2 - b^2) + (2ab)i\` and enter the exact integer real part \`a^2 - b^2\`. Catch \`a * a + b * b\` (missed the \`i^2 = -1\` sign flip) and \`2 * a * b\` (entered the imaginary coefficient instead of real part). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13d:multistep:ms-t7-arithmetic-series-target",
    type: "wave13-t7-multistep",
    slug: "ms-t7-arithmetic-series-target",
    tier: 7,
    primaryNodeId: "sequences-series",
    requiredNodeIds: ["sequences-series", "linear-systems", "algebra-expressions"],
    estMinutes: 7,
    xpReward: 30,
    fileName: "msT7ArithmeticSeriesTarget.ts",
    exportName: "createMsT7ArithmeticSeriesTargetGenerator",
    title: "Arithmetic Sequence: Difference, Term & Sum",
    subtitle: "Extract the common difference, project the n-th term, and compute the exact partial sum.",
    spec: `Sequential 3-part chain on arithmetic sequences and partial sums (all exact integers):
- Parameters: pick \`a1\` in \`[2, 10]\`, \`d\` in \`[2, 6]\`, \`k\` in \`[4, 6]\`, \`n\` from \`[8, 10, 12]\` (always even so \`S_n\` is exact integer!). Set \`ak = a1 + (k - 1) * d\`, \`an = a1 + (n - 1) * d\`, \`Sn = (n * (a1 + an)) / 2\`.
- Setup: An arithmetic sequence has first term \`a_1 = a1\` and term \`a_k = ak\`.
- Part (a) ("Find the common difference"): Compute \`d = (a_k - a_1) / (k - 1)\`. Catch \`ak - a1\` (forgot to divide by \`k - 1\`) and \`d + 1\` (off-by-one step count). Format: \`evaluated-integer\`.
- Part (b) ("Find the n-th term"): Using your \`d\`, compute \`a_n = a_1 + (n - 1)d\`. Catch \`a1 + n * d\` (used \`n\` steps instead of \`n - 1\`) and \`(n - 1) * d\` (dropped \`a_1\`). Format: \`evaluated-integer\`.
- Part (c) ("Compute the partial sum S_n"): Using \`a_1\` and your \`a_n\` from Part (b), compute \`S_n = n(a_1 + a_n) / 2\`. Catch \`n * (a1 + an)\` (forgot to divide by two) and \`n * an\` (multiplied last term by \`n\` instead of the average of first and last terms). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },

  // =========================================================================
  // TRACK 13E — TIER VIII (4 Tasks)
  // =========================================================================
  {
    jobId: "wave13e:multistep:ms-t8-vector-dot-projection",
    type: "wave13-t8-multistep",
    slug: "ms-t8-vector-dot-projection",
    tier: 8,
    primaryNodeId: "vectors-polar-intro",
    requiredNodeIds: ["vectors-polar-intro", "distance-midpoint", "pythagorean-theorem"],
    estMinutes: 7,
    xpReward: 32,
    fileName: "msT8VectorDotProjection.ts",
    exportName: "createMsT8VectorDotProjectionGenerator",
    title: "2D Vectors: Displacement, Dot Product & Norm",
    subtitle: "Build a displacement vector, evaluate a dot product, and compute the exact vector magnitude.",
    spec: `Sequential 3-part chain on 2D vectors, dot products, and Euclidean norms (all exact integers):
- Parameters: pick \`(vx, vy, norm)\` from \`[[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10], [8, 15, 17], [9, 12, 15]]\`. Pick \`x0\` in \`[1, 6]\`, \`y0\` in \`[1, 6]\`, set \`x1 = x0 + vx\`, \`y1 = y0 + vy\`. Pick \`wx\` in \`[2, 5]\`, \`wy\` in \`[1, 4]\` ensuring \`wx !== wy\`. Set \`dot = vx * wx + vy * wy\`.
- Setup: Displacement vector \`\\vec{v}\` runs from \`P(x0, y0)\` to \`Q(x1, y1)\`, and \`\\vec{w} = \\langle wx, wy \\rangle\`.
- Part (a) ("Find the horizontal component of v"): Compute \`v_x = x1 - x0 = vx\`. Catch \`x1 + x0\` (added coordinates instead of subtracting) and \`-vx\` (subtracted in reverse order). Format: \`evaluated-integer\`.
- Part (b) ("Compute the dot product"): Using \`\\vec{v} = \\langle vx, vy \\rangle\` and \`\\vec{w} = \\langle wx, wy \\rangle\`, compute \`\\vec{v} \\cdot \\vec{w} = vx*wx + vy*wy\`. Catch \`vx * wy + vy * wx\` (crossed horizontal and vertical components) and \`vx * wx - vy * wy\` (subtracted component products instead of adding). Format: \`evaluated-integer\`.
- Part (c) ("Find the magnitude of v"): Compute the exact Euclidean magnitude \`\\|\\vec{v}\\| = \\sqrt{v_x^2 + v_y^2} = norm\`. Catch \`vx + vy\` (added components instead of taking Pythagorean norm) and \`norm * norm\` (forgot square root). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13e:multistep:ms-t8-conic-circle-center-radius",
    type: "wave13-t8-multistep",
    slug: "ms-t8-conic-circle-center-radius",
    tier: 8,
    primaryNodeId: "conic-sections",
    requiredNodeIds: ["conic-sections", "completing-the-square", "distance-midpoint"],
    estMinutes: 7,
    xpReward: 32,
    fileName: "msT8ConicCircleCenterRadius.ts",
    exportName: "createMsT8ConicCircleCenterRadiusGenerator",
    title: "General Circle Equation to Center & Radius",
    subtitle: "Complete the square in x and y, sum the center coordinates, and recover the exact integer radius.",
    spec: `Sequential 3-part chain converting a general circle equation to standard form (all exact integers):
- Parameters: pick \`h\` in \`[3, 7]\`, \`k\` in \`[3, 7]\` ensuring \`k !== h\`, pick \`r\` in \`[2, 4]\`. Set \`D = h * h + k * k - r * r\` (ALWAYS strictly positive since \`h^2 + k^2 >= 18 > 16 >= r^2\`, so zero \`+ -\` signs!).
- Setup: A circle has general equation \`x^2 - (2h)x + y^2 - (2k)y + D = 0\`.
- Part (a) ("Complete the square for x"): Complete the square in \`x\` to find the center's \`x\`-coordinate \`h\`. Catch \`2 * h\` (forgot to halve the linear coefficient) and \`-h\` (sign flip). Format: \`evaluated-integer\`.
- Part (b) ("Find the center coordinate sum"): Complete the square in \`y\` to find \`k\`, then enter the sum \`h + k\`. Catch \`2 * (h + k)\` (forgot to halve both linear coefficients) and \`-(h + k)\` (sign flip). Format: \`evaluated-integer\`.
- Part (c) ("Recover the exact radius"): Move \`D\` across and add \`h^2 + k^2\` to find \`r^2\`, then enter the exact positive radius \`r\`. Catch \`r * r\` (forgot square root) and \`h * h + k * k\` (forgot to subtract \`D\`). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13e:multistep:ms-t8-parametric-velocity-position",
    type: "wave13-t8-multistep",
    slug: "ms-t8-parametric-velocity-position",
    tier: 8,
    primaryNodeId: "parametric-polar-curves",
    requiredNodeIds: ["parametric-polar-curves", "slope-intercept", "pythagorean-theorem"],
    estMinutes: 7,
    xpReward: 32,
    fileName: "msT8ParametricVelocityPosition.ts",
    exportName: "createMsT8ParametricVelocityPositionGenerator",
    title: "Parametric Motion: Position & Constant Speed",
    subtitle: "Evaluate horizontal and vertical positions at time t, then compute the exact speed magnitude.",
    spec: `Sequential 3-part chain on parametric motion with Pythagorean velocity triples (all exact integers):
- Parameters: pick \`(vx, vy, speed)\` from \`[[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10], [8, 15, 17], [9, 12, 15]]\`. Pick \`x0\` in \`[1, 8]\`, \`y0\` in \`[1, 8]\`, \`t0\` in \`[2, 6]\`. Set \`xt = vx * t0 + x0\`, \`yt = vy * t0 + y0\`.
- Setup: A particle follows the parametric equations \`x(t) = vx*t + x0\` and \`y(t) = vy*t + y0\`.
- Part (a) ("Find the horizontal position"): Evaluate \`x(t0) = vx*t0 + x0\`. Catch \`vx * t0\` (dropped initial offset \`x0\`) and \`vx + x0\` (ignored time \`t0\`). Format: \`evaluated-integer\`.
- Part (b) ("Find the vertical position"): Evaluate \`y(t0) = vy*t0 + y0\`. Catch \`vy * t0\` (dropped initial offset \`y0\`) and \`vy + y0\` (ignored time \`t0\`). Format: \`evaluated-integer\`.
- Part (c) ("Compute the constant speed"): Using \`dx/dt = vx\` and \`dy/dt = vy\`, compute the exact speed \`\\sqrt{(dx/dt)^2 + (dy/dt)^2} = speed\`. Catch \`vx + vy\` (added velocity components instead of Pythagorean speed) and \`speed * speed\` (forgot square root). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13e:multistep:ms-t8-expected-value-variance-shift",
    type: "wave13-t8-multistep",
    slug: "ms-t8-expected-value-variance-shift",
    tier: 8,
    primaryNodeId: "expected-value-variance",
    requiredNodeIds: ["expected-value-variance", "stats-probability", "algebra-expressions"],
    estMinutes: 7,
    xpReward: 32,
    fileName: "msT8ExpectedValueVarianceShift.ts",
    exportName: "createMsT8ExpectedValueVarianceShiftGenerator",
    title: "Random Variable Mean, Variance & Linear Scaling",
    subtitle: "Compute expected value and linear shift mean, then apply quadratic variance scaling.",
    spec: `Sequential 3-part chain on expected value, variance, and linear scaling \`Y = aX + b\` (all exact integers):
- Parameters: pick \`m\` in \`[6, 14]\`, \`d\` in \`[2, 5]\` (so outcomes \`m - d\` and \`m + d\` each have probability \`1/2\`, giving \`E[X] = m\` and \`Var(X) = d^2\`), pick \`a\` in \`[2, 4]\`, \`b\` in \`[3, 11]\`. Set \`ey = a * m + b\`, \`vary = a * a * d * d\`.
- Setup: A random variable \`X\` takes the values \`m - d\` and \`m + d\` with equal probability \`1/2\` each, and \`Y = aX + b\`.
- Part (a) ("Find the expected value E[X]"): Compute \`E[X] = m\`. Catch \`2 * m\` (summed values without multiplying by one-half) and \`d\` (reported half-spread instead of mean). Format: \`evaluated-integer\`.
- Part (b) ("Find the transformed mean E[Y]"): Using \`E[X] = m\` and linearity of expectation, compute \`E[Y] = a*m + b\`. Catch \`a * m\` (dropped additive shift \`b\`) and \`m + b\` (forgot to scale mean by \`a\`). Format: \`evaluated-integer\`.
- Part (c) ("Find the transformed variance Var(Y)"): Since \`\\operatorname{Var}(X) = d^2\`, compute \`\\operatorname{Var}(aX + b) = a^2 d^2\`. Catch \`a * d * d\` (scaled variance linearly instead of by \`a^2\`) and \`a * a * d * d + b\` (added shift constant \`b\` to variance). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },

  // =========================================================================
  // TRACK 13F — TIER IX (5 Tasks)
  // =========================================================================
  {
    jobId: "wave13f:multistep:ms-t9-removable-limit-continuity",
    type: "wave13-t9-multistep",
    slug: "ms-t9-removable-limit-continuity",
    tier: 9,
    primaryNodeId: "limits-continuity",
    requiredNodeIds: ["limits-continuity", "factoring-quadratics", "domain-range-asymptotes"],
    estMinutes: 8,
    xpReward: 34,
    fileName: "msT9RemovableLimitContinuity.ts",
    exportName: "createMsT9RemovableLimitContinuityGenerator",
    title: "Removable Hole Limit & Piecewise Continuity",
    subtitle: "Cancel a common factor, evaluate the hole limit, and glue a piecewise branch smoothly.",
    spec: `Sequential 3-part chain on removable-hole limits and piecewise continuity (all exact integers):
- Parameters: pick \`r\` in \`[5, 11]\`, \`s\` in \`[2, 4]\` (so \`diff = r - s >= 1\`, \`prod = r * s\`, numerator \`x^2 - diff*x - prod = (x - r)(x + s)\` with ZERO \`+ -\` signs!). Set \`L = r + s\`, \`c = 2 * r - L = r - s\`.
- Setup: Consider \`f(x) = \\frac{x^2 - diff*x - prod}{x - r}\` for \`x \\neq r\`, and a piecewise function \`g(x)\` that equals \`f(x)\` for \`x < r\` and \`2x - c\` for \`x \\ge r\`.
- Part (a) ("Cancel the hole factor"): Factor the numerator and cancel \`(x - r)\` to simplify \`f(x) = x + s\` for \`x \\neq r\`. Find the exact integer constant \`s\`. Catch \`-s\` (sign flip) and \`r\` (reported the canceled root instead of \`s\`). Format: \`evaluated-integer\`.
- Part (b) ("Evaluate the limit at the hole"): Using your simplified form from Part (a), compute \`\\lim_{x \\to r} f(x) = r + s\`. Catch \`r - s\` (subtracted instead of adding) and \`0\` (stopped at indeterminate zero over zero). Format: \`evaluated-integer\`.
- Part (c) ("Glue the piecewise branch for continuity"): Find the exact integer \`c = 2r - (r + s) = r - s\` so \`g(x)\` is continuous at \`x = r\`. Catch \`r + s\` (set \`c\` equal to the limit directly instead of solving \`2r - c = L\`) and \`2 * r\` (forgot to subtract the limit). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13f:multistep:ms-t9-product-chain-tangent",
    type: "wave13-t9-multistep",
    slug: "ms-t9-product-chain-tangent",
    tier: 9,
    primaryNodeId: "product-quotient-rules",
    requiredNodeIds: ["product-quotient-rules", "derivatives-power-chain", "slope-intercept"],
    estMinutes: 8,
    xpReward: 34,
    fileName: "msT9ProductChainTangent.ts",
    exportName: "createMsT9ProductChainTangentGenerator",
    title: "Product Rule Evaluation & Tangent Intercept",
    subtitle: "Evaluate a product of functions, compute its derivative via the Product Rule, and find the tangent intercept.",
    spec: `Sequential 3-part chain on the Product Rule and tangent-line y-intercept (all exact integers):
- Parameters: pick \`x0\` in \`[2, 5]\`, \`u\` in \`[2, 6]\`, \`up\` in \`[2, 5]\`, \`v\` in \`[2, 6]\`, \`vp\` in \`[2, 5]\` ensuring \`u * v !== u + v\`, \`u * v !== up * vp\`, and \`up * v + u * vp !== up * vp\` (if equal, nudge \`vp\`). Set \`h0 = u * v\`, \`hp = up * v + u * vp\`, \`bInt = h0 - hp * x0\`.
- Setup: Let \`h(x) = f(x)g(x)\`, where at \`x = x0\` we know \`f(x0) = u\`, \`f'(x0) = up\`, \`g(x0) = v\`, and \`g'(x0) = vp\`.
- Part (a) ("Evaluate the product value"): Compute \`h(x0) = f(x0)g(x0) = u * v\`. Catch \`u + v\` (added values instead of multiplying) and \`up * vp\` (multiplied derivatives instead of values). Format: \`evaluated-integer\`.
- Part (b) ("Apply the Product Rule"): Compute \`h'(x0) = f'(x0)g(x0) + f(x0)g'(x0) = up*v + u*vp\`. Catch \`up * vp\` (multiplied derivatives directly instead of using the Product Rule) and \`up * v\` (kept only one of the two Product Rule terms). Format: \`evaluated-integer\`.
- Part (c) ("Find the tangent line y-intercept"): Using \`h(x0)\` from Part (a) and slope \`h'(x0)\` from Part (b), find the \`y\`-intercept \`b = h(x0) - h'(x0)x0\` of the tangent line at \`x = x0\`. Catch \`h0 + hp * x0\` (added slope-times-input instead of subtracting) and \`h0\` (reported the curve height as the intercept). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13f:multistep:ms-t9-optimization-fenced-box",
    type: "wave13-t9-multistep",
    slug: "ms-t9-optimization-fenced-box",
    tier: 9,
    primaryNodeId: "related-rates-optimization",
    requiredNodeIds: ["related-rates-optimization", "derivative-applications", "perimeter-area"],
    estMinutes: 8,
    xpReward: 36,
    fileName: "msT9OptimizationFencedBox.ts",
    exportName: "createMsT9OptimizationFencedBoxGenerator",
    title: "Applied Optimization: Riverfront Enclosure",
    subtitle: "Solve A'(x) = 0 for optimal width, recover optimal length, and compute maximum enclosed area.",
    spec: `Sequential 3-part classic Calculus I optimization chain (all exact integers):
- Parameters: pick \`xOpt\` in \`[5, 14]\` (so \`2 * xOpt^2 > 6 * xOpt\` ALWAYS!), set \`L = 4 * xOpt\`, \`yOpt = 2 * xOpt\`, \`aMax = xOpt * yOpt = 2 * xOpt * xOpt\`.
- Setup: A rectangular garden uses \`L\` meters of fencing along three sides — two sides of length \`x\` and one side of length \`y\` opposite a straight river wall, so \`2x + y = L\`.
- Part (a) ("Find the optimal width x"): Express area \`A(x) = x(L - 2x)\` and solve \`A'(x) = 0\` for the optimal width \`x = xOpt = L / 4\`. Catch \`2 * xOpt\` (forgot the power-rule factor of two when differentiating) and \`L\` (returned total fencing instead of width). Format: \`evaluated-integer\`.
- Part (b) ("Find the optimal length y"): Substitute your optimal \`x\` into \`y = L - 2x\` to find \`y = 2 * xOpt\`. Catch \`xOpt\` (assumed the optimal three-sided enclosure is a square) and \`L - xOpt\` (subtracted only one width instead of two). Format: \`evaluated-integer\`.
- Part (c) ("Compute the maximum area"): Multiply your optimal dimensions to find \`A_{\\max} = xOpt * yOpt = 2 * xOpt^2\`. Catch \`xOpt * xOpt\` (squared width as if it were a square) and \`2 * (xOpt + yOpt)\` (computed full rectangle perimeter instead of area). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13f:multistep:ms-t9-ftc-area-average-value",
    type: "wave13-t9-multistep",
    slug: "ms-t9-ftc-area-average-value",
    tier: 9,
    primaryNodeId: "definite-integrals",
    requiredNodeIds: ["definite-integrals", "u-substitution-integrals", "perimeter-area"],
    estMinutes: 8,
    xpReward: 36,
    fileName: "msT9FtcAreaAverageValue.ts",
    exportName: "createMsT9FtcAreaAverageValueGenerator",
    title: "Fundamental Theorem of Calculus & Average Value",
    subtitle: "Find the antiderivative coefficient, evaluate the definite integral, and compute average value on [0, b].",
    spec: `Sequential 3-part chain on FTC definite integration and average value of a function (all exact integers):
- Parameters: pick \`k\` in \`[1, 4]\`, \`m\` in \`[2, 5]\`, \`b\` in \`[3, 6]\`. Function \`f(x) = (3k)x^2 + (2m)x\`, antiderivative \`F(x) = k*x^3 + m*x^2\`, integral \`I = k*b^3 + m*b^2\`, average value \`fAvg = k*b^2 + m*b\`, endpoint value \`fb = 3*k*b^2 + 2*m*b\`.
- Setup: Consider the continuous rate function \`f(x) = (3k)x^2 + (2m)x\` on the closed interval \`[0, b]\`.
- Part (a) ("Find the antiderivative cubic coefficient"): Find the antiderivative \`F(x) = A x^3 + B x^2\` with \`F(0) = 0\`. What is the exact integer coefficient \`A = k\` of \`x^3\`? Catch \`3 * k\` (forgot to divide by the new exponent) and \`6 * k\` (differentiated instead of integrating). Format: \`evaluated-integer\`.
- Part (b) ("Evaluate the definite integral"): Using FTC, compute \`\\int_0^b f(x)\\,dx = F(b) - F(0) = k b^3 + m b^2\`. Catch \`fb\` (evaluated \`f(b)\` instead of the antiderivative \`F(b)\`) and \`k * b * b * b\` (omitted the quadratic term). Format: \`evaluated-integer\`.
- Part (c) ("Find the average value on [0, b]"): Compute \`f_{\\text{avg}} = \\frac{1}{b}\\int_0^b f(x)\\,dx = k b^2 + m b\`. Catch \`I\` (forgot to divide the integral by interval width \`b\`) and \`fb\` (reported the right-endpoint value instead of the average). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave13f:multistep:ms-t9-mvt-concavity-inflection",
    type: "wave13-t9-multistep",
    slug: "ms-t9-mvt-concavity-inflection",
    tier: 9,
    primaryNodeId: "mean-value-theorem-curve-sketching",
    requiredNodeIds: ["mean-value-theorem-curve-sketching", "derivative-applications", "slope-intercept"],
    estMinutes: 8,
    xpReward: 36,
    fileName: "msT9MvtConcavityInflection.ts",
    exportName: "createMsT9MvtConcavityInflectionGenerator",
    title: "Mean Value Theorem & Cubic Inflection Synthesis",
    subtitle: "Compute the secant average rate, find the interior MVT point, and locate the inflection point.",
    spec: `Sequential 3-part chain on MVT and second-derivative concavity for a clean cubic (all exact integers):
- Parameters: pick \`h\` in \`[2, 6]\`, pick \`m\` in \`[3, 12]\` ensuring \`m !== h\` and \`m !== 2 * h\` and \`m !== 3 * h\`. Set \`b = 3 * h\`. Cubic \`g(x) = x^3 - (3h)x^2 + m*x\` on \`[0, 3h]\` has \`g(0) = 0\`, \`g(3h) = 3h*m\`, secant slope \`m\`, derivative \`g'(x) = 3x^2 - 6hx + m\`, interior MVT solution \`c = 2h\` strictly inside \`(0, 3h)\`, and second derivative \`g''(x) = 6x - 6h = 0\` giving inflection point \`x = h\`!
- Setup: Consider the cubic function \`g(x) = x^3 - (3h)x^2 + m*x\` on the closed interval \`[0, b]\` where \`b = 3h\`.
- Part (a) ("Compute the secant slope on [0, b]"): Evaluate \`\\frac{g(b) - g(0)}{b - 0}\`, which simplifies to exact integer \`m\`. Catch \`b * m\` (computed \`g(b) - g(0)\` without dividing by interval length \`b\`) and \`m + b\`. Format: \`evaluated-integer\`.
- Part (b) ("Find the interior MVT point c"): Solve \`g'(c) = m\` for the exact integer \`c\` strictly inside \`(0, b)\`, which is \`c = 2 * h\`. Catch \`h\` (halved the nonzero root) and \`b\` (reported the right endpoint instead of the interior MVT point). Format: \`evaluated-integer\`.
- Part (c) ("Locate the inflection point"): Solve \`g''(x) = 0\` to find the exact integer inflection coordinate \`x = h\`. Catch \`3 * h\` (forgot to divide by the leading second-derivative coefficient) and \`2 * h\` (confused the MVT tangent point with the inflection point). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
];
