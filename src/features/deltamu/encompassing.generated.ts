import type { EncompassingLink } from "./types";

/**
 * Lean weighted FIRe encompassing edges extracted from curriculumEnrichment.generated.ts.
 * Kept free of multi-hundred-KB KnowledgePoint worked examples so mastery.ts stays tiny.
 */
export const ENCOMPASSING_LINKS: Readonly<Record<string, readonly EncompassingLink[]>> = {
  "multi-digit-ops": [
    {
      "targetNodeId": "place-value",
      "weight": 0.95
    }
  ],
  "order-of-ops": [
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.88
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.22
    }
  ],
  "factors-multiples": [
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.62
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.12
    }
  ],
  "integers-negatives": [
    {
      "targetNodeId": "place-value",
      "weight": 0.35
    }
  ],
  "fraction-meaning": [
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.85
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.1
    }
  ],
  "fraction-add-sub": [
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.92
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.68
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.28
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.1
    }
  ],
  "fraction-mul-div": [
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.85
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.45
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.35
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.2
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.15
    }
  ],
  "decimal-place-ops": [
    {
      "targetNodeId": "place-value",
      "weight": 0.95
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.85
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.58
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.2
    }
  ],
  "fractions-decimals-conv": [
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.35
    },
    {
      "targetNodeId": "decimal-place-ops",
      "weight": 0.35
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.15
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.15
    }
  ],
  "signed-arithmetic": [
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.92
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.78
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.35
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.18
    }
  ],
  "ratios-rates": [
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.85
    }
  ],
  "proportions": [
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.42
    }
  ],
  "percent-basics": [
    {
      "targetNodeId": "fractions-decimals-conv",
      "weight": 0.88
    }
  ],
  "percent-change": [
    {
      "targetNodeId": "percent-basics",
      "weight": 0.85
    }
  ],
  "word-problem-modeling": [
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.78
    },
    {
      "targetNodeId": "proportions",
      "weight": 0.68
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.48
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.35
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.32
    },
    {
      "targetNodeId": "percent-change",
      "weight": 0.3
    },
    {
      "targetNodeId": "decimal-place-ops",
      "weight": 0.2
    },
    {
      "targetNodeId": "percent-basics",
      "weight": 0.18
    },
    {
      "targetNodeId": "fractions-decimals-conv",
      "weight": 0.16
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.12
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.1
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.08
    }
  ],
  "exponents-roots": [
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.35
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.15
    }
  ],
  "scientific-notation": [
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.95
    },
    {
      "targetNodeId": "decimal-place-ops",
      "weight": 0.92
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.68
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.62
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.34
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.32
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.22
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.14
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.08
    }
  ],
  "algebra-expressions": [
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.92
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.48
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.58
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.22
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.1
    }
  ],
  "like-terms-distributive": [
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.88
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.62
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.55
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.34
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.18
    }
  ],
  "integer-exponents": [
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.95
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.85
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.6
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.48
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.22
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.12
    }
  ],
  "one-step-equations": [
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.95
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.62
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.38
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.27
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.24
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.11
    }
  ],
  "two-step-equations": [
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.92
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.58
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.52
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.38
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.31
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.22
    }
  ],
  "multi-step-equations": [
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.85
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.4
    }
  ],
  "linear-inequalities": [
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.35
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.25
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.2
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.12
    },
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.08
    }
  ],
  "slope-intercept": [
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.92
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.78
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.68
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.62
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.55
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.38
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.32
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.3
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.28
    },
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.26
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.24
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.18
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.1
    }
  ],
  "linear-systems": [
    {
      "targetNodeId": "multi-step-equations",
      "weight": 0.92
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.7
    },
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.64
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.55
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.5
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.46
    },
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.34
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.24
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.2
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.18
    },
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.11
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.08
    }
  ],
  "perimeter-area": [
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.74
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.68
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.55
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.49
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.48
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.47
    },
    {
      "targetNodeId": "decimal-place-ops",
      "weight": 0.46
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.24
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.2
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.12
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.08
    }
  ],
  "circles": [
    {
      "targetNodeId": "perimeter-area",
      "weight": 0.72
    },
    {
      "targetNodeId": "decimal-place-ops",
      "weight": 0.68
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.62
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.58
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.52
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.38
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.3
    },
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.14
    }
  ],
  "angles-triangles": [
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.35
    },
    {
      "targetNodeId": "perimeter-area",
      "weight": 0.15
    }
  ],
  "pythagorean-theorem": [
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.98
    },
    {
      "targetNodeId": "angles-triangles",
      "weight": 0.9
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.85
    },
    {
      "targetNodeId": "perimeter-area",
      "weight": 0.35
    }
  ],
  "stats-probability": [
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.85
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.7
    },
    {
      "targetNodeId": "fractions-decimals-conv",
      "weight": 0.55
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.48
    },
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.47
    },
    {
      "targetNodeId": "decimal-place-ops",
      "weight": 0.38
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.32
    },
    {
      "targetNodeId": "percent-basics",
      "weight": 0.3
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.26
    },
    {
      "targetNodeId": "fraction-add-sub",
      "weight": 0.2
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.16
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.11
    }
  ],
  "factoring-quadratics": [
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.18
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.22
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.12
    },
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.28
    },
    {
      "targetNodeId": "multi-step-equations",
      "weight": 0.08
    }
  ],
  "graphing-lines": [
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.85
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.35
    },
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.3
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.25
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.2
    }
  ],
  "graphing-systems": [
    {
      "targetNodeId": "graphing-lines",
      "weight": 0.35
    },
    {
      "targetNodeId": "linear-systems",
      "weight": 0.3
    }
  ],
  "distance-midpoint": [
    {
      "targetNodeId": "pythagorean-theorem",
      "weight": 0.84
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.72
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.6
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.5
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.45
    },
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.42
    },
    {
      "targetNodeId": "angles-triangles",
      "weight": 0.35
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.33
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.3
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.28
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.22
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.18
    },
    {
      "targetNodeId": "decimal-place-ops",
      "weight": 0.13
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.11
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.09
    }
  ],
  "parallel-transversals": [
    {
      "targetNodeId": "angles-triangles",
      "weight": 0.65
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.44
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.27
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.19
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.1
    }
  ],
  "similar-triangles": [
    {
      "targetNodeId": "proportions",
      "weight": 0.92
    },
    {
      "targetNodeId": "angles-triangles",
      "weight": 0.78
    },
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.71
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.58
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.44
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.27
    },
    {
      "targetNodeId": "perimeter-area",
      "weight": 0.19
    }
  ],
  "surface-area-volume": [
    {
      "targetNodeId": "perimeter-area",
      "weight": 0.34
    },
    {
      "targetNodeId": "circles",
      "weight": 0.28
    }
  ],
  "right-triangle-trig": [
    {
      "targetNodeId": "pythagorean-theorem",
      "weight": 0.22
    },
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.28
    }
  ],
  "polynomial-operations": [
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.88
    },
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.82
    },
    {
      "targetNodeId": "factoring-quadratics",
      "weight": 0.67
    }
  ],
  "quadratic-formula": [
    {
      "targetNodeId": "factoring-quadratics",
      "weight": 0.22
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.2
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.16
    },
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.12
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.11
    },
    {
      "targetNodeId": "multi-step-equations",
      "weight": 0.09
    }
  ],
  "rational-radical-expressions": [
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.28
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.34
    }
  ],
  "exponentials-logarithms": [
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.45
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.18
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.15
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.1
    }
  ],
  "complex-numbers": [
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.93
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.74
    },
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.69
    },
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.58
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.56
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.36
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.29
    },
    {
      "targetNodeId": "factoring-quadratics",
      "weight": 0.21
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.17
    },
    {
      "targetNodeId": "quadratic-formula",
      "weight": 0.12
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.11
    }
  ],
  "sequences-series": [
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.88
    },
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.68
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.55
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.32
    },
    {
      "targetNodeId": "exponentials-logarithms",
      "weight": 0.28
    },
    {
      "targetNodeId": "multi-step-equations",
      "weight": 0.18
    }
  ],
  "unit-circle-radians": [
    {
      "targetNodeId": "right-triangle-trig",
      "weight": 0.35
    },
    {
      "targetNodeId": "circles",
      "weight": 0.25
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.2
    },
    {
      "targetNodeId": "pythagorean-theorem",
      "weight": 0.1
    }
  ],
  "trig-identities-equations": [
    {
      "targetNodeId": "unit-circle-radians",
      "weight": 0.95
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.45
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.75
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.55
    },
    {
      "targetNodeId": "fraction-add-sub",
      "weight": 0.5
    },
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.38
    },
    {
      "targetNodeId": "pythagorean-theorem",
      "weight": 0.3
    },
    {
      "targetNodeId": "angles-triangles",
      "weight": 0.2
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.18
    },
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.2
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.22
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.16
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.2
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.12
    },
    {
      "targetNodeId": "circles",
      "weight": 0.12
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.12
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.08
    }
  ],
  "function-composition-inverses": [
    {
      "targetNodeId": "graphing-lines",
      "weight": 0.18
    },
    {
      "targetNodeId": "exponentials-logarithms",
      "weight": 0.08
    }
  ],
  "vectors-polar-intro": [
    {
      "targetNodeId": "distance-midpoint",
      "weight": 0.92
    },
    {
      "targetNodeId": "pythagorean-theorem",
      "weight": 0.88
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.68
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.62
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.56
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.32
    },
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.26
    },
    {
      "targetNodeId": "angles-triangles",
      "weight": 0.22
    },
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.18
    }
  ],
  "domain-range-asymptotes": [
    {
      "targetNodeId": "rational-radical-expressions",
      "weight": 0.92
    },
    {
      "targetNodeId": "function-composition-inverses",
      "weight": 0.38
    },
    {
      "targetNodeId": "factoring-quadratics",
      "weight": 0.88
    },
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.62
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.55
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.48
    },
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.34
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.58
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.52
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.46
    },
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.31
    },
    {
      "targetNodeId": "multi-step-equations",
      "weight": 0.42
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.39
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.57
    },
    {
      "targetNodeId": "graphing-lines",
      "weight": 0.44
    },
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.28
    },
    {
      "targetNodeId": "quadratic-formula",
      "weight": 0.27
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.18
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.14
    }
  ],
  "limits-continuity": [
    {
      "targetNodeId": "rational-radical-expressions",
      "weight": 0.35
    },
    {
      "targetNodeId": "domain-range-asymptotes",
      "weight": 0.25
    }
  ],
  "derivatives-power-chain": [
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.88
    },
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.72
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.68
    },
    {
      "targetNodeId": "limits-continuity",
      "weight": 0.62
    },
    {
      "targetNodeId": "function-composition-inverses",
      "weight": 0.58
    },
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.52
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.42
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.28
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.22
    },
    {
      "targetNodeId": "factoring-quadratics",
      "weight": 0.12
    },
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.1
    }
  ],
  "product-quotient-rules": [
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 1
    },
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.45
    }
  ],
  "implicit-logarithmic-diff": [
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.92
    },
    {
      "targetNodeId": "exponentials-logarithms",
      "weight": 0.82
    },
    {
      "targetNodeId": "product-quotient-rules",
      "weight": 0.68
    }
  ],
  "lhopital-indeterminate-limits": [
    {
      "targetNodeId": "limits-continuity",
      "weight": 0.35
    },
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.45
    }
  ],
  "derivative-applications": [
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.85
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.55
    }
  ],
  "definite-integrals": [
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.35
    },
    {
      "targetNodeId": "limits-continuity",
      "weight": 0.2
    },
    {
      "targetNodeId": "sequences-series",
      "weight": 0.15
    },
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.12
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.1
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.08
    }
  ],
  "u-substitution-integrals": [
    {
      "targetNodeId": "definite-integrals",
      "weight": 0.92
    },
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.88
    },
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.66
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.58
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.54
    },
    {
      "targetNodeId": "function-composition-inverses",
      "weight": 0.5
    },
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.48
    },
    {
      "targetNodeId": "rational-radical-expressions",
      "weight": 0.46
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.28
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.26
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.2
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.18
    },
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.16
    },
    {
      "targetNodeId": "limits-continuity",
      "weight": 0.12
    }
  ],
  "related-rates-optimization": [
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.92
    },
    {
      "targetNodeId": "implicit-logarithmic-diff",
      "weight": 0.88
    },
    {
      "targetNodeId": "derivative-applications",
      "weight": 0.78
    },
    {
      "targetNodeId": "surface-area-volume",
      "weight": 0.68
    },
    {
      "targetNodeId": "pythagorean-theorem",
      "weight": 0.65
    },
    {
      "targetNodeId": "circles",
      "weight": 0.6
    },
    {
      "targetNodeId": "multi-step-equations",
      "weight": 0.58
    },
    {
      "targetNodeId": "perimeter-area",
      "weight": 0.56
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.54
    },
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.52
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.5
    },
    {
      "targetNodeId": "word-problem-modeling",
      "weight": 0.48
    },
    {
      "targetNodeId": "ratios-rates",
      "weight": 0.47
    },
    {
      "targetNodeId": "like-terms-distributive",
      "weight": 0.46
    },
    {
      "targetNodeId": "integer-exponents",
      "weight": 0.45
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.38
    },
    {
      "targetNodeId": "product-quotient-rules",
      "weight": 0.38
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.36
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.34
    },
    {
      "targetNodeId": "quadratic-formula",
      "weight": 0.32
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.32
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.3
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.28
    },
    {
      "targetNodeId": "angles-triangles",
      "weight": 0.26
    },
    {
      "targetNodeId": "factoring-quadratics",
      "weight": 0.22
    },
    {
      "targetNodeId": "similar-triangles",
      "weight": 0.22
    },
    {
      "targetNodeId": "one-step-equations",
      "weight": 0.2
    },
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.18
    },
    {
      "targetNodeId": "rational-radical-expressions",
      "weight": 0.18
    },
    {
      "targetNodeId": "fraction-add-sub",
      "weight": 0.16
    },
    {
      "targetNodeId": "proportions",
      "weight": 0.15
    },
    {
      "targetNodeId": "linear-inequalities",
      "weight": 0.14
    },
    {
      "targetNodeId": "limits-continuity",
      "weight": 0.14
    },
    {
      "targetNodeId": "domain-range-asymptotes",
      "weight": 0.14
    },
    {
      "targetNodeId": "function-composition-inverses",
      "weight": 0.12
    },
    {
      "targetNodeId": "graphing-lines",
      "weight": 0.12
    },
    {
      "targetNodeId": "exponentials-logarithms",
      "weight": 0.12
    },
    {
      "targetNodeId": "decimal-place-ops",
      "weight": 0.12
    },
    {
      "targetNodeId": "fraction-meaning",
      "weight": 0.11
    },
    {
      "targetNodeId": "fractions-decimals-conv",
      "weight": 0.1
    },
    {
      "targetNodeId": "place-value",
      "weight": 0.08
    }
  ],
  "matrix-operations": [
    {
      "targetNodeId": "vectors-polar-intro",
      "weight": 0.78
    },
    {
      "targetNodeId": "order-of-ops",
      "weight": 0.58
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.28
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.24
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.2
    },
    {
      "targetNodeId": "linear-systems",
      "weight": 0.14
    },
    {
      "targetNodeId": "distance-midpoint",
      "weight": 0.13
    },
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.12
    },
    {
      "targetNodeId": "integers-negatives",
      "weight": 0.11
    },
    {
      "targetNodeId": "multi-step-equations",
      "weight": 0.1
    },
    {
      "targetNodeId": "right-triangle-trig",
      "weight": 0.09
    },
    {
      "targetNodeId": "pythagorean-theorem",
      "weight": 0.08
    }
  ],
  "determinants-inverses": [
    {
      "targetNodeId": "matrix-operations",
      "weight": 0.85
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.55
    },
    {
      "targetNodeId": "linear-systems",
      "weight": 0.3
    },
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.15
    }
  ],
  "eigenvalues-transformations": [
    {
      "targetNodeId": "determinants-inverses",
      "weight": 0.9
    },
    {
      "targetNodeId": "quadratic-formula",
      "weight": 0.55
    }
  ],
  "absolute-value-equations": [
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.9
    },
    {
      "targetNodeId": "multi-step-equations",
      "weight": 0.85
    },
    {
      "targetNodeId": "linear-inequalities",
      "weight": 0.8
    },
    {
      "targetNodeId": "two-step-equations",
      "weight": 0.65
    },
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.3
    },
    {
      "targetNodeId": "graphing-lines",
      "weight": 0.25
    }
  ],
  "counting-permutations-combinations": [
    {
      "targetNodeId": "stats-probability",
      "weight": 0.7
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.3
    },
    {
      "targetNodeId": "multi-digit-ops",
      "weight": 0.2
    }
  ],
  "completing-the-square": [
    {
      "targetNodeId": "quadratic-formula",
      "weight": 0.4
    },
    {
      "targetNodeId": "factoring-quadratics",
      "weight": 0.3
    }
  ],
  "polynomial-division-roots": [
    {
      "targetNodeId": "quadratic-formula",
      "weight": 0.85
    },
    {
      "targetNodeId": "factoring-quadratics",
      "weight": 0.8
    },
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.7
    },
    {
      "targetNodeId": "rational-radical-expressions",
      "weight": 0.4
    }
  ],
  "binomial-probability-theorem": [
    {
      "targetNodeId": "polynomial-operations",
      "weight": 0.4
    },
    {
      "targetNodeId": "counting-permutations-combinations",
      "weight": 0.6
    },
    {
      "targetNodeId": "conditional-probability-bayes",
      "weight": 0.3
    },
    {
      "targetNodeId": "exponentials-logarithms",
      "weight": 0.2
    }
  ],
  "conditional-probability-bayes": [
    {
      "targetNodeId": "stats-probability",
      "weight": 0.5
    },
    {
      "targetNodeId": "counting-permutations-combinations",
      "weight": 0.3
    },
    {
      "targetNodeId": "fraction-mul-div",
      "weight": 0.2
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.1
    }
  ],
  "conic-sections": [
    {
      "targetNodeId": "completing-the-square",
      "weight": 0.4
    },
    {
      "targetNodeId": "circles",
      "weight": 0.35
    },
    {
      "targetNodeId": "distance-midpoint",
      "weight": 0.25
    },
    {
      "targetNodeId": "pythagorean-theorem",
      "weight": 0.2
    }
  ],
  "law-of-sines-cosines": [
    {
      "targetNodeId": "right-triangle-trig",
      "weight": 0.5
    },
    {
      "targetNodeId": "unit-circle-radians",
      "weight": 0.3
    },
    {
      "targetNodeId": "angles-triangles",
      "weight": 0.2
    }
  ],
  "parametric-polar-curves": [
    {
      "targetNodeId": "trig-identities-equations",
      "weight": 0.6
    },
    {
      "targetNodeId": "vectors-polar-intro",
      "weight": 0.4
    },
    {
      "targetNodeId": "unit-circle-radians",
      "weight": 0.3
    }
  ],
  "expected-value-variance": [
    {
      "targetNodeId": "stats-probability",
      "weight": 0.35
    },
    {
      "targetNodeId": "counting-permutations-combinations",
      "weight": 0.25
    },
    {
      "targetNodeId": "sequences-series",
      "weight": 0.2
    },
    {
      "targetNodeId": "conditional-probability-bayes",
      "weight": 0.2
    }
  ],
  "logic-sets-proofs": [
    {
      "targetNodeId": "sequences-series",
      "weight": 0.9
    },
    {
      "targetNodeId": "counting-permutations-combinations",
      "weight": 0.85
    },
    {
      "targetNodeId": "algebra-expressions",
      "weight": 0.6
    }
  ],
  "modular-arithmetic-number-theory": [
    {
      "targetNodeId": "factors-multiples",
      "weight": 0.4
    },
    {
      "targetNodeId": "signed-arithmetic",
      "weight": 0.3
    },
    {
      "targetNodeId": "logic-sets-proofs",
      "weight": 0.3
    },
    {
      "targetNodeId": "exponents-roots",
      "weight": 0.2
    }
  ],
  "mean-value-theorem-curve-sketching": [
    {
      "targetNodeId": "limits-continuity",
      "weight": 0.3
    },
    {
      "targetNodeId": "derivative-applications",
      "weight": 0.7
    }
  ],
  "linear-approximation-differentials": [
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.95
    },
    {
      "targetNodeId": "slope-intercept",
      "weight": 0.8
    },
    {
      "targetNodeId": "derivative-applications",
      "weight": 0.65
    },
    {
      "targetNodeId": "trig-identities-equations",
      "weight": 0.4
    }
  ],
  "integration-by-parts": [
    {
      "targetNodeId": "u-substitution-integrals",
      "weight": 0.5
    },
    {
      "targetNodeId": "exponentials-logarithms",
      "weight": 0.3
    },
    {
      "targetNodeId": "product-quotient-rules",
      "weight": 0.2
    },
    {
      "targetNodeId": "definite-integrals",
      "weight": 0.4
    }
  ],
  "partial-fractions-integration": [
    {
      "targetNodeId": "u-substitution-integrals",
      "weight": 0.4
    },
    {
      "targetNodeId": "polynomial-division-roots",
      "weight": 0.35
    },
    {
      "targetNodeId": "linear-systems",
      "weight": 0.25
    },
    {
      "targetNodeId": "rational-radical-expressions",
      "weight": 0.2
    }
  ],
  "trig-integrals-substitution": [
    {
      "targetNodeId": "u-substitution-integrals",
      "weight": 0.5
    },
    {
      "targetNodeId": "trig-identities-equations",
      "weight": 0.3
    },
    {
      "targetNodeId": "right-triangle-trig",
      "weight": 0.2
    }
  ],
  "improper-integrals": [
    {
      "targetNodeId": "definite-integrals",
      "weight": 0.35
    },
    {
      "targetNodeId": "u-substitution-integrals",
      "weight": 0.3
    },
    {
      "targetNodeId": "lhopital-indeterminate-limits",
      "weight": 0.25
    },
    {
      "targetNodeId": "exponentials-logarithms",
      "weight": 0.2
    }
  ],
  "area-between-curves-volumes": [
    {
      "targetNodeId": "definite-integrals",
      "weight": 0.6
    },
    {
      "targetNodeId": "circles",
      "weight": 0.4
    },
    {
      "targetNodeId": "surface-area-volume",
      "weight": 0.3
    },
    {
      "targetNodeId": "u-substitution-integrals",
      "weight": 0.2
    }
  ],
  "infinite-series-convergence": [
    {
      "targetNodeId": "sequences-series",
      "weight": 0.4
    },
    {
      "targetNodeId": "limits-continuity",
      "weight": 0.3
    },
    {
      "targetNodeId": "improper-integrals",
      "weight": 0.2
    },
    {
      "targetNodeId": "lhopital-indeterminate-limits",
      "weight": 0.1
    }
  ],
  "taylor-maclaurin-series": [
    {
      "targetNodeId": "limits-continuity",
      "weight": 0.75
    },
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.85
    },
    {
      "targetNodeId": "linear-approximation-differentials",
      "weight": 0.8
    },
    {
      "targetNodeId": "infinite-series-convergence",
      "weight": 0.9
    },
    {
      "targetNodeId": "definite-integrals",
      "weight": 0.3
    },
    {
      "targetNodeId": "sequences-series",
      "weight": 0.25
    }
  ],
  "separable-first-order-odes": [
    {
      "targetNodeId": "domain-range-asymptotes",
      "weight": 0.4
    },
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.3
    },
    {
      "targetNodeId": "integration-by-parts",
      "weight": 0.3
    },
    {
      "targetNodeId": "exponentials-logarithms",
      "weight": 0.4
    }
  ],
  "gaussian-elimination-rref": [
    {
      "targetNodeId": "vectors-polar-intro",
      "weight": 0.55
    },
    {
      "targetNodeId": "linear-systems",
      "weight": 0.85
    },
    {
      "targetNodeId": "determinants-inverses",
      "weight": 0.75
    }
  ],
  "vector-spaces-span-basis": [
    {
      "targetNodeId": "gaussian-elimination-rref",
      "weight": 0.4
    },
    {
      "targetNodeId": "determinants-inverses",
      "weight": 0.35
    },
    {
      "targetNodeId": "vectors-polar-intro",
      "weight": 0.25
    }
  ],
  "orthogonality-projections": [
    {
      "targetNodeId": "vector-spaces-span-basis",
      "weight": 0.5
    },
    {
      "targetNodeId": "vectors-polar-intro",
      "weight": 0.3
    },
    {
      "targetNodeId": "matrix-operations",
      "weight": 0.2
    }
  ],
  "diagonalization-matrix-powers": [
    {
      "targetNodeId": "eigenvalues-transformations",
      "weight": 0.6
    },
    {
      "targetNodeId": "vector-spaces-span-basis",
      "weight": 0.25
    },
    {
      "targetNodeId": "determinants-inverses",
      "weight": 0.15
    },
    {
      "targetNodeId": "matrix-operations",
      "weight": 0.1
    }
  ],
  "partial-derivatives-gradients": [
    {
      "targetNodeId": "vectors-polar-intro",
      "weight": 0.5
    },
    {
      "targetNodeId": "derivatives-power-chain",
      "weight": 0.5
    },
    {
      "targetNodeId": "linear-approximation-differentials",
      "weight": 0.4
    },
    {
      "targetNodeId": "product-quotient-rules",
      "weight": 0.3
    }
  ]
};
