import type { CalcExpansionTools } from "./calcExpansionGenerators";
import type { DifficultyLevel } from "./difficulty";
import { getNode, getNodeStatus, KNOWLEDGE_GRAPH, NODE_BY_ID } from "./graph";
import { retrievability } from "./mastery";
import {
  ALL_TIERS,
  type DeltaMuState,
  type GeneratedProblem,
  type MathTier,
  type StudyEvent,
} from "./types";

export const SENTINEL_BOSS_SEGMENTS = 6;
export const SENTINEL_PASS_THRESHOLD = 5;
export const SENTINEL_CREST_XP = 50;
export const SENTINEL_UNLOCK_RATIO = 0.8;

export interface TierSentinelCluster {
  tier: MathTier;
  roman: string;
  sentinelName: string;
  shortTitle: string;
  /** Target 90-node boss cluster IDs (from Wave 3 Global DAG Audit). */
  bossNodeIds: readonly string[];
  /** Guaranteed-active fallback tier nodes when a 90-node target is not yet in KNOWLEDGE_GRAPH. */
  fallbackNodeIds: readonly string[];
  synthesisChallengeFocus: string;
}

export interface ResolvedTierSentinel extends TierSentinelCluster {
  /** Active node IDs present in the current KNOWLEDGE_GRAPH (always length >= 1, up to 3). */
  activeBossNodeIds: string[];
}

export interface FireHubEntry {
  nodeId: string;
  estimatedEncompassedCount: number;
  whyHighLeverage: string;
}

/**
 * 10 high-leverage FIRe hub nodes identified in `wave3-global:dag-audit-90`.
 * Automatically scoped to nodes present in the live `KNOWLEDGE_GRAPH`.
 */
export const FIRE_HUB_CATALOG: readonly FireHubEntry[] = [
  {
    nodeId: "place-value",
    estimatedEncompassedCount: 88,
    whyHighLeverage: "Almost every numeric and algebraic topic builds directly or transitively on place value.",
  },
  {
    nodeId: "signed-arithmetic",
    estimatedEncompassedCount: 61,
    whyHighLeverage: "Signed arithmetic underpins exponents, expressions, equations, functions, and calculus.",
  },
  {
    nodeId: "algebra-expressions",
    estimatedEncompassedCount: 55,
    whyHighLeverage: "Variable expressions are the gateway to equations, graphing, polynomials, and advanced algebra.",
  },
  {
    nodeId: "integer-exponents",
    estimatedEncompassedCount: 42,
    whyHighLeverage: "Exponent rules power scientific notation, polynomials, exponentials, and series.",
  },
  {
    nodeId: "trig-identities-equations",
    estimatedEncompassedCount: 18,
    whyHighLeverage: "Trig identities bridge limits, derivatives, integrals, and parametric/polar forms.",
  },
  {
    nodeId: "polynomial-division-roots",
    estimatedEncompassedCount: 9,
    whyHighLeverage: "Polynomial division and roots drive factor theorems, partial fractions, and eigenvalues.",
  },
  {
    nodeId: "derivative-applications",
    estimatedEncompassedCount: 7,
    whyHighLeverage: "Derivative applications unify optimization, related rates, and curve analysis.",
  },
  {
    nodeId: "sequences-series",
    estimatedEncompassedCount: 6,
    whyHighLeverage: "Sequences and series underpin convergence tests, Taylor polynomials, and matrix powers.",
  },
  {
    nodeId: "exponentials-logarithms",
    estimatedEncompassedCount: 5,
    whyHighLeverage: "Exponentials and logs support growth models, differentiation, integration, and inverses.",
  },
  {
    nodeId: "similar-triangles",
    estimatedEncompassedCount: 4,
    whyHighLeverage: "Similarity links geometry, right-triangle trig, and the laws of sines and cosines.",
  },
] as const;

export function getActiveFireHubMap(): Map<string, FireHubEntry> {
  const map = new Map<string, FireHubEntry>();
  for (const hub of FIRE_HUB_CATALOG) {
    if (NODE_BY_ID.has(hub.nodeId)) {
      map.set(hub.nodeId, hub);
    }
  }
  return map;
}

