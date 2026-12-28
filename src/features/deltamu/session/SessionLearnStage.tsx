"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, PenTool, SlidersHorizontal } from "lucide-react";
import { MathText } from "@/features/stem/desk/StemMath";
import { prefetchStudyTopic, scheduleIdlePrefetch } from "../adaptivePrefetch";
import { FormulaClauses } from "../FormulaClauses";
import { ConceptLab, preloadConceptLab } from "../ConceptLab";
import { ConceptLabCompactProvider } from "../ConceptLabShell";
import { hasConceptLab } from "../conceptLabRegistry";
import { useKnowledgePoints } from "../enrichmentLoader";
import { DOMAIN_LABELS } from "../graph";
import { LessonDiagram } from "../LessonDiagram";
import type { InterludeStage } from "../lessonStages";
import { MathWorkbench, ScratchpadToggle, WorkbenchLayout } from "../MathWorkbench";
import type { KnowledgeNode } from "../types";
import type { WorkbenchDockHeight, WorkbenchPrefs, WorkbenchSide, WorkbenchTab } from "../workbenchPrefs";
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
  splitPct?: number;
  onSplitPctChange?: (pct: number) => void;
  side?: WorkbenchSide;
  onToggleSide?: () => void;
  dockHeight?: WorkbenchDockHeight;
  onDockHeightChange?: (height: WorkbenchDockHeight) => void;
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
  splitPct,
  onSplitPctChange,
  side,
  onToggleSide,
  dockHeight,
  onDockHeightChange,
  onStartPractice,
  nextNodeId,
}: SharedStageProps & { onStartPractice: () => void; nextNodeId?: string }) {
  const [visualExpanded, setVisualExpanded] = useState(false);
  const [visualOpen, setVisualOpen] = useState(false);
  const visualDetailsRef = useRef<HTMLDetailsElement | null>(null);
  const labAvailable = hasConceptLab(node.id);
  const kps = useKnowledgePoints(node.id);

  const handleTryVisual = () => {
    preloadConceptLab(node.id);
    const details = visualDetailsRef.current;
    const nextOpen = !visualOpen;
    if (details) {
      details.open = nextOpen;
    }
    setVisualOpen(nextOpen);
    if (nextOpen) {
      setVisualExpanded(true);
      if (details && typeof details.scrollIntoView === "function") {
        details.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  };

  // Warm current topic (generator + enrichment + Concept Lab + transfer) & next queued topic while reading Learn card.
  useEffect(() => {
    return scheduleIdlePrefetch(
      () => {
        prefetchStudyTopic(node.id, { includeLab: true, includeTransfer: true });
        if (nextNodeId && nextNodeId !== node.id) {
          prefetchStudyTopic(nextNodeId, { includeLab: true });
        }
      },
      { dwellMs: 350 },
    );
  }, [nextNodeId, node.id]);
  const kp1 = kps?.[0];
  const spreadActive = visualOpen && labAvailable && !scratchpadOpen;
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
      splitPct={splitPct}
      onSplitPctChange={onSplitPctChange}
      side={side}
      onToggleSide={onToggleSide}
      dockHeight={dockHeight}
      onDockHeightChange={onDockHeightChange}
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
      <section
        data-testid="learn-stage-sheet"
        data-learn-spread={spreadActive ? "two-col" : "single"}
        className={[
          "atelier-hero-sheet malex-sheet-swap mx-auto w-full min-w-0 border-t-2 border-t-[color-mix(in_srgb,var(--accent)_52%,var(--hairline))] p-5 transition-[max-width] duration-200 sm:p-8",
          spreadActive ? "max-w-[660px] xl:max-w-[1180px]" : "max-w-[660px] xl:max-w-[720px]",
        ].join(" ")}
      >
        <div
          className={
            spreadActive
              ? "xl:grid xl:grid-cols-[minmax(0,52fr)_minmax(0,48fr)] xl:items-start xl:gap-8"
              : ""
          }
        >
        <div className="min-w-0">
        {/* Compact Plain Header */}
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--muted)]">
            Unit {node.tier} · {DOMAIN_LABELS[node.domain]}
          </p>
          <h1 className="atelier-serif mt-0.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-[1.85rem]">
            {node.title}
          </h1>
        </div>

        {/* Core Idea + Formula */}
        <div className="mt-4 min-w-0 space-y-3 border-t border-[var(--hairline)] pt-4">
          <p className="text-[15px] leading-relaxed text-[var(--ink)]">
            <MathText text={node.idea} />
          </p>
          {node.formula ? (
            <div className="min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--shelf)] px-4 py-3.5 text-center text-base text-[var(--ink)]">
              <FormulaClauses formula={node.formula} display className="flex min-w-0 flex-wrap items-baseline justify-center gap-x-5 gap-y-2 text-base text-[var(--ink)]" />
            </div>
          ) : null}
        </div>

        {/* Single Crisp Worked Example */}
        <div className="mt-5 space-y-2.5">
          <h2 className="text-xs font-medium uppercase tracking-[0.12em] text-[var(--muted)]">
            Worked Example
          </h2>
          <WorkedExampleCard
            key={kp1?.workedExample.title ?? node.workedExamples[0].title}
            example={kp1?.workedExample ?? node.workedExamples[0]}
            kicker={kp1?.title ?? node.workedExamples[0].title}
            initialView="step"
          />
        </div>

        {/* Primary CTA + 1-Tap Try Visual Pill + Clean Ask Tutor Alignment */}
        <div
          data-testid="learn-cta-bar"
          className="mt-6 flex flex-wrap items-center justify-between gap-2.5 sm:flex-nowrap sm:gap-3"
        >
          <button
            type="button"
            onClick={onStartPractice}
            onPointerEnter={() =>
              prefetchStudyTopic(node.id, { includeLab: true, includeTransfer: true })
            }
            onFocus={() =>
              prefetchStudyTopic(node.id, { includeLab: true, includeTransfer: true })
            }
            className="atelier-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-[var(--sheet-shadow)] transition-colors hover:bg-[var(--accent-hover)] sm:w-auto sm:shrink-0"
          >
            <span>Start Practice</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </button>

          <div className="flex w-full items-center justify-between gap-2 sm:flex-1 sm:justify-between">
            {labAvailable ? (
              <button
                type="button"
                data-testid="learn-try-visual-btn"
                aria-expanded={visualOpen}
                aria-controls="learn-visual-lab-disclosure"
                onPointerEnter={() => preloadConceptLab(node.id)}
                onFocus={() => preloadConceptLab(node.id)}
                onClick={handleTryVisual}
                className={
                  visualOpen
                    ? "atelier-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[color-mix(in_srgb,var(--accent)_40%,var(--hairline))] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)] transition-colors sm:min-h-12"
                    : "atelier-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/75 px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50 hover:text-[var(--accent-text)] sm:min-h-12"
                }
              >
                <SlidersHorizontal
                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                  aria-hidden
                />
                <span>{visualOpen ? "Hide Visual" : "Try Visual"}</span>
              </button>
            ) : (
              <span className="hidden sm:block" aria-hidden="true" />
            )}

            <Link
              href={`/mentor?topic=${encodeURIComponent(node.id)}`}
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] px-2 text-xs font-medium text-[var(--muted)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:decoration-[var(--accent)] sm:ml-auto sm:min-h-10 tablet-touch:min-h-11"
            >
              Ask Tutor
            </Link>
          </div>
        </div>

        </div>

        {/* Optional Calm Disclosures: Common Mistake & Visual (elevates to Right Spread Column at xl: on Try Visual) */}
        <div
          data-testid="learn-spread-secondary"
          className={
            spreadActive
              ? "mt-5 space-y-3 border-t border-[var(--hairline)] pt-4 xl:mt-0 xl:border-t-0 xl:border-l xl:pt-0 xl:pl-8 xl:[&_svg]:max-h-[300px]"
              : "mt-5 space-y-2 border-t border-[var(--hairline)] pt-4"
          }
        >
          {kp1?.commonTrap ? (
            <details
              data-testid="learn-common-mistake-disclosure"
              open={spreadActive ? true : undefined}
              className="group rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/40"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
                <span>Common mistake to avoid</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <div className="border-t border-[var(--hairline)] px-3.5 pb-3.5 pt-1">
                <CommonTrapCallout trap={kp1.commonTrap} />
              </div>
            </details>
          ) : null}

          {labAvailable ? (
            <details
              id="learn-visual-lab-disclosure"
              ref={visualDetailsRef}
              data-testid="learn-visual-lab-disclosure"
              onToggle={(event) => {
                const open = event.currentTarget.open;
                setVisualOpen(open);
                if (open) setVisualExpanded(true);
              }}
              className="group rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/40"
            >
              <summary
                onPointerEnter={() => preloadConceptLab(node.id)}
                onFocus={() => preloadConceptLab(node.id)}
                className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-xs font-medium text-[var(--muted)] outline-none transition-colors hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden"
              >
                <span>Explore visually</span>
                <span className="inline-flex items-center gap-1.5 font-normal text-[var(--muted)]">
                  <span>Interactive visual</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                </span>
              </summary>
              <div className="border-t border-[var(--hairline)] px-3 pb-3 pt-1">
                {visualExpanded ? (
                  <ConceptLabCompactProvider value={true}>
                    <ConceptLab key={node.id} nodeId={node.id} />
                  </ConceptLabCompactProvider>
                ) : null}
              </div>
            </details>
          ) : node.diagram ? (
            <div className="pt-1">
              <LessonDiagram diagram={node.diagram} />
            </div>
          ) : null}

          {/* Calculus connection only on Units 7–9 */}
          {node.calculusBridge && node.tier >= 7 ? (
            <p
              data-testid="learn-calculus-note"
              className="rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/40 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--muted)]"
            >
              <span className="mr-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--ink)]">
                {node.tier >= 9 ? "Calculus connection" : "Looking ahead"}
              </span>
              <MathText text={node.calculusBridge} />
            </p>
          ) : null}
        </div>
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
  splitPct,
  onSplitPctChange,
  side,
  onToggleSide,
  dockHeight,
  onDockHeightChange,
  onContinueInterlude,
}: SharedStageProps & {
  interludeStage: InterludeStage;
  onContinueInterlude: () => void;
}) {
  const kps = useKnowledgePoints(node.id);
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
      splitPct={splitPct}
      onSplitPctChange={onSplitPctChange}
      side={side}
      onToggleSide={onToggleSide}
      dockHeight={dockHeight}
      onDockHeightChange={onDockHeightChange}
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
      <section className="atelier-hero-sheet malex-sheet-swap mx-auto w-full min-w-0 max-w-[660px] border-t-2 border-t-[color-mix(in_srgb,var(--accent)_52%,var(--hairline))] p-6 sm:p-8">
        {interludeStage === 2 ? (
          <>
            <p className="text-xs font-medium text-[var(--muted)]">Step 2 of 3 · Next Idea</p>
            <h1 className="atelier-serif mt-1.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              <MathText text={kp2?.title ?? "Next Worked Example"} />
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              <MathText text={kp2?.intuition ?? node.title} />
            </p>
            <div className="mt-5 min-w-0">
              <WorkedExampleCard example={example} kicker={example.title} initialView="step" />
            </div>
            {kp2?.commonTrap ? (
              <details className="group mt-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/40">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-[var(--radius)] px-4 py-2 text-xs font-medium text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
                  <span>Common mistake to avoid</span>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="border-t border-[var(--hairline)] px-3.5 pb-3.5 pt-1">
                  <CommonTrapCallout trap={kp2.commonTrap} />
                </div>
              </details>
            ) : null}
          </>
        ) : (
          <>
            <p className="text-xs font-medium text-[var(--muted)]">Step 3 of 3 · Final Check</p>
            <h1 className="atelier-serif mt-1.5 text-2xl font-normal tracking-tight text-[var(--ink)] sm:text-3xl">
              <MathText text={kp3?.title ?? "Final Practice"} />
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              <MathText text={kp3?.intuition ?? node.idea} />
            </p>
            {kp3?.workedExample ? (
              <div className="mt-5 min-w-0">
                <WorkedExampleCard
                  example={kp3.workedExample}
                  kicker={kp3.workedExample.title}
                  initialView="step"
                />
              </div>
            ) : null}
            {kp3?.commonTrap ? (
              <details className="group mt-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/40">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-[var(--radius)] px-4 py-2 text-xs font-medium text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] [&::-webkit-details-marker]:hidden">
                  <span>Common mistake to avoid</span>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="border-t border-[var(--hairline)] px-3.5 pb-3.5 pt-1">
                  <CommonTrapCallout trap={kp3.commonTrap} />
                </div>
              </details>
            ) : null}
            {node.formula ? (
              <div className="mt-4 min-w-0 max-w-full overflow-x-auto rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/60 px-4 py-3 text-center text-base text-[var(--ink)]">
                <FormulaClauses formula={node.formula} className="flex min-w-0 flex-wrap items-baseline justify-center gap-x-5 gap-y-2 text-base text-[var(--ink)]" />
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
              {interludeStage === 2 ? "Continue Practice" : "Start Final Check"}
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
          </button>
        </div>
      </section>
    </WorkbenchLayout>
  );
}
