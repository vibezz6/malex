// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const prefetchSpy = vi.fn();
vi.mock("./adaptivePrefetch", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./adaptivePrefetch")>();
  return {
    ...actual,
    prefetchStudyTopic: (...args: Parameters<typeof actual.prefetchStudyTopic>) => {
      prefetchSpy(...args);
      return Promise.resolve();
    },
    scheduleIdlePrefetch: vi.fn(() => () => {}),
  };
});

import { generateClinicProblem } from "./clinicGenerators";
import { ClinicCompletionView } from "./clinic/ClinicCompletionView";
import { ClinicFeedbackPanel } from "./clinic/ClinicFeedbackPanel";
import { createInitialState } from "./mastery";
import { generateMultistepTask } from "./multistepExam";
import { MultistepCompletionView } from "./multistep/MultistepCompletionView";
import { MultistepFeedbackPanel } from "./multistep/MultistepFeedbackPanel";

afterEach(() => {
  cleanup();
  prefetchSpy.mockClear();
});

describe("Wave 4 PR 2 — Multistep & Flaw Clinic Atelier Craft + Decomposition", () => {
  it("keeps MultistepPlayer and ClinicPlayer decomposed well below monolith size with harmonized KaTeX stems", () => {
    const msSrc = fs.readFileSync(path.join(process.cwd(), "src/features/deltamu/MultistepPlayer.tsx"), "utf8");
    const clinicSrc = fs.readFileSync(path.join(process.cwd(), "src/features/deltamu/ClinicPlayer.tsx"), "utf8");
    const spotSrc = fs.readFileSync(path.join(process.cwd(), "src/features/deltamu/clinic/ClinicSpotStage.tsx"), "utf8");

    expect(msSrc.split("\n").length).toBeLessThan(750);
    expect(clinicSrc.split("\n").length).toBeLessThan(700);
    expect(msSrc).toContain("malex-problem-stem");
    expect(clinicSrc).toContain("malex-problem-stem");
    expect(spotSrc).toContain("malex-problem-stem");
    expect(spotSrc).not.toContain("focus-visible:shadow-[var(--focus-ring)]");
  });

  it("renders flattened 2-layer Atelier feedback on Multistep miss with answer comparison, Show all steps, and Ask Tutor", () => {
    const task = generateMultistepTask("ms-t5-parallel-line-construction", 42)!;
    const onShowAll = vi.fn();
    const onAskTutor = vi.fn();

    render(
      <MultistepFeedbackPanel
        activePart={task.parts[0]}
        feedback={{
          correct: false,
          userAnswer: "999",
          assisted: false,
          responseMs: 4200,
          diagnosis: "Check the sign when solving for y.",
        }}
        stepCursor={1}
        onAdvanceStep={() => {}}
        onShowAllSteps={onShowAll}
        canUseCopilot={true}
        onOpenCopilot={onAskTutor}
        recoveryPrimary={true}
        nextPartLabel="Continue to Part (b)"
        primaryActionRef={createRef<HTMLButtonElement>()}
        onFreshVariation={() => {}}
        onAdvancePart={() => {}}
      />,
    );

    const panel = screen.getByTestId("multistep-feedback");
    expect(panel.className).toContain("border-l-[3px]");
    expect(panel.textContent).toContain("Where it slipped");
    expect(panel.textContent).toContain("Your answer");
    expect(panel.textContent).toContain("Target answer");
    expect(panel.textContent).toContain("What likely happened.");

    fireEvent.click(screen.getByRole("button", { name: /Ask Tutor/i }));
    expect(onAskTutor).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("renders flattened 2-layer Atelier feedback on Clinic miss with answer comparison and Ask Tutor", () => {
    const problem = generateClinicProblem("clinic-pemdas-left-to-right", 17)!;
    const onAskTutor = vi.fn();

    render(
      <ClinicFeedbackPanel
        problem={problem}
        feedback={{
          correct: false,
          userAnswer: "999",
          assisted: false,
          responseMs: 3600,
          diagnosis: "Multiply before adding.",
        }}
        stepCursor={1}
        onAdvanceStep={() => {}}
        onShowAllSteps={() => {}}
        canUseCopilot={true}
        onOpenCopilot={onAskTutor}
        recoveryPrimary={true}
        primaryActionRef={createRef<HTMLButtonElement>()}
        onFreshVariation={() => {}}
        onFinish={() => {}}
      />,
    );

    const panel = screen.getByTestId("clinic-feedback");
    expect(panel.className).toContain("border-l-[3px]");
    expect(panel.textContent).toContain("Where it slipped");
    expect(panel.textContent).toContain("What likely happened.");
    fireEvent.click(screen.getByRole("button", { name: /Ask Tutor/i }));
    expect(onAskTutor).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });

  it("renders daily XP glide and hover-preloaded Next Step momentum on Multistep & Clinic completions", () => {
    const now = Date.now();
    const state = createInitialState(now);
    const task = generateMultistepTask("ms-t1-integer-elevation-shift", 11)!;

    const { unmount } = render(
      <MultistepCompletionView
        state={state}
        task={task}
        completion={{
          xpEarned: 35,
          cleanParts: 3,
          accuracyPct: 100,
          assisted: false,
          fireCreditedNodeIds: [],
          fireDetails: [],
        }}
        onFreshVariation={() => {}}
      />,
    );

    expect(screen.getByTestId("multistep-complete")).toBeTruthy();
    expect(screen.getByTestId("completion-daily-progress").textContent).toContain("35 / 50 XP");
    const msNext = screen.getByTestId("completion-next-step");
    fireEvent.pointerEnter(msNext);
    expect(prefetchSpy).toHaveBeenCalled();
    unmount();

    prefetchSpy.mockClear();
    const clinicProblem = generateClinicProblem("clinic-pemdas-left-to-right", 11)!;
    render(
      <ClinicCompletionView
        state={state}
        problem={clinicProblem}
        completion={{
          xpEarned: 25,
          accuracyPct: 100,
          spottedClean: true,
          repairedClean: true,
          fireCreditedNodeIds: [],
          fireDetails: [],
        }}
        onFreshVariation={() => {}}
      />,
    );

    expect(screen.getByTestId("clinic-complete")).toBeTruthy();
    expect(screen.getByTestId("completion-daily-progress").textContent).toContain("25 / 50 XP");
    const clinicNext = screen.getByTestId("completion-next-step");
    fireEvent.focus(clinicNext);
    expect(prefetchSpy).toHaveBeenCalled();
  });
});
