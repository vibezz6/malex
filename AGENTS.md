# AGENTS.md — Malex Multi-Agent Playbook

> Read this file first before editing anything in this repository.
> If anything here conflicts with live code or `git log`, trust the live code and `git log`.

## 1. Product Identity & Vision
- **Malex** is a calm, high-craft, Math Academy–inspired **Personal Math Vault** and adaptive mastery engine.
- **No GED or test-prep framing.** Never add GED labels, exam-prep skins, or test-prep copy anywhere in the app. Malex tracks true mathematical depth — starting with unbreakable mastery in Foundations, Algebra, and Geometry, then expanding upward into Algebra II, Trigonometry & Precalculus, Calculus, Linear Algebra, and Probability/Discrete Math.
- **Mentor-first UX:** Getting a problem wrong should feel like having a sharp, calm math mentor beside you — diagnosing *why* a step broke (catching specific mistake patterns), walking through the fix step-by-step, and offering a fresh variation to lock it in before moving on.

## 2. Repo, Stack & Live Links
- **Local path:** `/Users/clawbot/projects/malex`
- **GitHub repo:** `https://github.com/vibezz6/malex` (`main` is production)
- **Live production URL:** `https://malex-app.vercel.app`
- **Stack:** Next.js 16 App Router (`src/`), React 19, TypeScript, Tailwind v4, KaTeX, Supabase (`@supabase/ssr`), Vitest, Playwright.
- **Dev server:** `http://127.0.0.1:8080` (`npm run dev`).

## 3. Key Codebase Map
- `src/features/deltamu/types.ts` — Core DeltaMu types (`KnowledgeNode`, `GeneratedProblem`, `NodeMastery`, `DeltaMuState`, etc.).
- `src/features/deltamu/graph.ts` & `wave4Nodes.generated.ts` — Knowledge graph (**90 nodes across Tiers 1–10**, Foundations through Calculus & Linear Algebra; prerequisites, encompassing FIRe weights, core ideas, formulas, worked examples).
- `src/features/deltamu/generators.ts`, `upperGenerators.ts`, `depthGenerators.ts`, `calcExpansionGenerators.ts`, and `*Ramps.ts` (`foundationsRamps.ts`, `algebraRamps.ts`, `geometryRamps.ts`, `upperRamps.ts`) — Procedural problem generators & Warm-up → Core → Mastery ramps for all 90 nodes.
- `src/features/deltamu/answerCheck.ts`, `answerFormat.ts`, `stepCheck.ts`, `mathEval.ts` — Symbolic math equivalence, format constraints, and step checking.
- `src/features/deltamu/mastery.ts`, `unlocks.ts`, `scoreboard.ts`, `storage.ts` — Mastery scoring, FSRS + FIRe spaced review scheduling, unlocks, XP/scoreboard, and local/cloud state persistence.
- `src/features/deltamu/diagnostic.ts`, `fogOfWar.ts`, `taskFeed.ts`, `mentor.ts`, `mentorEngine.ts`, `copilotEngine.ts`, `copilotTools.ts` — Adaptive DAG diagnostic, Fog-of-War reveal, daily task feed, mistake-slip repair, and Co-Pilot mentor engine.
- `src/features/deltamu/SessionPlayer.tsx` (`session/SessionChrome.tsx`, `session/SessionLearnStage.tsx`, `session/SessionCompletionCascade.tsx`), `LockedSectorGate.tsx`, `prereqRescue.ts`, `sentinels.ts`, `sentinelExam.ts`, `wave7Sentinels/`, `transferRegistry.ts`, `transferExam.ts`, `wave8Transfer/`, `wave8Bridges/`, `wave9Transfer/`, `wave10Transfer/`, `wave10Bridges/`, `wave11Transfer/`, `wave12Transfer/`, `wave12Bridges/` (**82 Reverse-Transfer Mastery Hubs — 100% Tiers I–IX Spine** + **15 Cross-Tier Calculus 1 Bridges — 100% Core Calc 1**), & `MathWorkbench.tsx` (`ToolsPad.tsx`, `StepsPad.tsx`, `ScratchpadCanvas.tsx`, `CopilotPad.tsx`, `ReferencePad.tsx`) — Lesson/drill/review/quiz player UI, route-level Locked Sector Gate, inline 60s Prereq Rescue Side-Quest, and interactive math workbench (with exam-locked `Lab` tab).
- `src/features/deltamu/ConceptLab.tsx`, `coreLabs/`, `ConceptLabShell.tsx`, `FoundationsConceptLabs.tsx`, `Wave5ConceptLabs.tsx`, `wave5Labs/`, `Wave6ConceptLabs.tsx`, `wave6Labs/`, `Wave7ConceptLabs.tsx`, `wave7Labs/`, `ConceptLabsGalleryClient.tsx`, `conceptLabMath.ts`, `labMission.ts`, `labMissionRegistry.ts` — **42 Interactive Concept Labs** covering **90/90 nodes (100%)** with **126 Playable 30s Missions**, pure math engines, XP banking, and mission progress tracking.
- `src/features/deltamu/KnowledgeMapClient.tsx`, `SkillTreeCanvas.tsx`, `UniverseAtlas.tsx`, `FogOfWarReveal.tsx` — Knowledge map / Personal Math Vault & interactive DAG visualizations.
- `src/features/deltamu/TodayFeedClient.tsx`, `DiagnosticClient.tsx`, `ReviewQueueClient.tsx`, `MentorClient.tsx`, `CharacterClient.tsx`, `MathKeypad.tsx`, `MathFormat.ts` — Core DeltaMu views, keypad, and KaTeX formatting.
- `src/features/stem/*Visual.tsx` — Reusable SVG math diagrams (`CoordinateVisual`, `CircleVisual`, `NumberLine`, `AngleVisual`, `RectangleVisual`, `FractionBar`, `PercentGrid`, `TriangleVisual`, `CylinderVisual`, etc.).
- `src/app/api/` — Cloud sync (`deltamu/sync`), scoreboard (`deltamu/scoreboard`), streaming Co-Pilot (`mentor/stream`), telemetry (`telemetry`), and health (`health`) API routes.
- `scripts/verify-migrations.mjs` & `scripts/colab-factory/` — Embedded-Postgres migration verifier (19 tables) and Colab curriculum/lab factory exporters & verifiers.
- `e2e/` — Playwright end-to-end specs.