/**
 * 10 Tier Sentinel Boss Clusters grounded in `wave3-global:dag-audit-90`,
 * mapped cleanly to active nodes at 63 nodes and automatically lighting up
 * Wave 4 Tier 9/10 boss nodes as soon as the 90-node graph is integrated.
 */
export const TIER_SENTINEL_CLUSTERS: readonly TierSentinelCluster[] = [
  {
    tier: 1,
    roman: "I",
    sentinelName: "Foundations Capstone · Arithmetic Fluency",
    shortTitle: "Arithmetic Sentinel",
    bossNodeIds: ["order-of-ops", "factors-multiples", "integers-negatives"],
    fallbackNodeIds: ["multi-digit-ops", "place-value"],
    synthesisChallengeFocus:
      "Combine order of operations, factors, and signed integers in fluent multi-step arithmetic.",
  },
  {
    tier: 2,
    roman: "II",
    sentinelName: "Rational Number Synthesis Capstone",
    shortTitle: "Rational Sentinel",
    bossNodeIds: ["fractions-decimals-conv", "signed-arithmetic", "decimal-place-ops"],
    fallbackNodeIds: ["fraction-add-sub", "fraction-mul-div"],
    synthesisChallengeFocus:
      "Convert fluently between fractions, decimals, and signed quantities while preserving exact value.",
  },
  {
    tier: 3,
    roman: "III",
    sentinelName: "Rates, Percents & Modeling Capstone",
    shortTitle: "Proportional Sentinel",
    bossNodeIds: ["proportions", "percent-change", "word-problem-modeling"],
    fallbackNodeIds: ["ratios-rates", "percent-basics"],
    synthesisChallengeFocus:
      "Model multi-step real-world rates using proportions and percent change together.",
  },
  {
    tier: 4,
    roman: "IV",
    sentinelName: "Pre-Algebra Expressions Capstone",
    shortTitle: "Expressions Sentinel",
    bossNodeIds: ["integer-exponents", "like-terms-distributive", "scientific-notation"],
    fallbackNodeIds: ["exponents-roots", "algebra-expressions"],
    synthesisChallengeFocus:
      "Simplify expressions with exponent laws, distributive structure, and powers-of-ten notation.",
  },
  {
    tier: 5,
    roman: "V",
    sentinelName: "Linear Systems & Graphing Capstone",
    shortTitle: "Linear Systems Sentinel",
    bossNodeIds: ["linear-systems", "graphing-systems", "factoring-quadratics"],
    fallbackNodeIds: ["slope-intercept", "multi-step-equations"],
    synthesisChallengeFocus:
      "Solve systems algebraically and graphically, and factor quadratic models from structure.",
  },
  {
    tier: 6,
    roman: "VI",
    sentinelName: "Geometry, Data & Trigonometry Capstone",
    shortTitle: "Geometry & Trig Sentinel",
    bossNodeIds: ["pythagorean-theorem", "right-triangle-trig", "stats-probability"],
    fallbackNodeIds: ["similar-triangles", "surface-area-volume"],
    synthesisChallengeFocus:
      "Combine geometric relationships, right-triangle trigonometric ratios, and probability reasoning.",
  },
  {
    tier: 7,
    roman: "VII",
    sentinelName: "Algebra II Functions Capstone",
    shortTitle: "Functions Sentinel",
    bossNodeIds: ["quadratic-formula", "exponentials-logarithms", "polynomial-operations"],
    fallbackNodeIds: ["complex-numbers", "rational-radical-expressions"],
    synthesisChallengeFocus:
      "Synthesize polynomial, quadratic, exponential, and logarithmic models without hints.",
  },
  {
    tier: 8,
    roman: "VIII",
    sentinelName: "Precalculus Analysis Capstone",
    shortTitle: "Precalculus Sentinel",
    bossNodeIds: ["trig-identities-equations", "domain-range-asymptotes", "vectors-polar-intro"],
    fallbackNodeIds: ["unit-circle-radians", "function-composition-inverses"],
    synthesisChallengeFocus:
      "Analyze function behavior across trig identities, asymptotes, inverses, and vectors.",
  },
  {
    tier: 9,
    roman: "IX",
    sentinelName: "Calculus Core Capstone",
    shortTitle: "Calculus Sentinel",
    bossNodeIds: ["derivatives-power-chain", "definite-integrals", "taylor-maclaurin-series"],
    fallbackNodeIds: ["u-substitution-integrals", "derivative-applications", "limits-continuity"],
    synthesisChallengeFocus:
      "Differentiate, integrate, and analyze rates and accumulation in a closed-book synthesis.",
  },
  {
    tier: 10,
    roman: "X",
    sentinelName: "Linear Algebra & Eigenstructure Capstone",
    shortTitle: "Eigenstructure Sentinel",
    bossNodeIds: [
      "eigenvalues-transformations",
      "orthogonality-projections",
      "diagonalization-matrix-powers",
    ],
    fallbackNodeIds: ["determinants-inverses", "matrix-operations"],
    synthesisChallengeFocus:
      "Apply linear transformations, determinants, inverses, and eigenstructure under exam rigor.",
  },
] as const;

