import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { getKnowledgePoints } from "./curriculumEnrichment";
import { getEncompassingLinks, getTransitiveEncompassing } from "./encompassing";
import { enrichmentBandForTier, loadKnowledgePoints } from "./enrichmentLoader";
import { generateProblem } from "./generators";
import { KNOWLEDGE_GRAPH } from "./graph";
import { generateMultistepTask } from "./multistepExam";
import { getMultistepWaveForSlug, loadMultistepTaskAsync } from "./multistepLoader";
import { listMultistepCatalog } from "./multistepRegistry";
import {
  BRIDGE_WAVE_BY_SLUG,
  loadFreshTwinAsync,
  loadProblemAsync,
  loadSentinelBossProblemAsync,
  loadTransferOrBridgeProblemAsync,
  NODE_GENERATOR_CHUNK,
  TRANSFER_WAVE_BY_NODE,
  tryGenerateLoadedProblem,
} from "./problemLoader";
import { generateSentinelBossProblem } from "./sentinelExam";
import { pickSentinelBossQueue } from "./sentinels";
import { generateTransferOrBridgeProblem } from "./transferExam";
import { listCalculusBridgeCatalog, listTransferCatalog } from "./transferRegistry";

describe("PR 2 Lazy Unit-Partitioned Loaders & Bundle Isolation", () => {
  it("enforces static bundle isolation on all study players and shared modules", () => {
    const guards: ReadonlyArray<[string, readonly string[]]> = [
      [
        "src/features/deltamu/SessionPlayer.tsx",
        ['"./generators"', '"./lessonTransfer"', '"./transferExam"', '"./sentinelExam"', '"./mentor"', '"./copilotEngine"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/DiagnosticClient.tsx",
        ['"./generators"', '"./transferExam"', '"./sentinelExam"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/MultistepPlayer.tsx",
        ['"./generators"', '"./multistepExam"', '"./mentor"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/ClinicPlayer.tsx",
        ['"./generators"', '"./mentor"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/multistep/MultistepCompletionView.tsx",
        ['"../generators"', '"../multistepExam"', '"../mentor"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/clinic/ClinicCompletionView.tsx",
        ['"../generators"', '"../mentor"', "curriculumEnrichment"],
      ],
      ["src/features/deltamu/clinicGenerators.ts", ['"./generators"']],
      ["src/features/deltamu/PrereqRescueCard.tsx", ['"./generators"']],
      ["src/features/deltamu/QuickCheck.tsx", ['"./generators"', '"./lessonTransfer"']],
      [
        "src/features/deltamu/mastery.ts",
        ['"./curriculumEnrichment"', "curriculumEnrichment.generated"],
      ],
      [
        "src/features/deltamu/CopilotPad.tsx",
        ['"./copilotEngine"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/session/SessionLearnStage.tsx",
        ['"../curriculumEnrichment"', "curriculumEnrichment.generated"],
      ],
      [
        "src/features/deltamu/session/sessionGrading.ts",
        ['"../generators"', '"../transferExam"', '"../sentinelExam"', '"../mentor"', '"../copilotEngine"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/session/useSessionExamController.ts",
        ['"../generators"', '"../transferExam"', '"../sentinelExam"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/session/useSessionRecoveryController.ts",
        ['"../generators"', '"../transferExam"', '"../sentinelExam"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/session/SessionDrillAnswerArea.tsx",
        ['"../generators"', '"../mentor"', '"../copilotEngine"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/session/SessionDrillFeedbackPanel.tsx",
        ['"../generators"', '"../mentor"', '"../copilotEngine"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/adaptivePrefetch.ts",
        ['"./generators"', '"./upperGenerators"', '"./ConceptLab"', "curriculumEnrichment"],
      ],
      [
        "src/features/deltamu/TodayFeedClient.tsx",
        ['"./generators"', '"./upperGenerators"', '"./ConceptLab"', "curriculumEnrichment"],
      ],
    ];

    for (const [relPath, forbidden] of guards) {
      const src = readFileSync(resolve(process.cwd(), relPath), "utf8");
      for (const needle of forbidden) {
        expect(src, `${relPath} must not statically import ${needle}`).not.toContain(needle);
      }
    }
  });

  it("maps 90/90 nodes to generator chunks, 82/82 transfer hubs, 15/15 bridges, and 100% multistep slugs", () => {
    expect(Object.keys(NODE_GENERATOR_CHUNK)).toHaveLength(KNOWLEDGE_GRAPH.length);
    for (const node of KNOWLEDGE_GRAPH) {
      expect(NODE_GENERATOR_CHUNK[node.id], `missing chunk for ${node.id}`).toBeTruthy();
    }
    for (const hub of listTransferCatalog()) {
      expect(TRANSFER_WAVE_BY_NODE[hub.nodeId], `missing transfer wave for ${hub.nodeId}`).toBeTruthy();
    }
    for (const bridge of listCalculusBridgeCatalog()) {
      expect(BRIDGE_WAVE_BY_SLUG[bridge.slug], `missing bridge wave for ${bridge.slug}`).toBeTruthy();
    }
    for (const item of listMultistepCatalog()) {
      expect(getMultistepWaveForSlug(item.slug), `missing multistep wave for ${item.slug}`).toBeTruthy();
    }
  });

  it("produces byte-identical problems across all 6 lazy generator chunks and forced patterns", async () => {
    const samples: ReadonlyArray<[string, number, 1 | 2 | 3 | undefined, string | undefined]> = [
      ["place-value", 101, 1, undefined],
      ["order-of-ops", 202, 2, undefined],
      ["factoring-quadratics", 303, 2, undefined],
      ["derivatives-power-chain", 404, 2, "difference-quotient"],
      ["limits-continuity", 505, 2, "canceled-limit"],
      ["u-substitution-integrals", 606, 2, undefined],
      ["conic-sections", 707, 2, undefined],
      ["taylor-maclaurin-series", 808, 3, undefined],
    ];

    for (const [nodeId, seed, difficulty, patternId] of samples) {
      const lazy = await loadProblemAsync(nodeId, seed, difficulty, patternId);
      const sync = generateProblem(nodeId, seed, difficulty, patternId);
      expect(lazy, `parity mismatch for ${nodeId}`).toEqual(sync);

      const fast = tryGenerateLoadedProblem(nodeId, seed, difficulty, patternId);
      expect(fast).toEqual(sync);
    }

    const base = await loadProblemAsync("two-step-equations", 909, 2);
    const twin = await loadFreshTwinAsync(base, 12345);
    expect(twin.nodeId).toBe(base.nodeId);
    expect(twin.prompt).not.toBe(base.prompt);
  });

  it("produces identical Transfer, Bridge, Sentinel Boss, and Multistep outputs lazily", async () => {
    for (const nodeId of [
      "order-of-ops",
      "limits-continuity",
      "place-value",
      "conic-sections",
      "taylor-maclaurin-series",
    ]) {
      const lazy = await loadTransferOrBridgeProblemAsync({ nodeId, seed: 4242, transfer: true });
      const sync = generateTransferOrBridgeProblem({ nodeId, seed: 4242, transfer: true });
      expect(lazy).toEqual(sync);
    }

    for (const [nodeId, bridgeSlug] of [
      ["derivatives-power-chain", "bridge-exponents-to-power-rule"],
      ["definite-integrals", "bridge-area-to-definite-integrals"],
      ["lhopital-indeterminate-limits", "bridge-rationals-exp-to-lhopital"],
    ] as const) {
      const lazy = await loadTransferOrBridgeProblemAsync({ nodeId, seed: 777, bridgeSlug });
      const sync = generateTransferOrBridgeProblem({ nodeId, seed: 777, bridgeSlug });
      expect(lazy).toEqual(sync);
    }

    const slot = pickSentinelBossQueue(5, {
      version: 1,
      dailyGoalXp: 50,
      diagnosticCompletedAt: null,
      mastery: {},
      events: [],
      mistakeHistory: [],
      updatedAt: 0,
    })[0]!;
    const lazyBoss = await loadSentinelBossProblemAsync({ tier: 5, slot, seed: 5150 });
    const syncBoss = generateSentinelBossProblem({ tier: 5, slot, seed: 5150 });
    expect(lazyBoss).toEqual(syncBoss);

    for (const slug of [
      "multistep-t5-linear-model-intersection",
      "ms-t4-sci-notation-scaling",
      "ms-t1-place-value-sum-shift",
    ]) {
      const lazyMs = await loadMultistepTaskAsync(slug, 31415);
      const syncMs = generateMultistepTask(slug, 31415);
      expect(lazyMs).toEqual(syncMs);
    }
  });

  it("matches synchronous KnowledgePoints and encompassing links across all 90 nodes", async () => {
    const bandsSeen = new Set<string>();
    for (const node of KNOWLEDGE_GRAPH) {
      bandsSeen.add(enrichmentBandForTier(node.tier));
      const lazyKps = await loadKnowledgePoints(node.id);
      const syncKps = getKnowledgePoints(node.id);
      expect(lazyKps, `KP mismatch for ${node.id}`).toEqual(syncKps);
    }
    expect(bandsSeen).toEqual(new Set(["units-1-3", "units-4-6", "units-7-8", "units-9-10"]));
    expect(getEncompassingLinks("definite-integrals").length).toBeGreaterThan(0);
    expect(getTransitiveEncompassing("definite-integrals").length).toBeGreaterThan(2);
  });
});