## 4. Multi-Agent Workflow (GitHub Issues → Branch → PR → Checks → Merge)
- **Single source of truth:** Check open GitHub Issues (`gh issue list`) before starting work. Work strictly on the assigned issue — do not invent unrequested side quests or refactor unrelated files.
- **Never push directly to `main` when working on a feature or fix issue.** Always:
  1. Pull latest `main` (`git checkout main && git pull origin main`).
  2. Create a descriptive branch (`feat/issue-<N>-<slug>` or `fix/issue-<N>-<slug>`).
  3. Make small, focused commits with clear messages.
  4. Push your branch and open a Pull Request (`gh pr create`) referencing `Closes #<N>` (or `Refs #<N>`).
- **One agent edits one branch at a time.** Never let two agents modify the same working directory simultaneously.
- **Required PR body:** Include (1) summary of changes, (2) exact files touched, (3) exact verification commands run and their results, and (4) any UI/behavior notes for review.

## 5. Hard Invariants (DO NOT BREAK)
1. **Never rename or delete existing `nodeId` values** in `src/features/deltamu/graph.ts` (user mastery in Supabase and localStorage is keyed by `nodeId`). Only add new nodes or enrich existing node fields in a backward-compatible way.
2. **Keep `vercel.json` (`{"framework":"nextjs"}`)** intact — removing it causes Vercel 404s across routes.
3. **Offline & anonymous-safe:** The app must never throw or crash when Supabase env vars are missing or the user is signed out.
4. **KaTeX cleanliness:** All math strings rendered through `MathFormat.ts` must produce **zero `.katex-error` nodes** and **zero stray raw `$` signs**.
5. **No secrets in repo:** Never commit `.env.local`, API keys, tokens, or credentials. Never run destructive Supabase/DB migrations or mutations without explicit owner approval.
6. **Build collision rule:** Never run `npm run doctor` or `next build` while `next dev` is running on `:8080` (both write to `.next/`). Stop `:8080` first if running.
7. **Keep code small, readable, and boring:** Avoid giant monolithic files or over-engineered abstractions.

## 6. Required Verification Gate (Before Opening Any PR)
1. Run `npm run doctor` (`eslint . && vitest run --passWithNoTests && next build`) — must exit `0` with zero errors.
2. For UI, navigation, or routing changes, run Playwright E2E locally with cleared Supabase env:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx playwright test --reporter=line
   ```
   and ensure all 4 GitHub Actions checks (`Vercel`, `secrets`, `doctor`, `e2e`) pass green on your PR.
3. Add unit tests for every new generator, mistake-diagnosis rule, graph node/DAG update, or answer-checker capability.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
