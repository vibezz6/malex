import katex from "katex";
import { beforeEach, describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";
import type { DifficultyLevel } from "./difficulty";
import { createRng, SENTINEL_GENERATOR_TOOLS } from "./generators";
import { KNOWLEDGE_GRAPH, NODE_BY_ID } from "./graph";
import {
  generateTransferOrBridgeProblem,
  registerWave11TransferPacks,
} from "./transferExam";
import {
  getTransferCatalogForNode,
  hasTransferPack,
  listRegisteredTransferNodes,
} from "./transferRegistry";
import { WAVE11_TRANSFER_ENTRIES } from "./wave11Transfer";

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

describe("Wave 11 — 20 Reverse-Transfer Mastery Hubs (2,000-problem stress suite)", () => {
  beforeEach(() => {
    registerWave11TransferPacks();
  });

  it("registers all 20 Wave 11 hubs alongside Waves 8A+9+10 (>= 71 total), matching catalog metadata and achieving 100% Tiers I–VII coverage", () => {
    expect(WAVE11_TRANSFER_ENTRIES).toHaveLength(20);
    expect(listRegisteredTransferNodes().length).toBeGreaterThanOrEqual(71);

    for (const entry of WAVE11_TRANSFER_ENTRIES) {
      const node = NODE_BY_ID.get(entry.nodeId);
      expect(node, entry.nodeId).toBeDefined();
      expect(node!.tier).toBeLessThanOrEqual(9);
      expect(hasTransferPack(entry.nodeId)).toBe(true);
      expect(getTransferCatalogForNode(entry.nodeId)?.slug).toBe(entry.slug);
    }

    // 100% of Tiers I–VII (all 47 Foundations -> Algebra II nodes) must have live Reverse-Transfer hubs
    const tiers1To7 = KNOWLEDGE_GRAPH.filter((n) => n.tier <= 7);
    expect(tiers1To7.length).toBeGreaterThanOrEqual(47);
    for (const node of tiers1To7) {
      expect(hasTransferPack(node.id), `Tier ${node.tier} node ${node.id} missing transfer pack`).toBe(true);
      expect(getTransferCatalogForNode(node.id), `Tier ${node.tier} node ${node.id} missing catalog`).not.toBeNull();
    }
  });

  for (const entry of WAVE11_TRANSFER_ENTRIES) {
    it(`${entry.nodeId} (${entry.slug}): passes 100 live problems against checkMathAnswer, KaTeX, distinct distractors, varied answers, and digit-free diagnoses`, () => {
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
          const p = gen(createRng(seed * 139 + (level ?? 9) * 59), level);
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
      expect(allPatterns.size, `${entry.slug}: distinct patternIds across 1/2/3`).toBeGreaterThanOrEqual(3);
      for (const lvl of [1, 2, 3] as const) {
        expect(
          answersByLevel.get(lvl)!.size,
          `${entry.slug}: level ${lvl} varied non-constant answers`,
        ).toBeGreaterThanOrEqual(3);
      }
    });
  }

  it("routes generateTransferOrBridgeProblem to live transfer packs for all 20 Wave 11 hubs", () => {
    for (const entry of WAVE11_TRANSFER_ENTRIES) {
      const res = generateTransferOrBridgeProblem({
        nodeId: entry.nodeId,
        seed: 1111,
        difficulty: 2,
        transfer: true,
      });
      expect(res.tag.source).toBe("transfer");
      expect(res.tag.label).toBe("Structural Transfer");
      expect(res.problem.nodeId).toBe(entry.nodeId);
    }
  });
});
