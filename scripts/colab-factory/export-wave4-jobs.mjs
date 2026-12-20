#!/usr/bin/env node
/**
 * Wave 4 Exporter — Closed-Loop Live-Tested TypeScript Generator Factory (Nodes #64..#90)
 *
 * Reads verified Wave 3 curriculum & generator specs from:
 *   scripts/colab-factory/out/wave3_results.jsonl
 *
 * Exports 27 focused TypeScript code-generation jobs into:
 *   scripts/colab-factory/out/wave4_jobs.jsonl
 *
 * Each job outputs ONE self-contained, drop-in Malex TypeScript generator module
 * (` ```ts ... ``` `) which Colab V3 compiles and stress-tests LIVE inside a cloned
 * Malex repo using:
 *   1. `npx tsc --noEmit` (strict TypeScript)
 *   2. `npx eslint` (0 errors, 0 warnings)
 *   3. `npx vitest run` (100 live problems: 25 seeds × levels 1/2/3/omitted against
 *      REAL `checkMathAnswer`, REAL `katex`, distinct non-colliding choices, and
 *      strictly digit-free non-spoiling Mentor Mode mistakePatterns!)
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
const wave3ResultsPath = join(outDir, "wave3_results.jsonl");
const outFile = join(outDir, "wave4_jobs.jsonl");

/**
 * Surgical fixes discovered by Wave 3 live SymPy & KaTeX verification,
 * automatically injected into the corresponding Wave 4 codegen prompt.
 */
const WAVE3_FIX_NOTES = {
  "absolute-value-equations":
    "IMPORTANT SYMPY FIX FROM WAVE 3: For |x - a| < c (strict inequality, integer c >= 2), the number of integer solutions is EXACTLY (2*c - 1), NOT 2*c (e.g., |n - 1| < 4 has 7 integers: -2,-1,0,1,2,3,4). Double-check every endpoint & count formula!",
  "law-of-sines-cosines":
    "IMPORTANT SYMPY FIX FROM WAVE 3: In Law of Sines (a / sin(A) = b / sin(B)), solving for b gives b = a * sin(B) / sin(A) — NEVER invert sin(A) and sin(B)! Verify exact radical simplifications (e.g. 5*sin(30°)/sin(60°) = 5*sqrt(3)/3, or choose A=30°, B=60° so b = a*sqrt(3) cleanly!).",
  "trig-integrals-substitution":
    "IMPORTANT SYMPY FIX FROM WAVE 3: In Mastery (integral from 0 to a of sqrt(a^2 - x^2) dx = pi*a^2/4), enforce a >= 2 (e.g., a in {2, 4, 6} so pi*a^2/4 simplifies cleanly and NEVER collides with distractor pi*a/4 at a = 1!).",
  "taylor-maclaurin-series":
    "IMPORTANT SYMPY FIX FROM WAVE 3: In Mastery (limit as x->0 of (e^(a*x) - 1 - a*x)/x^2 = a^2/2), enforce a >= 3 (e.g., a in [3, 8]) so canonical a^2/2 NEVER collides with distractor a at a = 2!",
  "modular-arithmetic-number-theory":
    "IMPORTANT KATEX FIX FROM WAVE 3: Make sure EVERY inline math span has balanced $...$ delimiters (e.g. `modulo $${m}$`, NOT `modulo ${m}`).",
};

function toPascalCase(kebab) {
  return kebab
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join("");
}

function toCamelCase(kebab) {
  const pascal = toPascalCase(kebab);
  return pascal ? pascal[0].toLowerCase() + pascal.slice(1) : "";
}

