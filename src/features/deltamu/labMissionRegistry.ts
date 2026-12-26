import { getConceptLabKind, type ConceptLabKind } from "./conceptLabRegistry";
import {
  labMissionBadgeKey,
  labMissionEventId,
  readCompletedLabMissionIds,
  type LabMissionStorage,
} from "./labMission";
import type { DeltaMuState, KnowledgeNode } from "./types";

/**
 * Lean single-source registry mapping every ConceptLabKind (42 interactive labs)
 * to its 3 Playable 30s Mission IDs (126 total missions).
 * Kept free of heavy lab math evaluators so /today, /map, /character, and MathWorkbench stay light.
 */
export const LAB_MISSION_IDS_BY_KIND: Readonly<
  Record<ConceptLabKind, readonly [string, string, string]>
> = {
  slope: [
    "slope-warmup-intercept-2",
    "slope-target-falling-point",
    "slope-mastery-horizontal",
  ],
  parabola: [
    "parabola-warmup-one-double-root",
    "parabola-target-downward-vertex",
    "parabola-mastery-two-integer-roots",
  ],
  "unit-circle": [
    "unit-circle-warmup-sin-half",
    "unit-circle-target-quadrant-ii",
    "unit-circle-mastery-axis-180",
  ],
  limits: [
    "limits-warmup-hole",
    "limits-target-left-approach",
    "limits-mastery-limit-target",
  ],
  "secant-tangent": [
    "secant-tangent-warm-up",
    "secant-tangent-target",
    "secant-tangent-mastery",
  ],
  extrema: [
    "extrema-warmup-stationary-minimum",
    "extrema-target-falling-slope",
    "extrema-mastery-right-intercept",
  ],
  riemann: [
    "riemann-midpoint-linear-zero-error",
    "riemann-more-rectangles-x-squared",
    "riemann-mastery-exact-area-14-25",
  ],
  "fraction-bars": [
    "fraction-bars-1-warmup",
    "fraction-bars-2-target",
    "fraction-bars-3-mastery",
  ],
  "number-line": [
    "number-line-warm-up",
    "number-line-target",
    "number-line-mastery",
  ],
  "ratio-tape": [
    "ratio-tape-warmup-scale-2-3-to-25",
    "ratio-tape-target-40-percent",
    "ratio-tape-mastery-20-percent-decrease",
  ],
  "balance-scale": [
    "balance-scale-warmup-one-step",
    "balance-scale-target-two-step",
    "balance-scale-mastery-negative-coefficient",
  ],
  "systems-lines": [
    "systems-lines-intersect-2-3",
    "systems-lines-parallel-no-solution",
    "systems-lines-coincident-infinite",
  ],
  "right-triangle": [
    "right-triangle-warmup-equal-legs",
    "right-triangle-target-sin-half",
    "right-triangle-mastery-steep-tan",
  ],
  "exp-log": [
    "exp-log-1-warmup",
    "exp-log-2-target",
    "exp-log-3-mastery",
  ],
  composition: [
    "composition-warmup-inverse",
    "composition-target-scale",
    "composition-mastery-twice",
  ],
  "radical-rational": [
    "radical-rational-warm-up",
    "radical-rational-target-hole",
    "radical-rational-mastery-square",
  ],
  "exponent-power": [
    "exponent-power-warmup",
    "exponent-power-target",
    "exponent-power-mastery",
  ],
  "area-tile-factor": [
    "area-tile-factor-warmup",
    "area-tile-factor-target",
    "area-tile-factor-mastery",
  ],
  "probability-tree": [
    "probability-tree-bayes-warmup",
    "probability-tree-binomial-target",
    "probability-tree-bayes-mastery",
  ],
  conics: [
    "conics-warmup-circle",
    "conics-target-ellipse",
    "conics-mastery-hyperbola",
  ],
  "taylor-approx": [
    "taylor-sin-degree-5",
    "taylor-exp-degree-7",
    "taylor-ln-inside-radius",
  ],
  "matrix-transform": [
    "matrix-transform-warmup-area",
    "matrix-transform-target-eigenvector",
    "matrix-transform-mastery-flip",
  ],
  "gradient-field": [
    "gradient-field-warmup-paraboloid",
    "gradient-field-target-saddle",
    "gradient-field-mastery-tilted-bowl",
  ],
  "complex-plane": [
    "complex-plane-locate-z1",
    "complex-plane-sum-target",
    "complex-plane-product-pure-imaginary",
  ],
  "parametric-polar": [
    "parametric-polar-rose-three-petals",
    "parametric-polar-limacon-inner-loop",
    "parametric-polar-circle-probe",
  ],
  "law-sines-cosines": [
    "law-sines-cosines-1",
    "law-sines-cosines-2",
    "law-sines-cosines-3",
  ],
  "binomial-dist": [
    "binomial-dist-1",
    "binomial-dist-2",
    "binomial-dist-3",
  ],
  "area-volume-integral": [
    "area-volume-parabola-line",
    "area-volume-sqrt-line",
    "area-volume-sine-flat",
  ],
  "ode-slope-field": [
    "ode-slope-field-equilibrium",
    "ode-slope-field-carrying-capacity",
    "ode-slope-field-parabola",
  ],
  "infinite-series": [
    "infinite-series-geometric-half",
    "infinite-series-basel-p2",
    "infinite-series-alternating-harmonic",
  ],
  "orthogonality-proj": [
    "orthogonality-proj-1",
    "orthogonality-proj-2",
    "orthogonality-proj-3",
  ],
  "place-value-zoom": [
    "place-value-zoom-tenths",
    "place-value-zoom-hundredths-shift",
    "place-value-zoom-shift-down",
  ],
  "number-theory-mod": [
    "number-theory-mod-euclid",
    "number-theory-mod-coprime-inverse",
    "number-theory-mod-clock-sum",
  ],
  "expression-tree": [
    "expression-tree-pemdas-basics",
    "expression-tree-nested-parens",
    "expression-tree-linear-rate",
  ],
  "inequality-interval": [
    "inequality-interval-sign-flip",
    "inequality-interval-abs-band",
    "inequality-interval-abs-rays",
  ],
  "polygon-circle-geo": [
    "polygon-circle-geo-trapezoid-area",
    "polygon-circle-geo-circle-area",
    "polygon-circle-geo-cylinder-volume",
  ],
  "coordinate-geo-angle": [
    "coordinate-geo-angle-345",
    "coordinate-geo-angle-midpoint-transversal",
    "coordinate-geo-angle-scaled-triple",
  ],
  "polynomial-roots": [
    "polynomial-roots-cubic-root-probe",
    "polynomial-roots-removable-hole",
    "polynomial-roots-cancel-all-factors",
  ],
  "venn-inclusion": [
    "venn-inclusion-basics",
    "venn-inclusion-pairwise",
    "venn-inclusion-triple",
  ],
  "linearization-lhopital": [
    "linearization-lhopital-linear-anchor",
    "linearization-lhopital-newton-root",
    "linearization-lhopital-lhopital-slope",
  ],
  "implicit-rates": [
    "implicit-rates-product-rect",
    "implicit-rates-implicit-circle",
    "implicit-rates-ladder-rate",
  ],
  "integration-tech": [
    "integration-tech-u-sub",
    "integration-tech-ibp-area",
    "integration-tech-partial-frac",
  ],
};

