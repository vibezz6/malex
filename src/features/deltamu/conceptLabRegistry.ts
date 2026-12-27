/**
 * Lean single-source registry mapping every Malex nodeId (90/90) to its
 * interactive ConceptLabKind and lazy chunk group.
 *
 * Kept strictly free of React components and plotting math engines so
 * /today, /map, /review, /labs, and session shells stay lean.
 */

export type ConceptLabKind =
  | "slope"
  | "parabola"
  | "unit-circle"
  | "limits"
  | "secant-tangent"
  | "extrema"
  | "riemann"
  | "fraction-bars"
  | "number-line"
  | "ratio-tape"
  | "balance-scale"
  | "systems-lines"
  | "right-triangle"
  | "exp-log"
  | "composition"
  | "radical-rational"
  | "exponent-power"
  | "area-tile-factor"
  | "probability-tree"
  | "conics"
  | "taylor-approx"
  | "matrix-transform"
  | "gradient-field"
  | "complex-plane"
  | "parametric-polar"
  | "law-sines-cosines"
  | "binomial-dist"
  | "area-volume-integral"
  | "ode-slope-field"
  | "infinite-series"
  | "orthogonality-proj"
  | "place-value-zoom"
  | "number-theory-mod"
  | "expression-tree"
  | "inequality-interval"
  | "polygon-circle-geo"
  | "coordinate-geo-angle"
  | "polynomial-roots"
  | "venn-inclusion"
  | "linearization-lhopital"
  | "implicit-rates"
  | "integration-tech";

export type ConceptLabGroup =
  | "foundations"
  | "algebra-precalc"
  | "calculus"
  | "wave5"
  | "wave6"
  | "wave7";

export const LAB_KIND_GROUP: Readonly<Record<ConceptLabKind, ConceptLabGroup>> = {
  "fraction-bars": "foundations",
  "number-line": "foundations",
  "ratio-tape": "foundations",
  "balance-scale": "foundations",
  "systems-lines": "foundations",
  slope: "algebra-precalc",
  parabola: "algebra-precalc",
  "unit-circle": "algebra-precalc",
  "right-triangle": "algebra-precalc",
  "exp-log": "algebra-precalc",
  composition: "algebra-precalc",
  "radical-rational": "algebra-precalc",
  limits: "calculus",
  "secant-tangent": "calculus",
  extrema: "calculus",
  riemann: "calculus",
  "exponent-power": "wave5",
  "area-tile-factor": "wave5",
  "probability-tree": "wave5",
  conics: "wave5",
  "taylor-approx": "wave5",
  "matrix-transform": "wave5",
  "gradient-field": "wave5",
  "complex-plane": "wave6",
  "parametric-polar": "wave6",
  "law-sines-cosines": "wave6",
  "binomial-dist": "wave6",
  "area-volume-integral": "wave6",
  "ode-slope-field": "wave6",
  "infinite-series": "wave6",
  "orthogonality-proj": "wave6",
  "place-value-zoom": "wave7",
  "number-theory-mod": "wave7",
  "expression-tree": "wave7",
  "inequality-interval": "wave7",
  "polygon-circle-geo": "wave7",
  "coordinate-geo-angle": "wave7",
  "polynomial-roots": "wave7",
  "venn-inclusion": "wave7",
  "linearization-lhopital": "wave7",
  "implicit-rates": "wave7",
  "integration-tech": "wave7",
};

