import type { CalcExpansionTools } from "./calcExpansionGenerators";
import type { DifficultyLevel } from "./difficulty";
import { getNode, getNodeStatus } from "./graph";
import type { DeltaMuState, DepthCompletionRecord, GeneratedProblem } from "./types";

export type TransferProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
export type TransferRng = () => number;

export type TransferGenerator = (
  rng: TransferRng,
  difficulty?: DifficultyLevel,
) => TransferProblemDraft;

export type TransferGeneratorFactory = (tools: CalcExpansionTools) => TransferGenerator;

export interface RegisteredTransferPack {
  /** Knowledge graph nodeId this Reverse-Transfer pack deepens (Tiers 1–8 hubs). */
  nodeId: string;
  slug: string;
  title: string;
  targetSeconds?: number;
  /** Factory matching the Wave 8A `create*TransferGenerator(tools)` signature. */
  createGenerator: TransferGeneratorFactory;
}

export interface RegisteredCalculusBridge {
  slug: string;
  title: string;
  /** Prerequisite Foundations/Algebra/Geometry/Precalc nodeIds bridged into Calculus 1. */
  prereqNodeIds: readonly string[];
  /** Target Tier 9 Calculus 1 nodeId powered by this bridge. */
  calcNodeId: string;
  targetSeconds?: number;
  /** Factory matching the Wave 8B `createBridge*Generator(tools)` signature. */
  createGenerator: TransferGeneratorFactory;
}

export interface TransferTagInfo {
  source: "transfer" | "bridge" | "fallback";
  label: string;
  detail: string;
}

export interface TransferProblemResult {
  problem: GeneratedProblem;
  tag: TransferTagInfo;
}

const TRANSFER_PACK_REGISTRY = new Map<string, RegisteredTransferPack>();
const CALCULUS_BRIDGE_REGISTRY = new Map<string, RegisteredCalculusBridge>();
const UNREGISTERED_TRANSFER_NODES = new Set<string>();
const UNREGISTERED_BRIDGE_SLUGS = new Set<string>();
const GENERATOR_CACHE = new WeakMap<TransferGeneratorFactory, TransferGenerator>();

function resolveCachedGenerator(
  factory: TransferGeneratorFactory,
  tools: CalcExpansionTools,
): TransferGenerator {
  let cached = GENERATOR_CACHE.get(factory);
  if (!cached) {
    cached = factory(tools);
    GENERATOR_CACHE.set(factory, cached);
  }
  return cached;
}

/** Registers a Wave 8A Reverse-Transfer & Conceptual Mastery generator for a node. */
export function registerTransferPack(entry: RegisteredTransferPack): void {
  TRANSFER_PACK_REGISTRY.set(entry.nodeId, entry);
}

export function unregisterTransferPack(nodeId: string): void {
  TRANSFER_PACK_REGISTRY.delete(nodeId);
  UNREGISTERED_TRANSFER_NODES.add(nodeId);
}

export function isTransferPackUnregistered(nodeId: string): boolean {
  return UNREGISTERED_TRANSFER_NODES.has(nodeId);
}

export function getTransferPack(nodeId: string): RegisteredTransferPack | null {
  return TRANSFER_PACK_REGISTRY.get(nodeId) ?? null;
}

export function hasTransferPack(nodeId: string): boolean {
  return TRANSFER_PACK_REGISTRY.has(nodeId);
}

export function listRegisteredTransferNodes(): string[] {
  return [...TRANSFER_PACK_REGISTRY.keys()].sort();
}

/** Registers a Wave 8B Cross-Tier Foundations → Calculus 1 Bridge generator. */
export function registerCalculusBridge(entry: RegisteredCalculusBridge): void {
  UNREGISTERED_BRIDGE_SLUGS.delete(entry.slug);
  CALCULUS_BRIDGE_REGISTRY.set(entry.slug, entry);
}

export function unregisterCalculusBridge(slug: string): void {
  CALCULUS_BRIDGE_REGISTRY.delete(slug);
  UNREGISTERED_BRIDGE_SLUGS.add(slug);
}

export function isCalculusBridgeUnregistered(slug: string): boolean {
  return UNREGISTERED_BRIDGE_SLUGS.has(slug);
}

export function getCalculusBridge(slug: string): RegisteredCalculusBridge | null {
  return CALCULUS_BRIDGE_REGISTRY.get(slug) ?? null;
}

export function getCalculusBridgesForCalcNode(calcNodeId: string): RegisteredCalculusBridge[] {
  return [...CALCULUS_BRIDGE_REGISTRY.values()].filter((b) => b.calcNodeId === calcNodeId);
}

export function getCalculusBridgesForPrereq(prereqNodeId: string): RegisteredCalculusBridge[] {
  return [...CALCULUS_BRIDGE_REGISTRY.values()].filter((b) =>
    b.prereqNodeIds.includes(prereqNodeId),
  );
}

