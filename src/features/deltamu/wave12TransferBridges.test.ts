import katex from "katex";
import { beforeEach, describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";
import type { DifficultyLevel } from "./difficulty";
import { createRng, SENTINEL_GENERATOR_TOOLS } from "./generators";
import { NODE_BY_ID } from "./graph";
import { SPINE_NODES } from "./masterySpine";
import {
  generateTransferOrBridgeProblem,
  registerWave12Bridges,
  registerWave12TransferPacks,
} from "./transferExam";
import {
  getCalculusBridge,
  getCalculusBridgesForNode,
  getTransferCatalogForNode,
  hasTransferPack,
  listCalculusBridgeCatalog,
  listRegisteredCalculusBridges,
  listRegisteredTransferNodes,
  listTransferCatalog,
} from "./transferRegistry";
import { WAVE12_BRIDGE_ENTRIES } from "./wave12Bridges";
import { WAVE12_TRANSFER_ENTRIES } from "./wave12Transfer";

const FORBIDDEN_FRAMING = /\b(GED|SAT|ACT|AP\s+Calc|AP\s+Calculus)\b/i;

const CORE_CALC1_NODES = [
  "limits-continuity",
  "derivatives-power-chain",
  "product-quotient-rules",
  "implicit-logarithmic-diff",
  "lhopital-indeterminate-limits",
  "derivative-applications",
  "mean-value-theorem-curve-sketching",
  "linear-approximation-differentials",
  "definite-integrals",
  "u-substitution-integrals",
  "related-rates-optimization",
  "area-between-curves-volumes",
] as const;

function assertValidMathText(text: string, label: string): void {
  expect(text.trim().length, `${label}: non-empty`).toBeGreaterThan(0);
  expect(FORBIDDEN_FRAMING.test(text), `${label}: no test-prep framing`).toBe(false);
  expect(text.includes("$$"), `${label}: no display $$`).toBe(false);
  expect(/\\\(|\\\)|\\\[|\\\]/.test(text), `${label}: no \\( or \\[`).toBe(false);
  const cleaned = text.replace(/\\\$/g, "");
  const parts = cleaned.split("$");
  expect(parts.length % 2, `${label}: balanced $ delimiters in "${text}"`).toBe(1);
  for (let i = 1; i < parts.length; i += 2) {
    const math = parts[i] ?? "";
    expect(math.length, `${label}: non-empty math span`).toBeGreaterThan(0);
    expect(math.startsWith(" "), `${label}: no leading space after opening $`).toBe(false);
    expect(math.endsWith(" "), `${label}: no trailing space before closing $`).toBe(false);
    const rendered = katex.renderToString(math, { throwOnError: true, strict: false });
    expect(rendered.includes("katex-error"), `${label}: zero katex-error`).toBe(false);
  }
}

function stressTestGenerator(
  slug: string,
  gen: ReturnType<(typeof WAVE12_TRANSFER_ENTRIES)[number]["createGenerator"]>,
) {
  const levels: Array<DifficultyLevel | undefined> = [1, 2, 3, undefined];
  const patternIdsByLevel = new Map<DifficultyLevel, Set<string>>();
  const answersByLevel = new Map<DifficultyLevel, Set<string>>();

  for (const level of levels) {
    if (level !== undefined) {
      patternIdsByLevel.set(level, new Set());
      answersByLevel.set(level, new Set());
    }
    // 75 seeds x 4 modes = 300 live problems per generator (5,100 total across Wave 12!)
    for (let seed = 1; seed <= 75; seed += 1) {
      const p = gen(createRng(seed * 151 + (level ?? 9) * 61), level);
      const tag = `${slug} d=${level ?? "any"} seed=${seed}`;

      expect(p.answer.includes("$"), `${tag}: no $ in answer`).toBe(false);
      expect(Array.isArray(p.acceptableAnswers), `${tag}: acceptableAnswers array`).toBe(true);
      expect(p.acceptableAnswers.includes(p.answer), `${tag}: acceptableAnswers includes answer`).toBe(true);
      expect(
        checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint),
        `${tag}: canonical answer "${p.answer}" must self-grade true (constraint=${p.formatConstraint})`,
      ).toBe(true);

      expect(p.choices, `${tag}: 4 choices`).toHaveLength(4);
      expect(new Set(p.choices).size, `${tag}: 4 distinct choices`).toBe(4);
      expect(p.choices.includes(p.answer), `${tag}: choices include answer`).toBe(true);
      for (const ch of p.choices) {
        expect(ch.includes(" · alt "), `${tag}: no fallback alt choice`).toBe(false);
        expect(ch.includes("$"), `${tag}: no $ in choice`).toBe(false);
        if (ch !== p.answer) {
          expect(
            checkMathAnswer(ch, p.answer, p.acceptableAnswers, p.formatConstraint),
            `${tag}: distractor "${ch}" must grade false for "${p.answer}"`,
          ).toBe(false);
        }
      }

      const mps = p.mistakePatterns ?? [];
      expect(mps.length, `${tag}: non-empty mistakePatterns`).toBeGreaterThanOrEqual(1);
      for (const mp of mps) {
        expect(mp.id.trim().length, `${tag}: mistake id`).toBeGreaterThan(0);
        expect(/\d/.test(mp.diagnosis), `${tag}: digit leak in "${mp.diagnosis}"`).toBe(false);
        expect(mp.answer.includes("$"), `${tag}: no $ in mistake answer`).toBe(false);
        expect(
          checkMathAnswer(mp.answer, p.answer, p.acceptableAnswers, p.formatConstraint),
          `${tag}: mistake "${mp.id}" must grade false`,
        ).toBe(false);
        assertValidMathText(mp.diagnosis, `${tag}.mp.${mp.id}`);
      }

      assertValidMathText(p.prompt, `${tag}.prompt`);
      expect(p.prompt.includes("$"), `${tag}: prompt must include inline math`).toBe(true);
      expect(/\+\s*-/.test(p.prompt), `${tag}: no ugly "+ -" in "${p.prompt}"`).toBe(false);
      if (p.hint) assertValidMathText(p.hint, `${tag}.hint`);
      expect(p.steps.length, `${tag}: non-empty steps`).toBeGreaterThanOrEqual(1);
      p.steps.forEach((step, idx) => assertValidMathText(step, `${tag}.step[${idx}]`));

      if (level !== undefined) {
        expect(p.patternId, `${tag}: patternId required`).toBeTruthy();
        patternIdsByLevel.get(level)!.add(p.patternId!);
        answersByLevel.get(level)!.add(p.answer);
      }
    }
  }

  const allPatterns = new Set([
    ...patternIdsByLevel.get(1)!,
    ...patternIdsByLevel.get(2)!,
    ...patternIdsByLevel.get(3)!,
  ]);
  expect(allPatterns.size, `${slug}: distinct patternIds across 1/2/3`).toBeGreaterThanOrEqual(3);
  for (const lvl of [1, 2, 3] as const) {
    expect(
      answersByLevel.get(lvl)!.size,
      `${slug}: level ${lvl} varied non-constant answers`,
    ).toBeGreaterThanOrEqual(3);
  }
}

