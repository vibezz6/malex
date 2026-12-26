import {
  getConceptLabGroup,
  getConceptLabKind,
  type ConceptLabGroup,
} from "./conceptLabRegistry";

export const loadFoundationsConceptLab = () =>
  import("./FoundationsConceptLabs").then((m) => m.FoundationsConceptLabGroup);
export const loadAlgebraPrecalcConceptLab = () =>
  import("./coreLabs/AlgebraPrecalcConceptLabs").then((m) => m.AlgebraPrecalcConceptLabGroup);
export const loadCalculusConceptLab = () =>
  import("./coreLabs/CalculusConceptLabs").then((m) => m.CalculusConceptLabGroup);
export const loadWave5ConceptLab = () =>
  import("./Wave5ConceptLabs").then((m) => m.Wave5ConceptLabGroup);
export const loadWave6ConceptLab = () =>
  import("./Wave6ConceptLabs").then((m) => m.Wave6ConceptLabGroup);
export const loadWave7ConceptLab = () =>
  import("./Wave7ConceptLabs").then((m) => m.Wave7ConceptLabGroup);

export const CONCEPT_LAB_GROUP_LOADERS: Readonly<Record<ConceptLabGroup, () => Promise<unknown>>> = {
  foundations: loadFoundationsConceptLab,
  "algebra-precalc": loadAlgebraPrecalcConceptLab,
  calculus: loadCalculusConceptLab,
  wave5: loadWave5ConceptLab,
  wave6: loadWave6ConceptLab,
  wave7: loadWave7ConceptLab,
};

const preloadedGroups = new Set<ConceptLabGroup>();

/**
 * Warm the dynamic chunk for a node's interactive Concept Lab during idle time
 * or on hover/focus without pulling React or `next/dynamic` into caller routes.
 */
export function preloadConceptLab(nodeId: string): void {
  const kind = getConceptLabKind(nodeId);
  if (!kind) return;
  const group = getConceptLabGroup(kind);
  if (preloadedGroups.has(group)) return;
  preloadedGroups.add(group);
  void CONCEPT_LAB_GROUP_LOADERS[group]().catch(() => {
    preloadedGroups.delete(group);
  });
}

export function isConceptLabGroupWarm(nodeId: string): boolean {
  const kind = getConceptLabKind(nodeId);
  if (!kind) return false;
  return preloadedGroups.has(getConceptLabGroup(kind));
}

export function resetConceptLabPreloadForTests(): void {
  preloadedGroups.clear();
}