export function listRegisteredCalculusBridges(): RegisteredCalculusBridge[] {
  return [...CALCULUS_BRIDGE_REGISTRY.values()];
}

export interface TransferCatalogItem {
  nodeId: string;
  slug: string;
  title: string;
}

export interface CalculusBridgeCatalogItem {
  slug: string;
  title: string;
  prereqNodeIds: readonly string[];
  calcNodeId: string;
}

/**
 * Pure metadata lookup for UI surfaces (`/map`, `/today`) that must NEVER import
 * `./generators`. Checks both live registered generators and static catalog metadata.
 */
const DEFAULT_TRANSFER_CATALOG: readonly TransferCatalogItem[] = [
  { nodeId: "order-of-ops", slug: "order-of-ops-transfer", title: "Order of Operations Reverse-Transfer" },
  { nodeId: "fraction-add-sub", slug: "fraction-add-sub-transfer", title: "Fraction Addition & Subtraction Reverse-Transfer" },
  { nodeId: "signed-arithmetic", slug: "signed-arithmetic-transfer", title: "Signed Arithmetic Reverse-Transfer" },
  { nodeId: "percent-change", slug: "percent-change-transfer", title: "Percent Change Reverse-Transfer" },
  { nodeId: "integer-exponents", slug: "integer-exponents-transfer", title: "Exponent Rules Reverse-Transfer" },
  { nodeId: "like-terms-distributive", slug: "like-terms-distributive-transfer", title: "Like Terms & Distributive Reverse-Transfer" },
  { nodeId: "slope-intercept", slug: "slope-intercept-transfer", title: "Slope-Intercept Reverse-Transfer" },
  { nodeId: "linear-systems", slug: "linear-systems-transfer", title: "Linear Systems Structural Transfer" },
  { nodeId: "factoring-quadratics", slug: "factoring-quadratics-transfer", title: "Factoring Quadratics Reverse-Transfer" },
  { nodeId: "right-triangle-trig", slug: "right-triangle-trig-transfer", title: "Right-Triangle Trig Reverse-Transfer" },
  { nodeId: "quadratic-formula", slug: "quadratic-formula-transfer", title: "Discriminant & Quadratic Formula Reverse-Transfer" },
  { nodeId: "exponentials-logarithms", slug: "exp-log-transfer", title: "Exponentials & Logarithms Reverse-Transfer" },
  { nodeId: "unit-circle-radians", slug: "unit-circle-transfer", title: "Unit Circle & Radians Reverse-Transfer" },
  { nodeId: "function-composition-inverses", slug: "composition-inverses-transfer", title: "Composition & Inverses Reverse-Transfer" },
  { nodeId: "factors-multiples", slug: "factors-multiples-transfer", title: "Factors, Multiples, GCF & LCM Reverse-Transfer" },
  { nodeId: "fraction-mul-div", slug: "fraction-mul-div-transfer", title: "Fraction Multiplication & Division Reverse-Transfer" },
  { nodeId: "proportions", slug: "proportions-transfer", title: "Proportions & Scaling Invariance Reverse-Transfer" },
  { nodeId: "exponents-roots", slug: "exponents-roots-transfer", title: "Exponents & Roots Reverse-Transfer" },
  { nodeId: "two-step-equations", slug: "two-step-equations-transfer", title: "Two-Step Equations Reverse-Transfer" },
  { nodeId: "linear-inequalities", slug: "linear-inequalities-transfer", title: "Linear Inequalities & Sign-Flip Reverse-Transfer" },
  { nodeId: "perimeter-area", slug: "perimeter-area-transfer", title: "Perimeter & Area Structural Reverse-Transfer" },
  { nodeId: "pythagorean-theorem", slug: "pythagorean-theorem-transfer", title: "Pythagorean Theorem Reverse-Transfer" },
  { nodeId: "similar-triangles", slug: "similar-triangles-transfer", title: "Similar Triangles & Ratio Transfer" },
  { nodeId: "polynomial-operations", slug: "polynomial-ops-transfer", title: "Polynomial Operations & Remainder Reverse-Transfer" },
  { nodeId: "rational-radical-expressions", slug: "rational-radical-transfer", title: "Rational & Radical Expressions Reverse-Transfer" },
  { nodeId: "sequences-series", slug: "sequences-series-transfer", title: "Sequences & Series Reverse-Transfer" },
  { nodeId: "trig-identities-equations", slug: "trig-identities-transfer", title: "Trig Identities & Quadrant Sign Reverse-Transfer" },
  { nodeId: "domain-range-asymptotes", slug: "domain-range-asymptotes-transfer", title: "Domain, Range & Asymptotes Reverse-Transfer" },
  { nodeId: "limits-continuity", slug: "limits-continuity-transfer", title: "Limits & Continuity Reverse-Transfer" },
  { nodeId: "derivatives-power-chain", slug: "derivatives-power-chain-transfer", title: "Power & Chain Rule Reverse-Transfer" },
  { nodeId: "product-quotient-rules", slug: "product-quotient-transfer", title: "Product & Quotient Rules Conceptual Transfer" },
  { nodeId: "derivative-applications", slug: "derivative-applications-transfer", title: "Derivative Applications & Extrema Conceptual Transfer" },
  { nodeId: "definite-integrals", slug: "definite-integrals-transfer", title: "Definite Integrals & FTC Conceptual Transfer" },
  { nodeId: "u-substitution-integrals", slug: "u-sub-integrals-transfer", title: "u-Substitution & Change-of-Limits Transfer" },
  { nodeId: "place-value", slug: "place-value-transfer", title: "Place Value & Expanded Form Reverse-Transfer" },
  { nodeId: "multi-digit-ops", slug: "multi-digit-ops-transfer", title: "Multi-Digit Arithmetic Reverse-Transfer" },
  { nodeId: "integers-negatives", slug: "integers-negatives-transfer", title: "Integers & Number-Line Distance Reverse-Transfer" },
  { nodeId: "fraction-meaning", slug: "fraction-meaning-transfer", title: "Fraction Equivalence & Part-Whole Reverse-Transfer" },
  { nodeId: "decimal-place-ops", slug: "decimal-place-ops-transfer", title: "Decimal Place Value & Scaling Reverse-Transfer" },
  { nodeId: "ratios-rates", slug: "ratios-rates-transfer", title: "Ratios, Part-to-Whole & Average Speed Transfer" },
  { nodeId: "percent-basics", slug: "percent-basics-transfer", title: "Percent-of-Whole Reverse-Transfer" },
  { nodeId: "algebra-expressions", slug: "algebra-expressions-transfer", title: "Algebraic Expressions & Structural Substitution Transfer" },
  { nodeId: "one-step-equations", slug: "one-step-equations-transfer", title: "One-Step Equations & Inverse Structure Transfer" },
  { nodeId: "multi-step-equations", slug: "multi-step-equations-transfer", title: "Multi-Step Equations & Structural Balance Transfer" },
  { nodeId: "circles", slug: "circles-transfer", title: "Circles, Circumference & Area Scaling Transfer" },
  { nodeId: "angles-triangles", slug: "angles-triangles-transfer", title: "Angles & Triangles Reverse-Transfer" },
  { nodeId: "distance-midpoint", slug: "distance-midpoint-transfer", title: "Distance & Midpoint Reverse-Transfer" },
  { nodeId: "complex-numbers", slug: "complex-numbers-transfer", title: "Complex Numbers, Conjugates & Modulus Transfer" },
  { nodeId: "implicit-logarithmic-diff", slug: "implicit-log-diff-transfer", title: "Implicit & Logarithmic Differentiation Reverse-Transfer" },
  { nodeId: "lhopital-indeterminate-limits", slug: "lhopital-transfer", title: "L'Hôpital's Rule & Indeterminate Forms Transfer" },
  { nodeId: "related-rates-optimization", slug: "related-rates-opt-transfer", title: "Related Rates & Optimization Reverse-Transfer" },
  { nodeId: "fractions-decimals-conv", slug: "fractions-decimals-conv-transfer", title: "Fractions & Decimals Equivalence Reverse-Transfer" },
  { nodeId: "word-problem-modeling", slug: "word-problem-modeling-transfer", title: "Word Problem Translation & Equation Modeling Transfer" },
  { nodeId: "scientific-notation", slug: "scientific-notation-transfer", title: "Scientific Notation Normalization & Magnitude Transfer" },
  { nodeId: "graphing-lines", slug: "graphing-lines-transfer", title: "Linear Graphs, Intercepts & Coordinate Area Transfer" },
  { nodeId: "graphing-systems", slug: "graphing-systems-transfer", title: "Graphical Systems, Parallelism & Intersection Transfer" },
  { nodeId: "absolute-value-equations", slug: "absolute-value-transfer", title: "Absolute Value Distance & Symmetry Reverse-Transfer" },
  { nodeId: "stats-probability", slug: "stats-probability-transfer", title: "Mean, Median & Weighted Average Reverse-Transfer" },
  { nodeId: "parallel-transversals", slug: "parallel-transversals-transfer", title: "Parallel Lines & Transversal Angle Reverse-Transfer" },
  { nodeId: "surface-area-volume", slug: "surface-area-volume-transfer", title: "3D Surface Area, Volume & Scaling Cube-Law Transfer" },
  { nodeId: "counting-permutations-combinations", slug: "counting-perm-comb-transfer", title: "Permutations, Combinations & Complement Counting Transfer" },
  { nodeId: "completing-the-square", slug: "completing-square-transfer", title: "Completing the Square & Vertex Form Reverse-Transfer" },
  { nodeId: "polynomial-division-roots", slug: "polynomial-division-roots-transfer", title: "Remainder & Factor Theorems Reverse-Transfer" },
  { nodeId: "binomial-probability-theorem", slug: "binomial-theorem-transfer", title: "Binomial Theorem Expansion & Coefficient Invariants Transfer" },
  { nodeId: "conditional-probability-bayes", slug: "conditional-bayes-transfer", title: "Conditional Probability & Bayes Inversion Reverse-Transfer" },
  { nodeId: "vectors-polar-intro", slug: "vectors-polar-transfer", title: "Vectors, Dot Product & Orthogonal Reverse-Transfer" },
  { nodeId: "conic-sections", slug: "conic-sections-transfer", title: "Conic Sections, Circles & Ellipse Foci Reverse-Transfer" },
  { nodeId: "law-of-sines-cosines", slug: "law-sines-cosines-transfer", title: "Law of Sines & Law of Cosines Reverse-Transfer" },
  { nodeId: "mean-value-theorem-curve-sketching", slug: "mvt-curve-sketching-transfer", title: "Mean Value Theorem & Curve Sketching Reverse-Transfer" },
  { nodeId: "linear-approximation-differentials", slug: "linear-approx-transfer", title: "Linear Approximation & Differentials Reverse-Transfer" },
  { nodeId: "area-between-curves-volumes", slug: "area-between-curves-transfer", title: "Area Between Curves & Disk/Washer Volumes Reverse-Transfer" },
  { nodeId: "parametric-polar-curves", slug: "parametric-polar-transfer", title: "Parametric Curves & Polar Coordinates Reverse-Transfer" },
  { nodeId: "expected-value-variance", slug: "expected-value-variance-transfer", title: "Expected Value & Variance Scaling Reverse-Transfer" },
  { nodeId: "logic-sets-proofs", slug: "logic-sets-proofs-transfer", title: "Sets, Inclusion-Exclusion & Induction Reverse-Transfer" },
  { nodeId: "modular-arithmetic-number-theory", slug: "modular-arithmetic-transfer", title: "Divisibility, GCD/LCM & Modular Arithmetic Transfer" },
  { nodeId: "integration-by-parts", slug: "integration-by-parts-transfer", title: "Integration by Parts & Tabular Method Transfer" },
  { nodeId: "partial-fractions-integration", slug: "partial-fractions-transfer", title: "Partial Fractions Decomposition Reverse-Transfer" },
  { nodeId: "trig-integrals-substitution", slug: "trig-integrals-sub-transfer", title: "Trigonometric Integrals & Trig Substitution Transfer" },
  { nodeId: "improper-integrals", slug: "improper-integrals-transfer", title: "Improper Integrals & Tail Convergence Transfer" },
  { nodeId: "infinite-series-convergence", slug: "infinite-series-transfer", title: "Geometric & Telescoping Series Reverse-Transfer" },
  { nodeId: "taylor-maclaurin-series", slug: "taylor-maclaurin-transfer", title: "Taylor/Maclaurin Coefficients & Radius Reverse-Transfer" },
  { nodeId: "separable-first-order-odes", slug: "separable-odes-transfer", title: "Separable Differential Equations & IVP Reverse-Transfer" },
] as const;

