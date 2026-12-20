#!/usr/bin/env node
/**
 * Compiles verified rows from wave1_results.jsonl (plus any Wave 3 `node-upgrade`
 * fill rows such as `wave3-fill:definite-integrals`) into:
 *   src/features/deltamu/curriculumEnrichment.generated.ts
 *
 * Only writes nodes that pass strict KaTeX + node-ID + schema validation so
 * partial or full runs can be integrated safely with zero risk of broken math.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkKatexString, loadGraph, normalizeNodeResult } from "./verify-wave1-results.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const defaultResultsPath = join(here, "out", "wave1_results.jsonl");
const defaultWave3Path = join(here, "out", "wave3_results.jsonl");
const outTsPath = join(root, "src", "features", "deltamu", "curriculumEnrichment.generated.ts");

function readJsonlRecords(filePath) {
  if (!existsSync(filePath)) return [];
  return readFileSync(filePath, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

async function main() {
  const targetPath = process.argv[2] ? resolve(process.argv[2]) : defaultResultsPath;
  const wave3Path = process.argv[3] ? resolve(process.argv[3]) : defaultWave3Path;
  if (!existsSync(targetPath)) {
    console.error(`❌ Results file not found: ${targetPath}`);
    process.exit(1);
  }

  const graph = await loadGraph();
  const validNodeIds = new Set(graph.map((n) => n.id));
  const nodeById = new Map(graph.map((n) => [n.id, n]));

  const records = new Map();
  for (const rec of readJsonlRecords(targetPath)) {
    if (!records.has(rec.job_id) || rec.ok) records.set(rec.job_id, rec);
  }

  // Merge verified Wave 3 fill rows (`wave3-fill:<nodeId>` / `type === "node-upgrade"`)
  // for any existing node missing from Wave 1.
  let fillMergedCount = 0;
  for (const rec of readJsonlRecords(wave3Path)) {
    if (!rec.ok || !rec.result) continue;
    if (rec.type !== "node-upgrade" && !String(rec.job_id ?? "").startsWith("wave3-fill:")) continue;
    const nodeId = rec.node_id ?? rec.result.nodeId;
    if (!nodeId || !validNodeIds.has(nodeId)) continue;
    const existing = records.get(`node:${nodeId}`);
    if (!existing || !existing.ok || !existing.result) {
      records.set(`node:${nodeId}`, rec);
      fillMergedCount += 1;
    }
  }

  const output = {};
  let integratedCount = 0;
  let skippedCount = 0;

  for (const node of graph) {
    const rec = records.get(`node:${node.id}`);
    if (!rec || !rec.ok || !rec.result) continue;

    const norm = normalizeNodeResult(rec.result, node.id);
    const errs = [];

    // Filter encompassing to valid non-self non-upward weights in [0.08, 1]
    // and deduplicate by keeping the maximum weight per targetNodeId.
    const bestEncompassing = new Map();
    for (const link of norm.encompassing) {
      if (!validNodeIds.has(link.targetNodeId) || link.targetNodeId === node.id) continue;
      const target = nodeById.get(link.targetNodeId);
      if (target && target.tier > node.tier) continue;
      if (link.weight < 0.08 || link.weight > 1.0) continue;
      const roundedWeight = Number(link.weight.toFixed(2));
      const prev = bestEncompassing.get(link.targetNodeId);
      if (prev === undefined || roundedWeight > prev) {
        bestEncompassing.set(link.targetNodeId, roundedWeight);
      }
    }
    const encompassing = Array.from(bestEncompassing.entries()).map(([targetNodeId, weight]) => ({
      targetNodeId,
      weight,
    }));

    if (norm.knowledgePoints.length !== 3) {
      skippedCount += 1;
      continue;
    }

    const kps = norm.knowledgePoints.map((kp, idx) => {
      checkKatexString(kp.intuition, `kp${idx + 1}.intuition`, errs);
      const ex = kp.workedExample;
      if (!ex || !ex.prompt || !ex.answer || ex.steps.length < 2) {
        errs.push(`kp${idx + 1}: incomplete workedExample`);
      } else {
        checkKatexString(ex.title, `kp${idx + 1}.ex.title`, errs);
        checkKatexString(ex.prompt, `kp${idx + 1}.ex.prompt`, errs);
        ex.steps.forEach((s, si) => checkKatexString(s, `kp${idx + 1}.ex.steps[${si}]`, errs));
        if (ex.revealPrompt) checkKatexString(ex.revealPrompt, `kp${idx + 1}.ex.revealPrompt`, errs);
      }
      if (kp.commonTrap) {
        checkKatexString(kp.commonTrap.wrongMove, `kp${idx + 1}.trap.wrongMove`, errs);
        checkKatexString(kp.commonTrap.whyItFails, `kp${idx + 1}.trap.whyItFails`, errs);
        checkKatexString(kp.commonTrap.fix, `kp${idx + 1}.trap.fix`, errs);
      }
      if (kp.quickCheck) {
        checkKatexString(kp.quickCheck.prompt, `kp${idx + 1}.quickCheck.prompt`, errs);
        if (kp.quickCheck.hint) {
          checkKatexString(kp.quickCheck.hint, `kp${idx + 1}.quickCheck.hint`, errs);
        }
      }
      return {
        kp: idx + 1,
        label: idx === 0 ? "Warm-up" : idx === 1 ? "Core" : "Mastery",
        title: kp.title,
        intuition: kp.intuition,
        workedExample: ex,
        ...(kp.commonTrap ? { commonTrap: kp.commonTrap } : {}),
        ...(kp.quickCheck ? { quickCheck: kp.quickCheck } : {}),
      };
    });

    if (errs.length > 0) {
      console.warn(`⚠️ Skipped ${node.id} (${errs.length} KaTeX/schema issues): ${errs[0]}`);
      skippedCount += 1;
      continue;
    }

    output[node.id] = {
      ...(encompassing.length > 0 ? { encompassing } : {}),
      knowledgePoints: kps,
    };
    integratedCount += 1;
  }

  const ts = `import type { EncompassingLink, KnowledgePointSpec } from "./types";

export interface NodeCurriculumEnrichment {
  encompassing?: EncompassingLink[];
  knowledgePoints?: [KnowledgePointSpec, KnowledgePointSpec, KnowledgePointSpec];
}

/**
 * Generated by \`node scripts/colab-factory/integrate-wave1.mjs\` from verified
 * Colab Wave 1 + Wave 3 fill outputs (${integratedCount}/${graph.length} nodes integrated).
 */
export const CURRICULUM_ENRICHMENT: Readonly<Record<string, NodeCurriculumEnrichment>> = ${JSON.stringify(output, null, 2)};
`;

  writeFileSync(outTsPath, ts, "utf8");
  console.log(
    `✅ Integrated ${integratedCount}/${graph.length} verified nodes into ${outTsPath} (wave3 fills merged: ${fillMergedCount}, skipped: ${skippedCount})`,
  );
}

main().catch((err) => {
  console.error("❌ Integration failed:", err);
  process.exit(1);
});
