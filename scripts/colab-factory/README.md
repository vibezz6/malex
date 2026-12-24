# Malex Colab GPU Subagent Factory V4 (Meta Muse Glimmer 1.5 30B)

Runs **Meta's `Muse-Glimmer-1.5-30B`** (QAD INT4 + **DFlash-2** speculative drafter) locally inside Google Colab via `llama.cpp`—100% ToS-safe (no external tunnels), crash-resumable, tiered-reasoning (`high` Pass 1 → `medium` quick fix → `xhigh` deep recovery), and auto-disconnects when finished so zero compute units are wasted.

## Waves

- **Wave 1 (`export-wave1-jobs.mjs` / `verify-wave1-results.mjs` / `integrate-wave1.mjs`):**
  Upgraded Malex's 63 existing nodes with Math Academy weighted FIRe encompassing links + 3-KP micro-lessons (`curriculumEnrichment.generated.ts`).
- **Wave 2 (`export-wave2-jobs.mjs` / `verify-wave2-results.mjs`):**
  Line-by-line forensic math & generator audit across all 9 core engine files (`13,309` LOC, 35 chunks — fixed & merged in PR #261).
- **Wave 3 (`export-wave3-jobs.mjs` / `verify-wave3-results.mjs`):**
  Expanded Malex's curriculum blueprint from **63 → 90 Math Academy nodes** (27 new nodes + `definite-integrals` completion fill + 90-node Global DAG & Tier Sentinel Boss Clusters) using acyclic enum schemas and live Python **SymPy** verification.
- **Wave 4 (`export-wave4-jobs.mjs` / `verify-wave4-results.mjs`):**
  **Closed-Loop Live TypeScript Generator Factory** for all 27 new nodes (`64..90`). Boots Node 22 + clones `vibezz6/malex` inside Colab and stress-tests every module live with `npx tsc --noEmit` + `npx eslint --max-warnings 0` + `npx vitest run`.
- **Wave 5 (`export-wave5-jobs.mjs` / `verify-wave5-results.mjs`):**
  **P2.3 Concept Lab 30s Playable Mission Packs (16 existing labs) + 7 New Pure Deterministic `*LabMath.ts` Engines** (Tier 4 Exponents, Area-Tile Quadratics, Probability/Bayes Tree, Conics, Taylor/Maclaurin Series, 2×2 Matrix/Eigen Warper, Multivariable Gradient Field). Every job embeds its own bespoke Vitest + KaTeX + mathematical-invariant harness verified live inside Colab V4.
- **Wave 6 (`export-wave6-jobs.mjs` / `verify-wave6-results.mjs`):**
  **Track 6A — Wave 4 Forensic Generator Audit** across all 27 new generator files (`wave4Generators/*.ts`) + **Track 6B — 8 Next-Tier Pure Deterministic `*LabMath.ts` Engines** (Complex Plane, Parametric/Polar Curves, Law of Sines & Cosines, Binomial Distribution, Area/Volume Integrals, Separable ODE Slope Fields, Infinite Series Partial Sums, Orthogonality & Projections). Paired with Notebook V4.1 balanced-span inline KaTeX static precheck (zero closing-`$` false positives).

- **Wave 13 (`export-wave13-jobs.mjs` / `verify-wave13-results.mjs`):**
  **28 Sequential Multistep (Part a → b → c) Synthesis Tasks across Tiers IV–IX** (4 Tier IV, 5 Tier V, 5 Tier VI, 5 Tier VII, 4 Tier VIII, 5 Tier IX) using the Wave 12 `"..." + tex("...") + "..."` string-concatenation prompt pattern. Auto-extracts verified modules plus pure metadata `wave13Multistep/catalog.ts` and isolated registration `wave13Multistep/index.ts`.

- **Wave 14 (`export-wave14-jobs.mjs` / `verify-wave14-results.mjs`):**
  **15 Sequential Multistep (Part a → b → c) Synthesis Tasks across Units I–III** (5 Unit I, 5 Unit II, 5 Unit III) completing 100% Units I–IX Multistep coverage (49 total tasks). Uses the hardened Wave 14 string-concatenation `tex(...)` prompt + strict excess-property & part-title guards. Auto-extracts verified modules plus pure metadata `wave14Multistep/catalog.ts` and isolated registration `wave14Multistep/index.ts`.

## Quick Run Guide (AUTO Wave Detection)

1. Export the desired wave locally (e.g. `node scripts/colab-factory/export-wave5-jobs.mjs`) and upload `scripts/colab-factory/out/wave5_jobs.jsonl` into **`My Drive/malex-colab/`**.
2. Open **`malex_colab_subagent.ipynb`** in Google Colab.
3. Select **Runtime → Change runtime type → H100 / A100 GPU (or L4 GPU) → Save**, then click **Runtime → Run all**.
   - `JOBS_FILENAME = "AUTO"` automatically picks the newest `wave*_jobs.jsonl` in Drive with pending jobs (`wave5_jobs.jsonl` → `wave5_results.jsonl`).
   - Runs 5ms pre-`tsc` contract guard + live `tsc` + `eslint --max-warnings 0` + bespoke Vitest/KaTeX/math-invariant verification with tiered self-healing repair (`high` → `medium` → `xhigh`).
   - Auto-disconnects the Colab runtime 15 seconds after finishing.
4. Download `My Drive/malex-colab/wave5_results.jsonl` to `scripts/colab-factory/out/wave5_results.jsonl` and run:
   ```bash
   node scripts/colab-factory/verify-wave5-results.mjs --extract
   ```