const TRANSFER_CATALOG = new Map<string, TransferCatalogItem>(
  DEFAULT_TRANSFER_CATALOG.map((item) => [item.nodeId, item]),
);
const DEFAULT_BRIDGE_CATALOG: readonly CalculusBridgeCatalogItem[] = [
  {
    slug: "bridge-exponents-to-power-rule",
    title: "Exponent Laws → Power Rule",
    prereqNodeIds: ["integer-exponents", "exponents-roots"],
    calcNodeId: "derivatives-power-chain",
  },
  {
    slug: "bridge-factoring-to-limits",
    title: "Factoring & Rationals → 0/0 Limits",
    prereqNodeIds: ["factoring-quadratics", "rational-radical-expressions"],
    calcNodeId: "limits-continuity",
  },
  {
    slug: "bridge-composition-to-chain-usub",
    title: "Composition → Chain Rule & u-Sub",
    prereqNodeIds: ["function-composition-inverses", "algebra-expressions"],
    calcNodeId: "u-substitution-integrals",
  },
  {
    slug: "bridge-linear-to-tangent-approx",
    title: "Slope-Intercept → Tangent Lines",
    prereqNodeIds: ["slope-intercept", "two-step-equations"],
    calcNodeId: "derivative-applications",
  },
  {
    slug: "bridge-trig-to-calc-trig",
    title: "Unit Circle & Identities → Trig Calculus",
    prereqNodeIds: ["unit-circle-radians", "trig-identities-equations"],
    calcNodeId: "derivatives-power-chain",
  },
  {
    slug: "bridge-geometry-to-opt-related-rates",
    title: "Geometry Formulas → Optimization & Related Rates",
    prereqNodeIds: ["perimeter-area", "circles", "pythagorean-theorem", "similar-triangles"],
    calcNodeId: "related-rates-optimization",
  },
  {
    slug: "bridge-algebra-to-product-quotient",
    title: "Polynomials & Rationals → Product & Quotient Rules",
    prereqNodeIds: ["polynomial-operations", "rational-radical-expressions"],
    calcNodeId: "product-quotient-rules",
  },
  {
    slug: "bridge-logs-to-implicit-log-diff",
    title: "Log Laws & Slope → Implicit & Log Differentiation",
    prereqNodeIds: ["exponentials-logarithms", "slope-intercept"],
    calcNodeId: "implicit-logarithmic-diff",
  },
  {
    slug: "bridge-area-to-definite-integrals",
    title: "Geometry Area & Sums → Definite Integrals",
    prereqNodeIds: ["perimeter-area", "signed-arithmetic", "sequences-series"],
    calcNodeId: "definite-integrals",
  },
  {
    slug: "bridge-rationals-exp-to-lhopital",
    title: "Rationals & Exponentials → L'Hôpital's Rule",
    prereqNodeIds: ["rational-radical-expressions", "exponentials-logarithms", "derivatives-power-chain"],
    calcNodeId: "lhopital-indeterminate-limits",
  },
  {
    slug: "bridge-quadratics-slope-to-mvt",
    title: "Slope & Quadratics → MVT & Curve Sketching",
    prereqNodeIds: ["slope-intercept", "completing-the-square", "quadratic-formula"],
    calcNodeId: "mean-value-theorem-curve-sketching",
  },
  {
    slug: "bridge-proportions-linear-to-differentials",
    title: "Proportions & Roots → Differentials & Linearization",
    prereqNodeIds: ["proportions", "slope-intercept", "exponents-roots"],
    calcNodeId: "linear-approximation-differentials",
  },
  {
    slug: "bridge-geometry-quadratics-to-area-volumes",
    title: "Geometry & Quadratics → Area Between Curves & Volumes",
    prereqNodeIds: ["perimeter-area", "circles", "surface-area-volume", "factoring-quadratics"],
    calcNodeId: "area-between-curves-volumes",
  },
  {
    slug: "bridge-inequalities-absval-to-sign-charts",
    title: "Inequalities & Factoring → Derivative Sign Charts",
    prereqNodeIds: ["linear-inequalities", "absolute-value-equations", "factoring-quadratics"],
    calcNodeId: "derivative-applications",
  },
  {
    slug: "bridge-domain-asymptotes-to-limits",
    title: "Domain & Asymptotes → Limits & Continuity",
    prereqNodeIds: ["domain-range-asymptotes", "fractions-decimals-conv", "polynomial-operations"],
    calcNodeId: "limits-continuity",
  },
] as const;