describe("Wave 12 — 100% Tiers I–IX Spine Transfer Hubs (82/82) & 15 Calculus 1 Bridges (5,100-problem stress suite)", () => {
  beforeEach(() => {
    registerWave12TransferPacks();
    registerWave12Bridges();
  });

  it("achieves 100% Reverse-Transfer coverage across all 82 Tiers I–IX Spine nodes and 100% Bridge coverage across all 12 Core Calculus 1 nodes", () => {
    expect(WAVE12_TRANSFER_ENTRIES).toHaveLength(11);
    expect(WAVE12_BRIDGE_ENTRIES).toHaveLength(6);
    expect(listRegisteredTransferNodes().length).toBeGreaterThanOrEqual(82);
    expect(listTransferCatalog().length).toBeGreaterThanOrEqual(82);
    expect(listRegisteredCalculusBridges().length).toBeGreaterThanOrEqual(15);
    expect(listCalculusBridgeCatalog().length).toBeGreaterThanOrEqual(15);

    for (const node of SPINE_NODES) {
      expect(node.tier).toBeLessThanOrEqual(9);
      expect(hasTransferPack(node.id), `Spine T${node.tier} ${node.id} missing transfer pack`).toBe(true);
      expect(getTransferCatalogForNode(node.id), `Spine T${node.tier} ${node.id} missing catalog`).not.toBeNull();
    }

    for (const calcId of CORE_CALC1_NODES) {
      expect(NODE_BY_ID.get(calcId), calcId).toBeDefined();
      expect(
        getCalculusBridgesForNode(calcId).length,
        `Core Calc 1 node ${calcId} must have >= 1 Cross-Tier Bridge`,
      ).toBeGreaterThanOrEqual(1);
    }

    for (const b of WAVE12_BRIDGE_ENTRIES) {
      expect(getCalculusBridge(b.slug)).not.toBeNull();
      expect(NODE_BY_ID.get(b.calcNodeId)?.tier).toBe(9);
      for (const pid of b.prereqNodeIds) {
        expect(NODE_BY_ID.get(pid), pid).toBeDefined();
      }
    }
  });

  for (const entry of WAVE12_TRANSFER_ENTRIES) {
    it(`Transfer ${entry.nodeId} (${entry.slug}): passes 300 live problems`, () => {
      stressTestGenerator(entry.slug, entry.createGenerator(SENTINEL_GENERATOR_TOOLS));
    });
  }

  for (const entry of WAVE12_BRIDGE_ENTRIES) {
    it(`Bridge ${entry.slug} -> ${entry.calcNodeId}: passes 300 live problems`, () => {
      stressTestGenerator(entry.slug, entry.createGenerator(SENTINEL_GENERATOR_TOOLS));
    });
  }

  it("routes generateTransferOrBridgeProblem to all 11 Wave 12 Transfer Hubs and all 6 Wave 12B Bridges", () => {
    for (const entry of WAVE12_TRANSFER_ENTRIES) {
      const res = generateTransferOrBridgeProblem({
        nodeId: entry.nodeId,
        seed: 1212,
        difficulty: 2,
        transfer: true,
      });
      expect(res.tag.source).toBe("transfer");
      expect(res.tag.label).toBe("Structural Transfer");
      expect(res.problem.nodeId).toBe(entry.nodeId);
    }
    for (const entry of WAVE12_BRIDGE_ENTRIES) {
      const res = generateTransferOrBridgeProblem({
        nodeId: entry.calcNodeId,
        seed: 1212,
        difficulty: 2,
        bridgeSlug: entry.slug,
      });
      expect(res.tag.source).toBe("bridge");
      expect(res.tag.label).toBe("Calculus 1 Bridge");
      expect(res.problem.nodeId).toBe(entry.calcNodeId);
    }
  });
});