const SHARED_SYSTEM_PROMPT = `You are a Principal TypeScript & Formal Mathematics Engineer writing production procedural problem generators for **Malex** (a Math Academy-rigor adaptive mastery engine).

YOUR CODE WILL BE COMPILED AND FUZZ-TESTED LIVE ON THIS MACHINE IMMEDIATELY AFTER YOU OUTPUT IT:
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript against Malex's real \`types.ts\`)
  Gate 2: \`npx eslint\` (ZERO errors, ZERO warnings — no \`any\`, no unused vars/imports)
  Gate 3: \`npx vitest run\` generating **100 live problems** (25 seeds × levels 1, 2, 3, and omitted difficulty) and asserting on EVERY SINGLE ONE:
    - \`checkMathAnswer(p.answer, p.answer, p.acceptableAnswers, p.formatConstraint) === true\`
    - Every \`acceptableAnswers\` entry grades \`true\` via \`checkMathAnswer\`
    - \`p.choices.length === 4\`, all 4 strings distinct, ZERO fallback \`" · alt "\` strings, and NONE of the 3 wrong choices grade \`true\` under \`checkMathAnswer\`
    - \`p.mistakePatterns\` has >= 1 entry, EVERY \`mistakePattern.answer\` grades \`false\` under \`checkMathAnswer\`, and EVERY \`mistakePattern.diagnosis\` contains **ZERO digits (0-9)**!
    - Real \`katex.renderToString(...)\` parses EVERY \`$...$\` span in \`prompt\`, \`hint\`, \`steps\`, and \`mistakePatterns[*].diagnosis\` with ZERO errors, ZERO \`$$\`, ZERO \`\\(\`/\`\\[\`, ZERO \`$\` inside \`answer\` or \`choices\`
    - Distinct \`patternId\` across difficulty \`1\` (Warm-up), \`2\` (Core), and \`3\` (Mastery)
    - Deterministic from \`rng\` ONLY (NEVER call \`Math.random()\`)!

CRITICAL MALEX \`answerCheck.ts\` & \`formatConstraint\` RULES:
1. Only set \`formatConstraint\` when \`answer\` strictly matches it:
   - \`"evaluated-integer"\`: plain integer ONLY (\`"12"\`, \`"-5"\`). NEVER use for fractions, radicals, decimals, ordered pairs, or expressions!
   - \`"simplified-fraction"\`: reduced integer or \`p/q\` fraction (\`"3/4"\`, \`"-5/2"\`). Always reduce via \`formatFrac(num, den)\`!
   - \`"simplified-radical"\`: \`sqrt(n)\` or \`k*sqrt(n)\` with square-free \`n >= 2\` (\`"3*sqrt(2)"\`). NOT sums like \`"2 + sqrt(3)"\`.
   - \`"exact-radian"\`: \`"pi"\`, \`"2*pi"\`, \`"3*pi/2"\` (or \`"2pi"\`, \`"3pi/2"\`) with reduced fraction.
   - \`"expanded-polynomial"\`: expanded polynomial sum in \`x\` (e.g. \`"x^2 - 3x + 2"\`, \`"1 + 2x + 2x^2"\`).
   - For ordered pairs \`"(3, -2)"\`, transcendental expressions like \`"e - 2"\`, \`"2*ln(3)"\`, \`"3/2 + 2*ln(2)"\`, or inequalities \`"x > 4"\`: **OMIT \`formatConstraint\`** (leave it \`undefined\`) so \`checkMathAnswer\` uses full symbolic/ordered-pair equivalence!
2. NEVER produce \`±\`, \`+ C\`, multi-row matrices, or prose sentences as \`answer\` or \`choices\`.
3. Every \`mistakePatterns[*].diagnosis\` MUST have **ZERO digits (0-9)**! Explain the conceptual/algebraic slip calmly without numbers.
4. For non-numeric/symbolic answers (expressions, radicals, radians, ordered pairs), ALWAYS pass 4-5 guaranteed-distinct distractor candidates to \`makeChoices(rng, answer, [...])\` so \`makeChoices\` NEVER falls back to \`" · alt "\` padding!
5. Never mention GED, SAT, ACT, AP Calc, or test-prep anywhere.

EXACT REQUIRED MODULE CONTRACT & CANONICAL EXAMPLE:
\`\`\`ts
import type { CalcExpansionTools } from "./calcExpansionGenerators";
import type { DifficultyLevel } from "./difficulty";
import type { GeneratedProblem, MistakePattern } from "./types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function distinctNumericDistractors(answer: number, candidates: number[]): string[] {
  const used = new Set<number>([answer]);
  const out: string[] = [];
  for (const v of [...candidates, answer + 1, answer - 1, answer + 2, answer - 2, answer + 3]) {
    if (!Number.isFinite(v) || used.has(v)) continue;
    used.add(v);
    out.push(String(v));
    if (out.length >= 4) break;
  }
  return out;
}

export function createExampleNodeGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  const { randInt, pick, makeChoices, attachMentor, formatFrac } = tools;

  function warmup(rng: Rng): ProblemDraft {
    const a = randInt(rng, 2, 6);
    const b = randInt(rng, 1, 5);
    const ans = a + b;
    const answer = String(ans);
    return attachMentor(
      "example-node-warmup",
      {
        prompt: \`Compute the value when $a = \${a}$ and $b = \${b}$.\`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, distinctNumericDistractors(ans, [a - b, a * b, ans + 2])),
        hint: "Combine the two quantities directly using addition.",
        steps: [\`Substitute $a = \${a}$ and $b = \${b}$.\`, \`$\${a} + \${b} = \${ans}$.\`],
        formatConstraint: "evaluated-integer",
      },
      [
        {
          id: "subtracted-instead-of-added",
          answer: String(a - b),
          diagnosis: "Subtracted the second term instead of adding it to the first quantity.",
        },
        {
          id: "multiplied-instead-of-added",
          answer: String(a * b),
          diagnosis: "Multiplied the parameters instead of taking their sum.",
        },
      ],
    );
  }

  function core(rng: Rng): ProblemDraft {
    const num = randInt(rng, 2, 7);
    const den = pick(rng, [3, 5, 7, 9]);
    const answer = formatFrac(num, den);
    // ...
    return attachMentor(
      "example-node-core",
      {
        prompt: \`Simplify $\\\\dfrac{\${num}}{\${den}}$.\`,
        answer,
        acceptableAnswers: [answer],
        choices: makeChoices(rng, answer, [formatFrac(den, num), formatFrac(num + 1, den), formatFrac(num, den + 1)]),
        hint: "Reduce numerator and denominator by their greatest common divisor.",
        steps: [\`Reduce $\\\\dfrac{\${num}}{\${den}} = \${answer}$.\`],
        formatConstraint: "simplified-fraction",
      },
      [
        {
          id: "inverted-ratio",
          answer: formatFrac(den, num),
          diagnosis: "Inverted the fraction by swapping numerator and denominator.",
        },
      ],
    );
  }

  function mastery(rng: Rng): ProblemDraft {
    // Harder synthesis pattern with distinct patternId "example-node-mastery"
    return core(rng);
  }

  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    if (difficulty === 1) return warmup(rng);
    if (difficulty === 2) return core(rng);
    if (difficulty === 3) return mastery(rng);
    const roll = rng();
    if (roll < 0.34) return warmup(rng);
    if (roll < 0.67) return core(rng);
    return mastery(rng);
  };
}
\`\`\`

OUTPUT FORMAT:
After your reasoning, output ONLY ONE fenced TypeScript code block (\`\`\`ts ... \`\`\`) containing the complete, self-contained module with the exact requested export function name. Do NOT wrap it in JSON and do NOT add extra commentary outside the code fence.`;

