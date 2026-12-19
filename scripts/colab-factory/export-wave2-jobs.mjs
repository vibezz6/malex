#!/usr/bin/env node
/**
 * Wave 2 Exporter — Whole-App Forensic Math & Generator Audit
 *
 * Slices all 9 core math-engine & procedural problem generator files (13,309 LOC)
 * into clean line-numbered audit chunks for Muse Glimmer 1.5 (30B) on Colab:
 *   - Hunts for mathematical bugs, edge cases, degenerate numbers, & wrong answers
 *   - Flags shortcut exploits & weak warmup -> core -> mastery difficulty ramps
 *   - Proposes missing MistakePattern entries (exact wrong answers + surgical diagnoses)
 *   - Audits answerCheck.ts equivalence / formatConstraint edge cases
 *
 * Outputs: scripts/colab-factory/out/wave2_jobs.jsonl
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const outFile = join(outDir, "wave2_jobs.jsonl");

const TARGET_FILES = [
  { rel: "src/features/deltamu/answerCheck.ts", role: "symbolic-equivalence-engine" },
  { rel: "src/features/deltamu/foundationsRamps.ts", role: "generator-ramps-tiers-1-3" },
  { rel: "src/features/deltamu/algebraRamps.ts", role: "generator-ramps-algebra" },
  { rel: "src/features/deltamu/geometryRamps.ts", role: "generator-ramps-geometry" },
  { rel: "src/features/deltamu/upperRamps.ts", role: "generator-ramps-tiers-7-10" },
  { rel: "src/features/deltamu/generators.ts", role: "core-generators" },
  { rel: "src/features/deltamu/upperGenerators.ts", role: "upper-generators" },
  { rel: "src/features/deltamu/depthGenerators.ts", role: "depth-generators" },
  { rel: "src/features/deltamu/calcExpansionGenerators.ts", role: "calculus-expansion-generators" },
];

const CHUNK_LINES = 460;
const OVERLAP_LINES = 30;

const WAVE2_AUDIT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["file", "chunkRange", "mathBugs", "pedagogyAndRampIssues", "missingMistakePatterns", "summary"],
  properties: {
    file: { type: "string" },
    chunkRange: { type: "string" },
    mathBugs: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "lineHint", "nodeOrFunction", "issue", "concreteCounterexample", "fix"],
        properties: {
          severity: { type: "string", enum: ["P0-wrong-math", "P1-edge-case", "P2-ambiguity"] },
          lineHint: { type: "integer" },
          nodeOrFunction: { type: "string" },
          issue: { type: "string" },
          concreteCounterexample: { type: "string" },
          fix: { type: "string" },
        },
      },
    },
    pedagogyAndRampIssues: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "lineHint", "nodeOrFunction", "issue", "recommendation"],
        properties: {
          severity: { type: "string", enum: ["high", "medium", "low"] },
          lineHint: { type: "integer" },
          nodeOrFunction: { type: "string" },
          issue: { type: "string" },
          recommendation: { type: "string" },
        },
      },
    },
    missingMistakePatterns: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nodeOrPattern", "mistakeId", "wrongAnswerFormula", "diagnosis"],
        properties: {
          nodeOrPattern: { type: "string" },
          mistakeId: { type: "string" },
          wrongAnswerFormula: { type: "string" },
          diagnosis: { type: "string" },
        },
      },
    },
    summary: { type: "string" },
  },
};

const SYSTEM_PROMPT = `You are a Principal Formal-Math Verification Engineer & Math Academy Curriculum Auditor performing a ruthless line-by-line forensic code review of Malex's math engine and procedural problem generators.

RULES:
1. Only report REAL, concrete bugs or flaws backed by exact line numbers and concrete numeric/algebraic counterexamples from the code shown. Never invent hypothetical issues that contradict the code.
2. Hunt specifically for:
   - P0-wrong-math: Incorrect formulas, sign flips, division by zero, unsimplified fractions marked as simplified, wrong acceptableAnswers, wrong equivalence/format checks in answerCheck.ts, or broken KaTeX syntax.
   - P1-edge-case: Degenerate parameter combinations (e.g. coefficient 0 or 1 collapsing a problem, duplicate multiple-choice distractors colliding with the correct answer, negative discriminants when real roots are expected, domain violations like log(<=0)).
   - Pedagogy/Ramp issues: Mastery problems that are no harder than Warm-up, shortcut exploits, spoiler hints, or missing core concepts.
   - Missing MistakePatterns: High-frequency student slips (e.g. sign errors, forgot chain rule, forgot 1/2, distributed exponent across sum) with exact formulas for the wrong answer and calm 1-2 sentence Math Academy diagnoses (valid inline $...$ KaTeX).
3. Output ONLY a single valid JSON object matching the required schema.`;

function main() {
  const jobs = [];
  for (const target of TARGET_FILES) {
    const abs = join(root, target.rel);
    const lines = readFileSync(abs, "utf8").split("\n");
    let start = 0;
    let chunkIndex = 1;

    while (start < lines.length) {
      const end = Math.min(lines.length, start + CHUNK_LINES);
      const numbered = lines
        .slice(start, end)
        .map((line, i) => `${start + i + 1}: ${line}`)
        .join("\n");
      const range = `L${start + 1}-L${end}`;

      jobs.push({
        job_id: `audit:${target.rel.split("/").pop()}:c${chunkIndex}`,
        type: "wave2-forensic-audit",
        node_id: null,
        tier: null,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Forensic audit of \`${target.rel}\` (${target.role}, lines ${start + 1}–${end} of ${lines.length}):\n\n\`\`\`ts\n${numbered}\n\`\`\`\n\nReturn ONLY the JSON audit object matching the schema.`,
          },
        ],
        json_schema: WAVE2_AUDIT_SCHEMA,
      });

      if (end >= lines.length) break;
      start = end - OVERLAP_LINES;
      chunkIndex += 1;
    }
  }

  mkdirSync(outDir, { recursive: true });
  const jsonl = jobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");
  console.log(`✅ Exported ${jobs.length} Wave 2 forensic code-audit jobs to: ${outFile}`);
  console.log(`   - Covers all 9 core math engine & generator files (13,309 LOC)`);
  console.log(`   - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

main();