const NODE_LAB_MAP: Readonly<Record<string, ConceptLabKind>> = {
  "slope-intercept": "slope",
  "graphing-lines": "slope",
  "factoring-quadratics": "parabola",
  "quadratic-formula": "parabola",
  "unit-circle-radians": "unit-circle",
  "trig-identities-equations": "unit-circle",
  "limits-continuity": "limits",
  "derivatives-power-chain": "secant-tangent",
  "derivative-applications": "extrema",
  "definite-integrals": "riemann",
  "fraction-meaning": "fraction-bars",
  "fraction-add-sub": "fraction-bars",
  "fraction-mul-div": "fraction-bars",
  "integers-negatives": "number-line",
  "signed-arithmetic": "number-line",
  "ratios-rates": "ratio-tape",
  proportions: "ratio-tape",
  "percent-basics": "ratio-tape",
  "percent-change": "ratio-tape",
  "one-step-equations": "balance-scale",
  "two-step-equations": "balance-scale",
  "multi-step-equations": "balance-scale",
  "linear-systems": "systems-lines",
  "graphing-systems": "systems-lines",
  // Pythagorean theorem keeps its static diagram. Trig gets the interactive lab.
  "right-triangle-trig": "right-triangle",
  "exponentials-logarithms": "exp-log",
  "function-composition-inverses": "composition",
  "rational-radical-expressions": "radical-rational",
  // Wave 5B Interactive Concept Labs (Tiers 4–10)
  "exponents-roots": "exponent-power",
  "integer-exponents": "exponent-power",
  "scientific-notation": "exponent-power",
  "like-terms-distributive": "area-tile-factor",
  "completing-the-square": "area-tile-factor",
  "stats-probability": "probability-tree",
  "counting-permutations-combinations": "probability-tree",
  "conditional-probability-bayes": "probability-tree",
  "conic-sections": "conics",
  "taylor-maclaurin-series": "taylor-approx",
  "matrix-operations": "matrix-transform",
  "determinants-inverses": "matrix-transform",
  "eigenvalues-transformations": "matrix-transform",
  "diagonalization-matrix-powers": "matrix-transform",
  "partial-derivatives-gradients": "gradient-field",
  // Wave 6B Interactive Concept Labs (Tiers 7–10)
  "complex-numbers": "complex-plane",
  "parametric-polar-curves": "parametric-polar",
  "vectors-polar-intro": "parametric-polar",
  "law-of-sines-cosines": "law-sines-cosines",
  "angles-triangles": "law-sines-cosines",
  "similar-triangles": "law-sines-cosines",
  "binomial-probability-theorem": "binomial-dist",
  "expected-value-variance": "binomial-dist",
  "area-between-curves-volumes": "area-volume-integral",
  "improper-integrals": "area-volume-integral",
  "separable-first-order-odes": "ode-slope-field",
  "mean-value-theorem-curve-sketching": "ode-slope-field",
  "infinite-series-convergence": "infinite-series",
  "sequences-series": "infinite-series",
  "orthogonality-projections": "orthogonality-proj",
  "vector-spaces-span-basis": "orthogonality-proj",
  "gaussian-elimination-rref": "orthogonality-proj",
  // Wave 7A Final 11 Interactive Concept Labs (90/90 = 100% Coverage)
  "place-value": "place-value-zoom",
  "multi-digit-ops": "place-value-zoom",
  "decimal-place-ops": "place-value-zoom",
  "fractions-decimals-conv": "place-value-zoom",
  "factors-multiples": "number-theory-mod",
  "modular-arithmetic-number-theory": "number-theory-mod",
  "order-of-ops": "expression-tree",
  "algebra-expressions": "expression-tree",
  "word-problem-modeling": "expression-tree",
  "linear-inequalities": "inequality-interval",
  "absolute-value-equations": "inequality-interval",
  "perimeter-area": "polygon-circle-geo",
  circles: "polygon-circle-geo",
  "surface-area-volume": "polygon-circle-geo",
  "pythagorean-theorem": "coordinate-geo-angle",
  "distance-midpoint": "coordinate-geo-angle",
  "parallel-transversals": "coordinate-geo-angle",
  "polynomial-operations": "polynomial-roots",
  "polynomial-division-roots": "polynomial-roots",
  "domain-range-asymptotes": "polynomial-roots",
  "logic-sets-proofs": "venn-inclusion",
  "linear-approximation-differentials": "linearization-lhopital",
  "lhopital-indeterminate-limits": "linearization-lhopital",
  "product-quotient-rules": "implicit-rates",
  "implicit-logarithmic-diff": "implicit-rates",
  "related-rates-optimization": "implicit-rates",
  "u-substitution-integrals": "integration-tech",
  "integration-by-parts": "integration-tech",
  "partial-fractions-integration": "integration-tech",
  "trig-integrals-substitution": "integration-tech",
};

export function getConceptLabKind(nodeId: string): ConceptLabKind | null {
  return NODE_LAB_MAP[nodeId] ?? null;
}

export function hasConceptLab(nodeId: string): boolean {
  return getConceptLabKind(nodeId) !== null;
}

export function getConceptLabGroup(kind: ConceptLabKind): ConceptLabGroup {
  return LAB_KIND_GROUP[kind];
}

/** Canonical 42 primary node IDs (one per Interactive Visual) shared by /labs and Command Palette. */
export const CONCEPT_LAB_PRIMARY_NODE_IDS = [
  "place-value",
  "factors-multiples",
  "order-of-ops",
  "integers-negatives",
  "fraction-meaning",
  "ratios-rates",
  "exponents-roots",
  "like-terms-distributive",
  "one-step-equations",
  "linear-inequalities",
  "slope-intercept",
  "linear-systems",
  "perimeter-area",
  "pythagorean-theorem",
  "right-triangle-trig",
  "stats-probability",
  "polynomial-operations",
  "quadratic-formula",
  "rational-radical-expressions",
  "exponentials-logarithms",
  "complex-numbers",
  "binomial-probability-theorem",
  "unit-circle-radians",
  "function-composition-inverses",
  "conic-sections",
  "law-of-sines-cosines",
  "parametric-polar-curves",
  "logic-sets-proofs",
  "limits-continuity",
  "derivatives-power-chain",
  "product-quotient-rules",
  "linear-approximation-differentials",
  "derivative-applications",
  "definite-integrals",
  "u-substitution-integrals",
  "area-between-curves-volumes",
  "separable-first-order-odes",
  "infinite-series-convergence",
  "taylor-maclaurin-series",
  "matrix-operations",
  "orthogonality-projections",
  "partial-derivatives-gradients",
] as const;
