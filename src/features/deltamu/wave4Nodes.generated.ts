import type { KnowledgeNode } from "./types";

/**
 * 27 Math Academy Wave 3 curriculum nodes (nodes #64..#90) compiled and validated by
 * `node scripts/colab-factory/integrate-wave3-wave4.mjs --apply`.
 */
export const WAVE4_KNOWLEDGE_NODES: readonly KnowledgeNode[] = [
  {
    "id": "absolute-value-equations",
    "title": "Absolute Value Equations & Inequalities",
    "shortTitle": "Abs. Value Eq & Ineq",
    "tier": 5,
    "domain": "linear-algebra",
    "targetSeconds": 45,
    "xpValue": 25,
    "prerequisites": [
      "signed-arithmetic",
      "multi-step-equations",
      "linear-inequalities"
    ],
    "idea": "Absolute value measures distance from zero, so equations split into two signed cases and inequalities become compound linear inequalities.",
    "calculusBridge": "Limits formalize closeness with distance inequalities $|x - a| < \\delta$ and $|f(x) - L| < \\varepsilon$.",
    "formula": "|x - a| = c \\iff x = a \\pm c",
    "workedExamples": [
      {
        "title": "Larger root by distance",
        "prompt": "Solve $|x - 3| = 5$ and give the larger solution.",
        "steps": [
          "The solutions are distance five from three.",
          "Add five to get eight, or subtract five to get negative two.",
          "The larger solution is eight."
        ],
        "answer": "8",
        "revealPrompt": "Reveal the larger root"
      },
      {
        "title": "Isolate before splitting",
        "prompt": "Solve $2|3x - 6| + 4 = 16$ and give the sum of the two solutions.",
        "steps": [
          "Subtract four and divide by two to get $|3x - 6| = 6$.",
          "Split into $3x - 6 = 6$ and $3x - 6 = -6$.",
          "The solutions are four and zero, whose sum is four."
        ],
        "answer": "4",
        "revealPrompt": "Reveal the sum"
      }
    ]
  },
  {
    "id": "counting-permutations-combinations",
    "title": "Counting Principle, Permutations & Combinations",
    "shortTitle": "Permutations & Combos",
    "tier": 6,
    "domain": "geometry-data",
    "targetSeconds": 50,
    "xpValue": 25,
    "prerequisites": [
      "stats-probability",
      "multi-digit-ops",
      "fraction-mul-div"
    ],
    "idea": "Counting builds from $P(n, k) = \\frac{n!}{(n-k)!}$ for ordered choices and $\\binom{n}{k}$ for unordered choices, then multiplies independent choices.",
    "calculusBridge": "Binomial coefficients $\\binom{n}{k}$ appear directly in the Leibniz rule for higher derivatives and Taylor expansions.",
    "formula": "P(n, k) = \\frac{n!}{(n-k)!}, \\quad \\binom{n}{k} = \\frac{n!}{k!(n-k)!}",
    "workedExamples": [
      {
        "title": "Arrange five books in a row",
        "prompt": "How many ways can $5$ distinct books be arranged in a row?",
        "steps": [
          "Fill the first position in $5$ ways.",
          "Fill the second position in $4$ ways, then $3$, $2$, and $1$ ways.",
          "Multiply: $5 \\times 4 \\times 3 \\times 2 \\times 1 = 120$."
        ],
        "answer": "120",
        "revealPrompt": "Reveal the arrangement count"
      },
      {
        "title": "Choose a committee",
        "prompt": "How many ways can $3$ students be chosen from $8$ students for a committee?",
        "steps": [
          "Count ordered triples: $P(8, 3) = 8 \\times 7 \\times 6$.",
          "Divide by the rearrangements of the chosen triple: $3! = 6$.",
          "Compute $\\frac{8 \\times 7 \\times 6}{6} = 56$."
        ],
        "answer": "56",
        "revealPrompt": "Reveal the committee count"
      }
    ]
  },
  {
    "id": "completing-the-square",
    "title": "Completing the Square & Vertex Form",
    "shortTitle": "Completing the Square",
    "tier": 7,
    "domain": "algebra-2",
    "targetSeconds": 55,
    "xpValue": 30,
    "prerequisites": [
      "factoring-quadratics",
      "quadratic-formula"
    ],
    "idea": "By halving the linear coefficient and adding its square, a quadratic $x^2+bx$ becomes a perfect square, revealing the vertex $(h,k)$ in vertex form.",
    "calculusBridge": "Writing $y = a(x - h)^2 + k$ locates the vertex where the derivative $y' = 2a(x - h)$ crosses zero.",
    "formula": "y = a(x-h)^2 + k,\\ h = -\\frac{b}{2a},\\ k = c - \\frac{b^2}{4a}",
    "workedExamples": [
      {
        "title": "Even linear coefficient",
        "prompt": "Find $c$ so that $x^2 + 6x + c$ is a perfect square.",
        "steps": [
          "Halve the linear coefficient: $6/2 = 3$.",
          "Square the result: $3^2 = 9$.",
          "Therefore $c = 9$."
        ],
        "answer": "9",
        "revealPrompt": "Reveal answer"
      },
      {
        "title": "Vertex form with leading coefficient one",
        "prompt": "Rewrite $y = x^2 + 6x + 7$ in vertex form and give the vertex.",
        "steps": [
          "Halve $6$ to get $3$ and square it to get $9$.",
          "Write $y = (x+3)^2 - 9 + 7$.",
          "Simplify to $y = (x+3)^2 - 2$, so the vertex is $(-3, -2)$."
        ],
        "answer": "(-3, -2)",
        "revealPrompt": "Reveal answer"
      }
    ]
  },
  {
    "id": "polynomial-division-roots",
    "title": "Polynomial Division, Remainder & Factor Theorems",
    "shortTitle": "Poly Division & Roots",
    "tier": 7,
    "domain": "algebra-2",
    "targetSeconds": 60,
    "xpValue": 30,
    "prerequisites": [
      "polynomial-operations",
      "factoring-quadratics"
    ],
    "idea": "Evaluating a polynomial at a root gives the remainder on division by a linear factor, and a zero remainder means that linear factor divides the polynomial.",
    "calculusBridge": "Factoring a polynomial via $P(x) = (x - r)Q(x)$ cancels $0/0$ limits and splits rational integrands into partial fractions.",
    "formula": "P(x) = (x - r)Q(x) + P(r)",
    "workedExamples": [
      {
        "title": "Remainder for a cubic",
        "prompt": "Find the remainder when $P(x) = x^3 - 2x^2 + 3x - 4$ is divided by $x - 2$.",
        "steps": [
          "By the Remainder Theorem, the remainder is $P(2)$.",
          "Substitute $x = 2$: $8 - 8 + 6 - 4$.",
          "Simplify to get the remainder."
        ],
        "answer": "2",
        "revealPrompt": "Reveal the remainder"
      },
      {
        "title": "Divide a cubic by a linear factor",
        "prompt": "Divide $P(x) = x^3 + 2x^2 - 3x - 10$ by $x - 2$ using synthetic division. Give the quotient polynomial.",
        "steps": [
          "Write coefficients in order: $1$, $2$, $-3$, $-10$.",
          "Bring down $1$, multiply by $2$, add, and repeat to get quotient coefficients $1$, $4$, $5$ with remainder $0$.",
          "The quotient has degree one less than the dividend."
        ],
        "answer": "x^2 + 4x + 5",
        "revealPrompt": "Reveal the quotient"
      }
    ]
  },
  {
    "id": "binomial-probability-theorem",
    "title": "Binomial Theorem & Binomial Distributions",
    "shortTitle": "Binomial Theorem/Dist",
    "tier": 7,
    "domain": "algebra-2",
    "targetSeconds": 60,
    "xpValue": 30,
    "prerequisites": [
      "counting-permutations-combinations",
      "polynomial-operations",
      "conditional-probability-bayes"
    ],
    "idea": "Use binomial coefficients to expand powers and to count equally likely arrangements of successes and failures.",
    "calculusBridge": "Expanding $(x + h)^n = \\sum_{k=0}^n \\binom{n}{k} x^{n-k} h^k$ proves the power rule $\\frac{d}{dx}x^n = nx^{n-1}$.",
    "formula": "P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}",
    "workedExamples": [
      {
        "title": "Coefficient of $x^2$ in $(x + 3)^5$",
        "prompt": "Find the coefficient of $x^2$ in $(x + 3)^5$.",
        "steps": [
          "Use $\\binom{5}{2} a^{5-2}$ with $a = 3$.",
          "Compute $\\binom{5}{2} = 10$ and $3^3 = 27$.",
          "Multiply to get $270$."
        ],
        "answer": "270",
        "revealPrompt": "Reveal the coefficient"
      },
      {
        "title": "Probability of exactly two successes in four trials",
        "prompt": "Find $P(X = 2)$ when $n = 4$ and $p = \\frac{1}{2}$.",
        "steps": [
          "Use $\\binom{4}{2} p^2 (1-p)^2$.",
          "Compute $\\binom{4}{2} = 6$ and $p^2(1-p)^2 = \\frac{1}{16}$.",
          "Multiply to get $\\frac{6}{16} = \\frac{3}{8}$."
        ],
        "answer": "3/8",
        "revealPrompt": "Reveal the probability"
      }
    ]
  },
  {
    "id": "conditional-probability-bayes",
    "title": "Conditional Probability, Independence & Bayes' Theorem",
    "shortTitle": "Conditional & Bayes",
    "tier": 7,
    "domain": "algebra-2",
    "targetSeconds": 60,
    "xpValue": 30,
    "prerequisites": [
      "stats-probability",
      "counting-permutations-combinations",
      "fraction-mul-div"
    ],
    "idea": "Conditioning restricts the sample space, dependent draws update counts after each draw, and Bayes' theorem reverses conditioning by weighting likelihoods with priors.",
    "calculusBridge": "Conditional ratio $P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}$ becomes a ratio of integrals over restricted regions in continuous probability.",
    "formula": "P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}",
    "workedExamples": [
      {
        "title": "Conditional probability from a contingency table",
        "prompt": "A class has thirty students. Sixteen students who passed a quiz also attended tutoring. Twenty students attended tutoring in total. Find $P(\\text{passed} \\mid \\text{tutoring})$ as a simplified fraction.",
        "steps": [
          "Identify the conditioning event: tutoring, with count twenty.",
          "Use $P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{16}{20}$.",
          "Simplify $\\frac{16}{20} = \\frac{4}{5}$."
        ],
        "answer": "4/5",
        "revealPrompt": "Restrict the denominator to the conditioning event, then simplify the ratio of counts."
      },
      {
        "title": "Two red marbles without replacement",
        "prompt": "A bag has six red marbles and four blue marbles. Two marbles are drawn without replacement. Find the probability that both marbles are red as a simplified fraction.",
        "steps": [
          "First draw: $P(\\text{red}) = \\frac{6}{10}$.",
          "Given the first marble was red, five red marbles remain out of nine total: $P(\\text{red} \\mid \\text{red}) = \\frac{5}{9}$.",
          "Multiply dependent probabilities: $\\frac{6}{10} \\times \\frac{5}{9} = \\frac{30}{90} = \\frac{1}{3}$."
        ],
        "answer": "1/3",
        "revealPrompt": "Update both counts after the first draw, then multiply by the multiplication rule."
      }
    ]
  },
  {
    "id": "conic-sections",
    "title": "Conic Sections: Parabolas, Ellipses & Hyperbolas",
    "shortTitle": "Conic Sections",
    "tier": 8,
    "domain": "trig-precalc",
    "targetSeconds": 65,
    "xpValue": 35,
    "prerequisites": [
      "completing-the-square",
      "distance-midpoint",
      "circles"
    ],
    "idea": "Quadratic graphs in two variables form conics whose center or vertex comes from completing the square. The lengths $a$, $b$, and $c$ then fix size, opening direction, and eccentricity.",
    "calculusBridge": "Implicit differentiation on curves like $\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1$ yields tangent slopes and curvature without solving for $y$.",
    "formula": "\\frac{(x-h)^2}{a^2} + \\frac{(y-k)^2}{b^2} = 1",
    "workedExamples": [
      {
        "title": "Focus from standard form",
        "prompt": "For the parabola $(x - 2)^2 = 12(y + 1)$, find the focus as an ordered pair.",
        "steps": [
          "Write $4p = 12$, so $p = 3$.",
          "The vertex is $(2, -1)$.",
          "Move up by $p$ to get the focus $(2, 2)$."
        ],
        "answer": "(2, 2)",
        "revealPrompt": "Reveal the focus"
      },
      {
        "title": "Focal distance from semiaxes",
        "prompt": "For the ellipse $\\frac{x^2}{25} + \\frac{y^2}{16} = 1$, find the focal distance $c$.",
        "steps": [
          "Identify $a = 5$ and $b = 4$.",
          "Compute $c^2 = 25 - 16 = 9$.",
          "Take the positive square root to get $c = 3$."
        ],
        "answer": "3",
        "revealPrompt": "Reveal focal distance"
      }
    ]
  },
  {
    "id": "law-of-sines-cosines",
    "title": "Law of Sines, Law of Cosines & Triangle Area",
    "shortTitle": "Law of Sines/Cosines",
    "tier": 8,
    "domain": "trig-precalc",
    "targetSeconds": 65,
    "xpValue": 35,
    "prerequisites": [
      "right-triangle-trig",
      "unit-circle-radians",
      "angles-triangles",
      "similar-triangles"
    ],
    "idea": "The Law of Sines links each side to $\\sin$ of its opposite angle, while the Law of Cosines extends $a^2 + b^2 = c^2$ to any triangle. Together they recover unknown sides and areas from mixed data.",
    "calculusBridge": "Trigonometric ratios $\\sin\\theta$ and $\\cos\\theta$ feed directly into vector decompositions, polar curves, and calculus integrals.",
    "formula": "A = \\frac{1}{2}ab\\sin C, \\quad \\frac{a}{\\sin A} = \\frac{b}{\\sin B}, \\quad c^2 = a^2 + b^2 - 2ab\\cos C",
    "workedExamples": [
      {
        "title": "Area at sixty degrees",
        "prompt": "Find the area of a triangle with sides $a = 6$, $b = 8$, and included angle $C = 60^\\circ$.",
        "steps": [
          "Use $A = \\frac{1}{2}ab\\sin C$.",
          "Substitute $\\sin 60^\\circ = \\frac{\\sqrt{3}}{2}$.",
          "Compute $A = \\frac{1}{2} \\cdot 6 \\cdot 8 \\cdot \\frac{\\sqrt{3}}{2} = 12\\sqrt{3}$.",
          "The exact area is $12\\sqrt{3}$ square units."
        ],
        "answer": "12*sqrt(3)",
        "revealPrompt": "Reveal the exact area"
      },
      {
        "title": "Cosine from three sides",
        "prompt": "A triangle has sides $a = 5$, $b = 6$, and opposite side $c = 7$. Find $\\cos C$.",
        "steps": [
          "Use $c^2 = a^2 + b^2 - 2ab\\cos C$.",
          "Substitute the side lengths: $49 = 25 + 36 - 60\\cos C$.",
          "Solve to get $\\cos C = \\frac{12}{60} = \\frac{1}{5}$.",
          "The exact cosine value is $\\frac{1}{5}$."
        ],
        "answer": "1/5",
        "revealPrompt": "Reveal the exact cosine value"
      }
    ]
  },
  {
    "id": "parametric-polar-curves",
    "title": "Parametric Equations & Polar Coordinates",
    "shortTitle": "Parametric & Polar",
    "tier": 8,
    "domain": "trig-precalc",
    "targetSeconds": 60,
    "xpValue": 35,
    "prerequisites": [
      "vectors-polar-intro",
      "trig-identities-equations",
      "unit-circle-radians"
    ],
    "idea": "Connect polar and parametric descriptions of curves by converting coordinates and eliminating parameters.",
    "calculusBridge": "Parametric slope uses the chain-rule quotient $\\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}$, and polar area integrates $\\frac{1}{2}r^2\\,d\\theta$.",
    "formula": "x = r\\cos\\theta, \\quad y = r\\sin\\theta, \\quad \\frac{dy}{dx} = \\frac{dy/dt}{dx/dt}",
    "workedExamples": [
      {
        "title": "Convert (3, pi/3)",
        "prompt": "Convert the polar point with radius 3 and angle pi/3 to Cartesian coordinates.",
        "steps": [
          "Use $x = r \\cos(\\theta)$ and $y = r \\sin(\\theta)$.",
          "Substitute $r = 3$ and $\\theta = \\pi/3$.",
          "Evaluate $\\cos(\\pi/3) = 1/2$ and $\\sin(\\pi/3) = \\sqrt{3}/2$.",
          "Compute $x = 3 \\cdot 1/2 = 3/2$ and $y = 3 \\cdot \\sqrt{3}/2$."
        ],
        "answer": "(3/2, 3*sqrt(3)/2)",
        "revealPrompt": "Reveal the Cartesian ordered pair."
      },
      {
        "title": "Eliminate t from x = 2t + 1 and y = 2t + 3",
        "prompt": "Given $x = 2t + 1$ and $y = 2t + 3$, eliminate t and write y as a function of x.",
        "steps": [
          "Solve the first equation for t: $t = (x - 1)/2$.",
          "Substitute into the second equation: $y = 2((x - 1)/2) + 3$.",
          "Simplify to $y = x - 1 + 3$.",
          "The resulting equation is $y = x + 2$."
        ],
        "answer": "y = x + 2",
        "revealPrompt": "Reveal the eliminated equation."
      }
    ]
  },
  {
    "id": "expected-value-variance",
    "title": "Random Variables, Expected Value & Variance",
    "shortTitle": "Expected Value & Var",
    "tier": 8,
    "domain": "trig-precalc",
    "targetSeconds": 65,
    "xpValue": 35,
    "prerequisites": [
      "conditional-probability-bayes",
      "binomial-probability-theorem",
      "sequences-series"
    ],
    "idea": "$E[X]$ is the probability-weighted average of outcomes, and $\\mathrm{Var}(X)$ measures squared spread around that average.",
    "calculusBridge": "Discrete expectation $\\sum x_i p_i$ generalizes directly to the continuous integral $\\int x f(x)\\,dx$.",
    "formula": "E[X] = \\sum_i x_i p_i, \\quad \\mathrm{Var}(X) = E[X^2] - (E[X])^2",
    "workedExamples": [
      {
        "title": "Three-outcome average",
        "prompt": "A random variable takes values $0$, $2$, and $4$ with probabilities $\\frac{1}{2}$, $\\frac{1}{3}$, and $\\frac{1}{6}$. Find $E[X]$.",
        "steps": [
          "Multiply each value by its probability.",
          "Add the three products.",
          "Simplify the resulting fraction."
        ],
        "answer": "11/6",
        "revealPrompt": "Reveal the weighted sum to check your fraction."
      },
      {
        "title": "Binomial variance",
        "prompt": "For a binomial distribution with $n = 8$ trials and success probability $p = \\frac{1}{4}$, find $\\mathrm{Var}(X)$.",
        "steps": [
          "Use $\\mathrm{Var}(X) = np(1-p)$.",
          "Substitute $p = \\frac{1}{4}$ and $1-p = \\frac{3}{4}$.",
          "Multiply to obtain a simplified fraction."
        ],
        "answer": "3/2",
        "revealPrompt": "Reveal the binomial variance calculation."
      }
    ]
  },
  {
    "id": "logic-sets-proofs",
    "title": "Sets, Inclusion-Exclusion & Mathematical Induction",
    "shortTitle": "Sets & Induction",
    "tier": 8,
    "domain": "trig-precalc",
    "targetSeconds": 60,
    "xpValue": 35,
    "prerequisites": [
      "sequences-series",
      "counting-permutations-combinations",
      "algebra-expressions"
    ],
    "idea": "Count unions without double-counting by subtracting overlaps, and prove sum formulas by induction: check a base case, then show each step from $n$ to $n+1$.",
    "calculusBridge": "Induction and quantifiers underpin rigorous $\\varepsilon$-$\\delta$ limit proofs and infinite series convergence arguments.",
    "formula": "|A \\cup B| = |A| + |B| - |A \\cap B|, \\quad |\\mathcal{P}(S)| = 2^n",
    "workedExamples": [
      {
        "title": "Union of Two Clubs",
        "prompt": "A class has $28$ students in chess club and $22$ in art club. If $9$ students are in both clubs, how many students are in at least one club?",
        "steps": [
          "Add the two club sizes: $28 + 22 = 50$.",
          "Subtract the overlap counted twice: $50 - 9 = 41$.",
          "The union has $41$ students."
        ],
        "answer": "41",
        "revealPrompt": "Reveal the inclusion-exclusion calculation"
      },
      {
        "title": "Multiples Up to a Bound",
        "prompt": "How many integers from $1$ to $30$ inclusive are divisible by $2$, $3$, or $5$?",
        "steps": [
          "Count singles: $\\lfloor 30/2 \\rfloor = 15$, $\\lfloor 30/3 \\rfloor = 10$, and $\\lfloor 30/5 \\rfloor = 6$.",
          "Subtract pairwise overlaps for multiples of $6$, $10$, and $15$: $5 + 3 + 2 = 10$.",
          "Add back the triple overlap for multiples of $30$: $1$. The total is $15 + 10 + 6 - 10 + 1 = 22$."
        ],
        "answer": "22",
        "revealPrompt": "Reveal the three-set count"
      }
    ]
  },
  {
    "id": "modular-arithmetic-number-theory",
    "title": "Divisibility, Euclidean Algorithm & Modular Arithmetic",
    "shortTitle": "Modular Arithmetic",
    "tier": 8,
    "domain": "trig-precalc",
    "targetSeconds": 60,
    "xpValue": 35,
    "prerequisites": [
      "factors-multiples",
      "signed-arithmetic",
      "logic-sets-proofs"
    ],
    "idea": "Reduce integers to least nonnegative residues and use cycles, Fermat's Little Theorem, and the Extended Euclidean Algorithm to compute powers and modular inverses.",
    "calculusBridge": "Residue wrap-around $a \\bmod m$ mirrors periodic angle reduction $\\theta \\bmod 2\\pi$ in trigonometry and Fourier analysis.",
    "formula": "a \\equiv r \\pmod{m}, \\quad 0 \\le r < m",
    "workedExamples": [
      {
        "title": "Sum of a negative and a positive integer modulo six",
        "prompt": "Find $(-19 + 27) \\bmod 6$.",
        "steps": [
          "Add first: $-19 + 27 = 8$.",
          "Divide by $6$: $8 = 6 + 2$.",
          "The least nonnegative residue is $2$."
        ],
        "answer": "2",
        "revealPrompt": "Add, then subtract multiples of the modulus until the result lies between zero and the modulus."
      },
      {
        "title": "A power of two modulo five",
        "prompt": "Compute $2^7 \\bmod 5$.",
        "steps": [
          "Reduce the base: $2 \\bmod 5 = 2$.",
          "Use the cycle $2, 4, 3, 1$ for powers one through four.",
          "Since $7 = 4 + 3$, $2^7 \\equiv 2^3 = 8 \\equiv 3 \\pmod 5$."
        ],
        "answer": "3",
        "revealPrompt": "Find the cycle length, reduce the exponent modulo that length, then evaluate the smaller power."
      }
    ]
  },
  {
    "id": "mean-value-theorem-curve-sketching",
    "title": "Mean Value Theorem, Concavity & Inflection Points",
    "shortTitle": "MVT & Concavity",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 65,
    "xpValue": 35,
    "prerequisites": [
      "limits-continuity",
      "derivative-applications"
    ],
    "idea": "Use the Mean Value Theorem to locate a point where the derivative equals the secant slope, then use the second derivative to find concavity changes and inflection points.",
    "formula": "f'(c) = \\frac{f(b) - f(a)}{b - a}",
    "workedExamples": [
      {
        "title": "Quadratic on a short interval",
        "prompt": "Find c in (1, 3) guaranteed by the Mean Value Theorem for f(x) = x^2.",
        "steps": [
          "Compute the secant slope: (f(3) - f(1)) / (3 - 1) = (9 - 1) / 2 = 4.",
          "Differentiate: f'(x) = 2x.",
          "Set 2c = 4 and solve to get c = 2."
        ],
        "answer": "2",
        "revealPrompt": "Reveal the interior point"
      },
      {
        "title": "Cubic inflection point",
        "prompt": "Find the x-coordinate of the inflection point of f(x) = 2x^3 + 3x^2 - 5x + 1.",
        "steps": [
          "Differentiate twice: f'(x) = 6x^2 + 6x - 5 and f''(x) = 12x + 6.",
          "Set f''(x) = 0: 12x + 6 = 0.",
          "Solve to get x = -1/2."
        ],
        "answer": "-1/2",
        "revealPrompt": "Reveal the inflection x-coordinate"
      }
    ]
  },
  {
    "id": "linear-approximation-differentials",
    "title": "Linear Approximation, Differentials & Newton's Method",
    "shortTitle": "Linear Approx & Newton",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 65,
    "xpValue": 35,
    "prerequisites": [
      "derivatives-power-chain",
      "slope-intercept",
      "derivative-applications"
    ],
    "idea": "Use a tangent line to estimate nearby values, interpret the derivative as a differential for small changes, and iterate Newton's method.",
    "formula": "L(x) = f(a) + f'(a)(x - a)",
    "workedExamples": [
      {
        "title": "Linearize $f(x) = x^2$ at $a = 3$",
        "prompt": "Use the tangent line to estimate $f\\left(\\frac{31}{10}\\right)$ for $f(x) = x^2$ at $a = 3$.",
        "steps": [
          "Find $f(3) = 9$ and $f'(3) = 6$.",
          "Write $L(x) = 9 + 6(x - 3)$.",
          "Evaluate at $x = \\frac{31}{10}$ to get $\\frac{48}{5}$."
        ],
        "answer": "48/5",
        "revealPrompt": "Reveal the tangent-line estimate."
      },
      {
        "title": "Estimate a volume change for a sphere",
        "prompt": "A sphere has radius $r = 2$. Estimate the change in volume when the radius increases by $\\frac{1}{10}$ using differentials.",
        "steps": [
          "Write $V(s) = \\frac{4}{3}\\pi s^3$, so $V'(s) = 4\\pi s^2$.",
          "Evaluate at $s = 2$ and multiply by $\\frac{1}{10}$."
        ],
        "answer": "8pi/5",
        "revealPrompt": "Reveal the differential estimate."
      }
    ]
  },
  {
    "id": "integration-by-parts",
    "title": "Integration by Parts (LIATE & Tabular Method)",
    "shortTitle": "Integration by Parts",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 75,
    "xpValue": 40,
    "prerequisites": [
      "u-substitution-integrals",
      "product-quotient-rules",
      "exponentials-logarithms"
    ],
    "idea": "Integration by parts reverses the product rule: differentiate one factor and integrate the other, then subtract a simpler integral. LIATE and tabular bookkeeping guide repeated choices.",
    "formula": "\\int u \\, dv = uv - \\int v \\, du",
    "workedExamples": [
      {
        "title": "Scaling a known exponential integral",
        "prompt": "Evaluate $\\int_0^1 3x e^x \\, dx$ using integration by parts.",
        "steps": [
          "Set $u = 3x$ and $dv = e^x \\, dx$, so $du = 3 \\, dx$ and $v = e^x$.",
          "Apply the formula to get $3x e^x - 3\\int_0^1 e^x \\, dx$.",
          "Evaluate from $0$ to $1$ and simplify to $3$."
        ],
        "answer": "3",
        "revealPrompt": "Reveal the boundary evaluation"
      },
      {
        "title": "A rate-two exponential integral",
        "prompt": "Evaluate $\\int_0^1 x e^{2x} \\, dx$ using integration by parts.",
        "steps": [
          "Set $u = x$ and $dv = e^{2x} \\, dx$, so $du = dx$ and $v = e^{2x} / 2$.",
          "Apply the formula to get $x e^{2x} / 2 - \\int_0^1 e^{2x} / 2 \\, dx$, then integrate the remaining exponential.",
          "Evaluate the antiderivative $e^{2x} (2x - 1) / 4$ from $0$ to $1$ and simplify."
        ],
        "answer": "(e^2 * (2 - 1) + 1) / 4",
        "revealPrompt": "Reveal the simplified exact value"
      }
    ]
  },
  {
    "id": "partial-fractions-integration",
    "title": "Integration by Partial Fractions",
    "shortTitle": "Partial Fractions",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 75,
    "xpValue": 40,
    "prerequisites": [
      "u-substitution-integrals",
      "rational-radical-expressions",
      "polynomial-division-roots",
      "linear-systems"
    ],
    "idea": "Split a rational integrand into simpler fractions, integrate term by term, and combine exact logarithmic and rational results.",
    "formula": "\\frac{px+q}{(x-r_1)(x-r_2)} = \\frac{A}{x-r_1} + \\frac{B}{x-r_2}",
    "workedExamples": [
      {
        "title": "Find A for \\frac{3x+4}{(x-1)(x-3)}",
        "prompt": "Use cover-up at x equals one to find A in \\frac{3x+4}{(x-1)(x-3)} = \\frac{A}{x-1} + \\frac{B}{x-3}.",
        "steps": [
          "Cover the factor x minus one and substitute x equals one.",
          "Compute three times one plus four, giving seven.",
          "Divide by one minus three, giving negative seven halves."
        ],
        "answer": "-7/2",
        "revealPrompt": "Reveal the cover-up value"
      },
      {
        "title": "Evaluate \\int_3^6 \\frac{1}{x(x-2)}\\,dx",
        "prompt": "Evaluate the definite integral exactly, with no plus constant term.",
        "steps": [
          "Write the integrand as one half times the difference of reciprocals for x minus two and x.",
          "Integrate to obtain one half times negative ln absolute x plus ln absolute x minus two.",
          "Evaluate from three to six and simplify using logarithm rules."
        ],
        "answer": "ln(2)",
        "revealPrompt": "Reveal the exact logarithmic value"
      }
    ]
  },
  {
    "id": "trig-integrals-substitution",
    "title": "Trigonometric Integrals & Trigonometric Substitution",
    "shortTitle": "Trig Integrals & Sub",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 80,
    "xpValue": 40,
    "prerequisites": [
      "u-substitution-integrals",
      "trig-identities-equations",
      "right-triangle-trig"
    ],
    "idea": "Odd powers reduce by peeling one factor for substitution, even powers yield to half-angle identities, and radicands of the form $\\sqrt{a^2-x^2}$ or $a^2+x^2$ invite a right-triangle trig substitution.",
    "formula": "\\sin^2 x = \\frac{1 - \\cos(2x)}{2}, \\quad x = a\\sin\\theta \\implies \\sqrt{a^2 - x^2} = a\\cos\\theta",
    "workedExamples": [
      {
        "title": "Odd power with substitution",
        "prompt": "Evaluate $\\int_0^{\\pi/2} \\sin^3(x)\\,dx$.",
        "steps": [
          "Write $\\sin^3(x)=\\sin^2(x)\\sin(x)=(1-\\cos^2(x))\\sin(x)$.",
          "Set $u=\\cos(x)$, so $du=-\\sin(x)\\,dx$ and the endpoints become $u=1$ and $u=0$.",
          "Integrate $-\\int_1^0 (1-u^2)\\,du = \\int_0^1 (1-u^2)\\,du = \\frac{2}{3}$."
        ],
        "answer": "2/3",
        "revealPrompt": "Peel one sine and substitute the cosine."
      },
      {
        "title": "Even power over a full period",
        "prompt": "Evaluate $\\int_0^{\\pi} 4\\sin^2(x)\\,dx$.",
        "steps": [
          "Use $\\sin^2(x)=\\frac{1-\\cos(2x)}{2}$, giving $2-2\\cos(2x)$.",
          "Integrate term by term over the interval from zero to pi.",
          "The cosine term integrates to a sine term that vanishes at both endpoints, leaving $2\\pi$."
        ],
        "answer": "2*pi",
        "revealPrompt": "Apply the half-angle identity first."
      }
    ]
  },
  {
    "id": "improper-integrals",
    "title": "Improper Integrals & Convergence",
    "shortTitle": "Improper Integrals",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 70,
    "xpValue": 40,
    "prerequisites": [
      "definite-integrals",
      "u-substitution-integrals",
      "lhopital-indeterminate-limits"
    ],
    "idea": "An improper integral replaces an infinite limit or singular endpoint by a limit of definite integrals, as in $\\int_1^\\infty \\frac{c}{x^p}\\,dx$. It converges when the limit is finite, as for powers, exponentials, and arctangents.",
    "formula": "\\int_1^{\\infty} \\frac{c}{x^p}\\,dx = \\frac{c}{p-1}\\;(p>1), \\quad \\int_0^{\\infty} \\frac{a}{x^2+b^2}\\,dx = \\frac{a\\pi}{2b}",
    "workedExamples": [
      {
        "title": "Power decay from one to infinity",
        "prompt": "Evaluate $\\int_1^\\infty \\frac{6}{x^4}\\,dx$.",
        "steps": [
          "Write the antiderivative as $-2x^{-3}$.",
          "Evaluate from $1$ to a finite bound $B$.",
          "Let $B$ tend to infinity, leaving $2$."
        ],
        "answer": "2",
        "revealPrompt": "Reveal the power integral"
      },
      {
        "title": "Exponential decay from zero to infinity",
        "prompt": "Evaluate $\\int_0^\\infty 5e^{-2x}\\,dx$.",
        "steps": [
          "Write the antiderivative as $-\\frac{5}{2}e^{-2x}$.",
          "Evaluate from $0$ to a finite bound $B$.",
          "Let $B$ tend to infinity, leaving $\\frac{5}{2}$."
        ],
        "answer": "5/2",
        "revealPrompt": "Reveal the exponential integral"
      }
    ]
  },
  {
    "id": "area-between-curves-volumes",
    "title": "Area Between Curves & Volumes of Revolution",
    "shortTitle": "Areas & Volumes",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 75,
    "xpValue": 40,
    "prerequisites": [
      "definite-integrals",
      "u-substitution-integrals",
      "circles",
      "surface-area-volume"
    ],
    "idea": "Integrate the vertical gap between curves for area, then integrate circular cross-sectional areas for volumes of revolution.",
    "formula": "A = \\int_a^b (f(x) - g(x))\\,dx, \\quad V = \\pi \\int_a^b \\left(R(x)^2 - r(x)^2\\right)dx",
    "workedExamples": [
      {
        "title": "Line above a parabola on a unit interval",
        "prompt": "Find the area between $y = 2x$ and $y = x^2$ on $[0, 1]$.",
        "steps": [
          "Confirm the line lies above the parabola on the interval.",
          "Integrate the gap: $\\int_0^1 (2x - x^2)\\,dx = [x^2 - x^3/3]_0^1$.",
          "Evaluate: $1 - 1/3 = 2/3$."
        ],
        "answer": "2/3",
        "revealPrompt": "Which curve is on top, and why does that determine the order of subtraction?"
      },
      {
        "title": "Volume from a line through the origin",
        "prompt": "Find the volume generated by rotating $y = 2x$ about the $x$-axis for $0 \\le x \\le 1$.",
        "steps": [
          "Use radius $r = 2x$ and disk area $\\pi r^2$.",
          "Integrate: $V = \\pi \\int_0^1 (2x)^2\\,dx = \\pi \\int_0^1 4x^2\\,dx$.",
          "Evaluate: $V = \\pi [4x^3/3]_0^1 = 4\\pi/3$."
        ],
        "answer": "4*pi/3",
        "revealPrompt": "Why must the radius be squared before integrating?"
      }
    ]
  },
  {
    "id": "infinite-series-convergence",
    "title": "Infinite Series & Convergence Tests",
    "shortTitle": "Infinite Series",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 70,
    "xpValue": 40,
    "prerequisites": [
      "sequences-series",
      "limits-continuity",
      "improper-integrals",
      "lhopital-indeterminate-limits"
    ],
    "idea": "Determine exact sums for geometric and telescoping series and use the ratio test to find limits and radii of convergence.",
    "formula": "\\sum_{n=0}^{\\infty} a r^n = \\frac{a}{1-r} \\text{ for } |r| < 1",
    "workedExamples": [
      {
        "title": "Sum of a geometric series",
        "prompt": "Find $\\sum_{n=0}^{\\infty} 8 \\left(\\frac{1}{4}\\right)^n$.",
        "steps": [
          "Identify $a = 8$ and $r = \\frac{1}{4}$.",
          "Since $|r| < 1$, use $\\frac{a}{1-r}$.",
          "Compute $\\frac{8}{1-\\frac{1}{4}} = \\frac{8}{\\frac{3}{4}} = \\frac{32}{3}$."
        ],
        "answer": "32/3",
        "revealPrompt": "Reveal the geometric sum"
      },
      {
        "title": "Sum of a telescoping series",
        "prompt": "Find $\\sum_{n=1}^{\\infty} \\left(\\frac{2}{n} - \\frac{2}{n+3}\\right)$.",
        "steps": [
          "Write the partial sum and cancel overlapping terms.",
          "The surviving terms are $2 + \\frac{2}{2} + \\frac{2}{3}$.",
          "Compute $2 + 1 + \\frac{2}{3} = \\frac{11}{3}$."
        ],
        "answer": "11/3",
        "revealPrompt": "Reveal the telescoping sum"
      }
    ]
  },
  {
    "id": "taylor-maclaurin-series",
    "title": "Taylor & Maclaurin Polynomials and Power Series",
    "shortTitle": "Taylor Series",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 75,
    "xpValue": 40,
    "prerequisites": [
      "infinite-series-convergence",
      "derivatives-power-chain",
      "linear-approximation-differentials"
    ],
    "idea": "A Taylor polynomial approximates a smooth function near a center using its derivatives there. When the center is zero it becomes a Maclaurin polynomial, and letting the degree grow gives a power series.",
    "formula": "P_n(x) = \\sum_{k=0}^{n} \\frac{f^{(k)}(a)}{k!} (x-a)^k",
    "workedExamples": [
      {
        "title": "Degree-two Maclaurin polynomial for an exponential",
        "prompt": "Find the degree-two Maclaurin polynomial $P_2(x)$ of $e^{2x}$.",
        "steps": [
          "Differentiate to get $f(x) = e^{2x}$, $f'(x) = 2e^{2x}$, and $f''(x) = 4e^{2x}$.",
          "Evaluate at zero: $f(0) = 1$, $f'(0) = 2$, and $f''(0) = 4$.",
          "Apply the factorial scaling: $P_2(x) = 1 + \\frac{2}{1!}x + \\frac{4}{2!}x^2$.",
          "Simplify to expanded form."
        ],
        "answer": "1 + 2*x + 2*x^2",
        "revealPrompt": "Reveal the degree-two Maclaurin polynomial"
      },
      {
        "title": "Coefficient of the cubic term for sine",
        "prompt": "Find the coefficient $c_3$ of $x^3$ in the Maclaurin series for $\\sin(x)$.",
        "steps": [
          "Differentiate three times: $f'''(x) = -\\cos(x)$.",
          "Evaluate at zero: $f'''(0) = -1$.",
          "Divide by $3!$: $c_3 = \\frac{-1}{6}$."
        ],
        "answer": "-1/6",
        "revealPrompt": "Reveal the cubic coefficient"
      }
    ]
  },
  {
    "id": "separable-first-order-odes",
    "title": "Separable & First-Order Linear Differential Equations",
    "shortTitle": "First-Order ODEs",
    "tier": 9,
    "domain": "calculus",
    "targetSeconds": 80,
    "xpValue": 40,
    "prerequisites": [
      "u-substitution-integrals",
      "implicit-logarithmic-diff",
      "exponentials-logarithms",
      "integration-by-parts"
    ],
    "idea": "Separate variables or use an integrating factor, then apply the initial condition to determine a first-order solution.",
    "formula": "\\frac{dy}{dx} = ky, \\quad \\mu(x) = e^{\\int p(x)\\,dx}",
    "workedExamples": [
      {
        "title": "Exponential growth initial value problem",
        "prompt": "Solve $\\frac{dy}{dx}=2y$ with $y(0)=3$. Find $y(x)$.",
        "steps": [
          "Separate variables: $\\frac{dy}{y}=2\\,dx$.",
          "Integrate and apply $y(0)=3$ to obtain $y(x)=3e^{2x}$.",
          "The solution grows exponentially because the rate is positive."
        ],
        "answer": "3*e^(2*x)",
        "revealPrompt": "Use separation and the initial condition."
      },
      {
        "title": "Separable initial value problem",
        "prompt": "Solve $\\frac{dy}{dx}=\\frac{2x}{y}$ with $y(0)=3$. Find $y(2)$.",
        "steps": [
          "Separate: $y\\,dy=2x\\,dx$.",
          "Integrate to get $\\frac{y^2}{2}=x^2+C$, and use $y(0)=3$ to find $C=\\frac{9}{2}$.",
          "Thus $y^2=9+2x^2$. Since $y$ starts positive, take $y=\\sqrt{9+2x^2}$, so $y(2)=\\sqrt{17}$."
        ],
        "answer": "sqrt(17)",
        "revealPrompt": "Separate, integrate, use the initial condition, then evaluate at the requested point."
      }
    ]
  },
  {
    "id": "gaussian-elimination-rref",
    "title": "Gaussian Elimination, RREF & Matrix Rank",
    "shortTitle": "Gaussian Elim & RREF",
    "tier": 10,
    "domain": "matrices-linear-algebra",
    "targetSeconds": 70,
    "xpValue": 40,
    "prerequisites": [
      "matrix-operations",
      "linear-systems"
    ],
    "idea": "Row operations preserve solutions and expose pivots. The number of pivots is the rank, and it links row dependence to nullity.",
    "formula": "\\text{rank}(A)+\\text{nullity}(A)=n",
    "workedExamples": [
      {
        "title": "Eliminate Below the Pivot",
        "prompt": "Apply $R_2 \\leftarrow R_2 - 2R_1$ to $\\begin{pmatrix} 2 & 1 & 5 \\\\ 4 & 3 & 9 \\end{pmatrix}$ and report the new entry in row two, column three.",
        "steps": [
          "Multiply the first row by two: $2 \\cdot 5 = 10$.",
          "Subtract from the third entry of the second row: $9 - 10 = -1$.",
          "Only the targeted row changes; the first row stays fixed."
        ],
        "answer": "-1",
        "revealPrompt": "Compute the new third entry directly as nine minus twice five."
      },
      {
        "title": "A Dependent Middle Row",
        "prompt": "Find the rank of $\\begin{pmatrix} 1 & 2 & 3 \\\\ 2 & 4 & 6 \\\\ 1 & 1 & 1 \\end{pmatrix}$.",
        "steps": [
          "The second row is twice the first row, so it adds no pivot.",
          "The first and third rows are independent, giving two pivots.",
          "Hence the rank is two."
        ],
        "answer": "2",
        "revealPrompt": "Check whether any row is a scalar multiple of another row."
      }
    ]
  },
  {
    "id": "vector-spaces-span-basis",
    "title": "Linear Independence, Span, Basis & Dimension",
    "shortTitle": "Span, Basis & Dim",
    "tier": 10,
    "domain": "matrices-linear-algebra",
    "targetSeconds": 70,
    "xpValue": 40,
    "prerequisites": [
      "gaussian-elimination-rref",
      "determinants-inverses",
      "vectors-polar-intro"
    ],
    "idea": "A set of vectors spans all combinations $c_1\\mathbf{v}_1 + \\cdots + c_k\\mathbf{v}_k$, and a basis is a spanning set with no redundant vector. Dimension counts free directions, linked by $\\dim(\\mathrm{Col}\\,A) + \\dim(\\mathrm{Nul}\\,A) = n$.",
    "formula": "\\dim(\\mathrm{Col}\\,A) + \\dim(\\mathrm{Nul}\\,A) = n",
    "workedExamples": [
      {
        "title": "Express a target as a combination",
        "prompt": "Express $\\mathbf{b} = (5, 4)$ as $c_1\\mathbf{v}_1 + c_2\\mathbf{v}_2$ where $\\mathbf{v}_1 = (1, 2)$ and $\\mathbf{v}_2 = (2, 1)$. Return $(c_1, c_2)$.",
        "steps": [
          "Write the component equations $c_1 + 2c_2 = 5$ and $2c_1 + c_2 = 4$.",
          "Solve by elimination to get $c_1 = 1$ and $c_2 = 2$.",
          "Check that $(1, 2) + 2(2, 1) = (5, 4)$."
        ],
        "answer": "(1, 2)",
        "revealPrompt": "Solve the two component equations for the coordinates."
      },
      {
        "title": "Find k for dependence",
        "prompt": "Find $k$ so that $\\mathbf{v}_1 = (2, 3)$ and $\\mathbf{v}_2 = (4, k)$ are linearly dependent.",
        "steps": [
          "Set the determinant equal to zero: $2k - 3 \\cdot 4 = 0$.",
          "Isolate $k$ by adding $12$ and dividing by $2$.",
          "Return $k = 6$."
        ],
        "answer": "6",
        "revealPrompt": "Use the determinant condition for dependence."
      }
    ]
  },
  {
    "id": "orthogonality-projections",
    "title": "Orthogonality, Gram-Schmidt & Least Squares",
    "shortTitle": "Orthogonality & Proj",
    "tier": 10,
    "domain": "matrices-linear-algebra",
    "targetSeconds": 75,
    "xpValue": 40,
    "prerequisites": [
      "vector-spaces-span-basis",
      "vectors-polar-intro",
      "matrix-operations"
    ],
    "idea": "Use dot products to test orthogonality, project vectors onto a direction, and remove projections to build orthogonal vectors.",
    "formula": "\\mathrm{proj}_{\\mathbf{u}}(\\mathbf{v}) = \\frac{\\mathbf{v}\\cdot\\mathbf{u}}{\\mathbf{u}\\cdot\\mathbf{u}}\\mathbf{u}",
    "workedExamples": [
      {
        "title": "Find $k$ for Orthogonal Vectors",
        "prompt": "Find $k$ so that $\\mathbf{u}=(2, 1, 1)$ and $\\mathbf{v}=(1, 2, k)$ are orthogonal.",
        "steps": [
          "Compute the dot product: $\\mathbf{u}\\cdot\\mathbf{v} = 2(1) + 1(2) + 1(k) = 4 + k$.",
          "Set the dot product equal to zero because orthogonal vectors have dot product zero.",
          "Solve $4 + k = 0$ to get $k = -4$."
        ],
        "answer": "-4",
        "revealPrompt": "Why must all three products appear before solving for $k$?"
      },
      {
        "title": "Project onto $(2, 1)$",
        "prompt": "Find $\\mathrm{proj}_{\\mathbf{u}}(\\mathbf{v})$ where $\\mathbf{u}=(2, 1)$ and $\\mathbf{v}=(3, -1)$.",
        "steps": [
          "Compute $\\mathbf{v}\\cdot\\mathbf{u} = 3(2) + (-1)(1) = 5$.",
          "Compute $\\mathbf{u}\\cdot\\mathbf{u} = 4 + 1 = 5$, so the coefficient is $5/5 = 1$.",
          "Multiply the coefficient by $\\mathbf{u}$ to get $(2, 1)$."
        ],
        "answer": "(2, 1)",
        "revealPrompt": "What does the ratio $(\\mathbf{v}\\cdot\\mathbf{u})/(\\mathbf{u}\\cdot\\mathbf{u})$ give before scaling?"
      }
    ]
  },
  {
    "id": "diagonalization-matrix-powers",
    "title": "Diagonalization & Powers of Matrices",
    "shortTitle": "Diagonalization",
    "tier": 10,
    "domain": "matrices-linear-algebra",
    "targetSeconds": 80,
    "xpValue": 40,
    "prerequisites": [
      "eigenvalues-transformations",
      "vector-spaces-span-basis",
      "determinants-inverses",
      "sequences-series"
    ],
    "idea": "Diagonalizing a matrix turns powers and repeated applications into independent scalings along eigenvectors.",
    "formula": "A^k = P D^k P^{-1}, \\quad D = \\mathrm{diag}(\\lambda_1, \\lambda_2)",
    "workedExamples": [
      {
        "title": "Trace of a Squared Diagonalizable Matrix",
        "prompt": "Suppose $A = P D P^{-1}$ where $D = \\mathrm{diag}(3, 4)$ and $P$ is invertible. Find the trace of $A^2$.",
        "steps": [
          "Write $A^2 = P D^2 P^{-1}$.",
          "Raise each diagonal entry to the second power to get $\\mathrm{diag}(9, 16)$.",
          "Add the diagonal entries for the trace."
        ],
        "answer": "25",
        "revealPrompt": "Reveal the trace"
      },
      {
        "title": "First Diagonal Entry of a Symmetric Power",
        "prompt": "Let $A = \\begin{pmatrix} 3 & 1 \\\\ 1 & 3 \\end{pmatrix}$. Find the $(1,1)$ entry of $A^2$.",
        "steps": [
          "Identify eigenvalues $4$ and $2$ with eigenvectors $(1, 1)$ and $(1, -1)$.",
          "Form $P D^2 P^{-1}$ with $D = \\mathrm{diag}(4, 2)$.",
          "The first diagonal entry averages the powered eigenvalues, giving $(16 + 4) / 2$."
        ],
        "answer": "10",
        "revealPrompt": "Reveal the entry"
      }
    ]
  },
  {
    "id": "partial-derivatives-gradients",
    "title": "Partial Derivatives, Gradients & Directional Derivatives",
    "shortTitle": "Gradients & Partials",
    "tier": 10,
    "domain": "matrices-linear-algebra",
    "targetSeconds": 70,
    "xpValue": 40,
    "prerequisites": [
      "derivatives-power-chain",
      "product-quotient-rules",
      "vectors-polar-intro",
      "linear-approximation-differentials"
    ],
    "idea": "Differentiate with respect to one variable at a time, holding the others fixed. The gradient $\\nabla f$ gathers all first partials into a vector pointing toward steepest increase.",
    "formula": "\\nabla f = (f_x, f_y), \\quad D_{\\mathbf{u}} f = \\nabla f \\cdot \\mathbf{u}",
    "workedExamples": [
      {
        "title": "Evaluate $f_x(2, 1)$",
        "prompt": "Let $f(x, y) = x^3 + 2xy^2 - 3y + 5$. Evaluate $f_x(2, 1)$.",
        "steps": [
          "Differentiate with respect to $x$, treating $y$ as constant: $f_x(x, y) = 3x^2 + 2y^2$.",
          "Substitute $x = 2$ and $y = 1$: $f_x(2, 1) = 3(4) + 2(1)$.",
          "Simplify to obtain the value."
        ],
        "answer": "14",
        "revealPrompt": "Reveal the evaluated partial derivative"
      },
      {
        "title": "Evaluate the gradient at $(1, 2)$",
        "prompt": "Let $f(x, y) = 2x^2 + 3xy - y^2 + 4x$. Evaluate $\\nabla f(1, 2)$ as an ordered pair.",
        "steps": [
          "Compute $f_x(x, y) = 4x + 3y + 4$ and $f_y(x, y) = 3x - 2y$.",
          "Evaluate both partials at $(1, 2)$.",
          "Assemble the results as $(f_x(1, 2), f_y(1, 2))$."
        ],
        "answer": "(14, -1)",
        "revealPrompt": "Reveal the gradient vector"
      }
    ]
  }
];
