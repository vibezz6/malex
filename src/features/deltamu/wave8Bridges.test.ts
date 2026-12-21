import katex from "katex";
import { beforeEach, describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";
import type { DifficultyLevel } from "./difficulty";
import { createRng, SENTINEL_GENERATOR_TOOLS } from "./generators";
import { NODE_BY_ID } from "./graph";
import {
  generateTransferOrBridgeProblem,
  registerWave8Bridges,
} from "./transferExam";
import {
  getCalculusBridge,
  getCalculusBridgesForCalcNode,
  getCalculusBridgesForNode,
  getCalculusBridgesForPrereq,
  listRegisteredCalculusBridges,
} from "./transferRegistry";
import { WAVE8_BRIDGE_ENTRIES } from "./wave8Bridges";

const FORBIDDEN_FRAMING = /\b(GED|SAT|ACT|AP\s+Calc|AP\s+Calculus)\b/i;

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

describe("Wave 8B — 6 Cross-Tier Foundations → Calculus 1 Bridges (600-problem stress suite)", () => {
  beforeEach(() => {
    registerWave8Bridges();
  });

  it("registers all 6 Foundations → Calculus 1 bridges with valid graph links and pure catalog parity", () => {
    expect(WAVE8_BRIDGE_ENTRIES).toHaveLength(6);
    expect(listRegisteredCalculusBridges().length).toBeGreaterThanOrEqual(6);

    for (const entry of WAVE8_BRIDGE_ENTRIES) {
      expect(getCalculusBridge(entry.slug)?.slug).toBe(entry.slug);
      const calcNode = NODE_BY_ID.get(entry.calcNodeId);
      expect(calcNode, entry.calcNodeId).toBeDefined();
      expect(calcNode!.tier).toBe(9);
      expect(
        getCalculusBridgesForCalcNode(entry.calcNodeId).some((b) => b.slug === entry.slug),
      ).toBe(true);
      expect(
        getCalculusBridgesForNode(entry.calcNodeId).some((b) => b.slug === entry.slug),
      ).toBe(true);

      expect(entry.prereqNodeIds.length).toBeGreaterThanOrEqual(2);
      for (const prereqId of entry.prereqNodeIds) {
        const prereqNode = NODE_BY_ID.get(prereqId);
        expect(prereqNode, prereqId).toBeDefined();
        expect(prereqNode!.tier).toBeLessThanOrEqual(8);
        expect(
          getCalculusBridgesForPrereq(prereqId).some((b) => b.slug === entry.slug),
        ).toBe(true);
        expect(
          getCalculusBridgesForNode(prereqId).some((b) => b.slug === entry.slug),
        ).toBe(true);
      }
    }
  });

  for (const entry of WAVE8_BRIDGE_ENTRIES) {
    it(`${entry.slug}: passes 100 live problems against checkMathAnswer, KaTeX, distinct distractors, varied answers, and digit-free diagnoses`, () => {
      const gen = entry.createGenerator(SENTINEL_GENERATOR_TOOLS);
      const levels: Array<DifficultyLevel | undefined> = [1, 2, 3, undefined];
      const patternIdsByLevel = new Map<DifficultyLevel, Set<string>>();
      const answersByLevel = new Map<DifficultyLevel, Set<string>>();

      for (const level of levels) {
        if (level !== undefined) {
          patternIdsByLevel.set(level, new Set());
          answersByLevel.set(level, new Set());
        }
        for (let seed = 1; seed <= 25; seed += 1) {
          const p = gen(createRng(seed * 113 + (level ?? 9) * 41), level);
          const tag = `${entry.slug} d=${level ?? "any"} seed=${seed}`;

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
      expect(allPatterns.size, `${entry.slug}: distinct patternIds across 1/2/3`).toBeGreaterThanOrEqual(3);
      for (const lvl of [1, 2, 3] as const) {
        expect(
          answersByLevel.get(lvl)!.size,
          `${entry.slug}: level ${lvl} varied non-constant answers`,
        ).toBeGreaterThanOrEqual(3);
      }
    });
  }

  it("routes generateTransferOrBridgeProblem to live bridges for all 6 slugs and falls back cleanly on unknown slugs", () => {
    for (const entry of WAVE8_BRIDGE_ENTRIES) {
      const res = generateTransferOrBridgeProblem({
        nodeId: entry.calcNodeId,
        seed: 888,
        difficulty: 2,
        bridgeSlug: entry.slug,
      });
      expect(res.tag.source).toBe("bridge");
      expect(res.tag.label).toBe("Calculus 1 Bridge");
      expect(res.tag.detail).toContain("→");
      expect(res.problem.nodeId).toBe(entry.calcNodeId);
    }

    const fallback = generateTransferOrBridgeProblem({
      nodeId: "limits-continuity",
      seed: 888,
      difficulty: 2,
      bridgeSlug: "non-existent-bridge",
    });
    expect(fallback.tag.source).toBe("fallback");
    expect(fallback.tag.label).toBe("Calculus 1 Bridge");
    expect(fallback.problem.nodeId).toBe("limits-continuity");
  });
});