export const ALL_CONCEPT_LAB_KINDS = Object.keys(
  LAB_MISSION_IDS_BY_KIND,
) as readonly ConceptLabKind[];

export const ALL_LAB_MISSION_IDS: readonly string[] = ALL_CONCEPT_LAB_KINDS.flatMap(
  (kind) => LAB_MISSION_IDS_BY_KIND[kind],
);

const KNOWN_MISSION_ID_SET = new Set<string>(ALL_LAB_MISSION_IDS);

export const TOTAL_LAB_MISSIONS = ALL_LAB_MISSION_IDS.length;

export type LabMissionStateSlice = Partial<Pick<DeltaMuState, "earnedBadges" | "events" | "completedLabMissions">>;

export interface LabMissionProgress {
  completed: number;
  total: number;
  remaining: number;
  allComplete: boolean;
}

export interface NodeLabMissionProgress extends LabMissionProgress {
  kind: ConceptLabKind;
}

export interface TotalLabMissionProgress extends LabMissionProgress {
  completedLabs: number;
  totalLabs: number;
}

export interface FrontierLabMissionTarget extends NodeLabMissionProgress {
  node: KnowledgeNode;
}

export function getMissionIdsForLabKind(kind: ConceptLabKind): readonly string[] {
  return LAB_MISSION_IDS_BY_KIND[kind];
}

