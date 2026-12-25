// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { ConceptLab, preloadConceptLab } from "./ConceptLab";
import {
  getConceptLabGroup,
  getConceptLabKind,
  hasConceptLab,
  LAB_KIND_GROUP,
  type ConceptLabGroup,
} from "./conceptLabRegistry";
import { KNOWLEDGE_GRAPH } from "./graph";

describe("ConceptLab dynamic code-splitting & bundle isolation", () => {
  afterEach(() => {
    cleanup();
  });

  it("keeps ConceptLab.tsx free of static imports of the 6 heavy lab modules", () => {
    const src = readFileSync(resolve(process.cwd(), "src/features/deltamu/ConceptLab.tsx"), "utf8");
    const forbiddenStaticImports = [
      "FoundationsConceptLabs",
      "AlgebraPrecalcConceptLabs",
      "CalculusConceptLabs",
      "Wave5ConceptLabs",
      "Wave6ConceptLabs",
      "Wave7ConceptLabs",
    ];
    for (const mod of forbiddenStaticImports) {
      expect(src, `ConceptLab.tsx must not statically import ${mod}`).not.toMatch(
        new RegExp(`from\\s+["\x27][^"\x27]*${mod}`),
      );
      expect(src, `ConceptLab.tsx should dynamically import ${mod}`).toContain(`import("`);
    }
  });

  it("keeps conceptLabRegistry.ts free of React and plotting math engines", () => {
    const src = readFileSync(
      resolve(process.cwd(), "src/features/deltamu/conceptLabRegistry.ts"),
      "utf8",
    );
    expect(src).not.toContain("conceptLabMath");
    expect(src).not.toContain("ConceptLabShell");
    expect(src).not.toContain("react");
  });

  it("maps every single curriculum node (90/90) and all 42 lab kinds to one of the 6 dynamic groups", () => {
    const groupsSeen = new Set<ConceptLabGroup>();
    for (const node of KNOWLEDGE_GRAPH) {
      expect(hasConceptLab(node.id), `missing ConceptLab for ${node.id}`).toBe(true);
      const kind = getConceptLabKind(node.id)!;
      const group = getConceptLabGroup(kind);
      expect(group).toBeTruthy();
      groupsSeen.add(group);
    }
    expect(Object.keys(LAB_KIND_GROUP)).toHaveLength(42);
    expect(groupsSeen).toEqual(
      new Set<ConceptLabGroup>([
        "foundations",
        "algebra-precalc",
        "calculus",
        "wave5",
        "wave6",
        "wave7",
      ]),
    );
  });

  it("lazily resolves one representative lab from every dynamic chunk group and ignores unknown nodeIds", async () => {
    const { container: empty } = render(<ConceptLab nodeId="not-a-real-node" />);
    expect(empty.innerHTML).toBe("");
    expect(() => preloadConceptLab("not-a-real-node")).not.toThrow();

    const samples: ReadonlyArray<[ConceptLabGroup, string]> = [
      ["foundations", "fraction-meaning"],
      ["algebra-precalc", "slope-intercept"],
      ["calculus", "limits-continuity"],
      ["wave5", "conic-sections"],
      ["wave6", "complex-numbers"],
      ["wave7", "place-value"],
    ];

    for (const [group, nodeId] of samples) {
      preloadConceptLab(nodeId);
      const { container, unmount } = render(<ConceptLab nodeId={nodeId} />);
      expect(
        await screen.findByRole("region", { name: /interactive lab:/i }),
        `${group} (${nodeId}) did not resolve`,
      ).toBeTruthy();
      expect(container.querySelector(".katex-error"), `${nodeId} had .katex-error`).toBeNull();
      unmount();
    }
  });
});
