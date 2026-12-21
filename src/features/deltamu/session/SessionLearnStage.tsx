"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, PenTool } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { ConceptLab } from "../ConceptLab";
import { hasConceptLab } from "../conceptLabMath";
import { getKnowledgePoints } from "../curriculumEnrichment";
import { LessonDiagram } from "../LessonDiagram";
import type { InterludeStage } from "../lessonStages";
import { MathWorkbench, ScratchpadToggle, WorkbenchLayout } from "../MathWorkbench";
import { QuickCheck } from "../QuickCheck";
import type { KnowledgeNode } from "../types";
import type { WorkbenchPrefs, WorkbenchTab } from "../workbenchPrefs";
import { WorkedExampleCard } from "../WorkedExampleCard";
import { CommonTrapCallout, StudioHud, type StudioMobileAction } from "./SessionChrome";

interface SharedStageProps {
  node: KnowledgeNode;
  masteryPct: number;
  scratchpadOpen: boolean;
  scratchpadPaper: WorkbenchPrefs["paper"];
  workbenchTab: WorkbenchTab;
  onScratchpadPaperChange: (paper: WorkbenchPrefs["paper"]) => void;
  onWorkbenchTabChange: (tab: WorkbenchTab) => void;
  onToggleScratchpad: () => void;
  onCloseScratchpad: () => void;
  onApplyStepAnswer: (answer: string) => void;
}

