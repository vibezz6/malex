#!/usr/bin/env node
/**
 * Wave 6 Local Results Verifier & Extractor
 *
 * Reads scripts/colab-factory/out/wave6_results.jsonl, summarizes Track 6A
 * (27 Wave 4 Forensic Generator Audits) and Track 6B (8 pure *LabMath.ts engines),
 * writes scripts/colab-factory/out/wave6_verification_report.md, and when
 * passed `--extract` writes Track 6B `.ts` modules into
 * `src/features/deltamu/wave6Labs/`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const outDir = join(here, "out");
const resultsPath = join(outDir, "wave6_results.jsonl");
const reportPath = join(outDir, "wave6_verification_report.md");
const extractDir = join(root, "src/features/deltamu/wave6Labs");

const shouldExtract = process.argv.includes("--extract");

function main() {
  if (!existsSync(resultsPath)) {
    console.error(`Missing ${resultsPath}. Download wave6_results.jsonl from Drive first.`);
    process.exit(1);
  }

  const lines = readFileSync(resultsPath, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const byJob = new Map();
  for (const line of lines) {
    const rec = JSON.parse(line);
    if (rec?.job_id) byJob.set(rec.job_id, rec);
  }

  const records = [...byJob.values()];
  const audits = records.filter((r) => r.type === "wave6-forensic-audit");
  const engines = records.filter((r) => r.type === "wave6-lab-engine");
  const verifiedEngines = engines.filter((r) => r.ok && r.ts_verified);
  const p0Bugs = [];
  const p1Bugs = [];
  for (const a of audits) {
    for (const bug of a.result?.mathBugs ?? []) {
      if (bug.severity === "P0-wrong-math") p0Bugs.push({ node: a.node_id, ...bug });
      else if (bug.severity === "P1-edge-case") p1Bugs.push({ node: a.node_id, ...bug });
    }
  }

  const report = [
    "# Wave 6 Colab Subagent Verification Report (Wave 4 Audits + 8 Next-Tier Lab Engines)",
    "",
    `- **Source:** \`${resultsPath}\``,
    `- **Total Jobs Recorded:** ${records.length} / 35 (6A Audits: ${audits.length}/27 | 6B Engines: ${engines.length}/8)`,
    `- **Track 6A Forensic Findings:** ${p0Bugs.length} P0-wrong-math | ${p1Bugs.length} P1-edge-case`,
    `- **Track 6B Live Verified (\`tsc + eslint + vitest + katex\`):** ${verifiedEngines.length} / ${engines.length}`,
    "",
    "## Track 6B Engines",
    "",
    "| Job ID | File | Status | TSC | ESLint | Vitest | Attempts | Seconds |",
    "|---|---|---|---:|---:|---:|---:|---:|",
  ];

  for (const r of engines) {
    const file = r.result?.fileName ?? "-";
    const st = r.ok && r.ts_verified ? "VERIFIED" : r.ok ? "POLISH" : "FAIL";
    report.push(
      `| \`${r.job_id}\` | \`${file}\` | ${st} | ${r.tsc_ok ? "OK" : "NO"} | ${r.eslint_ok ? "OK" : "NO"} | ${r.vitest_ok ? "OK" : "NO"} | ${r.attempts ?? "-"} | ${r.seconds ?? 0}s |`,
    );
  }

  if (p0Bugs.length > 0 || p1Bugs.length > 0) {
    report.push("", "## Track 6A Priority Forensic Findings (P0 & P1)");
    for (const b of [...p0Bugs, ...p1Bugs]) {
      report.push(`- **[${b.severity}] \`${b.node}\` L${b.lineHint}** (${b.nodeOrFunction}): ${b.issue} — *Counterexample:* ${b.concreteCounterexample}`);
    }
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(reportPath, report.join("\n") + "\n", "utf8");
  console.log(`Wave 6 Summary: ${audits.length}/27 audits (${p0Bugs.length} P0, ${p1Bugs.length} P1) | ${verifiedEngines.length}/${engines.length} engines verified.`);
  console.log(`Report saved to ${reportPath}`);

  if (shouldExtract) {
    mkdirSync(extractDir, { recursive: true });
    let extracted = 0;
    for (const r of engines) {
      const code = r.result?.moduleTs ?? r.result?.generatorTs;
      const fileName = r.result?.fileName;
      if (!code || !fileName) continue;
      writeFileSync(join(extractDir, fileName), code.trim() + "\n", "utf8");
      extracted += 1;
    }
    console.log(`Extracted ${extracted} Wave 6B engine modules into ${extractDir}`);
  }
}

main();
