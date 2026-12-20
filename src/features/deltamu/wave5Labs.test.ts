import { describe, expect, it } from "vitest";
import katex from "katex";
import { getConceptLabKind, hasConceptLab, type ConceptLabKind } from "./conceptLabMath";
import type { LabMission } from "./labMission";

import { SLOPE_MISSIONS } from "./wave5Labs/slopeMissions";
import { PARABOLA_MISSIONS } from "./wave5Labs/parabolaMissions";
import { UNIT_CIRCLE_MISSIONS } from "./wave5Labs/unitCircleMissions";
import { LIMITS_MISSIONS } from "./wave5Labs/limitsMissions";
import { SECANT_TANGENT_MISSIONS } from "./wave5Labs/secantTangentMissions";
import { EXTREMA_MISSIONS } from "./wave5Labs/extremaMissions";
import { RIEMANN_MISSIONS } from "./wave5Labs/riemannMissions";
import { RIGHT_TRIANGLE_MISSIONS } from "./wave5Labs/rightTriangleMissions";
import { EXP_LOG_MISSIONS } from "./wave5Labs/expLogMissions";
import { COMPOSITION_MISSIONS } from "./wave5Labs/compositionMissions";
import { RADICAL_RATIONAL_MISSIONS } from "./wave5Labs/radicalRationalMissions";
import { FRACTION_BARS_MISSIONS } from "./wave5Labs/fractionBarsMissions";
import { NUMBER_LINE_MISSIONS } from "./wave5Labs/numberLineMissions";
import { RATIO_TAPE_MISSIONS } from "./wave5Labs/ratioTapeMissions";
import { BALANCE_SCALE_MISSIONS } from "./wave5Labs/balanceScaleMissions";
import { SYSTEMS_LINES_MISSIONS } from "./wave5Labs/systemsLinesMissions";

import {
  analyzeExponentPower,
  EXPONENT_POWER_MISSIONS,
} from "./wave5Labs/exponentPowerLabMath";
import {
  analyzeAreaTileFactor,
  AREA_TILE_FACTOR_MISSIONS,
} from "./wave5Labs/areaTileFactorLabMath";
import {
  analyzeProbabilityTree,
  PROBABILITY_TREE_MISSIONS,
} from "./wave5Labs/probabilityTreeLabMath";
import { analyzeConics, CONICS_MISSIONS } from "./wave5Labs/conicsLabMath";
import {
  analyzeTaylorApprox,
  TAYLOR_APPROX_MISSIONS,
} from "./wave5Labs/taylorApproxLabMath";
import {
  analyzeMatrixTransform,
  MATRIX_TRANSFORM_MISSIONS,
} from "./wave5Labs/matrixTransformLabMath";
import {
  analyzeGradientField,
  GRADIENT_FIELD_MISSIONS,
} from "./wave5Labs/gradientFieldLabMath";

const BANNED_TEST_PREP_RE = /\b(GED|SAT|ACT|AP\s+Calc|AP\s+Exam|exam\s+prep)\b/i;

function assertValidInlineKatex(text: string, label: string): void {
  expect(text, `${label} should not contain test-prep copy`).not.toMatch(BANNED_TEST_PREP_RE);
  const segments = text.split("$");
  expect(segments.length % 2, `${label} has unbalanced $ delimiters: ${text}`).toBe(1);
  for (let i = 1; i < segments.length; i += 2) {
    const expr = segments[i]!;
    expect(expr.trim().length, `${label} has empty $...$`).toBeGreaterThan(0);
    const html = katex.renderToString(expr, { throwOnError: true, strict: false });
    expect(html, `${label} produced .katex-error`).not.toContain("katex-error");
  }
}

function assertValidBareLatex(latex: string, label: string): void {
  expect(latex, `${label} should not wrap bare latex in $`).not.toContain("$");
  const html = katex.renderToString(latex, { throwOnError: true, strict: false });
  expect(html, `${label} produced .katex-error`).not.toContain("katex-error");
}

function assertAllNumbersFinite(value: unknown, path = "root"): void {
  if (typeof value === "number") {
    expect(Number.isFinite(value), `${path} must be finite (got ${value})`).toBe(true);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertAllNumbersFinite(item, `${path}[${idx}]`));
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (typeof v === "string" || typeof v === "boolean" || v === null || v === undefined) continue;
      assertAllNumbersFinite(v, `${path}.${k}`);
    }
  }
}

interface AnyMissionPack {
  kind: ConceptLabKind;
  missions: readonly LabMission<unknown>[];
}

function pack<P>(kind: ConceptLabKind, missions: readonly LabMission<P>[]): AnyMissionPack {
  return { kind, missions: missions as unknown as readonly LabMission<unknown>[] };
}