const BRIDGE_CATALOG = new Map<string, CalculusBridgeCatalogItem>(
  DEFAULT_BRIDGE_CATALOG.map((item) => [item.slug, item]),
);

export function registerTransferCatalog(items: readonly TransferCatalogItem[]): void {
  for (const item of items) TRANSFER_CATALOG.set(item.nodeId, item);
}

export function registerCalculusBridgeCatalog(items: readonly CalculusBridgeCatalogItem[]): void {
  for (const item of items) BRIDGE_CATALOG.set(item.slug, item);
}

export function getTransferCatalogForNode(nodeId: string): TransferCatalogItem | null {
  const live = TRANSFER_PACK_REGISTRY.get(nodeId);
  if (live) return { nodeId: live.nodeId, slug: live.slug, title: live.title };
  return TRANSFER_CATALOG.get(nodeId) ?? null;
}

export function getCalculusBridgesForNode(nodeId: string): CalculusBridgeCatalogItem[] {
  const bySlug = new Map<string, CalculusBridgeCatalogItem>();
  for (const b of BRIDGE_CATALOG.values()) {
    if (b.calcNodeId === nodeId || b.prereqNodeIds.includes(nodeId)) {
      bySlug.set(b.slug, b);
    }
  }
  for (const b of CALCULUS_BRIDGE_REGISTRY.values()) {
    if (b.calcNodeId === nodeId || b.prereqNodeIds.includes(nodeId)) {
      bySlug.set(b.slug, {
        slug: b.slug,
        title: b.title,
        prereqNodeIds: b.prereqNodeIds,
        calcNodeId: b.calcNodeId,
      });
    }
  }
  return [...bySlug.values()];
}

