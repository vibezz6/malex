import katex from "katex";
import { describe, expect, it } from "vitest";
import { splitMath } from "../stem/desk/mathText";
import { checkMathAnswer } from "./answerCheck";
import type { DifficultyLevel } from "./difficulty";
import { generateProblem } from "./generators";
import { KNOWLEDGE_GRAPH, validateGraph } from "./graph";
import { WAVE4_KNOWLEDGE_NODES } from "./wave4Nodes.generated";

function assertCleanKatex(text: string, label: string) {
  expect(text, label).not.toContain("$$");
  expect(text, label).not.toMatch(/\\\(|\\\)|\\\[|\\\]/);
  for (const part of splitMath(text)) {
    if (part.kind === "text") {
      const noCurrency = part.value.replace(/\$\d[\d,]*(?:\.\d+)?/g, "");
      expect(noCurrency, `${label} stray $ in "${text}"`).not.toContain("$");
    } else {
      const html = katex.renderToString(part.latex, {
        throwOnError: false,
        displayMode: part.display,
      });
      expect(html, `${label} KaTeX error on "${part.latex}"`).not.toContain("katex-error");
    }
  }
}

describe("Wave 4 Curriculum Expansion (63 -> 90 Math Academy Nodes)", () => {
  it("expands KNOWLEDGE_GRAPH to 90 unique acyclic nodes with zero validation errors", () => {
    expect(WAVE4_KNOWLEDGE_NODES).toHaveLength(27);
    expect(KNOWLEDGE_GRAPH).toHaveLength(90);
    expect(new Set(KNOWLEDGE_GRAPH.map((n) => n.id)).size).toBe(90);
    const check = validateGraph();
    expect(check.errors).toEqual([]);
    expect(check.ok).toBe(true);
  });

  it("stress-tests all 27 Wave 4 generators across 25 seeds x 4 difficulty modes (2,700 live problems)", () => {
    const levels: Array<DifficultyLevel | undefined> = [1, 2, 3, undefined];
    const failures: string[] = [];

    for (const node of WAVE4_KNOWLEDGE_NODES) {
      const patternIdsByLevel = new Map<DifficultyLevel, Set<string>>();

      for (const level of levels) {
        if (level !== undefined) patternIdsByLevel.set(level, new Set());
        for (let seed = 1; seed <= 25; seed += 1) {
          const p = generateProblem(node.id, seed * 101 + 7, level);
          const tag = `${node.id} d=${level ?? "any"} seed=${seed}`;

          // 1. Self-grading canonical answer
          if (!checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint)) {
            failures.push(`${tag}: canonical answer "${p.answer}" failed checkMathAnswer (constraint=${p.formatConstraint})`);
            continue;
          }
          if (p.answer.includes("$")) {
            failures.push(`${tag}: raw $ in answer "${p.answer}"`);
          }

          // 2. Choices: 4 distinct, zero " · alt ", canonical included, 3 wrongs grade false
          if (p.choices.length !== 4 || new Set(p.choices).size !== 4) {
            failures.push(`${tag}: invalid choices ${JSON.stringify(p.choices)}`);
          }
          if (!p.choices.includes(p.answer)) {
            failures.push(`${tag}: answer "${p.answer}" not in choices ${JSON.stringify(p.choices)}`);
          }
          for (const ch of p.choices) {
            if (ch.includes(" · alt ")) {
              failures.push(`${tag}: fallback alt choice "${ch}"`);
            }
            if (ch.includes("$")) {
              failures.push(`${tag}: raw $ in choice "${ch}"`);
            }
            if (ch !== p.answer && checkMathAnswer(ch, p.answer, p.acceptableAnswers, p.formatConstraint)) {
              failures.push(`${tag}: distractor "${ch}" graded true for answer "${p.answer}"`);
            }
          }

          // 3. Mentor Mode mistakePatterns: >= 1, wrong answers grade false, ZERO digits in diagnosis
          const mps = p.mistakePatterns ?? [];
          if (mps.length === 0) {
            failures.push(`${tag}: empty mistakePatterns`);
          }
          for (const mp of mps) {
            if (/\d/.test(mp.diagnosis)) {
              failures.push(`${tag}: digit leak in diagnosis "${mp.diagnosis}"`);
            }
            if (checkMathAnswer(mp.answer, p.answer, p.acceptableAnswers, p.formatConstraint)) {
              failures.push(`${tag}: mistakePattern "${mp.id}" answer "${mp.answer}" graded true`);
            }
            try {
              assertCleanKatex(mp.diagnosis, `${tag} mp:${mp.id}`);
            } catch (err) {
              failures.push(`${tag} mp:${mp.id}: ${(err as Error).message}`);
            }
          }

          // 4. KaTeX cleanliness across prompt, hint, steps
          try {
            assertCleanKatex(p.prompt, `${tag} prompt`);
            assertCleanKatex(p.hint, `${tag} hint`);
            for (const step of p.steps) {
              assertCleanKatex(step, `${tag} step`);
            }
          } catch (err) {
            failures.push(`${tag} katex: ${(err as Error).message}`);
          }

          if (level !== undefined && p.patternId) {
            patternIdsByLevel.get(level)!.add(p.patternId);
          }
        }
      }

      // Distinct patternIds across difficulty 1, 2, 3
      const p1 = [...(patternIdsByLevel.get(1) ?? [])];
      const p2 = [...(patternIdsByLevel.get(2) ?? [])];
      const p3 = [...(patternIdsByLevel.get(3) ?? [])];
      if (p1.length === 0 || p2.length === 0 || p3.length === 0) {
        failures.push(`${node.id}: missing patternId at some difficulty level (1:${p1.length}, 2:${p2.length}, 3:${p3.length})`);
      }
      if (p1.some((x) => p2.includes(x)) || p2.some((x) => p3.includes(x)) || p1.some((x) => p3.includes(x))) {
        failures.push(`${node.id}: overlapping patternIds across levels (1:${p1}, 2:${p2}, 3:${p3})`);
      }
    }

    if (failures.length > 0) {
      throw new Error(`Found ${failures.length} Wave 4 generator issues:\n${Array.from(new Set(failures.map((f) => f.replace(/seed=\d+/, "seed=*").slice(0, 120)))).join("\n")}`);
    }
    expect(failures).toEqual([]);
  }, 30_000);
});