const ALL_23_MISSION_PACKS: readonly AnyMissionPack[] = [
  pack("slope", SLOPE_MISSIONS),
  pack("parabola", PARABOLA_MISSIONS),
  pack("unit-circle", UNIT_CIRCLE_MISSIONS),
  pack("limits", LIMITS_MISSIONS),
  pack("secant-tangent", SECANT_TANGENT_MISSIONS),
  pack("extrema", EXTREMA_MISSIONS),
  pack("riemann", RIEMANN_MISSIONS),
  pack("right-triangle", RIGHT_TRIANGLE_MISSIONS),
  pack("exp-log", EXP_LOG_MISSIONS),
  pack("composition", COMPOSITION_MISSIONS),
  pack("radical-rational", RADICAL_RATIONAL_MISSIONS),
  pack("fraction-bars", FRACTION_BARS_MISSIONS),
  pack("number-line", NUMBER_LINE_MISSIONS),
  pack("ratio-tape", RATIO_TAPE_MISSIONS),
  pack("balance-scale", BALANCE_SCALE_MISSIONS),
  pack("systems-lines", SYSTEMS_LINES_MISSIONS),
  pack("exponent-power", EXPONENT_POWER_MISSIONS),
  pack("area-tile-factor", AREA_TILE_FACTOR_MISSIONS),
  pack("probability-tree", PROBABILITY_TREE_MISSIONS),
  pack("conics", CONICS_MISSIONS),
  pack("taylor-approx", TAYLOR_APPROX_MISSIONS),
  pack("matrix-transform", MATRIX_TRANSFORM_MISSIONS),
  pack("gradient-field", GRADIENT_FIELD_MISSIONS),
];

describe("Wave 5 playable mission packs (all 23 labs, 69 missions)", () => {
  it("validates structure, unique IDs, KaTeX hygiene, and win invariants across all 69 missions", () => {
    const seenIds = new Set<string>();
    expect(ALL_23_MISSION_PACKS).toHaveLength(23);

    for (const pack of ALL_23_MISSION_PACKS) {
      expect(pack.missions, `${pack.kind} mission count`).toHaveLength(3);
      expect(
        pack.missions.map((m) => m.difficulty),
        `${pack.kind} difficulties`,
      ).toEqual([1, 2, 3]);

      for (const m of pack.missions) {
        expect(seenIds.has(m.id), `duplicate mission id ${m.id}`).toBe(false);
        seenIds.add(m.id);
        expect(m.xpBonus, `${m.id} xpBonus`).toBe(15);
        expect(m.title.trim().length, `${m.id} title`).toBeGreaterThan(0);
        expect(m.prompt.trim().length, `${m.id} prompt`).toBeGreaterThan(0);
        expect(m.hint.trim().length, `${m.id} hint`).toBeGreaterThan(0);
        expect(m.insightBridge.trim().length, `${m.id} insightBridge`).toBeGreaterThan(0);

        assertValidInlineKatex(m.title, `${m.id}.title`);
        assertValidInlineKatex(m.prompt, `${m.id}.prompt`);
        assertValidInlineKatex(m.hint, `${m.id}.hint`);
        assertValidInlineKatex(m.insightBridge, `${m.id}.insightBridge`);

        expect(m.checkWin(m.initialParams), `${m.id} must not start solved`).toBe(false);
        expect(m.checkWin(m.solutionParams), `${m.id} must solve at solutionParams`).toBe(true);
      }
    }

    expect(seenIds.size).toBe(69);
  });

  it("ensures none of the 16 existing labs accidentally auto-win Mission 1 on default mount", () => {
    expect(SLOPE_MISSIONS[0]!.checkWin({ m: 2, b: -1 })).toBe(false);
    expect(PARABOLA_MISSIONS[0]!.checkWin({ a: 1, b: -2, c: -3 })).toBe(false);
    expect(UNIT_CIRCLE_MISSIONS[0]!.checkWin({ degrees: 45 })).toBe(false);
    expect(LIMITS_MISSIONS[0]!.checkWin({ a: 3, x: 2.5 })).toBe(false);
    expect(SECANT_TANGENT_MISSIONS[0]!.checkWin({ x0: 1, h: 1.5 })).toBe(false);
    expect(EXTREMA_MISSIONS[0]!.checkWin({ x: 1.5 })).toBe(false);
    expect(
      RIEMANN_MISSIONS[0]!.checkWin({ curveId: "x2", a: 0, b: 3, n: 6, rule: "midpoint" }),
    ).toBe(false);
    expect(RIGHT_TRIANGLE_MISSIONS[0]!.checkWin({ degrees: 37, preset: "3-4-5" })).toBe(false);
    expect(EXP_LOG_MISSIONS[0]!.checkWin({ x: 1, base: 2 })).toBe(false);
    expect(COMPOSITION_MISSIONS[0]!.checkWin({ x: 1, preset: "scale" })).toBe(false);
    expect(RADICAL_RATIONAL_MISSIONS[0]!.checkWin({ mode: "radical", k: 5, leftover: 2 })).toBe(false);
    expect(FRACTION_BARS_MISSIONS[0]!.checkWin({ n: 1, d: 3, k: 2 })).toBe(false);
    expect(FRACTION_BARS_MISSIONS[0]!.checkWin({ n: 1, d: 3, k: 4 })).toBe(false);
    expect(FRACTION_BARS_MISSIONS[0]!.checkWin({ n: 2, d: 3, k: 3 })).toBe(false);
    expect(NUMBER_LINE_MISSIONS[0]!.checkWin({ start: -4, jump: 7 })).toBe(false);
    expect(NUMBER_LINE_MISSIONS[0]!.checkWin({ start: 5, jump: -2 })).toBe(false);
    expect(RATIO_TAPE_MISSIONS[0]!.checkWin({ a: 2, b: 3, scale: 4, mode: "ratio" })).toBe(false);
    expect(RATIO_TAPE_MISSIONS[0]!.checkWin({ a: 15, b: 80, scale: 1, mode: "percent" })).toBe(false);
    expect(RATIO_TAPE_MISSIONS[0]!.checkWin({ a: -20, b: 50, scale: 1, mode: "change" })).toBe(false);
    expect(BALANCE_SCALE_MISSIONS[0]!.checkWin({ a: 1, b: 9, c: 14, ops: [] })).toBe(false);
    expect(SYSTEMS_LINES_MISSIONS[0]!.checkWin({ m1: 1, b1: 1, m2: 2, b2: 0 })).toBe(false);
  });
});

