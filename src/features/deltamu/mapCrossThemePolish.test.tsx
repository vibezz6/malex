// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { KNOWLEDGE_GRAPH } from "./graph";
import { SkillTreeCanvas } from "./SkillTreeCanvas";
import type { MasteryStatus } from "./types";

afterEach(cleanup);

describe("PR 7 Course Map Polish & Cross-Theme Atelier Harmony", () => {
  it("SkillTreeCanvas uses a symmetrical 2-column grid for 4 upcoming units so Unit 10 never orphans", () => {
    const statusMap = new Map<string, MasteryStatus>(
      KNOWLEDGE_GRAPH.map((n) => [n.id, "locked" as MasteryStatus]),
    );
    statusMap.set("place-value", "available");

    render(
      <SkillTreeCanvas
        nodes={KNOWLEDGE_GRAPH}
        statusMap={statusMap}
        dueSet={new Set()}
        slipSet={new Set()}
        selectedId="place-value"
        hoveredId={null}
        query=""
        filter="all"
        tierFilter="all"
        pathOn={false}
        onTogglePath={() => {}}
        onSelect={() => {}}
        onHover={() => {}}
        domainLabel={(n) => n.domain}
        sealedGates={[
          { tier: 7, label: "Unit 7 · Algebra II — 10 upcoming topics", count: 10 },
          { tier: 8, label: "Unit 8 · Trig & Precalc — 11 upcoming topics", count: 11 },
          { tier: 9, label: "Unit 9 · Calculus — 19 upcoming topics", count: 19 },
          { tier: 10, label: "Unit 10 · Linear Algebra — 8 upcoming topics", count: 8 },
        ]}
      />,
    );

    const grid = screen.getByTestId("map-upcoming-grid");
    expect(grid.className).toContain("sm:grid-cols-2");
    expect(grid.className).not.toContain("xl:grid-cols-3");
  });

  it("unifies Atelier surface hierarchy across /map, /notebook, /mentor, /diagnostic, and /settings", () => {
    const mapSrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/KnowledgeMapClient.tsx"),
      "utf8",
    );
    const mapDrawerSrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/map/MapInspectorDrawer.tsx"),
      "utf8",
    );
    const mapToolbarSrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/map/MapToolbar.tsx"),
      "utf8",
    );
    expect(mapDrawerSrc).toContain("malex-sheet-swap");
    for (const src of [mapSrc, mapDrawerSrc, mapToolbarSrc]) {
      expect(src).not.toContain("./generators");
      expect(src).not.toContain("./upperGenerators");
    }

    const diagnosticSrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/DiagnosticClient.tsx"),
      "utf8",
    );
    expect(diagnosticSrc).toContain("atelier-hero-sheet");
    expect(diagnosticSrc).toContain("malex-progress-glide");

    const notebookSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/(app)/notebook/NotebookClient.tsx"),
      "utf8",
    );
    expect(notebookSrc).toContain("atelier-shelf");
    expect(notebookSrc).toContain("atelier-hero-sheet");

    const mentorSrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/MentorClient.tsx"),
      "utf8",
    );
    expect(mentorSrc).toContain("atelier-hero-sheet");
    expect(mentorSrc).toContain("atelier-shelf");

    const settingsSrc = fs.readFileSync(
      path.join(process.cwd(), "src/app/(app)/settings/page.tsx"),
      "utf8",
    );
    expect(settingsSrc).toContain("atelier-ledger");
  });
});
