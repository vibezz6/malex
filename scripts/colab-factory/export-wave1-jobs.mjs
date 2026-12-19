#!/usr/bin/env node
/**
 * Wave 1 Exporter — Malex Colab A100 Subagent Factory
 *
 * Exports 64 high-leverage Math Academy reasoning jobs into:
 *   scripts/colab-factory/out/wave1_jobs.jsonl
 *
 * Jobs 1..63: Per-node FIRe encompassing weights + DAG audit + 3-KP micro-lessons
 *             (aligned with real sampled warmup/core/mastery generator problems).
 * Job 64:     Whole-graph 10-tier DAG audit + FIRe hub analysis + Wave 3 topic proposals.
 */

import { createRequire } from "node:module";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const outFile = join(outDir, "wave1_jobs.jsonl");

const NODE_UPGRADE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "nodeId",
    "encompassing",
    "prerequisiteAudit",
    "knowledgePoints",
    "generatorAlignmentAudit",
  ],
  properties: {
    nodeId: { type: "string" },
    encompassing: {
      type: "array",
      description:
        "Weighted Math Academy FIRe encompassing links (direct + indirect prerequisite skills implicitly exercised when solving this node).",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["targetNodeId", "weight", "reason"],
        properties: {
          targetNodeId: { type: "string" },
          weight: { type: "number", minimum: 0.08, maximum: 1.0 },
          reason: { type: "string" },
        },
      },
    },
    prerequisiteAudit: {
      type: "object",
      additionalProperties: false,
      required: ["keepPrerequisites", "addPrerequisites", "removePrerequisites", "notes"],
      properties: {
        keepPrerequisites: { type: "array", items: { type: "string" } },
        addPrerequisites: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["nodeId", "reason"],
            properties: {
              nodeId: { type: "string" },
              reason: { type: "string" },
            },
          },
        },
        removePrerequisites: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["nodeId", "reason"],
            properties: {
              nodeId: { type: "string" },
              reason: { type: "string" },
            },
          },
        },
        notes: { type: "string" },
      },
    },
    knowledgePoints: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kp", "label", "title", "intuition", "workedExample", "commonTrap", "quickCheck"],
        properties: {
          kp: { type: "integer", enum: [1, 2, 3] },
          label: { type: "string", enum: ["Warm-up", "Core", "Mastery"] },
          title: { type: "string" },
          intuition: { type: "string" },
          workedExample: {
            type: "object",
            additionalProperties: false,
            required: ["title", "prompt", "steps", "answer", "revealPrompt"],
            properties: {
              title: { type: "string" },
              prompt: { type: "string" },
              steps: { type: "array", minItems: 2, maxItems: 5, items: { type: "string" } },
              answer: { type: "string" },
              revealPrompt: { type: "string" },
            },
          },
          commonTrap: {
            type: "object",
            additionalProperties: false,
            required: ["title", "wrongMove", "whyItFails", "fix"],
            properties: {
              title: { type: "string" },
              wrongMove: { type: "string" },
              whyItFails: { type: "string" },
              fix: { type: "string" },
            },
          },
          quickCheck: {
            type: "object",
            additionalProperties: false,
            required: ["prompt", "answer", "hint"],
            properties: {
              prompt: { type: "string" },
              answer: { type: "string" },
              hint: { type: "string" },
            },
          },
        },
      },
    },
    generatorAlignmentAudit: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "difficulty", "issue", "recommendation"],
        properties: {
          severity: { type: "string", enum: ["high", "medium", "low"] },
          difficulty: { type: "string", enum: ["warmup", "core", "mastery", "overall"] },
          issue: { type: "string" },
          recommendation: { type: "string" },
        },
      },
    },
  },
};

const GLOBAL_DAG_AUDIT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "missingCrossTierEdges",
    "orderingAnomalies",
    "fireHubNodes",
    "topTenWave3Topics",
    "executiveSummary",
  ],
  properties: {
    missingCrossTierEdges: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["fromPrereq", "toNode", "severity", "reason"],
        properties: {
          fromPrereq: { type: "string" },
          toNode: { type: "string" },
          severity: { type: "string", enum: ["critical", "high", "medium"] },
          reason: { type: "string" },
        },
      },
    },
    orderingAnomalies: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nodeId", "currentTier", "issue", "suggestion"],
        properties: {
          nodeId: { type: "string" },
          currentTier: { type: "integer" },
          issue: { type: "string" },
          suggestion: { type: "string" },
        },
      },
    },
    fireHubNodes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nodeId", "estimatedEncompassedCount", "whyHighLeverage"],
        properties: {
          nodeId: { type: "string" },
          estimatedEncompassedCount: { type: "integer" },
          whyHighLeverage: { type: "string" },
        },
      },
    },
    topTenWave3Topics: {
      type: "array",
      minItems: 8,
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["proposedId", "title", "tier", "prerequisites", "whyNeeded"],
        properties: {
          proposedId: { type: "string" },
          title: { type: "string" },
          tier: { type: "integer" },
          prerequisites: { type: "array", items: { type: "string" } },
          whyNeeded: { type: "string" },
        },
      },
    },
    executiveSummary: { type: "string" },
  },
};