describe("Wave 5B node mappings and pure math engines", () => {
  it("maps all 18 newly covered nodes to their Wave 5B ConceptLabKind", () => {
    const expected: ReadonlyArray<[string, ConceptLabKind]> = [
      ["exponents-roots", "exponent-power"],
      ["integer-exponents", "exponent-power"],
      ["scientific-notation", "exponent-power"],
      ["like-terms-distributive", "area-tile-factor"],
      ["completing-the-square", "area-tile-factor"],
      ["stats-probability", "probability-tree"],
      ["counting-permutations-combinations", "probability-tree"],
      ["binomial-probability-theorem", "probability-tree"],
      ["conditional-probability-bayes", "probability-tree"],
      ["expected-value-variance", "probability-tree"],
      ["conic-sections", "conics"],
      ["taylor-maclaurin-series", "taylor-approx"],
      ["infinite-series-convergence", "taylor-approx"],
      ["matrix-operations", "matrix-transform"],
      ["determinants-inverses", "matrix-transform"],
      ["eigenvalues-transformations", "matrix-transform"],
      ["diagonalization-matrix-powers", "matrix-transform"],
      ["partial-derivatives-gradients", "gradient-field"],
    ];

    for (const [nodeId, kind] of expected) {
      expect(hasConceptLab(nodeId), nodeId).toBe(true);
      expect(getConceptLabKind(nodeId), nodeId).toBe(kind);
    }
  });

  it("verifies math invariants, hostile inputs, and KaTeX output for all 7 Wave 5B engines", () => {
    // 1. Exponent & Power
    const expRes = analyzeExponentPower({ base: 2, m: 3, n: 4, mode: "product" });
    expect(expRes.combinedExponent).toBe(7);
    expect(expRes.numericValue).toBe(128);
    assertAllNumbersFinite(expRes, "exponentPower");
    assertValidBareLatex(expRes.equationLatex, "exponentPower.equationLatex");
    assertAllNumbersFinite(
      analyzeExponentPower({ base: 2, m: Number.NaN, n: Number.POSITIVE_INFINITY, mode: "quotient" }),
      "exponentPower.hostile",
    );

    // 2. Area Tile Factor
    const tileRes = analyzeAreaTileFactor({ p: 2, q: 3 });
    expect(tileRes.b).toBe(5);
    expect(tileRes.c).toBe(6);
    expect(tileRes.roots).toEqual([-3, -2]);
    assertAllNumbersFinite(tileRes, "areaTile");
    assertValidBareLatex(tileRes.factoredLatex, "areaTile.factoredLatex");
    assertValidBareLatex(tileRes.expandedLatex, "areaTile.expandedLatex");
    assertValidBareLatex(tileRes.vertexFormLatex, "areaTile.vertexFormLatex");
    assertAllNumbersFinite(
      analyzeAreaTileFactor({ p: Number.NaN, q: Number.NEGATIVE_INFINITY }),
      "areaTile.hostile",
    );

    // 3. Probability Tree & Binomial
    const bayesRes = analyzeProbabilityTree({
      mode: "bayes",
      prior: 0.1,
      sensitivity: 0.9,
      falsePositive: 0.1,
      n: 5,
      p: 0.5,
      k: 2,
    });
    expect(bayesRes.bayes.posteriorGivenPos).toBeCloseTo(0.5, 6);
    assertAllNumbersFinite(bayesRes, "bayes");
    assertValidBareLatex(bayesRes.formulaLatex, "bayes.formulaLatex");

    const binomRes = analyzeProbabilityTree({
      mode: "binomial",
      prior: 0.1,
      sensitivity: 0.9,
      falsePositive: 0.1,
      n: 6,
      p: 0.5,
      k: 3,
    });
    expect(binomRes.expectedValue).toBeCloseTo(3, 6);
    expect(binomRes.binomialBars.reduce((acc, b) => acc + b.pmf, 0)).toBeCloseTo(1, 6);
    assertAllNumbersFinite(binomRes, "binomial");
    assertValidBareLatex(binomRes.formulaLatex, "binomial.formulaLatex");

    // 4. Conics
    const ellRes = analyzeConics({ kind: "ellipse", h: 1, k: -1, a: 5, b: 3 });
    expect(ellRes.focalDistance).toBeCloseTo(4, 6);
    expect(ellRes.eccentricity).toBeCloseTo(0.8, 6);
    assertAllNumbersFinite(ellRes, "conics");
    assertValidBareLatex(ellRes.equationLatex, "conics.equationLatex");
    assertAllNumbersFinite(
      analyzeConics({ kind: "hyperbola", h: Number.NaN, k: 0, a: 0, b: -5 }),
      "conics.hostile",
    );

    // 5. Taylor Approx
    const tayRes = analyzeTaylorApprox({ funcId: "sin", degree: 5, probeX: 0.5 });
    expect(tayRes.exactValue).toBeCloseTo(Math.sin(0.5), 8);
    expect(tayRes.absError).toBeLessThan(1e-4);
    assertAllNumbersFinite(tayRes, "taylor");
    assertValidBareLatex(tayRes.functionLatex, "taylor.functionLatex");
    assertValidBareLatex(tayRes.polynomialLatex, "taylor.polynomialLatex");
    assertAllNumbersFinite(
      analyzeTaylorApprox({ funcId: "ln1px", degree: 99, probeX: -5 }),
      "taylor.hostile",
    );

    // 6. Matrix Transform
    const matRes = analyzeMatrixTransform({ a: 2, b: 0, c: 0, d: -1, vx: 1, vy: 0 });
    expect(matRes.determinant).toBe(-2);
    expect(matRes.orientationFlipped).toBe(true);
    expect(matRes.probeIsEigenvector).toBe(true);
    assertAllNumbersFinite(matRes, "matrix");
    assertValidBareLatex(matRes.matrixLatex, "matrix.matrixLatex");
    assertValidBareLatex(matRes.characteristicLatex, "matrix.characteristicLatex");
    assertAllNumbersFinite(
      analyzeMatrixTransform({
        a: Number.NaN,
        b: Number.POSITIVE_INFINITY,
        c: 0,
        d: 0,
        vx: 0,
        vy: 0,
      }),
      "matrix.hostile",
    );

    // 7. Gradient Field
    const gradRes = analyzeGradientField({ surface: "saddle", x: 1, y: 1, angleDeg: 315 });
    expect(gradRes.dfDx).toBeCloseTo(1, 6);
    expect(gradRes.dfDy).toBeCloseTo(-1, 6);
    expect(gradRes.directionalDerivative).toBeCloseTo(gradRes.gradMagnitude, 5);
    assertAllNumbersFinite(gradRes, "gradient");
    assertValidBareLatex(gradRes.surfaceLatex, "gradient.surfaceLatex");
    assertValidBareLatex(gradRes.gradientLatex, "gradient.gradientLatex");
    assertValidBareLatex(gradRes.tangentPlaneLatex, "gradient.tangentPlaneLatex");
    assertAllNumbersFinite(
      analyzeGradientField({ surface: "paraboloid", x: Number.NaN, y: Number.POSITIVE_INFINITY, angleDeg: -999 }),
      "gradient.hostile",
    );
  });
});