export function sentinelBadgeId(tier: MathTier): string {
  return `sentinel-tier-${tier}`;
}

export function sentinelEventId(tier: MathTier): string {
  return `ev-sentinel-tier-${tier}`;
}

function resolveActiveBossNodeIds(cluster: TierSentinelCluster): string[] {
  const chosen: string[] = [];
  for (const id of [...cluster.bossNodeIds, ...cluster.fallbackNodeIds]) {
    if (NODE_BY_ID.has(id) && !chosen.includes(id)) {
      chosen.push(id);
    }
    if (chosen.length >= 3) break;
  }
  if (chosen.length === 0) {
    for (const node of KNOWLEDGE_GRAPH) {
      if (node.tier === cluster.tier) {
        chosen.push(node.id);
        if (chosen.length >= 3) break;
      }
    }
  }
  return chosen;
}

export function getTierSentinel(tier: MathTier): ResolvedTierSentinel {
  const cluster =
    TIER_SENTINEL_CLUSTERS.find((item) => item.tier === tier) ?? TIER_SENTINEL_CLUSTERS[0]!;
  return {
    ...cluster,
    activeBossNodeIds: resolveActiveBossNodeIds(cluster),
  };
}

export function getSentinelForNode(nodeId: string): ResolvedTierSentinel | null {
  for (const tier of ALL_TIERS) {
    const resolved = getTierSentinel(tier);
    if (resolved.activeBossNodeIds.includes(nodeId)) {
      return resolved;
    }
  }
  return null;
}

export function getSentinelNodeSet(): Set<string> {
  const set = new Set<string>();
  for (const tier of ALL_TIERS) {
    for (const id of getTierSentinel(tier).activeBossNodeIds) {
      set.add(id);
    }
  }
  return set;
}

export type TierSentinelStatus = "locked" | "ready" | "cleared";

export interface TierSentinelProgress {
  tier: MathTier;
  sentinel: ResolvedTierSentinel;
  masteredCount: number;
  totalCount: number;
  pct: number;
  status: TierSentinelStatus;
  clearedAt: number | null;
  href: string;
}

export function getTierSentinelProgress(
  tier: MathTier,
  state: DeltaMuState,
): TierSentinelProgress {
  const sentinel = getTierSentinel(tier);
  const tierNodes = KNOWLEDGE_GRAPH.filter((node) => node.tier === tier);
  const totalCount = tierNodes.length;
  const masteredCount = tierNodes.filter(
    (node) => state.mastery[node.id]?.status === "mastered",
  ).length;
  const pct = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;
  const badgeId = sentinelBadgeId(tier);
  const clearedAt = state.earnedBadges?.[badgeId] ?? null;
  const ratio = totalCount > 0 ? masteredCount / totalCount : 0;
  const status: TierSentinelStatus =
    clearedAt !== null
      ? "cleared"
      : ratio >= SENTINEL_UNLOCK_RATIO
        ? "ready"
        : "locked";

  return {
    tier,
    sentinel,
    masteredCount,
    totalCount,
    pct,
    status,
    clearedAt,
    href: `/session/quiz?tier=${tier}&boss=1`,
  };
}

export function getAllTierSentinelProgress(state: DeltaMuState): TierSentinelProgress[] {
  return ALL_TIERS.map((tier) => getTierSentinelProgress(tier, state));
}

export function getNextReadySentinel(state: DeltaMuState): TierSentinelProgress | null {
  return getAllTierSentinelProgress(state).find((item) => item.status === "ready") ?? null;
}

