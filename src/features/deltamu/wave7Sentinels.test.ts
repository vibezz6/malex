import katex from "katex";
import { beforeEach, describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";
import type { DifficultyLevel } from "./difficulty";
import { createRng, SENTINEL_GENERATOR_TOOLS } from "./generators";
import { NODE_BY_ID } from "./graph";
import { createInitialState } from "./mastery";
import { generateSentinelBossProblem, registerWave7Sentinels } from "./sentinelExam";
import {
  getSentinelSynthesizedSkills,
  hasSentinelSynthesisGenerator,
  listRegisteredSentinelSynthesisTiers,
  pickSentinelBossQueue,
} from "./sentinels";
import { WAVE7_SENTINEL_ENTRIES } from "./wave7Sentinels";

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

describe("Wave 7B — Tiers 1–9 Foundations → Calculus 1 Sentinel Synthesis Bosses (900-problem stress suite)", () => {
  beforeEach(() => {
    registerWave7Sentinels();
  });

  it("registers all 9 Foundations → Calculus 1 tiers with valid graph node metadata and leaves Tier 10 on fallback", () => {
    expect(WAVE7_SENTINEL_ENTRIES).toHaveLength(9);
    expect(listRegisteredSentinelSynthesisTiers()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);

    for (const entry of WAVE7_SENTINEL_ENTRIES) {
      expect(hasSentinelSynthesisGenerator(entry.tier)).toBe(true);
      expect(entry.synthesizedNodeIds.length).toBeGreaterThanOrEqual(3);
      for (const nodeId of entry.synthesizedNodeIds) {
        expect(NODE_BY_ID.has(nodeId), `${entry.slug} -> ${nodeId}`).toBe(true);
        expect(NODE_BY_ID.get(nodeId)?.tier, `${entry.slug} -> ${nodeId}`).toBe(entry.tier);
      }
      expect(getSentinelSynthesizedSkills(entry.tier)).toHaveLength(entry.synthesizedNodeIds.length);
    }

    expect(hasSentinelSynthesisGenerator(10)).toBe(false);
  });

  for (const entry of WAVE7_SENTINEL_ENTRIES) {
    it(`Tier ${entry.tier} (${entry.slug}): passes 100 live problems against checkMathAnswer, KaTeX, distinct distractors, varied answers, and digit-free diagnoses`, () => {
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
          const p = gen(createRng(seed * 101 + entry.tier * 31 + (level ?? 9)), level);
          const tag = `${entry.slug} d=${level ?? "any"} seed=${seed}`;

          expect(p.answer.includes("$"), `${tag}: no $ in answer`).toBe(false);
          expect(Array.isArray(p.acceptableAnswers), `${tag}: acceptableAnswers array`).toBe(true);
          expect(p.acceptableAnswers.includes(p.answer), `${tag}: acceptableAnswers includes answer`).toBe(true);
          expect(
            checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint),
            `${tag}: canonical answer "${p.answer}" must self-grade true`,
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

  it("routes generateSentinelBossProblem to live synthesis for Tiers 1–9 across Phases I–III and keeps Tier 10 on fallback", () => {
    const now = 500_000;
    const state = createInitialState(now);

    for (const entry of WAVE7_SENTINEL_ENTRIES) {
      const queue = pickSentinelBossQueue(entry.tier, state, now);
      const r1 = generateSentinelBossProblem({ tier: entry.tier, slot: queue[0]!, seed: 101 });
      const r2 = generateSentinelBossProblem({ tier: entry.tier, slot: queue[2]!, seed: 202 });
      const r3 = generateSentinelBossProblem({ tier: entry.tier, slot: queue[4]!, seed: 303 });

      expect(r1.source).toBe("synthesis");
      expect(r2.source).toBe("synthesis");
      expect(r3.source).toBe("synthesis");
      expect([r1.problem.difficulty, r2.problem.difficulty, r3.problem.difficulty]).toEqual([1, 2, 3]);
      expect(new Set([r1.problem.patternId, r2.problem.patternId, r3.problem.patternId]).size).toBe(3);
      expect(r1.synthesizedSkills.length).toBeGreaterThanOrEqual(3);
    }

    const q10 = pickSentinelBossQueue(10, state, now);
    const r10 = generateSentinelBossProblem({ tier: 10, slot: q10[0]!, seed: 999 });
    expect(r10.source).toBe("fallback");
    expect(NODE_BY_ID.get(r10.problem.nodeId)?.tier).toBe(10);
  });
});