export function listTransferCatalog(): TransferCatalogItem[] {
  const byNode = new Map<string, TransferCatalogItem>(TRANSFER_CATALOG);
  for (const live of TRANSFER_PACK_REGISTRY.values()) {
    byNode.set(live.nodeId, { nodeId: live.nodeId, slug: live.slug, title: live.title });
  }
  return [...byNode.values()];
}

export function listCalculusBridgeCatalog(): CalculusBridgeCatalogItem[] {
  const bySlug = new Map<string, CalculusBridgeCatalogItem>(BRIDGE_CATALOG);
  for (const live of CALCULUS_BRIDGE_REGISTRY.values()) {
    bySlug.set(live.slug, {
      slug: live.slug,
      title: live.title,
      prereqNodeIds: live.prereqNodeIds,
      calcNodeId: live.calcNodeId,
    });
  }
  return [...bySlug.values()];
}

export function hasTransferCatalogForNode(nodeId: string): boolean {
  return TRANSFER_PACK_REGISTRY.has(nodeId) || TRANSFER_CATALOG.has(nodeId);
}

export function hasCalculusBridgeForNode(nodeId: string): boolean {
  return getCalculusBridgesForNode(nodeId).length > 0;
}

export function getCalculusBridgeCatalogBySlug(slug: string): CalculusBridgeCatalogItem | null {
  const live = CALCULUS_BRIDGE_REGISTRY.get(slug);
  if (live) {
    return {
      slug: live.slug,
      title: live.title,
      prereqNodeIds: live.prereqNodeIds,
      calcNodeId: live.calcNodeId,
    };
  }
  return BRIDGE_CATALOG.get(slug) ?? null;
}

