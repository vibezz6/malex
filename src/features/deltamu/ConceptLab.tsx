"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import { ConceptLabNodeProvider } from "./conceptLabNodeContext";
import {
  getConceptLabGroup,
  getConceptLabKind,
  type ConceptLabGroup,
  type ConceptLabKind,
} from "./conceptLabRegistry";

interface ConceptLabGroupProps {
  kind: ConceptLabKind;
  nodeId: string;
}

function ConceptLabLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="concept-lab-loading"
      className="mt-4 flex min-h-[340px] w-full flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)]"
    >
      <div className="space-y-2.5">
        <div className="h-3 w-28 rounded bg-[var(--surface-2)]" />
        <div className="h-6 w-56 rounded bg-[var(--surface-2)]" />
      </div>
      <div className="my-4 h-44 w-full rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)]" />
      <p className="font-mono text-[11px] text-[var(--muted)]">Loading interactive visual…</p>
    </div>
  );
}

const loadFoundations = () =>
  import("./FoundationsConceptLabs").then((m) => m.FoundationsConceptLabGroup);
const loadAlgebraPrecalc = () =>
  import("./coreLabs/AlgebraPrecalcConceptLabs").then((m) => m.AlgebraPrecalcConceptLabGroup);
const loadCalculus = () =>
  import("./coreLabs/CalculusConceptLabs").then((m) => m.CalculusConceptLabGroup);
const loadWave5 = () =>
  import("./Wave5ConceptLabs").then((m) => m.Wave5ConceptLabGroup);
const loadWave6 = () =>
  import("./Wave6ConceptLabs").then((m) => m.Wave6ConceptLabGroup);
const loadWave7 = () =>
  import("./Wave7ConceptLabs").then((m) => m.Wave7ConceptLabGroup);

const GROUP_LOADERS: Readonly<Record<ConceptLabGroup, () => Promise<unknown>>> = {
  foundations: loadFoundations,
  "algebra-precalc": loadAlgebraPrecalc,
  calculus: loadCalculus,
  wave5: loadWave5,
  wave6: loadWave6,
  wave7: loadWave7,
};

const FoundationsGroup = dynamic<ConceptLabGroupProps>(loadFoundations, {
  loading: ConceptLabLoadingFallback,
});
const AlgebraPrecalcGroup = dynamic<ConceptLabGroupProps>(loadAlgebraPrecalc, {
  loading: ConceptLabLoadingFallback,
});
const CalculusGroup = dynamic<ConceptLabGroupProps>(loadCalculus, {
  loading: ConceptLabLoadingFallback,
});
const Wave5Group = dynamic<ConceptLabGroupProps>(loadWave5, {
  loading: ConceptLabLoadingFallback,
});
const Wave6Group = dynamic<ConceptLabGroupProps>(loadWave6, {
  loading: ConceptLabLoadingFallback,
});
const Wave7Group = dynamic<ConceptLabGroupProps>(loadWave7, {
  loading: ConceptLabLoadingFallback,
});

const preloadedGroups = new Set<ConceptLabGroup>();

/**
 * Warm the dynamic chunk for a node's interactive Concept Lab on hover/focus
 * so opening the lab feels instantaneous while keeping initial route JS lean.
 */
export function preloadConceptLab(nodeId: string): void {
  const kind = getConceptLabKind(nodeId);
  if (!kind) return;
  const group = getConceptLabGroup(kind);
  if (preloadedGroups.has(group)) return;
  preloadedGroups.add(group);
  void GROUP_LOADERS[group]().catch(() => {
    preloadedGroups.delete(group);
  });
}

/**
 * Resolves and lazily renders the interactive Concept Lab for a Malex node.
 * Returns null for nodes without a mapped visual.
 */
export function ConceptLab({ nodeId }: { nodeId: string }) {
  const kind = getConceptLabKind(nodeId);
  if (!kind) return null;

  let content: ReactNode = null;
  switch (getConceptLabGroup(kind)) {
    case "foundations":
      content = <FoundationsGroup kind={kind} nodeId={nodeId} />;
      break;
    case "algebra-precalc":
      content = <AlgebraPrecalcGroup kind={kind} nodeId={nodeId} />;
      break;
    case "calculus":
      content = <CalculusGroup kind={kind} nodeId={nodeId} />;
      break;
    case "wave5":
      content = <Wave5Group kind={kind} nodeId={nodeId} />;
      break;
    case "wave6":
      content = <Wave6Group kind={kind} nodeId={nodeId} />;
      break;
    case "wave7":
      content = <Wave7Group kind={kind} nodeId={nodeId} />;
      break;
    default:
      return null;
  }
  return <ConceptLabNodeProvider nodeId={nodeId}>{content}</ConceptLabNodeProvider>;
}