export type SentinelPhaseNumber = 1 | 2 | 3;

export interface SentinelBossSlot {
  segment: number;
  phase: SentinelPhaseNumber;
  phaseTitle: string;
  nodeId: string;
  difficulty: DifficultyLevel;
}

const PHASE_META: Record<SentinelPhaseNumber, string> = {
  1: "Phase I · Structural Shield",
  2: "Phase II · Synthesis Core",
  3: "Phase III · Sentinel Finale",
};

/**
 * Build a deterministic 3-Phase, 6-Segment Tier Sentinel Boss sequence.
 * Prioritizes the tier's active Sentinel Boss Cluster (preferring mastered/unlocked nodes
 * so unlearned locked concepts never leak when the learner has mastered topics in this tier).
 */
export function pickSentinelBossQueue(
  tier: MathTier,
  state: DeltaMuState,
  now = Date.now(),
): SentinelBossSlot[] {
  const sentinel = getTierSentinel(tier);
  const tierNodes = KNOWLEDGE_GRAPH.filter((node) => node.tier === tier);
  const unlockedTierNodes = tierNodes.filter((node) => getNodeStatus(node.id, state.mastery) !== "locked");

  const sortWeakestFirst = (ids: string[]) =>
    [...ids].sort((a, b) => {
      const ra = retrievability(state.mastery[a], now);
      const rb = retrievability(state.mastery[b], now);
      if (ra !== rb) return ra - rb;
      return a.localeCompare(b);
    });

  const bossActive = sentinel.activeBossNodeIds;
  const unlockedBoss = bossActive.filter((id) => getNodeStatus(id, state.mastery) !== "locked");

  // Prefer unlocked/mastered boss nodes, supplemented by other unlocked tier nodes.
  // If the learner opened the boss URL directly with 0 tier progress, fall back cleanly to bossActive.
  const primaryPool =
    unlockedBoss.length > 0
      ? sortWeakestFirst(unlockedBoss)
      : unlockedTierNodes.length > 0
        ? sortWeakestFirst(unlockedTierNodes.map((n) => n.id))
        : bossActive;

  const extraUnlocked = sortWeakestFirst(
    unlockedTierNodes.map((n) => n.id).filter((id) => !primaryPool.includes(id)),
  );
  const fullPool = [...primaryPool, ...extraUnlocked];
  const fallbackPool = fullPool.length > 0 ? fullPool : bossActive;

  const pickAt = (idx: number): string =>
    fallbackPool[idx % fallbackPool.length] ?? KNOWLEDGE_GRAPH[0]!.id;

  const difficulties: readonly DifficultyLevel[] = [2, 2, 2, 3, 3, 3];
  const phases: readonly SentinelPhaseNumber[] = [1, 1, 2, 2, 3, 3];
  const slotIndices = [0, 1, 2, 3, 0, 1];

  return Array.from({ length: SENTINEL_BOSS_SEGMENTS }, (_, i) => {
    const phase = phases[i]!;
    return {
      segment: i + 1,
      phase,
      phaseTitle: PHASE_META[phase],
      nodeId: pickAt(slotIndices[i]!),
      difficulty: difficulties[i]!,
    };
  });
}

export interface SentinelCrestAward {
  state: DeltaMuState;
  awarded: boolean;
  xpAwarded: number;
  badgeId: string;
}

/**
 * Idempotently award the Tier Sentinel Crest (+50 XP + permanent earned badge)
 * upon shattering >= 5 of 6 Sentinel segments.
 */
