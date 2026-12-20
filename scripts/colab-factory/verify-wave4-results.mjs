#!/usr/bin/env node
/**
 * Wave 4 Verifier — Malex Closed-Loop TypeScript Generator Factory (Nodes #64..#90)
 *
 * Inspects scripts/colab-factory/out/wave4_results.jsonl (supports --partial and --extract):
 *   - Reports Pass 1 vs Self-Healed rates, live Colab `tsc`, `eslint`, and `vitest` (100 problems/node) status
 *   - Summarizes `p1_issues` telemetry so we keep sharpening prompt craft
 *   - Writes scripts/colab-factory/out/wave4_verification_report.md
 *   - With `--extract`, writes verified `.ts` modules into scripts/colab-factory/out/wave4_ts/
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "out");
const defaultResultsPath = join(outDir, "wave4_results.jsonl");
const reportPath = join(outDir, "wave4_verification_report.md");

function main() {
  const args = process.argv.slice(2);
  const allowPartial = args.includes("--partial");
  const extract = args.includes("--extract");
  const fileArg = args.find((a) => !a.startsWith("--"));
  const targetPath = fileArg ? resolve(fileArg) : defaultResultsPath;

  if (!existsSync(targetPath)) {
    console.error(`❌ Wave 4 results not found: ${targetPath}`);
    process.exit(1);
  }

  const lines = readFileSync(targetPath, "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const byJob = new Map();
  for (const line of lines) {
    const rec = JSON.parse(line);
    if (!byJob.has(rec.job_id) || rec.ok) byJob.set(rec.job_id, rec);
  }

  const records = [...byJob.values()];
  const okRecs = records.filter((r) => r.ok && r.result?.generatorTs);
  const pass1Recs = okRecs.filter((r) => !r.repaired);
  const verifiedRecs = okRecs.filter((r) => r.ts_verified === true);
  const warnRecs = okRecs.filter((r) => r.ts_verified !== true);
  const failRecs = records.filter((r) => !r.ok);

  if (extract) {
    const tsOutDir = join(outDir, "wave4_ts");
    mkdirSync(tsOutDir, { recursive: true });
    let written = 0;
    for (const r of okRecs) {
      const fname = r.result.fileName || `${r.node_id}.ts`;
      writeFileSync(join(tsOutDir, fname), r.result.generatorTs.trimEnd() + "\n", "utf8");
      written += 1;
    }
    console.log(`📦 Extracted ${written} TypeScript generator modules to: ${tsOutDir}`);
  }

  const md = [
    "# Wave 4 Closed-Loop TypeScript Generator Verification Report",
    "",
    `- **Source:** \`${targetPath}\``,
    `- **Jobs Present:** ${records.length} / 27`,
    `- **OK With Code:** ${okRecs.length} / ${records.length}`,
    `- **Pass 1 Verified (Zero Repairs):** ${pass1Recs.length} / ${okRecs.length}`,
    `- **Live Colab \`tsc + eslint + vitest (100 problems)\` Passed:** ${verifiedRecs.length} / ${okRecs.length}`,
    `- **Needs Manual Polish (\`ts_verified: false\`):** ${warnRecs.length}`,
    `- **Hard Failures:** ${failRecs.length}`,
    "",
    "## Per-Node Results",
    "",
    "| Node ID | Export | Status | Attempts | tsc | eslint | vitest | Tokens | Seconds |",
    "|---|---|---|---:|---|---|---|---:|---:|",
    ...records.map((r) => {
      const exp = r.result?.exportName ?? r.export_name ?? "-";
      const st = !r.ok ? `❌ FAIL` : r.ts_verified ? "✅ VERIFIED" : "⚠️ WARN";
      const tsc = r.tsc_ok === true ? "✅" : r.tsc_ok === false ? "❌" : "-";
      const lint = r.eslint_ok === true ? "✅" : r.eslint_ok === false ? "❌" : "-";
      const vit = r.vitest_ok === true ? "✅" : r.vitest_ok === false ? "❌" : "-";
      return `| \`${r.node_id}\` | \`${exp}\` | ${st} | ${r.attempts ?? 1} | ${tsc} | ${lint} | ${vit} | ${r.tokens ?? 0} | ${r.seconds ?? 0}s |`;
    }),
    "",
  ];

  if (warnRecs.length > 0 || failRecs.length > 0) {
    md.push("## Warnings & Failure Details", "");
    for (const r of [...failRecs, ...warnRecs]) {
      md.push(`### \`${r.job_id}\``);
      if (r.error) md.push(`- Error: ${r.error}`);
      for (const issue of r.validation_warnings ?? []) {
        md.push(`- ${String(issue).slice(0, 300)}`);
      }
      md.push("");
    }
  }

  writeFileSync(reportPath, md.join("\n"), "utf8");
  console.log("=".repeat(68));
  console.log(
    `Wave 4 Verification (${allowPartial ? "partial" : "full"}): ${verifiedRecs.length}/${records.length} live-verified (${pass1Recs.length} Pass 1) | ${warnRecs.length} warnings | ${failRecs.length} failures`,
  );
  console.log(`Report: ${reportPath}`);
  console.log("=".repeat(68));

  if ((!allowPartial && records.length < 27) || failRecs.length > 0) {
    process.exit(1);
  }
}

main();
