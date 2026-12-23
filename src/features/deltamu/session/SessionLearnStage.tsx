"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown, PenTool } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { ConceptLab } from "../ConceptLab";
import { ConceptLabCompactProvider } from "../ConceptLabShell";
import { hasConceptLab } from "../conceptLabMath";
import { getKnowledgePoints } from "../curriculumEnrichment";
import { DOMAIN_LABELS } from "../graph";
import { LessonDiagram } from "../LessonDiagram";
import type { InterludeStage } from "../lessonStages";
import { MathWorkbench, ScratchpadToggle, WorkbenchLayout } from "../MathWorkbench";
import { QuickCheck } from "../QuickCheck";
import type { KnowledgeNode } from "../types";
import type { WorkbenchPrefs, WorkbenchTab } from "../workbenchPrefs";
import { WorkedExampleCard } from "../WorkedExampleCard";
import { CommonTrapCallout, StudioHud, type StudioMobileAction } from "./SessionChrome";

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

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
      spacing="space-y-5"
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
      <section className="mx-auto w-full min-w-0 max-w-[660px] rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)] sm:p-7">
        {/* Compact Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--muted)]">
              Unit {ROMAN[node.tier] ?? node.tier} · {DOMAIN_LABELS[node.domain]}
            </p>
            <h1 className="atelier-serif mt-0.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-[1.85rem]">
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

        {/* Core Idea + Formula (compact so Worked Example #1 stays immediately above the fold) */}
        <div className="mt-4 min-w-0 space-y-3 border-t border-[var(--hairline)] pt-4">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
            Core Idea
          </p>
          <p className="text-[15px] leading-relaxed text-[var(--ink)]">
            <MathText text={node.idea} />
          </p>
          {node.formula ? (
            <div className="min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/50 px-4 py-2.5 text-center text-base text-[var(--ink)]">
              <MathText text={`$$${node.formula}$$`} />
            </div>
          ) : null}
        </div>

        {/* Worked Example #1 — Immediately Above the Fold */}
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
              Point 1 of 3 · Worked Example
            </h2>
            <span className="font-mono text-[11px] text-[var(--muted)]">
              Points 2 &amp; 3 unlock as you practice
            </span>
          </div>
          <WorkedExampleCard
            key={kp1?.workedExample.title ?? node.workedExamples[0].title}
            example={kp1?.workedExample ?? node.workedExamples[0]}
            kicker={`Example 1 · ${kp1?.title ?? node.workedExamples[0].title}`}
            initialView="step"
          />
          <CommonTrapCallout trap={kp1?.commonTrap} />
        </div>

        <QuickCheck key={node.id} nodeId={node.id} />

        {/* Calm Collapsible Visual Companion (never hijacks above-the-fold teaching) */}
        {hasConceptLab(node.id) ? (
          <details
            data-testid="learn-visual-lab-disclosure"
            className="group mt-5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/50"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-sm font-medium text-[var(--ink)] outline-none transition-colors hover:text-[var(--accent-text)] focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
              <span>Explore visually</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-normal text-[var(--muted)]">
                <span>Interactive diagram</span>
                <ChevronDown
                  className="h-4 w-4 transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </span>
            </summary>
            <div className="border-t border-[var(--hairline)] px-3 pb-3 pt-1">
              <ConceptLabCompactProvider value={true}>
                <ConceptLab key={node.id} nodeId={node.id} />
              </ConceptLabCompactProvider>
            </div>
          </details>
        ) : node.diagram ? (
          <div className="mt-5">
            <LessonDiagram diagram={node.diagram} />
          </div>
        ) : null}

        {/* Subtle, tier-appropriate Calculus connection (omitted on Units I–III Foundations/Fractions/Ratios) */}
        {node.calculusBridge && node.tier >= 4 ? (
          <p
            data-testid="learn-calculus-note"
            className="mt-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/40 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--muted)]"
          >
            <span className="mr-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink)]">
              {node.tier >= 9 ? "Calculus connection" : "Looking ahead"}
            </span>
            <MathText text={node.calculusBridge} />
          </p>
        ) : null}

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
                <span>Paper-first desk view</span>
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
              <MathText text={kp2?.title ?? "Core Worked Example"} />
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              <MathText text={kp2?.intuition ?? node.title} />
            </p>
            <div className="mt-5 min-w-0">
              <WorkedExampleCard example={example} kicker={`Example 2 · ${example.title}`} initialView="step" />
            </div>
            <CommonTrapCallout trap={kp2?.commonTrap} />
          </>
        ) : (
          <>
            <p className="text-xs font-medium text-[var(--muted)]">Point 3 of 3 · Mastery</p>
            <h1 className="atelier-serif mt-1.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              <MathText text={kp3?.title ?? "Final Mastery Check"} />
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              <MathText text={kp3?.intuition ?? node.idea} />
            </p>
            {kp3?.workedExample ? (
              <div className="mt-5 min-w-0">
                <WorkedExampleCard
                  example={kp3.workedExample}
                  kicker={`Example 3 · ${kp3.workedExample.title}`}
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