export function getMissionIdsForNode(nodeId: string): readonly string[] {
  const kind = getConceptLabKind(nodeId);
  return kind ? LAB_MISSION_IDS_BY_KIND[kind] : [];
}

/**
 * Union of completed known mission IDs across localStorage (`malex_lab_missions_v1`),
 * `DeltaMuState.earnedBadges` (`lab:<id>`), and `DeltaMuState.events` (`ev-lab-mission-<id>`).
 */
export function getCompletedLabMissionIdSet(
  state?: LabMissionStateSlice | null,
  storage?: LabMissionStorage | null,
): Set<string> {
  const completed = new Set<string>();
  const stored = storage === undefined ? readCompletedLabMissionIds() : readCompletedLabMissionIds(storage);
  for (const id of stored) {
    if (KNOWN_MISSION_ID_SET.has(id)) completed.add(id);
  }

  const syncedMissions = state?.completedLabMissions;
  if (syncedMissions) {
    for (const id of Object.keys(syncedMissions)) {
      if (KNOWN_MISSION_ID_SET.has(id)) completed.add(id);
    }
  }

  const badges = state?.earnedBadges;
  const eventIds = state?.events ? new Set(state.events.map((ev) => ev.id)) : null;

  if (badges || eventIds) {
    for (const id of ALL_LAB_MISSION_IDS) {
      if (completed.has(id)) continue;
      if (badges?.[labMissionBadgeKey(id)] || eventIds?.has(labMissionEventId(id))) {
        completed.add(id);
      }
    }
  }

  return completed;
}

export function getLabMissionProgress(
  kind: ConceptLabKind,
  state?: LabMissionStateSlice | null,
  storage?: LabMissionStorage | null,
  completedSet?: ReadonlySet<string>,
): LabMissionProgress {
  const ids = LAB_MISSION_IDS_BY_KIND[kind];
  const done = completedSet ?? getCompletedLabMissionIdSet(state, storage);
  let completed = 0;
  for (const id of ids) {
    if (done.has(id)) completed += 1;
  }
  const total = ids.length;
  return {
    completed,
    total,
    remaining: Math.max(0, total - completed),
    allComplete: completed >= total,
  };
}

export function getNodeLabMissionProgress(
  nodeId: string,
  state?: LabMissionStateSlice | null,
  storage?: LabMissionStorage | null,
  completedSet?: ReadonlySet<string>,
): NodeLabMissionProgress | null {
  const kind = getConceptLabKind(nodeId);
  if (!kind) return null;
  return {
    kind,
    ...getLabMissionProgress(kind, state, storage, completedSet),
  };
}

export function getTotalLabMissionProgress(
  state?: LabMissionStateSlice | null,
  storage?: LabMissionStorage | null,
  completedSet?: ReadonlySet<string>,
): TotalLabMissionProgress {
  const done = completedSet ?? getCompletedLabMissionIdSet(state, storage);
  let completed = 0;
  let completedLabs = 0;
  for (const kind of ALL_CONCEPT_LAB_KINDS) {
    const p = getLabMissionProgress(kind, state, storage, done);
    completed += p.completed;
    if (p.allComplete) completedLabs += 1;
  }
  const total = TOTAL_LAB_MISSIONS;
  return {
    completed,
    total,
    remaining: Math.max(0, total - completed),
    allComplete: completed >= total,
    completedLabs,
    totalLabs: ALL_CONCEPT_LAB_KINDS.length,
  };
}

/**
 * Selects the best lab-backed node with uncompleted missions for the calm Today feed chip:
 * checks primary frontier candidates first, then optional fallback unlocked nodes.
 */
export function pickFrontierLabMissionTarget(
  frontierNodes: readonly KnowledgeNode[],
  state?: LabMissionStateSlice | null,
  fallbackNodes: readonly KnowledgeNode[] = [],
  storage?: LabMissionStorage | null,
): FrontierLabMissionTarget | null {
  const done = getCompletedLabMissionIdSet(state, storage);
  const seenKinds = new Set<ConceptLabKind>();

  for (const list of [frontierNodes, fallbackNodes]) {
    for (const node of list) {
      const progress = getNodeLabMissionProgress(node.id, state, storage, done);
      if (!progress || seenKinds.has(progress.kind)) continue;
      seenKinds.add(progress.kind);
      if (progress.remaining > 0) {
        return { node, ...progress };
      }
    }
  }
  return null;
}