export function getTransferCompletion(
  state: DeltaMuState,
  nodeId: string,
): DepthCompletionRecord | null {
  const rec = state.completedTransfers?.[nodeId];
  return rec && rec.completions > 0 ? rec : null;
}

export function getBridgeCompletion(
  state: DeltaMuState,
  slug: string,
): DepthCompletionRecord | null {
  const rec = state.completedBridges?.[slug];
  return rec && rec.completions > 0 ? rec : null;
}

export function isTransferCompleted(state: DeltaMuState, nodeId: string): boolean {
  return getTransferCompletion(state, nodeId) !== null;
}

export function isBridgeCompleted(state: DeltaMuState, slug: string): boolean {
  return getBridgeCompletion(state, slug) !== null;
}

export interface TransferRecommendation {
  nodeId: string;
  title: string;
  shortTitle: string;
  tier: number;
  href: string;
  completed: boolean;
}

export interface BridgeRecommendation {
  slug: string;
  title: string;
  calcNodeId: string;
  calcShortTitle: string;
  prereqSummary: string;
  href: string;
  isReady: boolean;
  completed: boolean;
}

export interface TierTransferBridgeDepth {
  transferCount: number;
  completedTransferCount: number;
  bridgeCount: number;
  completedBridgeCount: number;
}

export interface TransferBridgeSummary {
  totalTransferHubs: number;
  unlockedTransferHubs: number;
  masteredTransferHubs: number;
  completedTransferHubs: number;
  totalBridges: number;
  readyBridges: number;
  masteredBridges: number;
  completedBridges: number;
  byTier: Record<number, TierTransferBridgeDepth>;
  recommendedTransfer: TransferRecommendation | null;
  recommendedBridge: BridgeRecommendation | null;
}

/**
 * Pure metadata summary of Reverse-Transfer Mastery Hubs and Cross-Tier Calculus 1 Bridges
 * for `/character`, `/map`, `/review`, and `/today` — zero generator imports.
 */