export function awardSentinelCrest(
  state: DeltaMuState,
  tier: MathTier,
  now = Date.now(),
): SentinelCrestAward {
  const badgeId = sentinelBadgeId(tier);
  if (state.earnedBadges?.[badgeId]) {
    return { state, awarded: false, xpAwarded: 0, badgeId };
  }

  const sentinel = getTierSentinel(tier);
  const anchorNodeId = sentinel.activeBossNodeIds[0] ?? getNode("place-value")?.id ?? "place-value";
  const evId = sentinelEventId(tier);
  const alreadyHasEvent = state.events.some((ev) => ev.id === evId);
  const xpAwarded = alreadyHasEvent ? 0 : SENTINEL_CREST_XP;

  const eventsXpSum = state.events.reduce((sum, ev) => sum + ev.xpEarned, 0);
  const nextLifetimeXp = Math.max(state.lifetimeXp ?? 0, eventsXpSum) + xpAwarded;

  const crestEvent: StudyEvent | null = alreadyHasEvent
    ? null
    : {
        id: evId,
        nodeId: anchorNodeId,
        kind: "quiz",
        correct: true,
        responseMs: 1000,
        fluency: "fast",
        xpEarned: SENTINEL_CREST_XP,
        createdAt: now,
      };

  const nextState: DeltaMuState = {
    ...state,
    events: crestEvent ? [crestEvent, ...state.events].slice(0, 500) : state.events,
    lifetimeXp: nextLifetimeXp,
    earnedBadges: {
      ...(state.earnedBadges ?? {}),
      [badgeId]: now,
    },
    updatedAt: now,
  };

  return {
    state: nextState,
    awarded: true,
    xpAwarded,
    badgeId,
  };
}

export interface FluencyPaceReading {
  pct: number;
  band: "fluent" | "steady" | "focus";
  label: string;
  elapsedSec: number;
}

/**
 * Anti-anxiety Fluency Pace Bar reading for Tier Sentinel Bosses.
 * Never auto-fails the learner; smoothly communicates pace against fluency target.
 */
export function computeFluencyPace(
  elapsedMs: number,
  targetSeconds: number,
): FluencyPaceReading {
  const safeTarget = Math.max(10, targetSeconds);
  const elapsedSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const softWindowMs = safeTarget * 2000;
  const pct = Math.min(100, Math.round((Math.max(0, elapsedMs) / softWindowMs) * 100));

  if (elapsedMs <= safeTarget * 1000) {
    return { pct, band: "fluent", label: "Fluent pace", elapsedSec };
  }
  if (elapsedMs <= safeTarget * 1800) {
    return { pct, band: "steady", label: "Steady pace", elapsedSec };
  }
  return { pct, band: "focus", label: "Deep focus · No timeout", elapsedSec };
}

// ============================================================================
// TIER SENTINEL SYNTHESIS GENERATOR REGISTRY (Tiers 1–9 · Foundations → Calc 1)
// ============================================================================

export type SentinelSynthesisTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type SentinelProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
export type SentinelSynthesisRng = () => number;

export type SentinelSynthesisGenerator = (
  rng: SentinelSynthesisRng,
  difficulty?: DifficultyLevel,
) => SentinelProblemDraft;

export type SentinelSynthesisGeneratorFactory = (
  tools: CalcExpansionTools,
) => SentinelSynthesisGenerator;

export interface RegisteredSentinelSynthesis {
  tier: SentinelSynthesisTier;
  slug: string;
  /** Node IDs within the tier whose concepts are synthesized by this boss generator. */
  synthesizedNodeIds: readonly string[];
  /** Target fluency pace in seconds for synthesis boss problems in this tier. */
  targetSeconds?: number;
  /** Factory matching the Wave 7B `createTier*SentinelGenerator(tools)` signature. */
  createGenerator: SentinelSynthesisGeneratorFactory;
}

export interface SynthesizedSkillTag {
  nodeId: string;
  shortTitle: string;
}

export interface SentinelBossProblemResult {
  problem: GeneratedProblem;
  source: "synthesis" | "fallback";
  synthesizedSkills: SynthesizedSkillTag[];
}

const SENTINEL_SYNTHESIS_REGISTRY = new Map<SentinelSynthesisTier, RegisteredSentinelSynthesis>();
const SYNTHESIS_GENERATOR_CACHE = new WeakMap<
  SentinelSynthesisGeneratorFactory,
  SentinelSynthesisGenerator
>();

function isSynthesisTier(tier: MathTier): tier is SentinelSynthesisTier {
  return tier >= 1 && tier <= 9;
}

/**
 * Registers a dedicated multi-concept Tier Sentinel synthesis generator for Tiers 1–9.
 * Used by Wave 7B (`tier1ArithmeticSentinel.ts` .. `tier9Calculus1Sentinel.ts`).
 */
export function registerSentinelSynthesis(entry: RegisteredSentinelSynthesis): void {
  SENTINEL_SYNTHESIS_REGISTRY.set(entry.tier, entry);
}

