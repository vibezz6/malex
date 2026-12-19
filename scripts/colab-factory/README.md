# Malex Colab GPU Subagent Factory (Meta Muse Glimmer 1.5 30B)

Uses your included **Google AI Pro** Colab compute units (200 units/month) to run **Meta's `Muse-Glimmer-1.5-30B`** (Dec 2026 SOTA, Intelligence Index **31–34**, HLE Diamond **24.7**) with **DFlash-2 speculative decoding** locally inside Colab via `llama.cpp`—100% ToS-safe, crash-resumable, and auto-disconnects when finished so zero compute units are wasted.

## 5-Step Run Guide (Wave 1)

1. **Create a folder in Google Drive:**
   Open [drive.google.com](https://drive.google.com) and create a folder named **`malex-colab`** inside **My Drive**.

2. **Upload `wave1_jobs.jsonl` into `My Drive/malex-colab/`:**
   File location on your Mac:
   `/Users/clawbot/projects/malex/scripts/colab-factory/out/wave1_jobs.jsonl`

3. **Open the notebook in Google Colab:**
   Go to [colab.research.google.com](https://colab.research.google.com) → **File → Upload notebook** → choose:
   `/Users/clawbot/projects/malex/scripts/colab-factory/malex_colab_subagent.ipynb`

4. **Pick A100 GPU (or L4 GPU) & click Run All:**
   - Top menu: **Runtime → Change runtime type → A100 GPU** *(fastest!)* **or L4 GPU** *(burns only 1.5 units/hr = ~130 hrs/month!)* **→ Save**
   - Click **Runtime → Run all** (approve Google Drive access when prompted)
   - Installs prebuilt `llama.cpp` CUDA binaries in ~5 seconds, downloads `Muse-Glimmer-1.5-30B-INT4-Q4_K.gguf` (15.7 GB) + DFlash-2 drafter (1.9 GB), saves every finished job straight to Google Drive, repairs any malformed JSON with GBNF grammar constraints, and **auto-disconnects when done**.

5. **Download results & tell me you're ready:**
   Download `My Drive/malex-colab/wave1_results.jsonl` and drop it at:
   `/Users/clawbot/projects/malex/scripts/colab-factory/out/wave1_results.jsonl`

   Then run (or ask me to run):
   ```bash
   node scripts/colab-factory/verify-wave1-results.mjs
   ```