export function computeTransferBridgeSummary(state: DeltaMuState): TransferBridgeSummary {
  const transfers = listTransferCatalog();
  const bridges = listCalculusBridgeCatalog();
  const byTier: Record<number, TierTransferBridgeDepth> = {};
  const tierBridgeSlugs = new Map<number, Set<string>>();
  const tierCompletedBridgeSlugs = new Map<number, Set<string>>();

  const ensureTier = (tier: number): TierTransferBridgeDepth => {
    if (!byTier[tier]) {
      byTier[tier] = {
        transferCount: 0,
        completedTransferCount: 0,
        bridgeCount: 0,
        completedBridgeCount: 0,
      };
    }
    return byTier[tier]!;
  };

  let unlockedTransferHubs = 0;
  let masteredTransferHubs = 0;
  let completedTransferHubs = 0;
  let bestUncompletedMasteredTransfer: TransferRecommendation | null = null;
  let bestUncompletedUnlockedTransfer: TransferRecommendation | null = null;
  let bestCompletedMasteredTransfer: TransferRecommendation | null = null;
  let bestCompletedUnlockedTransfer: TransferRecommendation | null = null;

  for (const item of transfers) {
    const node = getNode(item.nodeId);
    if (!node) continue;
    const tierDepth = ensureTier(node.tier);
    tierDepth.transferCount += 1;
    const completed = isTransferCompleted(state, node.id);
    if (completed) {
      completedTransferHubs += 1;
      tierDepth.completedTransferCount += 1;
    }
    const status = getNodeStatus(node.id, state.mastery);
    if (status === "locked") continue;
    unlockedTransferHubs += 1;
    const rec: TransferRecommendation = {
      nodeId: node.id,
      title: item.title,
      shortTitle: node.shortTitle,
      tier: node.tier,
      href: `/session/${encodeURIComponent(node.id)}?mode=review&transfer=1`,
      completed,
    };
    if (status === "mastered") {
      masteredTransferHubs += 1;
      if (!completed) {
        if (
          !bestUncompletedMasteredTransfer ||
          node.tier >= bestUncompletedMasteredTransfer.tier
        ) {
          bestUncompletedMasteredTransfer = rec;
        }
      } else if (
        !bestCompletedMasteredTransfer ||
        node.tier >= bestCompletedMasteredTransfer.tier
      ) {
        bestCompletedMasteredTransfer = rec;
      }
    } else if (!completed) {
      if (
        !bestUncompletedUnlockedTransfer ||
        node.tier < bestUncompletedUnlockedTransfer.tier
      ) {
        bestUncompletedUnlockedTransfer = rec;
      }
    } else if (
      !bestCompletedUnlockedTransfer ||
      node.tier < bestCompletedUnlockedTransfer.tier
    ) {
      bestCompletedUnlockedTransfer = rec;
    }
  }

  let readyBridges = 0;
  let masteredBridges = 0;
  let completedBridges = 0;
  let bestUncompletedMasteredBridge: BridgeRecommendation | null = null;
  let bestUncompletedReadyBridge: BridgeRecommendation | null = null;
  let bestUncompletedFallbackBridge: BridgeRecommendation | null = null;
  let bestCompletedMasteredBridge: BridgeRecommendation | null = null;
  let bestCompletedReadyBridge: BridgeRecommendation | null = null;
  let fallbackBridge: BridgeRecommendation | null = null;

  for (const b of bridges) {
    const calcNode = getNode(b.calcNodeId);
    const involvedTiers = new Set<number>();
    if (calcNode) involvedTiers.add(calcNode.tier);
    const prereqTitles: string[] = [];
    let anyUnlocked = calcNode ? getNodeStatus(calcNode.id, state.mastery) !== "locked" : false;
    let allPrereqsMastered = b.prereqNodeIds.length > 0;

    for (const pid of b.prereqNodeIds) {
      const pNode = getNode(pid);
      if (pNode) {
        involvedTiers.add(pNode.tier);
        prereqTitles.push(pNode.shortTitle);
      }
      const pStatus = getNodeStatus(pid, state.mastery);
      if (pStatus !== "locked") anyUnlocked = true;
      if (pStatus !== "mastered") allPrereqsMastered = false;
    }

    const completed = isBridgeCompleted(state, b.slug);
    if (completed) completedBridges += 1;

    for (const tier of involvedTiers) {
      let set = tierBridgeSlugs.get(tier);
      if (!set) {
        set = new Set();
        tierBridgeSlugs.set(tier, set);
      }
      set.add(b.slug);
      if (completed) {
        let doneSet = tierCompletedBridgeSlugs.get(tier);
        if (!doneSet) {
          doneSet = new Set();
          tierCompletedBridgeSlugs.set(tier, doneSet);
        }
        doneSet.add(b.slug);
      }
    }

    const rec: BridgeRecommendation = {
      slug: b.slug,
      title: b.title,
      calcNodeId: b.calcNodeId,
      calcShortTitle: calcNode?.shortTitle ?? b.calcNodeId,
      prereqSummary: prereqTitles.join(" · "),
      href: `/session/${encodeURIComponent(b.calcNodeId)}?mode=review&bridge=${encodeURIComponent(b.slug)}`,
      isReady: anyUnlocked,
      completed,
    };

    if (!fallbackBridge) fallbackBridge = rec;
    if (!completed && !bestUncompletedFallbackBridge) bestUncompletedFallbackBridge = rec;

    if (anyUnlocked) {
      readyBridges += 1;
      if (!completed && !bestUncompletedReadyBridge) bestUncompletedReadyBridge = rec;
      if (completed && !bestCompletedReadyBridge) bestCompletedReadyBridge = rec;
    }
    if (allPrereqsMastered) {
      masteredBridges += 1;
      const calcMastered = calcNode && getNodeStatus(calcNode.id, state.mastery) === "mastered";
      if (!completed) {
        if (!bestUncompletedMasteredBridge || !calcMastered) {
          bestUncompletedMasteredBridge = rec;
        }
      } else if (!bestCompletedMasteredBridge || !calcMastered) {
        bestCompletedMasteredBridge = rec;
      }
    }
  }

  for (const [tier, slugs] of tierBridgeSlugs.entries()) {
    ensureTier(tier).bridgeCount = slugs.size;
  }
  for (const [tier, slugs] of tierCompletedBridgeSlugs.entries()) {
    ensureTier(tier).completedBridgeCount = slugs.size;
  }

  return {
    totalTransferHubs: transfers.length,
    unlockedTransferHubs,
    masteredTransferHubs,
    completedTransferHubs,
    totalBridges: bridges.length,
    readyBridges,
    masteredBridges,
    completedBridges,
    byTier,
    recommendedTransfer:
      bestUncompletedMasteredTransfer ??
      bestUncompletedUnlockedTransfer ??
      bestCompletedMasteredTransfer ??
      bestCompletedUnlockedTransfer,
    recommendedBridge:
      bestUncompletedMasteredBridge ??
      bestUncompletedReadyBridge ??
      bestUncompletedFallbackBridge ??
      bestCompletedMasteredBridge ??
      bestCompletedReadyBridge ??
      fallbackBridge,
  };
}