export function SessionLearnStage({
  node,
  masteryPct,
  scratchpadOpen,
  scratchpadPaper,
  workbenchTab,
  onScratchpadPaperChange,
  onWorkbenchTabChange,
  onToggleScratchpad,
  onCloseScratchpad,
  onApplyStepAnswer,
  onStartPractice,
}: SharedStageProps & { onStartPractice: () => void }) {
  const kps = getKnowledgePoints(node.id);
  const kp1 = kps?.[0];
  const learnMobileActions: StudioMobileAction[] = [
    {
      id: "scratchpad",
      label: scratchpadOpen ? "Hide Scratchpad" : "Scratchpad",
      icon: <PenTool className="h-3.5 w-3.5 shrink-0" aria-hidden />,
      active: scratchpadOpen,
      onClick: onToggleScratchpad,
    },
  ];

  return (
    <WorkbenchLayout
      open={scratchpadOpen}
      spacing="space-y-6"
      workbench={
        <MathWorkbench
          paper={scratchpadPaper}
          onPaperChange={onScratchpadPaperChange}
          problemKey={`learn:${node.id}`}
          tab={workbenchTab}
          onTabChange={onWorkbenchTabChange}
          onUseAnswer={onApplyStepAnswer}
          reference={node}
          labNodeId={node.id}
        />
      }
      onClose={onCloseScratchpad}
      header={
        <StudioHud
          progressPct={masteryPct}
          desktopActions={
            <ScratchpadToggle pressed={scratchpadOpen} onClick={onToggleScratchpad} />
          }
          mobileActions={learnMobileActions}
        />
      }
    >
      <section className="mx-auto w-full min-w-0 max-w-[660px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--muted)]">
              Tier {node.tier} · Learn
            </p>
            <h1 className="atelier-serif mt-1 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              {node.title}
            </h1>
          </div>
          <button
            type="button"
            onClick={onStartPractice}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Start Practice</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="mt-5 min-w-0 space-y-3.5 border-t border-[var(--hairline)] pt-5">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
            Core Idea
          </p>
          <p className="text-[15px] leading-relaxed text-[var(--ink)]">
            <MathText text={node.idea} />
          </p>
          {node.calculusBridge ? (
            <div className="min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/70 p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--ochre)]">
                Why Calculus needs this
              </p>
              <p className="mt-1 min-w-0 max-w-full text-sm leading-relaxed text-[var(--muted)]">
                <MathText text={node.calculusBridge} />
              </p>
            </div>
          ) : null}
          {node.formula ? (
            <div className="min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/50 px-4 py-3 text-center text-base text-[var(--ink)]">
              <MathText text={`$$${node.formula}$$`} />
            </div>
          ) : null}
          {hasConceptLab(node.id) ? (
            <ConceptLab key={node.id} nodeId={node.id} />
          ) : node.diagram ? (
            <LessonDiagram diagram={node.diagram} />
          ) : null}
        </div>

        <div className="mt-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              Point 1 of 3 · Warm-up Example
            </h2>
            <span className="font-mono text-[11px] text-[var(--muted)]">
              Points 2 &amp; 3 unlock as you drill
            </span>
          </div>
          <WorkedExampleCard
            key={kp1?.workedExample.title ?? node.workedExamples[0].title}
            example={kp1?.workedExample ?? node.workedExamples[0]}
            kicker={`Point 1 · ${kp1?.title ?? node.workedExamples[0].title}`}
            initialView="step"
          />
          <CommonTrapCallout trap={kp1?.commonTrap} />
        </div>

        <QuickCheck key={node.id} nodeId={node.id} />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-5">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={`/mentor?topic=${encodeURIComponent(node.id)}`}
              className="inline-flex min-h-10 items-center text-xs font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)]"
            >
              Ask AI Mentor
            </Link>
            {node.lessonSlug ? (
              <Link
                href={`/learn/${node.lessonSlug}`}
                className="inline-flex min-h-10 items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden />
                <span>Prefer the paper-first desk sitting?</span>
              </Link>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onStartPractice}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Start Practice</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </section>
    </WorkbenchLayout>
  );
}

export function SessionInterludeStage({
  node,
  masteryPct,
  interludeStage,
  scratchpadOpen,
  scratchpadPaper,
  workbenchTab,
  onScratchpadPaperChange,
  onWorkbenchTabChange,
  onToggleScratchpad,
  onCloseScratchpad,
  onApplyStepAnswer,
  onContinueInterlude,
}: SharedStageProps & {
  interludeStage: InterludeStage;
  onContinueInterlude: () => void;
}) {
  const kps = getKnowledgePoints(node.id);
  const kp2 = kps?.[1];
  const kp3 = kps?.[2];
  const example = kp2?.workedExample ?? node.workedExamples[1];
  const interludeMobileActions: StudioMobileAction[] = [
    {
      id: "scratchpad",
      label: scratchpadOpen ? "Hide Scratchpad" : "Scratchpad",
      icon: <PenTool className="h-3.5 w-3.5 shrink-0" aria-hidden />,
      active: scratchpadOpen,
      onClick: onToggleScratchpad,
    },
  ];

  return (
    <WorkbenchLayout
      open={scratchpadOpen}
      spacing="space-y-5"
      workbench={
        <MathWorkbench
          paper={scratchpadPaper}
          onPaperChange={onScratchpadPaperChange}
          problemKey={`interlude:${node.id}:${interludeStage}`}
          tab={workbenchTab}
          onTabChange={onWorkbenchTabChange}
          onUseAnswer={onApplyStepAnswer}
          reference={node}
          labNodeId={node.id}
        />
      }
      onClose={onCloseScratchpad}
      header={
        <StudioHud
          progressPct={masteryPct}
          desktopActions={
            <ScratchpadToggle pressed={scratchpadOpen} onClick={onToggleScratchpad} />
          }
          mobileActions={interludeMobileActions}
        />
      }
    >
      <section className="mx-auto w-full min-w-0 max-w-[660px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8">
        {interludeStage === 2 ? (
          <>
            <p className="text-xs font-medium text-[var(--muted)]">Point 2 of 3 · Core</p>
            <h1 className="atelier-serif mt-1.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              {kp2?.title ?? "Core Worked Example"}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              <MathText text={kp2?.intuition ?? node.title} />
            </p>
            <div className="mt-5 min-w-0">
              <WorkedExampleCard example={example} kicker={`Point 2 · ${example.title}`} initialView="step" />
            </div>
            <CommonTrapCallout trap={kp2?.commonTrap} />
          </>
        ) : (
          <>
            <p className="text-xs font-medium text-[var(--muted)]">Point 3 of 3 · Mastery</p>
            <h1 className="atelier-serif mt-1.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              {kp3?.title ?? "Final Mastery Check"}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              <MathText text={kp3?.intuition ?? node.idea} />
            </p>
            {kp3?.workedExample ? (
              <div className="mt-5 min-w-0">
                <WorkedExampleCard
                  example={kp3.workedExample}
                  kicker={`Point 3 · ${kp3.workedExample.title}`}
                  initialView="step"
                />
              </div>
            ) : null}
            <CommonTrapCallout trap={kp3?.commonTrap} />
            {node.formula ? (
              <div className="mt-4 min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/60 px-4 py-3 text-center text-base text-[var(--ink)]">
                <MathText text={`$${node.formula}$`} />
              </div>
            ) : null}
          </>
        )}
        <div className="mt-7 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={onContinueInterlude}
            className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>
              {interludeStage === 2 ? "Continue to Core Practice" : "Start Mastery Check"}
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
          </button>
        </div>
      </section>
    </WorkbenchLayout>
  );
}
