"use client";

import { createContext, useContext, type ReactNode } from "react";

const ConceptLabNodeContext = createContext<string | undefined>(undefined);

/**
 * Tiny zero-dependency context supplying the active topic nodeId from ConceptLab
 * to any lazy-loaded ConceptLabShell without pulling KaTeX/ConceptLabShell into /labs First Load JS.
 */
export function ConceptLabNodeProvider({
  nodeId,
  children,
}: {
  nodeId: string;
  children: ReactNode;
}) {
  return (
    <ConceptLabNodeContext.Provider value={nodeId}>
      {children}
    </ConceptLabNodeContext.Provider>
  );
}

export function useConceptLabNodeId(): string | undefined {
  return useContext(ConceptLabNodeContext);
}