function main() {
  if (!existsSync(wave3ResultsPath)) {
    console.error(`❌ Missing Wave 3 results at ${wave3ResultsPath}`);
    process.exit(1);
  }

  const lines = readFileSync(wave3ResultsPath, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const byJob = new Map();
  for (const line of lines) {
    const rec = JSON.parse(line);
    if (!byJob.has(rec.job_id) || rec.ok) byJob.set(rec.job_id, rec);
  }

  const wave3Nodes = [...byJob.values()].filter((r) => r.type === "wave3-new-node" && r.ok && r.result);
  if (wave3Nodes.length !== 27) {
    console.error(`❌ Expected 27 completed wave3-new-node records, found ${wave3Nodes.length}`);
    process.exit(1);
  }

  const jobs = [];
  for (let i = 0; i < wave3Nodes.length; i++) {
    const rec = wave3Nodes[i];
    const spec = rec.result;
    const nodeId = spec.nodeId;
    const pascal = toPascalCase(nodeId);
    const camel = toCamelCase(nodeId);
    const exportName = `create${pascal}Generator`;
    const fileName = `${camel}.ts`;
    const fixNote = WAVE3_FIX_NOTES[nodeId] ? `\nCRITICAL FIX NOTE:\n${WAVE3_FIX_NOTES[nodeId]}\n` : "";

    const compactNodeBrief = {
      nodeId,
      title: spec.title,
      tier: spec.tier,
      domain: spec.domain,
      idea: spec.idea,
      formula: spec.formula,
      generatorSpecs: spec.generatorSpecs,
    };

    const userPrompt = `Write the production Malex TypeScript generator module for Wave 3 node #${i + 1} of 27:

REQUIRED EXPORT SIGNATURE:
- File: \`src/features/deltamu/wave4Generators/${fileName}\`
- Export name: \`export function ${exportName}(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft\`
- Must implement ALL 3 difficulty levels cleanly:
  * \`difficulty === 1\` -> Warm-up (\`patternId: "${nodeId}-warmup"\`)
  * \`difficulty === 2\` -> Core (\`patternId: "${nodeId}-core"\`)
  * \`difficulty === 3\` -> Mastery (\`patternId: "${nodeId}-mastery"\`)
  * \`difficulty === undefined\` -> randomly select among warmup / core / mastery using \`rng()\`
${fixNote}
WAVE 3 GENERATOR SPECIFICATION:
${JSON.stringify(compactNodeBrief, null, 2)}

PRE-FLIGHT CHECKS BEFORE EMITTING \`\`\`ts:
1. Only import from \`"./calcExpansionGenerators"\`, \`"./difficulty"\`, and \`"./types"\` (use exact relative paths so it compiles inside \`src/features/deltamu/\`!).
2. Use ONLY \`tools.randInt\`, \`tools.pick\`, \`tools.makeChoices\`, \`tools.attachMentor\`, \`tools.formatFrac\`, \`tools.formatLinear\`, plus any clean local pure helper functions you write inside the file (NEVER \`Math.random()\`, NEVER \`any\`, ZERO unused variables/imports).
3. Double-check every single mathematical formula, parameter non-degeneracy bound, sign formatting (never \`+ -\` or \`1x\` in LaTeX), and distractor distinctness across ALL parameter values in your RNG ranges!
4. Ensure EVERY \`mistakePatterns[*].diagnosis\` has **ZERO digits (0-9)** and EVERY \`mistakePattern.answer\` is mathematically distinct from \`answer\`.
5. Keep code clean, concise, and under ~260 lines.

Output ONLY the single \`\`\`ts ... \`\`\` code block.`;

    jobs.push({
      job_id: `wave4-gen:${nodeId}`,
      type: "wave4-ts-generator",
      node_id: nodeId,
      tier: spec.tier,
      export_name: exportName,
      file_name: fileName,
      messages: [
        { role: "system", content: SHARED_SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    });
  }

  mkdirSync(outDir, { recursive: true });
  const jsonl = jobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");

  const bytes = Buffer.byteLength(jsonl, "utf8");
  const avgUserChars = Math.round(jobs.reduce((s, j) => s + j.messages[1].content.length, 0) / jobs.length);
  console.log(`✅ Exported ${jobs.length} Wave 4 TypeScript generator jobs to: ${outFile}`);
  console.log(`   - Shared KV-cached system prompt: ~${Math.round(SHARED_SYSTEM_PROMPT.length / 4)} tokens`);
  console.log(`   - Avg user prompt per node: ~${Math.round(avgUserChars / 4)} tokens`);
  console.log(`   - Surgical Wave 3 SymPy/KaTeX fixes auto-injected into ${Object.keys(WAVE3_FIX_NOTES).length} nodes`);
  console.log(`   - Total JSONL size: ${(bytes / 1024).toFixed(1)} KB`);
}

main();
