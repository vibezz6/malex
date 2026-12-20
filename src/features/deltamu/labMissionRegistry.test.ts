import { describe, expect, it } from "vitest";
import { hasConceptLab, type ConceptLabKind } from "./conceptLabMath";
import { KNOWLEDGE_GRAPH } from "./graph";
import { bankLabMissionXp, LAB_MISSIONS_STORAGE_KEY, type LabMissionStorage } from "./labMission";
import {
  ALL_CONCEPT_LAB_KINDS,
  ALL_LAB_MISSION_IDS,
  getCompletedLabMissionIdSet,
  getLabMissionProgress,
  getMissionIdsForLabKind,
  getMissionIdsForNode,
  getNodeLabMissionProgress,
  getTotalLabMissionProgress,
  LAB_MISSION_IDS_BY_KIND,
  pickFrontierLabMissionTarget,
  TOTAL_LAB_MISSIONS,
} from "./labMissionRegistry";
import { createInitialState } from "./mastery";
import { SLOPE_MISSIONS } from "./wave5Labs/slopeMissions";
import { PARABOLA_MISSIONS } from "./wave5Labs/parabolaMissions";
import { UNIT_CIRCLE_MISSIONS } from "./wave5Labs/unitCircleMissions";
import { LIMITS_MISSIONS } from "./wave5Labs/limitsMissions";
import { SECANT_TANGENT_MISSIONS } from "./wave5Labs/secantTangentMissions";
import { EXTREMA_MISSIONS } from "./wave5Labs/extremaMissions";
import { RIEMANN_MISSIONS } from "./wave5Labs/riemannMissions";
import { FRACTION_BARS_MISSIONS } from "./wave5Labs/fractionBarsMissions";
import { NUMBER_LINE_MISSIONS } from "./wave5Labs/numberLineMissions";
import { RATIO_TAPE_MISSIONS } from "./wave5Labs/ratioTapeMissions";
import { BALANCE_SCALE_MISSIONS } from "./wave5Labs/balanceScaleMissions";
import { SYSTEMS_LINES_MISSIONS } from "./wave5Labs/systemsLinesMissions";
import { RIGHT_TRIANGLE_MISSIONS } from "./wave5Labs/rightTriangleMissions";
import { EXP_LOG_MISSIONS } from "./wave5Labs/expLogMissions";
import { COMPOSITION_MISSIONS } from "./wave5Labs/compositionMissions";
import { RADICAL_RATIONAL_MISSIONS } from "./wave5Labs/radicalRationalMissions";
import { EXPONENT_POWER_MISSIONS } from "./wave5Labs/exponentPowerLabMath";
import { AREA_TILE_FACTOR_MISSIONS } from "./wave5Labs/areaTileFactorLabMath";
import { PROBABILITY_TREE_MISSIONS } from "./wave5Labs/probabilityTreeLabMath";
import { CONICS_MISSIONS } from "./wave5Labs/conicsLabMath";
import { TAYLOR_APPROX_MISSIONS } from "./wave5Labs/taylorApproxLabMath";
import { MATRIX_TRANSFORM_MISSIONS } from "./wave5Labs/matrixTransformLabMath";
import { GRADIENT_FIELD_MISSIONS } from "./wave5Labs/gradientFieldLabMath";
import { COMPLEX_PLANE_MISSIONS } from "./wave6Labs/complexPlaneLabMath";
import { PARAMETRIC_POLAR_MISSIONS } from "./wave6Labs/parametricPolarLabMath";
import { LAW_SINES_COSINES_MISSIONS } from "./wave6Labs/lawSinesCosinesLabMath";
import { BINOMIAL_DIST_MISSIONS } from "./wave6Labs/binomialDistLabMath";
import { AREA_VOLUME_MISSIONS } from "./wave6Labs/areaVolumeIntegralLabMath";
import { ODE_SLOPE_FIELD_MISSIONS } from "./wave6Labs/odeSlopeFieldLabMath";
import { INFINITE_SERIES_MISSIONS } from "./wave6Labs/infiniteSeriesLabMath";
import { ORTHOGONALITY_PROJ_MISSIONS } from "./wave6Labs/orthogonalityProjLabMath";

