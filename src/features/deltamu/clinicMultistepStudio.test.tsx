// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ClinicDirectoryClient } from "./ClinicDirectoryClient";
import { ClinicPlayer } from "./ClinicPlayer";
import { CLINIC_CATALOG } from "./clinicRegistry";
import { createInitialState } from "./mastery";
import { generateMultistepTask } from "./multistepExam";
import { MultistepPlayer } from "./MultistepPlayer";
import { listMultistepCatalog } from "./multistepRegistry";
import { writeLocalDeltaMuState } from "./storage";

function installMemoryStorage() {
  const map = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    value: {
      get length() {
        return map.size;
      },
      clear: () => map.clear(),
      getItem: (k: string) => map.get(k) ?? null,
      key: (i: number) => Array.from(map.keys())[i] ?? null,
      removeItem: (k: string) => {
        map.delete(k);
      },
      setItem: (k: string, v: string) => {
        map.set(k, String(v));
      },
    } satisfies Storage,
    configurable: true,
  });
}

function mastered(nodeId: string, now: number) {
  return {
    nodeId,
    status: "mastered" as const,
    masteryScore: 100,
    stabilityDays: 7,
    reps: 4,
    lapses: 0,
    lastReviewedAt: now,
    dueAt: now + 7 * 86_400_000,
    avgResponseMs: 6000,
    updatedAt: now,
    everMastered: true,
  };
}

beforeEach(() => {
  installMemoryStorage();
});

afterEach(() => {
  cleanup();
});

describe("PR 6 Paper-Markup Flaw Clinic & Cumulative Multistep Studio", () => {
  it("renders KaTeX math-flaw previews on all 12 ClinicDirectoryClient cards with zero KaTeX errors or generator imports", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<ClinicDirectoryClient />);
    await screen.findByTestId("clinic-directory");

    expect(CLINIC_CATALOG).toHaveLength(12);
    for (const clinic of CLINIC_CATALOG) {
      const preview = screen.getByTestId(`clinic-preview-${clinic.slug}`);
      expect(preview.querySelectorAll(".katex").length).toBeGreaterThan(0);
    }
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);

    const dirSrc = fs.readFileSync(
      path.join(process.cwd(), "src/features/deltamu/ClinicDirectoryClient.tsx"),
      "utf8",
    );
    expect(dirSrc).not.toContain('from "./clinicGenerators"');
    expect(dirSrc).not.toContain('from "./ClinicPlayer"');
  });

  it("ClinicPlayer renders a lined notebook markup sheet and spots flawed steps cleanly", async () => {
    const now = Date.now();
    const state = createInitialState(now);
    state.mastery["place-value"] = mastered("place-value", now);
    state.mastery["multi-digit-ops"] = mastered("multi-digit-ops", now);
    state.mastery["order-of-ops"] = mastered("order-of-ops", now);
    writeLocalDeltaMuState(state);

    render(<ClinicPlayer slug="clinic-pemdas-left-to-right" initialSeed={1} />);
    const sheet = await screen.findByTestId("clinic-notebook-sheet");
    expect(sheet.textContent).toContain("Mark flaw");
    fireEvent.click(screen.getByTestId("clinic-line-1"));
    expect(await screen.findByTestId("clinic-repair-stage")).toBeTruthy();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("MultistepPlayer displays a crisp Known so far strip carrying solved Part (a) into Part (b)", async () => {
    const now = Date.now();
    const first = listMultistepCatalog()[0]!;
    const state = createInitialState(now);
    for (const id of [first.primaryNodeId, ...first.requiredNodeIds]) {
      state.mastery[id] = mastered(id, now);
    }
    writeLocalDeltaMuState(state);

    const expectedTask = generateMultistepTask(first.slug, 1)!;
    render(<MultistepPlayer slug={first.slug} initialSeed={1} />);
    await screen.findByTestId("multistep-active-part");
    expect(screen.queryByTestId("multistep-carry-forward")).toBeNull();

    // Solve Part (a) and advance to Part (b)
    const input = screen.getByLabelText("Answer input for Part (a)");
    fireEvent.change(input, { target: { value: expectedTask.parts[0]!.answer } });
    fireEvent.click(screen.getByTestId("multistep-check-btn"));
    await screen.findByTestId("multistep-feedback");
    fireEvent.click(screen.getByTestId("multistep-next-part-btn"));

    const knownStrip = await screen.findByTestId("multistep-carry-forward");
    expect(knownStrip.textContent).toContain("Known so far");
    expect(knownStrip.textContent).toContain("Part (a)");
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });
});
