#!/usr/bin/env node
/**
 * Wave 2 Verifier & Report Compiler — Malex Colab Forensic Code Audit
 *
 * Reads wave2_results.jsonl (35 chunks across all 9 math-engine & generator files),
 * validates KaTeX in proposed mistake diagnoses, and writes a prioritized
 * P0 -> P1 -> P2 forensic report at:
 *   scripts/colab-factory/out/wave2_forensic_report.md
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { checkKatexString } from "./verify-wave1-results.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const defaultResultsPath = join(here, "out", "wave2_results.jsonl");
const reportPath = join(here, "out", "wave2_forensic_report.md");

const BUG_RANK = { "P0-wrong-math": 0, "P1-edge-case": 1, "P2-ambiguity": 2 };
const PED_RANK = { high: 0, medium: 1, low: 2 };

function main() {
  const targetPath = process.argv[2] ? resolve(process.argv[2]) : defaultResultsPath;
  if (!existsSync(targetPath)) {
    console.error(`❌ Wave 2 results file not found: ${targetPath}`);
    process.exit(1);
  }

  const lines = readFileSync(targetPath, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const records = new Map();
  for (const line of lines) {
    const rec = JSON.parse(line);
    if (!records.has(rec.job_id) || rec.ok) records.set(rec.job_id, rec);
  }

  const bugs = [];
  const pedIssues = [];
  const mistakePatterns = [];
  const katexErrors = [];
  let okCount = 0;

  for (const rec of records.values()) {
    if (!rec.ok || !rec.result) continue;
    okCount += 1;
    const r = rec.result;
    const file = r.file ?? rec.job_id;

    for (const b of r.mathBugs ?? []) {
      bugs.push({ file, chunkRange: r.chunkRange ?? "", ...b });
    }
    for (const p of r.pedagogyAndRampIssues ?? []) {
      pedIssues.push({ file, chunkRange: r.chunkRange ?? "", ...p });
    }
    for (const m of r.missingMistakePatterns ?? []) {
      if (m.diagnosis) checkKatexString(m.diagnosis, `${file}:${m.mistakeId}`, katexErrors);
      mistakePatterns.push({ file, ...m });
    }
  }

  bugs.sort((a, b) => (BUG_RANK[a.severity] ?? 9) - (BUG_RANK[b.severity] ?? 9));
  pedIssues.sort((a, b) => (PED_RANK[a.severity] ?? 9) - (PED_RANK[b.severity] ?? 9));

  const md = [
    "# Wave 2 Whole-App Forensic Math & Generator Audit",
    "",
    `- **Chunks Audited:** ${okCount} / ${records.size}`,
    `- **Math / Engine Bugs Flagged:** ${bugs.length} (P0: ${bugs.filter((b) => b.severity === "P0-wrong-math").length}, P1: ${bugs.filter((b) => b.severity === "P1-edge-case").length}, P2: ${bugs.filter((b) => b.severity === "P2-ambiguity").length})`,
    `- **Pedagogy & Ramp Findings:** ${pedIssues.length} (high: ${pedIssues.filter((p) => p.severity === "high").length})`,
    `- **New Mistake Patterns Proposed:** ${mistakePatterns.length}`,
    `- **KaTeX Errors in Proposed Diagnoses:** ${katexErrors.length}`,
    "",
    "## 1. Prioritized Math & Engine Bugs",
    ...bugs.map(
      (b) =>
        `- **[${b.severity}]** \`${b.file}:${b.lineHint}\` (${b.nodeOrFunction}): ${b.issue}\n  - *Counterexample:* ${b.concreteCounterexample}\n  - *Fix:* ${b.fix}`,
    ),
    "",
    "## 2. High-Severity Pedagogy & Ramp Issues",
    ...pedIssues
      .filter((p) => p.severity === "high")
      .map(
        (p) =>
          `- **[high]** \`${p.file}:${p.lineHint}\` (${p.nodeOrFunction}): ${p.issue}\n  - *Recommendation:* ${p.recommendation}`,
      ),
    "",
    `## 3. Proposed Mistake Patterns (Showing first 40 of ${mistakePatterns.length})`,
    ...mistakePatterns
      .slice(0, 40)
      .map(
        (m) =>
          `- \`${m.nodeOrPattern}\` / \`${m.mistakeId}\` (\`${m.wrongAnswerFormula}\`): ${m.diagnosis}`,
      ),
    "",
  ];

  writeFileSync(reportPath, md.join("\n"), "utf8");
  console.log(`✅ Compiled Wave 2 forensic report: ${reportPath}`);
  console.log(`   - ${bugs.length} math bugs | ${pedIssues.length} ramp issues | ${mistakePatterns.length} new mistake patterns`);
}

main();
