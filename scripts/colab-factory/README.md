# Malex Colab GPU Subagent Factory (Meta Muse Glimmer 1.5 30B)

Runs **Meta's `Muse-Glimmer-1.5-30B`** (QAD INT4 + **DFlash-2** speculative drafter) locally inside Google Colab via `llama.cpp`—100% ToS-safe (no external tunnels), crash-resumable, and auto-disconnects when finished so zero compute units are wasted.

## Waves

- **Wave 1 (`export-wave1-jobs.mjs` / `verify-wave1-results.mjs` / `integrate-wave1.mjs`):**
  Upgraded Malex's 63 existing nodes with Math Academy weighted FIRe encompassing links + 3-KP micro-lessons (`curriculumEnrichment.generated.ts`).
- **Wave 2 (`export-wave2-jobs.mjs` / `verify-wave2-results.mjs`):**
  Line-by-line forensic math & generator audit across all 9 core engine files (`13,309` LOC, 35 chunks — fixed & merged in PR #261).
- **Wave 3 (`export-wave3-jobs.mjs` / `verify-wave3-results.mjs`):**
  Expanded Malex's curriculum blueprint from **63 → 90 Math Academy nodes** (27 new nodes + `definite-integrals` completion fill + 90-node Global DAG & Tier Sentinel Boss Clusters) using acyclic enum schemas and live Python **SymPy** verification.
- **Wave 4 (`export-wave4-jobs.mjs` / `verify-wave4-results.mjs`):**
  **Closed-Loop Live TypeScript Generator Factory** for all 27 new nodes (`64..90`). Boots Node 22 + clones `vibezz6/malex` inside Colab, generates raw fenced TypeScript modules (eliminating JSON backslash-escaping bugs), and stress-tests every single module live with **`npx tsc --noEmit` + `npx eslint --max-warnings 0` + `npx vitest run` (100 live generated problems per node against real `checkMathAnswer` & `katex`)** in a self-healing loop!

## Quick Run Guide (AUTO Wave Detection)

1. Export the desired wave locally (e.g. `node scripts/colab-factory/export-wave4-jobs.mjs`) and upload `scripts/colab-factory/out/wave4_jobs.jsonl` into **`My Drive/malex-colab/`**.
2. Open **`malex_colab_subagent.ipynb`** in Google Colab.
3. Select **Runtime → Change runtime type → H100 / A100 GPU (or L4 GPU) → Save**, then click **Runtime → Run all**.
   - `JOBS_FILENAME = "AUTO"` automatically picks the newest `wave*_jobs.jsonl` in Drive with pending jobs (`wave4_jobs.jsonl` → `wave4_results.jsonl`).
   - Runs live compiler/linter/Vitest (Wave 4) or SymPy/schema (Waves 1–3) verification with automatic closed-loop self-healing.
   - Auto-disconnects the Colab runtime 15 seconds after finishing.
4. Download `My Drive/malex-colab/wave4_results.jsonl` to `scripts/colab-factory/out/wave4_results.jsonl` and run:
   ```bash
   node scripts/colab-factory/verify-wave4-results.mjs --extract
   ```
