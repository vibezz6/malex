import { getNode } from "./graph";
import { retrievability } from "./mastery";
import type {
  GeneratedMultistepTask,
  MultistepCatalogItem,
  MultistepGenerator,
  MultistepGeneratorFactory,
  MultistepRng,
  RegisteredMultistepTask,
} from "./multistepTypes";
import type { CalcExpansionTools } from "./calcExpansionGenerators";
import type { DeltaMuState, DepthCompletionRecord, MathTier } from "./types";
import { WAVE13_MULTISTEP_CATALOG } from "./wave13Multistep/catalog";
import { WAVE14_MULTISTEP_CATALOG } from "./wave14Multistep/catalog";

const DAY_MS = 24 * 60 * 60 * 1000;
const MULTISTEP_REFRESHER_COOLDOWN_MS = 7 * DAY_MS;
const MULTISTEP_DECAY_TRIGGER = 0.88;

/**
 * Pure metadata catalog of locally bundled Tiers IV–IX Multistep synthesis tasks.
 * Kept strictly free of generator imports so /today, /map, /review, and /character
 * never pull generator code into their client bundles.
 */
export const MULTISTEP_SEED_CATALOG: readonly MultistepCatalogItem[] = [
  {
    slug: "multistep-t4-exponent-power-chain",
    title: "Exponent Scaling & Expression Chain",
    subtitle: "Combine powers, evaluate the scaled term, and assemble the full value.",
    tier: 4,
    primaryNodeId: "integer-exponents",
    requiredNodeIds: ["algebra-expressions", "like-terms-distributive", "integer-exponents"],
    estMinutes: 5,
    xpReward: 24,
  },
  {
    slug: "multistep-t5-linear-model-intersection",
    title: "Two-Point Line to Axis Intercepts",
    subtitle: "Derive the slope, lock in the vertical intercept, and solve for the zero crossing.",
    tier: 5,
    primaryNodeId: "slope-intercept",
    requiredNodeIds: ["two-step-equations", "slope-intercept", "graphing-lines"],
    estMinutes: 6,
    xpReward: 26,
  },
  {
    slug: "multistep-t6-coordinate-right-triangle",
    title: "Coordinate Right Triangle Synthesis",
    subtitle: "Recover the hypotenuse from coordinates, then determine perimeter and area.",
    tier: 6,
    primaryNodeId: "distance-midpoint",
    requiredNodeIds: ["pythagorean-theorem", "perimeter-area", "distance-midpoint"],
    estMinutes: 6,
    xpReward: 28,
  },
  {
    slug: "multistep-t7-quadratic-vertex-roots",
    title: "Factored Quadratic to Vertex Minimum",
    subtitle: "Extract the larger root, locate the axis of symmetry, and evaluate the minimum.",
    tier: 7,
    primaryNodeId: "completing-the-square",
    requiredNodeIds: ["factoring-quadratics", "quadratic-formula", "completing-the-square"],
    estMinutes: 7,
    xpReward: 30,
  },
  {
    slug: "multistep-t8-trig-composition-chain",
    title: "Unit Circle, Composition & Inverse Chain",
    subtitle: "Evaluate a trigonometric input, compose linear functions, and invert the map.",
    tier: 8,
    primaryNodeId: "function-composition-inverses",
    requiredNodeIds: [
      "unit-circle-radians",
      "function-composition-inverses",
      "domain-range-asymptotes",
    ],
    estMinutes: 7,
    xpReward: 32,
  },
  {
    slug: "multistep-t9-cubic-tangent-extrema",
    title: "Derivative, Critical Point & Tangent Estimate",
    subtitle: "Compute the tangent slope, locate the critical point, and project along the tangent.",
    tier: 9,
    primaryNodeId: "derivative-applications",
    requiredNodeIds: ["derivatives-power-chain", "derivative-applications", "slope-intercept"],
    estMinutes: 8,
    xpReward: 36,
  },
] as const;

