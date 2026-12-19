#!/usr/bin/env node
/**
 * Wave 1 Verifier — Malex Colab GPU Subagent Factory
 *
 * Normalizes and validates wave1_results.jsonl (handling both strict schema and
 * Muse Glimmer 1.5's richer natural JSON keys):
 *   1. Coverage: counts valid nodes out of 63 + global DAG audit
 *   2. Knowledge Points: 3 progressive KPs (Warm-up / Core / Mastery), steps, answers, revealPrompts
 *   3. KaTeX math hygiene: every $...$ / $$...$$ expression parses cleanly with katex
 *   4. FIRe encompassing weights: valid targetNodeId in KNOWLEDGE_GRAPH, no self-links,
 *      weights in [0.08, 1.0], warns on upward-tier leaks
 *   5. Prerequisite audit cycle check: Kahn's topological sort confirms zero cycles
 */

import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const esbuild = require("esbuild");
const katex = require("katex");

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const defaultResultsPath = join(here, "out", "wave1_results.jsonl");
const reportPath = join(here, "out", "wave1_verification_report.md");

export async function loadGraph() {
  const dir = mkdtempSync(join(tmpdir(), "malex-verify-"));
  const outBundle = join(dir, "graph.mjs");
  try {
    await esbuild.build({
      absWorkingDir: root,
      entryPoints: ["src/features/deltamu/graph.ts"],
      bundle: true,
      format: "esm",
      platform: "node",
      outfile: outBundle,
      logLevel: "silent",
      alias: { "@": join(root, "src") },
    });
    const mod = await import(pathToFileURL(outBundle).href);
    return mod.KNOWLEDGE_GRAPH;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function normalizeNodeResult(raw, fallbackNodeId) {
  if (!raw || typeof raw !== "object") return null;
  const nodeId = raw.nodeId ?? raw.id ?? fallbackNodeId;

  // Normalize encompassing links (accepts array of objects or map)
  const encompassing = [];
  if (Array.isArray(raw.encompassing)) {
    for (const item of raw.encompassing) {
      if (!item || typeof item !== "object") continue;
      const targetNodeId = item.targetNodeId ?? item.nodeId ?? item.id ?? item.target;
      const weight = Number(item.weight);
      if (typeof targetNodeId === "string" && Number.isFinite(weight)) {
        encompassing.push({
          targetNodeId,
          weight,
          reason: item.reason ?? item.rationale ?? "",
        });
      }
    }
  } else if (raw.encompassing && typeof raw.encompassing === "object") {
    for (const [targetNodeId, weightVal] of Object.entries(raw.encompassing)) {
      const weight = Number(weightVal);
      if (Number.isFinite(weight)) {
        encompassing.push({ targetNodeId, weight, reason: "" });
      }
    }
  }

  // Normalize proposed prerequisite additions
  const addPrerequisites = [];
  const rawAdds = [
    ...(Array.isArray(raw.addPrerequisites) ? raw.addPrerequisites : []),
    ...(Array.isArray(raw.prerequisiteAudit?.addPrerequisites) ? raw.prerequisiteAudit.addPrerequisites : []),
    ...(Array.isArray(raw.prerequisiteAudit?.missing) ? raw.prerequisiteAudit.missing : []),
  ];
  for (const item of rawAdds) {
    if (typeof item === "string") addPrerequisites.push({ nodeId: item, reason: "" });
    else if (item && typeof item === "object") {
      const id = item.nodeId ?? item.id;
      if (typeof id === "string") addPrerequisites.push({ nodeId: id, reason: item.reason ?? "" });
    }
  }

  // Normalize 3 Knowledge Points (handles both kp/label/intuition and order/stage/idea/focus)
  const rawKps = Array.isArray(raw.knowledgePoints) ? raw.knowledgePoints : [];
  const LABELS = ["Warm-up", "Core", "Mastery"];
  const knowledgePoints = rawKps.map((k, idx) => {
    const kpNum = Number(k.kp ?? k.kpNumber ?? k.order ?? k.level ?? idx + 1);
    const rawStage = String(k.label ?? k.stage ?? k.name ?? LABELS[idx] ?? "Core");
    const label = /warm/i.test(rawStage)
      ? "Warm-up"
      : /master/i.test(rawStage)
        ? "Mastery"
        : "Core";
    const intuition = String(
      k.intuition ?? k.keyIdea ?? k.concept ?? k.coreIdea ?? k.idea ?? k.objective ?? k.focus ?? k.summary ?? k.description ?? "",
    ).trim();
    const ex =
      k.workedExample ??
      k.example ??
      (Array.isArray(k.workedExamples) ? k.workedExamples[0] : null) ??
      null;
    const trap = k.commonTrap ?? null;
    const qc = k.quickCheck ?? null;

    return {
      kp: kpNum >= 1 && kpNum <= 3 ? kpNum : idx + 1,
      label,
      title: String(k.title ?? `${label} Point ${idx + 1}`).trim(),
      intuition,
      workedExample: ex
        ? {
            title: String(ex.title ?? k.title ?? `Example ${idx + 1}`).trim(),
            prompt: String(ex.prompt ?? "").trim(),
            steps: Array.isArray(ex.steps) ? ex.steps.map((s) => String(s).trim()).filter(Boolean) : [],
            answer: String(ex.answer ?? "").trim(),
            ...(ex.revealPrompt ? { revealPrompt: String(ex.revealPrompt).trim() } : {}),
          }
        : null,
      ...(trap && trap.wrongMove && trap.whyItFails && trap.fix
        ? {
            commonTrap: {
              title: String(trap.title ?? "Common Trap").trim(),
              wrongMove: String(trap.wrongMove).trim(),
              whyItFails: String(trap.whyItFails).trim(),
              fix: String(trap.fix).trim(),
            },
          }
        : {}),
      ...(qc && qc.prompt && qc.answer
        ? {
            quickCheck: {
              prompt: String(qc.prompt).trim(),
              answer: String(qc.answer).trim(),
              ...(qc.hint ? { hint: String(qc.hint).trim() } : {}),
            },
          }
        : {}),
    };
  });

  // Normalize generator audit findings
  const generatorFindings = [];
  if (Array.isArray(raw.generatorAlignmentAudit)) {
    generatorFindings.push(...raw.generatorAlignmentAudit);
  } else if (Array.isArray(raw.generatorAudit?.weaknesses)) {
    generatorFindings.push(...raw.generatorAudit.weaknesses);
  }

  return {
    nodeId,
    encompassing,
    addPrerequisites,
    knowledgePoints,
    generatorFindings,
  };
}

export function checkKatexString(text, fieldPath, errors) {
  if (typeof text !== "string" || !text.includes("$")) return;
  const cleaned = text.replace(/\\\$/g, "");
  let i = 0;
  while (i < cleaned.length) {
    if (cleaned[i] === "$") {
      const isDisplay = cleaned[i + 1] === "$";
      const delim = isDisplay ? "$$" : "$";
      const start = i + delim.length;
      const end = cleaned.indexOf(delim, start);
      if (end === -1) {
        errors.push(`${fieldPath}: unbalanced ${delim} delimiter in "${text.slice(0, 80)}"`);
        return;
      }
      const expr = cleaned.slice(start, end).trim();
      if (!expr) {
        errors.push(`${fieldPath}: empty math span in "${text.slice(0, 80)}"`);
      } else {
        try {
          katex.renderToString(expr, {
            displayMode: isDisplay,
            throwOnError: true,
            strict: "ignore",
          });
        } catch (err) {
          errors.push(`${fieldPath}: KaTeX error on "${expr}" -> ${err.message}`);
        }
      }
      i = end + delim.length;
    } else {
      i += 1;
    }
  }
}

function checkCycles(nodes, addedEdgesByNode) {
  const inDegree = new Map();
  const adj = new Map();
  for (const n of nodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }
  for (const n of nodes) {
    const prereqs = new Set(n.prerequisites);
    for (const extra of addedEdgesByNode.get(n.id) ?? []) prereqs.add(extra);
    for (const p of prereqs) {
      if (!adj.has(p)) continue;
      adj.get(p).push(n.id);
      inDegree.set(n.id, (inDegree.get(n.id) ?? 0) + 1);
    }
  }
  const queue = [];
  for (const [id, deg] of inDegree) if (deg === 0) queue.push(id);
  let visited = 0;
  while (queue.length > 0) {
    const curr = queue.shift();
    visited += 1;
    for (const next of adj.get(curr) ?? []) {
      const nextDeg = inDegree.get(next) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }
  if (visited === nodes.length) return [];
  return [...inDegree.entries()].filter(([, deg]) => deg > 0).map(([id]) => id);
}

async function main() {
  const args = process.argv.slice(2);
  const allowPartial = args.includes("--partial");
  const fileArg = args.find((a) => !a.startsWith("--"));
  const targetPath = fileArg ? resolve(fileArg) : defaultResultsPath;

  if (!existsSync(targetPath)) {
    console.error(`❌ Results file not found: ${targetPath}`);
    process.exit(1);
  }

  const graph = await loadGraph();
  const nodeById = new Map(graph.map((n) => [n.id, n]));
  const lines = readFileSync(targetPath, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const records = new Map();
  for (const line of lines) {
    const rec = JSON.parse(line);
    if (!records.has(rec.job_id) || rec.ok) records.set(rec.job_id, rec);
  }

  const errors = [];
  const warnings = [];
  const addedEdgesByNode = new Map();
  let presentNodes = 0;
  let validNodeCount = 0;
  let totalEncompassing = 0;
  let totalKps = 0;
  let totalGeneratorFindings = 0;

  for (const node of graph) {
    const jobId = `node:${node.id}`;
    const rec = records.get(jobId);
    if (!rec) {
      if (!allowPartial) errors.push(`${jobId}: MISSING from results`);
      continue;
    }
    presentNodes += 1;
    if (!rec.ok || !rec.result) {
      errors.push(`${jobId}: failed in Colab (${rec.error ?? "unknown error"})`);
      continue;
    }

    const norm = normalizeNodeResult(rec.result, node.id);
    const errBefore = errors.length;

    const seenTargets = new Set();
    for (const link of norm.encompassing) {
      totalEncompassing += 1;
      if (!nodeById.has(link.targetNodeId)) {
        errors.push(`${jobId}: invalid encompassing targetNodeId "${link.targetNodeId}"`);
        continue;
      }
      if (link.targetNodeId === node.id) {
        errors.push(`${jobId}: self-encompassing link not allowed`);
      }
      if (seenTargets.has(link.targetNodeId)) {
        warnings.push(`${jobId}: duplicate encompassing target "${link.targetNodeId}"`);
      }
      seenTargets.add(link.targetNodeId);
      if (link.weight < 0.08 || link.weight > 1.0) {
        errors.push(`${jobId}: encompassing weight out of range [0.08, 1.0] for "${link.targetNodeId}": ${link.weight}`);
      }
      const targetNode = nodeById.get(link.targetNodeId);
      if (targetNode.tier > node.tier) {
        warnings.push(`${jobId}: encompassing points UPWARD (${node.id} T${node.tier} -> ${targetNode.id} T${targetNode.tier})`);
      }
    }

    const adds = [];
    for (const add of norm.addPrerequisites) {
      if (!nodeById.has(add.nodeId)) {
        warnings.push(`${jobId}: addPrerequisites mentions unknown nodeId "${add.nodeId}"`);
      } else if (add.nodeId !== node.id) {
        adds.push(add.nodeId);
      }
    }
    if (adds.length > 0) addedEdgesByNode.set(node.id, adds);

    if (norm.knowledgePoints.length !== 3) {
      errors.push(`${jobId}: expected 3 knowledgePoints, got ${norm.knowledgePoints.length}`);
    } else {
      norm.knowledgePoints.forEach((kp, idx) => {
        totalKps += 1;
        const prefix = `${jobId}.kp[${idx + 1}]`;
        if (!kp.intuition) errors.push(`${prefix}: missing intuition`);
        else checkKatexString(kp.intuition, `${prefix}.intuition`, errors);

        const ex = kp.workedExample;
        if (!ex || !ex.prompt || !ex.answer || ex.steps.length < 2) {
          errors.push(`${prefix}: incomplete workedExample`);
        } else {
          checkKatexString(ex.title, `${prefix}.workedExample.title`, errors);
          checkKatexString(ex.prompt, `${prefix}.workedExample.prompt`, errors);
          ex.steps.forEach((s, si) => checkKatexString(s, `${prefix}.workedExample.steps[${si}]`, errors));
          if (ex.revealPrompt) checkKatexString(ex.revealPrompt, `${prefix}.workedExample.revealPrompt`, errors);
        }

        if (kp.commonTrap) {
          checkKatexString(kp.commonTrap.wrongMove, `${prefix}.commonTrap.wrongMove`, errors);
          checkKatexString(kp.commonTrap.whyItFails, `${prefix}.commonTrap.whyItFails`, errors);
          checkKatexString(kp.commonTrap.fix, `${prefix}.commonTrap.fix`, errors);
        }
        if (kp.quickCheck) {
          checkKatexString(kp.quickCheck.prompt, `${prefix}.quickCheck.prompt`, errors);
          if (kp.quickCheck.hint) checkKatexString(kp.quickCheck.hint, `${prefix}.quickCheck.hint`, errors);
        }
      });
    }

    totalGeneratorFindings += norm.generatorFindings.length;
    if (errors.length === errBefore) validNodeCount += 1;
  }

  const cycleNodes = checkCycles(graph, addedEdgesByNode);
  if (cycleNodes.length > 0) {
    errors.push(`DAG CYCLE detected across addPrerequisites: ${cycleNodes.join(", ")}`);
  }

  const md = [
    "# Wave 1 Colab Subagent Verification Report",
    "",
    `- **Source:** \`${targetPath}\``,
    `- **Present Nodes:** ${presentNodes} / ${graph.length}`,
    `- **Valid Nodes:** ${validNodeCount} / ${presentNodes}`,
    `- **Total Knowledge Points:** ${totalKps}`,
    `- **Total FIRe Encompassing Links:** ${totalEncompassing}`,
    `- **Generator Audit Findings:** ${totalGeneratorFindings}`,
    `- **Hard Errors:** ${errors.length}`,
    `- **Warnings:** ${warnings.length}`,
    "",
    errors.length > 0
      ? ["## Hard Errors", ...errors.map((e) => `- ❌ ${e}`), ""].join("\n")
      : "## Hard Errors\n- ✅ Zero hard errors!\n",
    warnings.length > 0
      ? ["## Warnings", ...warnings.map((w) => `- ⚠️ ${w}`), ""].join("\n")
      : "## Warnings\n- ✅ Zero warnings!\n",
  ];

  writeFileSync(reportPath, md.join("\n"), "utf8");
  console.log("=".repeat(64));
  console.log(
    `Wave 1 Verification (${allowPartial ? "partial" : "full"}): ${validNodeCount}/${presentNodes} present valid (total ${graph.length}) | ${errors.length} errors | ${warnings.length} warnings`,
  );
  console.log(`Report: ${reportPath}`);
  console.log("=".repeat(64));
  if (errors.length > 0) {
    for (const e of errors.slice(0, 15)) console.error("  -", e);
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("❌ Verifier crashed:", err);
    process.exit(1);
  });
}