/** Removes a registered synthesis generator for a tier (restoring graceful fallback). */
export function unregisterSentinelSynthesis(tier: MathTier): void {
  if (!isSynthesisTier(tier)) return;
  SENTINEL_SYNTHESIS_REGISTRY.delete(tier);
}

export function getSentinelSynthesisEntry(tier: MathTier): RegisteredSentinelSynthesis | null {
  if (!isSynthesisTier(tier)) return null;
  return SENTINEL_SYNTHESIS_REGISTRY.get(tier) ?? null;
}

export function hasSentinelSynthesisGenerator(tier: MathTier): boolean {
  return getSentinelSynthesisEntry(tier) !== null;
}

export function listRegisteredSentinelSynthesisTiers(): SentinelSynthesisTier[] {
  return [...SENTINEL_SYNTHESIS_REGISTRY.keys()].sort((a, b) => a - b);
}

/**
 * Resolves the active skills combined by a tier sentinel boss problem.
 * Prefers registered synthesis generator metadata and falls back cleanly to `activeBossNodeIds`.
 */
export function getSentinelSynthesizedSkills(tier: MathTier): SynthesizedSkillTag[] {
  const registered = getSentinelSynthesisEntry(tier);
  const rawIds =
    registered && registered.synthesizedNodeIds.length > 0
      ? registered.synthesizedNodeIds
      : getTierSentinel(tier).activeBossNodeIds;

  const seen = new Set<string>();
  const skills: SynthesizedSkillTag[] = [];
  for (const id of rawIds) {
    if (seen.has(id)) continue;
    const node = getNode(id);
    if (!node) continue;
    seen.add(id);
    skills.push({ nodeId: node.id, shortTitle: node.shortTitle });
  }
  return skills;
}

function resolveCachedSynthesisGenerator(
  factory: SentinelSynthesisGeneratorFactory,
  tools: CalcExpansionTools,
): SentinelSynthesisGenerator {
  let cached = SYNTHESIS_GENERATOR_CACHE.get(factory);
  if (!cached) {
    cached = factory(tools);
    SYNTHESIS_GENERATOR_CACHE.set(factory, cached);
  }
  return cached;
}

/**
 * Pure dispatcher that resolves a Tier Sentinel Boss problem from the synthesis registry
 * when registered (mapping Phases I/II/III to synthesis levels 1/2/3), or invokes the
 * injected fallback generator otherwise. Keeps `sentinels.ts` free of heavy generator bundles.
 */
export function resolveSentinelBossProblem({
  tier,
  slot,
  seed,
  tools,
  createRng,
  fallbackGenerate,
  difficultyOverride,
}: {
  tier: MathTier;
  slot: SentinelBossSlot;
  seed: number;
  tools: CalcExpansionTools;
  createRng: (seed: number) => SentinelSynthesisRng;
  fallbackGenerate: (nodeId: string, seed: number, difficulty?: DifficultyLevel) => GeneratedProblem;
  difficultyOverride?: DifficultyLevel;
}): SentinelBossProblemResult {
  const synthesizedSkills = getSentinelSynthesizedSkills(tier);
  const registered = getSentinelSynthesisEntry(tier);

  if (registered) {
    const synthesisDifficulty: DifficultyLevel =
      difficultyOverride ?? (slot.phase as DifficultyLevel);
    const generator = resolveCachedSynthesisGenerator(registered.createGenerator, tools);
    const actualSeed = seed >>> 0;
    const draft = generator(createRng(actualSeed), synthesisDifficulty);
    const anchorNode = getNode(slot.nodeId);
    const problem: GeneratedProblem = {
      ...draft,
      id: `sentinel-t${tier}-s${slot.segment}-${actualSeed.toString(36)}`,
      nodeId: slot.nodeId,
      targetSeconds: registered.targetSeconds ?? Math.max(30, anchorNode?.targetSeconds ?? 30),
      difficulty: synthesisDifficulty,
    };
    return {
      problem,
      source: "synthesis",
      synthesizedSkills,
    };
  }

  return {
    problem: fallbackGenerate(slot.nodeId, seed, difficultyOverride ?? slot.difficulty),
    source: "fallback",
    synthesizedSkills,
  };
}