async function loadMalexCurriculum() {
  const dir = mkdtempSync(join(tmpdir(), "malex-wave1-"));
  const entryFile = join(dir, "entry.ts");
  const outBundle = join(dir, "bundle.mjs");

  writeFileSync(
    entryFile,
    `export { KNOWLEDGE_GRAPH, TIER_LABELS, DOMAIN_LABELS } from "${join(root, "src/features/deltamu/graph.ts")}";\n` +
      `export { generateProblemBatch } from "${join(root, "src/features/deltamu/generators.ts")}";\n`,
    "utf8",
  );

  try {
    await esbuild.build({
      absWorkingDir: root,
      entryPoints: [entryFile],
      bundle: true,
      format: "esm",
      platform: "node",
      outfile: outBundle,
      logLevel: "silent",
      alias: { "@": join(root, "src") },
    });
    return await import(pathToFileURL(outBundle).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function buildCatalogContext(nodes) {
  return nodes
    .map(
      (n) =>
        `- ${n.id} | T${n.tier} (${n.domain}) | "${n.title}" | prereqs: [${n.prerequisites.join(", ")}]`,
    )
    .join("\n");
}

function sampleProblemsForNode(generateProblemBatch, nodeId) {
  const levels = [
    { key: "warmup", level: 1, seed: 101 },
    { key: "core", level: 2, seed: 202 },
    { key: "mastery", level: 3, seed: 303 },
  ];
  const samples = {};
  for (const { key, level, seed } of levels) {
    try {
      const batch = generateProblemBatch(nodeId, 2, seed, level);
      samples[key] = batch.map((p) => ({
        patternId: p.patternId ?? null,
        prompt: p.prompt,
        answer: p.answer,
        hint: p.hint,
        steps: p.steps,
        formatConstraint: p.formatConstraint ?? null,
        mistakePatternCount: p.mistakePatterns?.length ?? 0,
      }));
    } catch (err) {
      samples[key] = [{ error: String(err?.message || err) }];
    }
  }
  return samples;
}

async function main() {
  const { KNOWLEDGE_GRAPH, generateProblemBatch } = await loadMalexCurriculum();

  const catalogText = buildCatalogContext(KNOWLEDGE_GRAPH);

  // Shared system prompt (identical prefix across all 63 node jobs to maximize vLLM KV prefix caching!)
  const sharedNodeSystemPrompt = `You are a Principal Mathematics Pedagogy Architect designing a Math Academy-grade adaptive mastery engine ("Malex").
Your writing style is razor-sharp, zero-fluff, deeply intuitive, and strictly accurate. Never write textbook walls of text, never sound condescending, and never invent node IDs that are not in the catalog below.

CRITICAL RULES:
1. Every math expression inside prose MUST use valid inline KaTeX syntax wrapped in single dollar signs ($...$). Never use unbalanced dollar signs, never use \\[...\\] or \\(...\\), and always double-escape backslashes cleanly in JSON strings (e.g. "\\\\frac{1}{2}").
2. Plain answers in "answer" fields should match clean student-typed math (e.g. "700", "3/4", "2x + 5", "x = 7") WITHOUT surrounding $ signs.
3. For "encompassing" (Math Academy FIRe):
   - Only reference valid node IDs from the 63-node catalog below, strictly from LOWER or EQUAL tiers (never self, never cycles).
   - Weight scale:
     * 0.80–1.00: Every single problem directly requires full mastery of this prerequisite.
     * 0.45–0.79: Frequently exercised as a core sub-step.
     * 0.15–0.44: Regularly exercised incidentally (arithmetic, signs, fraction cleanup).
     * 0.08–0.14: Light implicit reinforcement.
   - Include BOTH direct prerequisites AND important transitive/indirect skills (e.g., Chain Rule also encompasses algebraic-expressions and exponent-rules if used).
4. For "knowledgePoints":
   - Produce EXACTLY 3 progressive Knowledge Points matching Malex's mastery ramp:
     * KP 1 ("Warm-up", mastery 0–34%): Single clean core mechanism, gentle numbers.
     * KP 2 ("Core", mastery 35–74%): Full standard form, signs/fractions/multi-step structure.
     * KP 3 ("Mastery", mastery 75–100%): Edge cases, reverse/parameterized reasoning, synthesis, or tricky structure matching the sampled mastery problems.
   - Each workedExample MUST have a "revealPrompt" (1 short active-recall question asking the learner to predict the key step before revealing the answer).
   - Double-check EVERY single arithmetic, algebraic, trig, calculus, and matrix computation step by step before writing the final JSON.
5. Output ONLY a single valid JSON object matching the required schema (after your reasoning).

FULL 63-NODE MALEX CURRICULUM CATALOG (ONLY VALID NODE IDs):
${catalogText}`;

  const jobs = [];

  for (let i = 0; i < KNOWLEDGE_GRAPH.length; i++) {
    const node = KNOWLEDGE_GRAPH[i];
    const samples = sampleProblemsForNode(generateProblemBatch, node.id);

    const userPrompt = `Upgrade and audit Malex curriculum node #${i + 1} of ${KNOWLEDGE_GRAPH.length}:

CURRENT NODE SPECIFICATION:
${JSON.stringify(
  {
    id: node.id,
    title: node.title,
    shortTitle: node.shortTitle,
    tier: node.tier,
    domain: node.domain,
    targetSeconds: node.targetSeconds,
    xpValue: node.xpValue,
    prerequisites: node.prerequisites,
    idea: node.idea,
    formula: node.formula ?? null,
    calculusBridge: node.calculusBridge ?? null,
    existingWorkedExamples: node.workedExamples,
  },
  null,
  2,
)}

REAL SAMPLED PROBLEMS FROM MALEX'S PROCEDURAL GENERATOR:
${JSON.stringify(samples, null, 2)}

TASKS FOR THIS NODE:
1. Compute accurate Math Academy FIRe "encompassing" weights to all direct & indirect prerequisite nodes from the 63-node catalog that solving this node implicitly reinforces.
2. Audit "prerequisites": flag any missing essential prerequisites (addPrerequisites) or redundant/wrong ones (removePrerequisites). Keep only valid catalog IDs and ensure zero cycles.
3. Author 3 progressive Knowledge Points (KP 1 Warm-up, KP 2 Core, KP 3 Mastery) aligned tightly with the sampled generator problems above. Verify every single calculation!
4. Audit the sampled generator problems for weak mastery ramps, degenerate/trivial numbers, unclear wording, or missing misconception patterns.

Return ONLY the JSON object matching the schema.`;

    jobs.push({
      job_id: `node:${node.id}`,
      type: "node-upgrade",
      node_id: node.id,
      tier: node.tier,
      messages: [
        { role: "system", content: sharedNodeSystemPrompt },
        { role: "user", content: userPrompt },
      ],
      json_schema: NODE_UPGRADE_SCHEMA,
    });
  }

  // Job 64: Whole-Graph Global Math Academy DAG Audit
  const globalSystemPrompt = `You are a Principal Curriculum Architect who designed Math Academy's knowledge graph.
Audit the entire 63-node Malex curriculum DAG below for mathematical prerequisite gaps, tier ordering anomalies, highest-leverage FIRe review hubs, and the top 10 highest-ROI new topics for Wave 3 expansion.
Only reference real node IDs from the provided catalog for existing nodes. Output ONLY valid JSON matching the schema.`;

  const globalUserPrompt = `Perform a deep whole-graph audit of Malex's 63-node curriculum DAG:

${catalogText}

Deliver:
1. "missingCrossTierEdges": Every critical/high/medium missing prerequisite edge (e.g., trig -> calculus, chain-rule -> u-sub, exp/log -> lhopital, etc.) where a learner could currently reach an advanced topic without a required foundation.
2. "orderingAnomalies": Any topic sitting in the wrong tier or missing an intermediate bridge.
3. "fireHubNodes": The top 12 highest-leverage FIRe hub nodes (nodes whose single clean review implicitly refreshes the largest number of foundational topics—ideal for 2-Minute Comeback Mode).
4. "topTenWave3Topics": The 10 highest-ROI new curriculum nodes to build in Wave 3 to bring Malex even closer to Math Academy (e.g. Calculus II integration techniques, deeper Linear Algebra, Probability/Combinatorics, or key Algebra/Precalc bridges).
5. "executiveSummary": Concise 1-paragraph strategic assessment.

Return ONLY the JSON object matching the schema.`;

  jobs.push({
    job_id: "global:dag-audit",
    type: "global-dag-audit",
    node_id: null,
    tier: null,
    messages: [
      { role: "system", content: globalSystemPrompt },
      { role: "user", content: globalUserPrompt },
    ],
    json_schema: GLOBAL_DAG_AUDIT_SCHEMA,
  });

  mkdirSync(outDir, { recursive: true });
  const jsonl = jobs.map((j) => JSON.stringify(j)).join("\n") + "\n";
  writeFileSync(outFile, jsonl, "utf8");

  const bytes = Buffer.byteLength(jsonl, "utf8");
  const estInputTokens = Math.round(bytes / 4);
  console.log(`✅ Exported ${jobs.length} Wave 1 jobs to: ${outFile}`);
  console.log(`   - 63 per-node KP + FIRe upgrade jobs (with real sampled warmup/core/mastery problems)`);
  console.log(`   - 1 whole-graph 63-node DAG & FIRe hub audit job`);
  console.log(`   - File size: ${(bytes / 1024).toFixed(1)} KB (~${estInputTokens.toLocaleString()} raw input chars/4 tokens; heavily prefix-cached on A100)`);
}

main().catch((err) => {
  console.error("❌ Export failed:", err);
  process.exit(1);
});