const MULTISTEP_TASK_REGISTRY = new Map<string, RegisteredMultistepTask>();
const GENERATOR_CACHE = new WeakMap<MultistepGeneratorFactory, MultistepGenerator>();

function resolveCachedGenerator(
  factory: MultistepGeneratorFactory,
  tools: CalcExpansionTools,
): MultistepGenerator {
  let cached = GENERATOR_CACHE.get(factory);
  if (!cached) {
    cached = factory(tools);
    GENERATOR_CACHE.set(factory, cached);
  }
  return cached;
}

/** Registers a live Multistep synthesis generator (called inside multistepExam.ts). */
export function registerMultistepTask(entry: RegisteredMultistepTask): void {
  MULTISTEP_TASK_REGISTRY.set(entry.slug, entry);
}

export function unregisterMultistepTask(slug: string): void {
  MULTISTEP_TASK_REGISTRY.delete(slug);
}

export function getRegisteredMultistepTask(slug: string): RegisteredMultistepTask | null {
  return MULTISTEP_TASK_REGISTRY.get(slug) ?? null;
}

/** Returns pure metadata for all locally playable Multistep tasks (seeds + Wave 13 + live registered). */
export function listMultistepCatalog(): MultistepCatalogItem[] {
  const bySlug = new Map<string, MultistepCatalogItem>();
  for (const item of MULTISTEP_SEED_CATALOG) {
    bySlug.set(item.slug, item);
  }
  for (const item of WAVE14_MULTISTEP_CATALOG) {
    bySlug.set(item.slug, item);
  }
  for (const item of WAVE13_MULTISTEP_CATALOG) {
    bySlug.set(item.slug, item);
  }
  for (const entry of MULTISTEP_TASK_REGISTRY.values()) {
    bySlug.set(entry.slug, {
      slug: entry.slug,
      title: entry.title,
      subtitle: entry.subtitle,
      tier: entry.tier,
      primaryNodeId: entry.primaryNodeId,
      requiredNodeIds: entry.requiredNodeIds,
      estMinutes: entry.estMinutes,
      xpReward: entry.xpReward,
    });
  }
  return Array.from(bySlug.values()).sort(
    (a, b) => a.tier - b.tier || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0),
  );
}

export function getMultistepCatalogBySlug(slug: string): MultistepCatalogItem | null {
  const registered = MULTISTEP_TASK_REGISTRY.get(slug);
  if (registered) {
    return {
      slug: registered.slug,
      title: registered.title,
      subtitle: registered.subtitle,
      tier: registered.tier,
      primaryNodeId: registered.primaryNodeId,
      requiredNodeIds: registered.requiredNodeIds,
      estMinutes: registered.estMinutes,
      xpReward: registered.xpReward,
    };
  }
  return (
    MULTISTEP_SEED_CATALOG.find((item) => item.slug === slug) ??
    WAVE14_MULTISTEP_CATALOG.find((item) => item.slug === slug) ??
    WAVE13_MULTISTEP_CATALOG.find((item) => item.slug === slug) ??
    null
  );
}

export function getMultistepCompletion(
  state: DeltaMuState,
  slug: string,
): DepthCompletionRecord | null {
  return state.completedMultisteps?.[slug] ?? null;
}

export function isMultistepCompleted(state: DeltaMuState, slug: string): boolean {
  return (state.completedMultisteps?.[slug]?.completions ?? 0) >= 1;
}

/** Missing prerequisite nodeIds keeping a Multistep task locked. Empty means unlocked. */
export function getMissingMultistepPrereqs(
  task: Pick<MultistepCatalogItem, "requiredNodeIds">,
  state: DeltaMuState,
): string[] {
  return task.requiredNodeIds.filter(
    (nodeId) => state.mastery[nodeId]?.status !== "mastered",
  );
}

/** A Multistep task unlocks strictly when every required synthesis topic is mastered. */
export function isMultistepUnlocked(
  task: Pick<MultistepCatalogItem, "requiredNodeIds">,
  state: DeltaMuState,
): boolean {
  return task.requiredNodeIds.length > 0 && getMissingMultistepPrereqs(task, state).length === 0;
}

