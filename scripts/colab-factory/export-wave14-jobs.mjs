#!/usr/bin/env node
/**
 * Wave 14 Exporter — 15 Sequential Multistep (Part a -> b -> c) Synthesis Tasks across Units I–III
 *
 * Outputs 15 closed-loop live-tested TypeScript jobs into:
 *   scripts/colab-factory/out/wave_14_jobs.jsonl
 *
 * NOTE on `_14` filename: `malex_colab_subagent.ipynb` uses lexicographic reverse-sort
 * (`sorted(glob("*_jobs.jsonl"), reverse=True)`) for `JOBS_FILENAME = "AUTO"`.
 * `wave_14_jobs.jsonl` sorts strictly BEFORE `wave_13_jobs.jsonl`..`wave1_jobs.jsonl`,
 * and pairs automatically to `wave_14_results.jsonl`.
 *
 * Tracks (strictly Foundations -> Calculus 1 Spine, Units I–III):
 *   - Track 14A (Unit I   · 5 tasks)
 *   - Track 14B (Unit II  · 5 tasks)
 *   - Track 14C (Unit III · 5 tasks)
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WAVE14_MULTISTEP_SPECS } from "./wave14-specs.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const outFile = join(outDir, "wave_14_jobs.jsonl");
const targetSubdir = "src/features/deltamu/wave14Multistep";

const KATEX_HELPER_TS = `
const FORBIDDEN_FRAMING = /\\b(GED|SAT|ACT|AP\\s+Calc|AP\\s+Calculus)\\b/i;

function assertValidMathText(text: string, label: string): void {
  expect(text.trim().length, \`\${label}: non-empty\`).toBeGreaterThan(0);
  expect(FORBIDDEN_FRAMING.test(text), \`\${label}: no test-prep framing\`).toBe(false);
  expect(text.includes("$$"), \`\${label}: no display $$\`).toBe(false);
  expect(/\\\\\\(|\\\\\\)|\\\\\\[|\\\\\\]/.test(text), \`\${label}: no \\\\( or \\\\[\`).toBe(false);
  expect(text.includes("+ -"), \`\${label}: no raw "+ -" sign formatting\`).toBe(false);
  const cleaned = text.replace(/\\\\\\$/g, "");
  const parts = cleaned.split("$");
  expect(parts.length % 2, \`\${label}: balanced $ delimiters in "\${text}"\`).toBe(1);
  for (let i = 1; i < parts.length; i += 2) {
    const math = parts[i] ?? "";
    expect(math.length, \`\${label}: non-empty math span\`).toBeGreaterThan(0);
    expect(math.startsWith(" "), \`\${label}: no leading space after opening $\`).toBe(false);
    expect(math.endsWith(" "), \`\${label}: no trailing space before closing $\`).toBe(false);
    const rendered = katex.renderToString(math, { throwOnError: true, strict: false });
    expect(rendered.includes("katex-error"), \`\${label}: zero katex-error\`).toBe(false);
  }
}
`;

function buildWave14SystemPrompt() {
  return `You are a Principal TypeScript & Math Academy Curriculum Engineer building closed-book **Sequential Multistep (Part a -> b -> c) Synthesis Tasks** for **Malex** (Foundations -> Calculus 1 mastery engine, Units I–III).

YOUR OUTPUT WILL BE COMPILED AND STRESS-TESTED LIVE ACROSS 25 SEEDS x 3 PARTS (75 LIVE PARTS):
  Gate 1: \`npx tsc --noEmit\` (strict TypeScript, zero errors)
  Gate 2: \`npx eslint --max-warnings 0\` (zero errors, zero warnings, ZERO \`any\`, ZERO unused vars/imports)
  Gate 3: \`npx vitest run\` verifying on ALL 25 seeds:
    - \`setup\` is non-empty, contains inline \`$...$\` LaTeX via \`tex(...)\`, and passes real \`katex.renderToString\`
    - \`parts\` is a 3-tuple with exact labels \`["a", "b", "c"]\`
    - For EVERY part (a, b, c):
      - \`title\` (non-empty string — REQUIRED!), \`prompt\` (must contain inline \`$...$\`), \`hint\`, \`carryForwardNote\`, and every \`steps[*]\` pass real \`katex.renderToString\` with ZERO errors, balanced inline \`$...$\` ONLY, ZERO leading/trailing spaces inside \`$...$\`, ZERO raw \`"+ -"\`, and ZERO test-prep framing (no GED/SAT/ACT/AP)
      - Canonical \`answer\` has ZERO \`$\` signs, is inside \`acceptableAnswers\`, and grades TRUE under Malex's REAL \`checkMathAnswer(part.answer, part.answer, part.acceptableAnswers, part.formatConstraint)\`
      - \`mistakePatterns\` has >= 2 entries (exact keys \`{ id, answer, diagnosis }\`, NEVER \`description\`!), every \`mistakePattern.answer\` has ZERO \`$\` and grades FALSE under \`checkMathAnswer\`, and EVERY \`mistakePattern.diagnosis\` has **ZERO digits (0-9)** — not even inside exponents like \`x^2\`!
    - Non-constant answers across 25 seeds (>= 3 distinct answers for Part a, Part b, AND Part c!)

EXACT IMPORTS & TYPE CONTRACTS (file lives in \`${targetSubdir}/\`):
\`\`\`ts
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";
\`\`\`
(Only import \`MistakePattern\` from \`"../types"\` if you explicitly annotate a variable with it — zero unused imports!)

EXACT RETURN SHAPE OF \`MultistepTaskDraft\`:
\`\`\`ts
return {
  setup: "...",
  parts: [partA, partB, partC],
};
\`\`\`
**CRITICAL:** Return ONLY \`{ setup, parts }\`! NEVER add extra properties like \`title\`, \`slug\`, \`tier\`, \`primaryNode\`, \`primaryNodeId\`, \`topics\`, or \`synthesizedTopics\` on the returned \`MultistepTaskDraft\` object — TypeScript strict excess-property checking rejects them!

HARD ANTI-PATTERN CHECKLIST (DO NOT MAKE ANY OF THESE 9 MISTAKES):
1. NEVER import from \`"./tools"\`, \`"./helpers"\`, or any invented path — ONLY import from \`"../calcExpansionGenerators"\`, \`"../multistepTypes"\`, and (only if used) \`"../types"\`.
2. NEVER add extra keys (\`title\`, \`slug\`, \`tier\`, \`primaryNode\`, \`topics\`, \`synthesizedTopics\`) to the returned \`MultistepTaskDraft\` — ONLY \`{ setup, parts }\`!
3. NEVER omit \`title\` or \`carryForwardNote\` on ANY of the 3 parts (\`partA\`, \`partB\`, \`partC\`).
4. NEVER invent \`formatConstraint\` values like \`"whole-number"\` or \`"integer"\`. Valid literals are ONLY \`"evaluated-integer" | "simplified-fraction" | "decimal" | "evaluated-decimal" | "factored-product" | "expanded-polynomial" | "standard-complex" | "simplified-radical" | "exact-trig" | "exact-radian" | "evaluated-exponent"\`.
5. NEVER use \`wrongAnswer\`, \`message\`, or \`description\` on \`MistakePattern\` — ONLY \`{ id: string; answer: string; diagnosis: string }\`.
6. ALWAYS return an exact 3-element tuple \`parts: [partA, partB, partC]\` with labels \`"a"\`, \`"b"\`, \`"c"\` in order.
7. NEVER call \`Math.random()\` — use ONLY the passed \`rng\` (or \`tools.randInt(rng, ...)\` / \`tools.pick(rng, ...)\`).
8. NEVER write \`$$\` ANYWHERE in your source (not even \`$\${x}\` in a template literal!), NEVER write backslash-paren or backslash-bracket, NEVER emit raw \`"+ -"\`, NEVER put \`$\` in \`answer\`/\`acceptableAnswers\`/\`mistakePatterns[*].answer\`, and NEVER put ANY digit \`0-9\` in \`mistakePatterns[*].diagnosis\`.
9. ALWAYS define \`function tex(math: string): string { return "$" + math.trim() + "$"; }\` and compose setups, prompts, hints, steps, and carryForwardNotes using string concatenation (\`"..." + tex("...") + "..."\`) rather than storing \`tex(...)\` inside template literals, so zero stray \`$\` delimiters ever appear in static source checks!

Output ONLY ONE complete fenced \`\`\`ts ... \`\`\` code block with ZERO prose outside it.`;
}

function buildMultistepHarness(spec) {
  return `import { describe, expect, it } from "vitest";
import katex from "katex";
import { checkMathAnswer } from "../answerCheck";
import type { CalcExpansionTools } from "../calcExpansionGenerators";
import { formatLinear, makeChoices } from "../generators";
import type { GeneratedProblem, MistakePattern } from "../types";
import { ${spec.exportName} } from "./__GEN_STEM__";

${KATEX_HELPER_TS}

function makeRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFrac(num: number, den: number): string {
  if (den === 0) return "0";
  const sign = num * den < 0 ? -1 : 1;
  const g = gcd(num, den);
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  if (d === 1) return String(sign * n);
  return \`\${sign < 0 ? "-" : ""}\${n}/\${d}\`;
}

type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

const tools: CalcExpansionTools = {
  randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  },
  pick(rng, items) {
    return items[Math.floor(rng() * items.length)]!;
  },
  makeChoices,
  attachMentor(patternId, draft: ProblemDraft, mistakes: MistakePattern[]): ProblemDraft {
    return { ...draft, patternId, mistakePatterns: mistakes };
  },
  formatFrac,
  formatLinear,
};

describe("Wave 14 Multistep Synthesis: ${spec.slug}", () => {
  it("passes 25 seeds x 3 sequential parts (75 live parts) against checkMathAnswer, KaTeX, and Mentor invariants", () => {
    const gen = ${spec.exportName}(tools);
    const answersByPart = [new Set<string>(), new Set<string>(), new Set<string>()];
    const setups = new Set<string>();
    const expectedLabels = ["a", "b", "c"] as const;

    for (let seed = 1; seed <= 25; seed += 1) {
      const task = gen(makeRng(seed * 211 + ${spec.tier} * 73));
      const tag = \`${spec.slug} seed=\${seed}\`;

      expect(task.setup.includes("$"), tag + ": setup must contain inline LaTeX math").toBe(true);
      assertValidMathText(task.setup, tag + ".setup");
      setups.add(task.setup);

      expect(task.parts.length, tag + ": exactly 3 parts").toBe(3);

      task.parts.forEach((part, idx) => {
        const pTag = \`\${tag}.part(\${expectedLabels[idx]})\`;
        expect(part.label, pTag + ": exact sequential label").toBe(expectedLabels[idx]);
        expect(part.title.trim().length, pTag + ": non-empty title").toBeGreaterThan(0);
        expect(part.prompt.includes("$"), pTag + ": prompt must contain inline LaTeX math").toBe(true);
        assertValidMathText(part.prompt, pTag + ".prompt");
        assertValidMathText(part.hint, pTag + ".hint");
        assertValidMathText(part.carryForwardNote, pTag + ".carryForwardNote");

        expect(part.steps.length, pTag + ": non-empty steps").toBeGreaterThanOrEqual(1);
        part.steps.forEach((step, sIdx) => assertValidMathText(step, \`\${pTag}.step[\${sIdx}]\`));

        expect(part.answer.includes("$"), pTag + ": no $ in answer").toBe(false);
        expect(Array.isArray(part.acceptableAnswers), pTag + ": acceptableAnswers array").toBe(true);
        expect(part.acceptableAnswers.includes(part.answer), pTag + ": acceptableAnswers includes answer").toBe(true);
        for (const acc of part.acceptableAnswers) {
          expect(acc.includes("$"), pTag + ": no $ in acceptableAnswers").toBe(false);
        }
        expect(
          checkMathAnswer(part.answer, part.answer, part.acceptableAnswers, part.formatConstraint),
          \`\${pTag}: canonical answer "\${part.answer}" must self-grade true (constraint=\${part.formatConstraint})\`,
        ).toBe(true);

        expect(part.mistakePatterns.length, pTag + ": >= 1 mistakePattern").toBeGreaterThanOrEqual(1);
        for (const mp of part.mistakePatterns) {
          expect(mp.id.trim().length, pTag + ": mistakePattern id required").toBeGreaterThan(0);
          expect(/\\d/.test(mp.diagnosis), \`\${pTag}: digit leak in diagnosis "\${mp.diagnosis}"\`).toBe(false);
          expect(mp.answer.includes("$"), pTag + ": no $ in mistake answer").toBe(false);
          expect(
            checkMathAnswer(mp.answer, part.answer, part.acceptableAnswers, part.formatConstraint),
            \`\${pTag}: mistakePattern "\${mp.id}" ("\${mp.answer}") must grade false for "\${part.answer}"\`,
          ).toBe(false);
          assertValidMathText(mp.diagnosis, \`\${pTag}.mp.\${mp.id}\`);
        }

        answersByPart[idx]!.add(part.answer);
      });
    }

    expect(setups.size, "varied setups across 25 seeds").toBeGreaterThanOrEqual(3);
    for (let idx = 0; idx < 3; idx += 1) {
      expect(
        answersByPart[idx]!.size,
        \`Part (\${expectedLabels[idx]}) must produce >= 3 distinct answers across seeds\`,
      ).toBeGreaterThanOrEqual(3);
    }
  });
});
`;
}

function validateSpecs() {
  const graphSrc =
    readFileSync(join(root, "src/features/deltamu/graph.ts"), "utf8") +
    "\n" +
    readFileSync(join(root, "src/features/deltamu/wave4Nodes.generated.ts"), "utf8");
  const knownIds = new Set([...graphSrc.matchAll(/"?id"?:\s*"([^"]+)"/g)].map((m) => m[1]));

  const existingCatalogSrc =
    readFileSync(join(root, "src/features/deltamu/multistepRegistry.ts"), "utf8") +
    "\n" +
    readFileSync(join(root, "src/features/deltamu/wave13Multistep/catalog.ts"), "utf8");
  const existingSlugs = new Set([...existingCatalogSrc.matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]));

  const jobIds = new Set();
  const slugs = new Set();
  const fileNames = new Set();
  const exportNames = new Set();

  for (const spec of WAVE14_MULTISTEP_SPECS) {
    if (spec.tier < 1 || spec.tier > 3) {
      throw new Error(`Invariant violation: ${spec.jobId} tier ${spec.tier} must be in Units I–III (1..3)`);
    }
    if (!knownIds.has(spec.primaryNodeId)) {
      throw new Error(`Unknown primaryNodeId "${spec.primaryNodeId}" in ${spec.jobId}`);
    }
    for (const req of spec.requiredNodeIds) {
      if (!knownIds.has(req)) {
        throw new Error(`Unknown requiredNodeId "${req}" in ${spec.jobId}`);
      }
    }
    if (existingSlugs.has(spec.slug)) {
      throw new Error(`Slug collision with existing Multistep catalog: ${spec.slug}`);
    }
    if (jobIds.has(spec.jobId)) throw new Error(`Duplicate jobId: ${spec.jobId}`);
    if (slugs.has(spec.slug)) throw new Error(`Duplicate slug: ${spec.slug}`);
    if (fileNames.has(spec.fileName)) throw new Error(`Duplicate fileName: ${spec.fileName}`);
    if (exportNames.has(spec.exportName)) throw new Error(`Duplicate exportName: ${spec.exportName}`);
    jobIds.add(spec.jobId);
    slugs.add(spec.slug);
    fileNames.add(spec.fileName);
    exportNames.add(spec.exportName);
  }
}

export function buildWave14Jobs() {
  validateSpecs();
  const sys = buildWave14SystemPrompt();

  return WAVE14_MULTISTEP_SPECS.map((spec) => ({
    job_id: spec.jobId,
    type: spec.type,
    node_id: spec.primaryNodeId,
    slug: spec.slug,
    tier: spec.tier,
    required_node_ids: spec.requiredNodeIds,
    file_name: spec.fileName,
    export_name: spec.exportName,
    target_subdir: targetSubdir,
    harness_ts: buildMultistepHarness(spec),
    messages: [
      { role: "system", content: sys },
      {
        role: "user",
        content: `Write the production Malex Sequential Multistep (Part a -> b -> c) Synthesis Generator:

REQUIRED EXPORT SIGNATURE:
- File: \`${targetSubdir}/${spec.fileName}\`
- Export name: \`export function ${spec.exportName}(tools: CalcExpansionTools): (rng: MultistepRng) => MultistepTaskDraft\`
- Task Slug: \`${spec.slug}\` (Unit ${spec.tier} · Primary Node: \`${spec.primaryNodeId}\`)
- Synthesized Topics: \`${spec.requiredNodeIds.join("`, `")}\`
- Title: **${spec.title}**

DESIGN SPECIFICATION:
${spec.spec}

PRE-FLIGHT CHECKS:
1. Import ONLY from \`"../calcExpansionGenerators"\`, \`"../multistepTypes"\`, and (only if referenced) \`"../types"\` (zero unused imports!).
2. Return ONLY \`{ setup, parts: [partA, partB, partC] }\` (NEVER add \`title\`, \`slug\`, \`tier\`, \`primaryNode\`, \`topics\`, or \`synthesizedTopics\` to the returned object!). Every part MUST include \`label\`, \`title\`, \`prompt\`, \`answer\`, \`acceptableAnswers\`, \`formatConstraint\`, \`hint\`, \`steps\`, \`mistakePatterns\`, and \`carryForwardNote\`.
3. Define \`function tex(math: string): string { return "$" + math.trim() + "$"; }\` and compose setups, prompts, hints, steps, and carryForwardNotes using string concatenation (\`"..." + tex("...") + "..."\`) so source has ZERO \`$$\`, ZERO spaces inside \`$...$\`, ZERO raw \`"+ -"\`, and every setup/prompt contains inline math.
4. Ensure every part produces >= 3 distinct answers across 25 seeds, every canonical \`answer\` is included in \`acceptableAnswers\` with zero \`$\`, and every \`mistakePattern\` has exact keys \`{ id, answer, diagnosis }\` with **ZERO digits (0-9)** in \`diagnosis\` and grades FALSE under \`checkMathAnswer\`.
5. Keep strictly within Units I–III (Foundations). Keep clean, readable, and under ~260 lines.

Return ONLY the single complete fenced \`\`\`ts ... \`\`\` code block.`,
      },
    ],
  }));
}

function main() {
  const allJobs = buildWave14Jobs();
  if (allJobs.length !== 15) {
    throw new Error(`Expected 15 Wave 14 jobs across Units I–III, got ${allJobs.length}`);
  }

  mkdirSync(outDir, { recursive: true });
  const jsonl = allJobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");

  const byTier = new Map();
  for (const job of allJobs) {
    byTier.set(job.tier, (byTier.get(job.tier) ?? 0) + 1);
  }
  console.log(`Exported ${allJobs.length} Wave 14 Multistep synthesis jobs to: ${outFile}`);
  for (const tier of [1, 2, 3]) {
    console.log(`  - Unit ${tier}: ${byTier.get(tier) ?? 0} jobs`);
  }
  console.log(`  - File size: ${(Buffer.byteLength(jsonl, "utf8") / 1024).toFixed(1)} KB`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