function memoryStorage(initial: Record<string, string> = {}): LabMissionStorage {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

describe("labMissionRegistry", () => {
  it("stays in exact 1-to-1 sync with all 31 Concept Lab mission packs (93 total missions)", () => {
    const livePacks: Record<ConceptLabKind, readonly { id: string }[]> = {
      slope: SLOPE_MISSIONS,
      parabola: PARABOLA_MISSIONS,
      "unit-circle": UNIT_CIRCLE_MISSIONS,
      limits: LIMITS_MISSIONS,
      "secant-tangent": SECANT_TANGENT_MISSIONS,
      extrema: EXTREMA_MISSIONS,
      riemann: RIEMANN_MISSIONS,
      "fraction-bars": FRACTION_BARS_MISSIONS,
      "number-line": NUMBER_LINE_MISSIONS,
      "ratio-tape": RATIO_TAPE_MISSIONS,
      "balance-scale": BALANCE_SCALE_MISSIONS,
      "systems-lines": SYSTEMS_LINES_MISSIONS,
      "right-triangle": RIGHT_TRIANGLE_MISSIONS,
      "exp-log": EXP_LOG_MISSIONS,
      composition: COMPOSITION_MISSIONS,
      "radical-rational": RADICAL_RATIONAL_MISSIONS,
      "exponent-power": EXPONENT_POWER_MISSIONS,
      "area-tile-factor": AREA_TILE_FACTOR_MISSIONS,
      "probability-tree": PROBABILITY_TREE_MISSIONS,
      conics: CONICS_MISSIONS,
      "taylor-approx": TAYLOR_APPROX_MISSIONS,
      "matrix-transform": MATRIX_TRANSFORM_MISSIONS,
      "gradient-field": GRADIENT_FIELD_MISSIONS,
      "complex-plane": COMPLEX_PLANE_MISSIONS,
      "parametric-polar": PARAMETRIC_POLAR_MISSIONS,
      "law-sines-cosines": LAW_SINES_COSINES_MISSIONS,
      "binomial-dist": BINOMIAL_DIST_MISSIONS,
      "area-volume-integral": AREA_VOLUME_MISSIONS,
      "ode-slope-field": ODE_SLOPE_FIELD_MISSIONS,
      "infinite-series": INFINITE_SERIES_MISSIONS,
      "orthogonality-proj": ORTHOGONALITY_PROJ_MISSIONS,
    };

    expect(ALL_CONCEPT_LAB_KINDS).toHaveLength(31);
    expect(TOTAL_LAB_MISSIONS).toBe(93);
    expect(new Set(ALL_LAB_MISSION_IDS).size).toBe(93);

    for (const kind of ALL_CONCEPT_LAB_KINDS) {
      expect(LAB_MISSION_IDS_BY_KIND[kind]).toEqual(livePacks[kind].map((m) => m.id));
      expect(getMissionIdsForLabKind(kind)).toHaveLength(3);
    }

    const labBackedNodes = KNOWLEDGE_GRAPH.filter((node) => hasConceptLab(node.id));
    expect(labBackedNodes).toHaveLength(60);
    for (const node of labBackedNodes) {
      expect(getMissionIdsForNode(node.id)).toHaveLength(3);
    }
    expect(getMissionIdsForNode("place-value")).toEqual([]);
  });

  it("unions completed mission counts across DeltaMuState.earnedBadges, events, and localStorage without double-counting", () => {
    const empty = createInitialState(1000);
    const banked1 = bankLabMissionXp(empty, {
      missionId: "slope-warmup-intercept-2",
      nodeId: "slope-intercept",
      now: 1000,
    });
    const banked2 = bankLabMissionXp(banked1.state, {
      missionId: "slope-target-falling-point",
      nodeId: "slope-intercept",
      now: 2000,
    });

    // Duplicate slope-warmup in storage + add one fresh mission + one unknown/stale ID
    const storage = memoryStorage({
      [LAB_MISSIONS_STORAGE_KEY]: JSON.stringify([
        "slope-warmup-intercept-2",
        "slope-mastery-horizontal",
        "number-line-warm-up",
        "nonexistent-mission-id",
      ]),
    });

    const completedSet = getCompletedLabMissionIdSet(banked2.state, storage);
    expect(completedSet.size).toBe(4);
    expect(completedSet.has("nonexistent-mission-id")).toBe(false);

    const slopeProgress = getLabMissionProgress("slope", banked2.state, storage);
    expect(slopeProgress).toEqual({
      completed: 3,
      total: 3,
      remaining: 0,
      allComplete: true,
    });

    const nodeProgress = getNodeLabMissionProgress("graphing-lines", banked2.state, storage);
    expect(nodeProgress?.kind).toBe("slope");
    expect(nodeProgress?.allComplete).toBe(true);
    expect(getNodeLabMissionProgress("place-value", banked2.state, storage)).toBeNull();

    const total = getTotalLabMissionProgress(banked2.state, storage);
    expect(total).toEqual({
      completed: 4,
      total: 93,
      remaining: 89,
      allComplete: false,
      completedLabs: 1,
      totalLabs: 31,
    });
  });

  it("picks the first frontier lab target with uncompleted missions and falls back cleanly", () => {
    const placeValue = KNOWLEDGE_GRAPH.find((n) => n.id === "place-value")!;
    const negatives = KNOWLEDGE_GRAPH.find((n) => n.id === "integers-negatives")!;
    const slope = KNOWLEDGE_GRAPH.find((n) => n.id === "slope-intercept")!;
    const empty = createInitialState(1000);
    const storage = memoryStorage();

    // Primary frontier has no lab -> uses fallback unlocked node
    const fromFallback = pickFrontierLabMissionTarget([placeValue], empty, [negatives], storage);
    expect(fromFallback?.node.id).toBe("integers-negatives");
    expect(fromFallback?.remaining).toBe(3);

    // When all missions of negatives are complete, skips to next lab target
    const doneNegStorage = memoryStorage({
      [LAB_MISSIONS_STORAGE_KEY]: JSON.stringify(LAB_MISSION_IDS_BY_KIND["number-line"]),
    });
    const nextTarget = pickFrontierLabMissionTarget([negatives, slope], empty, [], doneNegStorage);
    expect(nextTarget?.node.id).toBe("slope-intercept");
    expect(nextTarget?.completed).toBe(0);

    // When every candidate lab is 3/3 complete, returns null
    expect(pickFrontierLabMissionTarget([negatives], empty, [], doneNegStorage)).toBeNull();
  });
});