/** Lists all currently unlocked Multistep synthesis tasks in ascending tier order. */
export function listUnlockedMultistepTasks(state: DeltaMuState): MultistepCatalogItem[] {
  return listMultistepCatalog().filter((task) => isMultistepUnlocked(task, state));
}

/** Returns Multistep synthesis tasks anchored to a primary nodeId (1–2 per anchored node). */
export function getMultistepsForNode(nodeId: string): MultistepCatalogItem[] {
  return listMultistepCatalog().filter((task) => task.primaryNodeId === nodeId);
}

/** True iff the node anchors at least one Multistep synthesis task. */
export function hasMultistepCatalogForNode(nodeId: string): boolean {
  return listMultistepCatalog().some((task) => task.primaryNodeId === nodeId);
}

export interface MultistepTierDepth {
  total: number;
  unlocked: number;
  completed: number;
}

export interface MultistepRecommendation {
  slug: string;
  title: string;
  subtitle: string;
  tier: MathTier;
  primaryNodeId: string;
  href: string;
  unlocked: boolean;
  completed: boolean;
  bestAccuracyPct: number | null;
}

export interface MultistepSummary {
  totalMultisteps: number;
  unlockedMultisteps: number;
  completedMultisteps: number;
  byTier: Record<number, MultistepTierDepth>;
  recommendedMultistep: MultistepRecommendation | null;
}

/**
 * Pure metadata summary of Multistep synthesis depth for /character, /map, and /review.
 * Strictly unlocked-only recommendation so Units I–III learners never see locked noise.
 */
export function computeMultistepSummary(state: DeltaMuState): MultistepSummary {
  const catalog = listMultistepCatalog();
  const byTier: Record<number, MultistepTierDepth> = {};
  let unlockedMultisteps = 0;
  let completedMultisteps = 0;
  let bestUncompleted: MultistepRecommendation | null = null;
  let bestCompleted: MultistepRecommendation | null = null;

  for (const task of catalog) {
    const bucket = (byTier[task.tier] ??= { total: 0, unlocked: 0, completed: 0 });
    bucket.total += 1;

    const unlocked = isMultistepUnlocked(task, state);
    const completion = getMultistepCompletion(state, task.slug);
    const completed = (completion?.completions ?? 0) >= 1;

    if (unlocked) {
      unlockedMultisteps += 1;
      bucket.unlocked += 1;
    }
    if (completed) {
      completedMultisteps += 1;
      bucket.completed += 1;
    }

    if (!unlocked) continue;

    const rec: MultistepRecommendation = {
      slug: task.slug,
      title: task.title,
      subtitle: task.subtitle,
      tier: task.tier,
      primaryNodeId: task.primaryNodeId,
      href: `/session/multistep/${encodeURIComponent(task.slug)}`,
      unlocked: true,
      completed,
      bestAccuracyPct: completion ? completion.bestAccuracyPct : null,
    };

    if (!completed) {
      if (
        !bestUncompleted ||
        rec.tier > bestUncompleted.tier ||
        (rec.tier === bestUncompleted.tier && rec.slug < bestUncompleted.slug)
      ) {
        bestUncompleted = rec;
      }
    } else if (
      !bestCompleted ||
      rec.tier > bestCompleted.tier ||
      (rec.tier === bestCompleted.tier &&
        ((rec.bestAccuracyPct ?? 100) < (bestCompleted.bestAccuracyPct ?? 100) ||
          ((rec.bestAccuracyPct ?? 100) === (bestCompleted.bestAccuracyPct ?? 100) &&
            rec.slug < bestCompleted.slug)))
    ) {
      bestCompleted = rec;
    }
  }

  return {
    totalMultisteps: catalog.length,
    unlockedMultisteps,
    completedMultisteps,
    byTier,
    recommendedMultistep: bestUncompleted ?? bestCompleted,
  };
}

