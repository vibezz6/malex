"use client";

import { useEffect, useState } from "react";
import { getNode } from "./graph";
import type { KnowledgeNode, KnowledgePointSpec, MathTier } from "./types";

export type NodeKnowledgePoints = [KnowledgePointSpec, KnowledgePointSpec, KnowledgePointSpec];
export type EnrichmentBand = "units-1-3" | "units-4-6" | "units-7-8" | "units-9-10";

const loadedBands = new Set<EnrichmentBand>();
const inflightBands = new Map<EnrichmentBand, Promise<void>>();
const kpCache = new Map<string, NodeKnowledgePoints>();

export function enrichmentBandForTier(tier: MathTier): EnrichmentBand {
  if (tier <= 3) return "units-1-3";
  if (tier <= 6) return "units-4-6";
  if (tier <= 8) return "units-7-8";
  return "units-9-10";
}

function buildFallbackKps(node: KnowledgeNode): NodeKnowledgePoints {
  const [ex1, ex2] = node.workedExamples;
  return [
    {
      kp: 1,
      label: "Warm-up",
      title: ex1.title,
      intuition: node.idea,
      workedExample: {
        ...ex1,
        revealPrompt:
          ex1.revealPrompt ??
          "Predict the first step in your head before revealing the answer.",
      },
    },
    {
      kp: 2,
      label: "Core",
      title: ex2.title,
      intuition: "Apply the same core move cleanly on standard multi-step structure.",
      workedExample: {
        ...ex2,
        revealPrompt:
          ex2.revealPrompt ??
          "Spot which operation unlocks this example before stepping through.",
      },
    },
    {
      kp: 3,
      label: "Mastery",
      title: `${node.shortTitle} · Mastery Check`,
      intuition: node.calculusBridge ?? node.idea,
      workedExample: {
        ...ex2,
        revealPrompt:
          ex2.revealPrompt ??
          "Verify the key invariant here, then prove fluency on fresh mastery problems.",
      },
    },
  ];
}

async function loadBand(band: EnrichmentBand): Promise<void> {
  if (loadedBands.has(band)) return;
  const existing = inflightBands.get(band);
  if (existing) return existing;

  const task = (async () => {
    let entries: Readonly<Record<string, NodeKnowledgePoints>>;
    switch (band) {
      case "units-1-3":
        entries = (await import("./enrichment/kpUnits1to3.generated")).KP_UNITS_1_TO_3;
        break;
      case "units-4-6":
        entries = (await import("./enrichment/kpUnits4to6.generated")).KP_UNITS_4_TO_6;
        break;
      case "units-7-8":
        entries = (await import("./enrichment/kpUnits7to8.generated")).KP_UNITS_7_TO_8;
        break;
      case "units-9-10":
        entries = (await import("./enrichment/kpUnits9to10.generated")).KP_UNITS_9_TO_10;
        break;
    }
    for (const [id, kps] of Object.entries(entries)) {
      kpCache.set(id, kps);
    }
    loadedBands.add(band);
  })().finally(() => {
    inflightBands.delete(band);
  });

  inflightBands.set(band, task);
  return task;
}

export function getCachedKnowledgePoints(nodeId: string): NodeKnowledgePoints | null {
  return kpCache.get(nodeId) ?? null;
}

export function preloadKnowledgePoints(nodeId: string): void {
  const node = getNode(nodeId);
  if (!node) return;
  const band = enrichmentBandForTier(node.tier);
  if (loadedBands.has(band)) return;
  void loadBand(band).catch(() => {});
}

export async function loadKnowledgePoints(nodeId: string): Promise<NodeKnowledgePoints | null> {
  const node = getNode(nodeId);
  if (!node) return null;
  const cached = kpCache.get(nodeId);
  if (cached) return cached;
  await loadBand(enrichmentBandForTier(node.tier));
  return kpCache.get(nodeId) ?? buildFallbackKps(node);
}

/**
 * React hook returning curated Knowledge Points lazily loaded by unit band.
 * Falls back immediately to the node's built-in worked examples while the
 * ~15 KB band chunk resolves so there is zero blank frame or layout jump.
 */
export function useKnowledgePoints(nodeId: string): NodeKnowledgePoints | null {
  const node = getNode(nodeId);
  const [resolved, setResolved] = useState<NodeKnowledgePoints | null>(() => {
    if (!node) return null;
    return kpCache.get(nodeId) ?? buildFallbackKps(node);
  });

  useEffect(() => {
    if (!node) {
      setResolved(null);
      return;
    }
    const cached = kpCache.get(nodeId);
    if (cached) {
      setResolved(cached);
      return;
    }
    setResolved(buildFallbackKps(node));
    let cancelled = false;
    void loadKnowledgePoints(nodeId).then((next) => {
      if (!cancelled && next) setResolved(next);
    });
    return () => {
      cancelled = true;
    };
  }, [node, nodeId]);

  return resolved;
}