function formatBridgeDetail(bridge: RegisteredCalculusBridge): string {
  const prereqTitles = bridge.prereqNodeIds
    .map((id) => getNode(id)?.shortTitle)
    .filter((t): t is string => Boolean(t));
  const calcTitle = getNode(bridge.calcNodeId)?.shortTitle ?? bridge.calcNodeId;
  if (prereqTitles.length === 0) return calcTitle;
  return `${prereqTitles.join(" · ")} → ${calcTitle}`;
}

/**
 * Pure dispatcher for Reverse-Transfer (Track 8A) and Foundations → Calculus 1 Bridge
 * (Track 8B) sessions. Keeps `transferRegistry.ts` free of heavy `./generators` imports
 * and gracefully falls back to `fallbackGenerate` when a pack is not yet registered.
 */
export function resolveTransferOrBridgeProblem({
  nodeId,
  seed,
  difficulty,
  patternId,
  transfer,
  bridgeSlug,
  tools,
  createRng,
  fallbackGenerate,
}: {
  nodeId: string;
  seed: number;
  difficulty?: DifficultyLevel;
  patternId?: string;
  transfer?: boolean;
  bridgeSlug?: string;
  tools: CalcExpansionTools;
  createRng: (seed: number) => TransferRng;
  fallbackGenerate: (
    nodeId: string,
    seed: number,
    difficulty?: DifficultyLevel,
    patternId?: string,
  ) => GeneratedProblem;
}): TransferProblemResult {
  const actualSeed = seed >>> 0;
  const targetDifficulty: DifficultyLevel = difficulty ?? 2;

  if (bridgeSlug) {
    const bridge = getCalculusBridge(bridgeSlug);
    if (bridge) {
      const gen = resolveCachedGenerator(bridge.createGenerator, tools);
      const draft = gen(createRng(actualSeed), targetDifficulty);
      const anchorNode = getNode(bridge.calcNodeId) ?? getNode(nodeId);
      return {
        problem: {
          ...draft,
          id: `bridge-${bridge.slug}-${actualSeed.toString(36)}`,
          nodeId: anchorNode?.id ?? nodeId,
          targetSeconds: bridge.targetSeconds ?? Math.max(32, anchorNode?.targetSeconds ?? 32),
          difficulty: targetDifficulty,
        },
        tag: {
          source: "bridge",
          label: "Calculus 1 Bridge",
          detail: formatBridgeDetail(bridge),
        },
      };
    }
    const fallbackNode = getNode(nodeId);
    return {
      problem: fallbackGenerate(nodeId, seed, difficulty, patternId),
      tag: {
        source: "fallback",
        label: "Calculus 1 Bridge",
        detail: fallbackNode?.shortTitle ?? nodeId,
      },
    };
  }

  if (transfer) {
    const pack = getTransferPack(nodeId);
    if (pack) {
      const gen = resolveCachedGenerator(pack.createGenerator, tools);
      const draft = gen(createRng(actualSeed), targetDifficulty);
      const anchorNode = getNode(nodeId);
      return {
        problem: {
          ...draft,
          id: `transfer-${pack.slug}-${actualSeed.toString(36)}`,
          nodeId,
          targetSeconds: pack.targetSeconds ?? Math.max(28, anchorNode?.targetSeconds ?? 28),
          difficulty: targetDifficulty,
        },
        tag: {
          source: "transfer",
          label: "Structural Transfer",
          detail: anchorNode?.shortTitle ?? pack.title,
        },
      };
    }
  }

  const fallbackNode = getNode(nodeId);
  return {
    problem: fallbackGenerate(nodeId, seed, difficulty, patternId),
    tag: {
      source: "fallback",
      label: "Structural Transfer",
      detail: fallbackNode?.shortTitle ?? nodeId,
    },
  };
}