export interface ScheduledMultistepRecommendation {
  task: MultistepCatalogItem;
  href: string;
  reason: "new" | "refresh";
  prereqLabels: string[];
  completedCount: number;
}

/**
 * Picks at most one unlocked Multistep synthesis task for /today:
 * 1. Never schedules locked tasks (early learners on Tiers I–III see zero clutter).
 * 2. Prefers uncompleted unlocked tasks (highest unlocked tier first so synthesis stays
 *    anchored to the learner's current mathematical frontier).
 * 3. If every unlocked task is already completed, resurfaces one whose synthesized topics
 *    have started decaying (R < 0.88) after a 7-day cooldown for high-leverage FIRe review.
 */
export function pickScheduledMultistepTask(
  state: DeltaMuState,
  now = Date.now(),
): ScheduledMultistepRecommendation | null {
  const unlocked = listUnlockedMultistepTasks(state);
  if (unlocked.length === 0) return null;

  const formatRec = (
    task: MultistepCatalogItem,
    reason: "new" | "refresh",
  ): ScheduledMultistepRecommendation => ({
    task,
    href: `/session/multistep/${encodeURIComponent(task.slug)}`,
    reason,
    prereqLabels: task.requiredNodeIds
      .map((id) => getNode(id)?.shortTitle ?? id)
      .filter(Boolean),
    completedCount: state.completedMultisteps?.[task.slug]?.completions ?? 0,
  });

  const uncompleted = unlocked.filter((task) => !isMultistepCompleted(state, task.slug));
  if (uncompleted.length > 0) {
    uncompleted.sort(
      (a, b) => b.tier - a.tier || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0),
    );
    return formatRec(uncompleted[0]!, "new");
  }

  // Completed tasks: surface only when due for a high-leverage synthesis refresher
  const refreshCandidates = unlocked
    .map((task) => {
      const rec = state.completedMultisteps?.[task.slug];
      const elapsed = rec ? Math.max(0, now - rec.lastCompletedAt) : Number.POSITIVE_INFINITY;
      const minR = task.requiredNodeIds.reduce((lowest, id) => {
        const r = retrievability(state.mastery[id], now);
        return Math.min(lowest, r);
      }, 1);
      return { task, elapsed, minR };
    })
    .filter(
      (entry) =>
        entry.elapsed >= MULTISTEP_REFRESHER_COOLDOWN_MS &&
        entry.minR < MULTISTEP_DECAY_TRIGGER,
    )
    .sort(
      (a, b) =>
        a.minR - b.minR ||
        b.task.tier - a.task.tier ||
        (a.task.slug < b.task.slug ? -1 : a.task.slug > b.task.slug ? 1 : 0),
    );

  if (refreshCandidates.length === 0) return null;
  return formatRec(refreshCandidates[0]!.task, "refresh");
}

/**
 * Pure dispatcher used by multistepExam.ts to instantiate a seeded Multistep task
 * without importing heavy generator bundles into multistepRegistry.ts.
 */
export function resolveMultistepTask({
  slug,
  seed,
  tools,
  createRng,
}: {
  slug: string;
  seed: number;
  tools: CalcExpansionTools;
  createRng: (seed: number) => MultistepRng;
}): GeneratedMultistepTask | null {
  const registered = getRegisteredMultistepTask(slug);
  if (!registered) return null;
  const actualSeed = (seed >>> 0) || 1;
  const gen = resolveCachedGenerator(registered.createGenerator, tools);
  const draft = gen(createRng(actualSeed));
  return {
    id: `multistep-${registered.slug}-${actualSeed.toString(36)}`,
    slug: registered.slug,
    title: registered.title,
    subtitle: registered.subtitle,
    tier: registered.tier,
    primaryNodeId: registered.primaryNodeId,
    synthesizedNodeIds: registered.requiredNodeIds,
    estMinutes: registered.estMinutes,
    xpReward: registered.xpReward,
    seed: actualSeed,
    setup: draft.setup,
    parts: draft.parts,
  };
}
