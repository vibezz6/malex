"use client";

import Link from "next/link";
import { MathText } from "@/features/stem/desk/StemMath";
import { Swords } from "lucide-react";
import { TierSingularity, TopicPreview } from "./CommandVisuals";
import { computeOperativeProfile } from "./operative";
import { getNextReadySentinel, SENTINEL_BOSS_SEGMENTS, SENTINEL_CREST_XP } from "./sentinels";
import { getFrontierNodes, getNode, KNOWLEDGE_GRAPH } from "./graph";
import { pickFrontierLabMissionTarget } from "./labMissionRegistry";
import { computeMasterySpine } from "./masterySpine";
import {
  computeTransferBridgeSummary,
  getCalculusBridgesForNode,
  getTransferCatalogForNode,
  isBridgeCompleted,
  isTransferCompleted,
} from "./transferRegistry";
import { getTierUnlockSummary } from "./unlocks";
import { activeMistakeSlips } from "./storage";
import { buildComebackPlan, buildTaskFeed, getDailyStats, summarizeDailyQueue } from "./taskFeed";
import type { KnowledgeNode, TaskItem } from "./types";
import { useDeltaMuState } from "./useDeltaMuState";

const DAILY_XP_GOALS = [15, 30, 50, 75, 100] as const;

interface HeroMission {
  eyebrow: string;
  tone: "accent" | "ochre" | "ok";
  title: string;
  subtitle: string;
  estMinutes: number | null;
  visualNode: KnowledgeNode | undefined;
  href: string;
  ctaLabel: string;
  secondaryHref: string | null;
  secondaryLabel: string | null;
  taskId: string | null;
  nodeId: string | null;
}

function nextDailyGoal(current: number): number {
  const index = DAILY_XP_GOALS.indexOf(current as (typeof DAILY_XP_GOALS)[number]);
  if (index === -1) return DAILY_XP_GOALS[0];
  return DAILY_XP_GOALS[(index + 1) % DAILY_XP_GOALS.length]!;
}

function cleanTaskTitle(task: TaskItem): string {
  return task.title.replace(/^(Repair|Review):\s*/, "");
}

function buildLaterQueue(tasks: TaskItem[], hero: HeroMission): TaskItem[] {
  const seenHrefs = new Set<string>([hero.href]);
  const seenNodes = new Set<string>(hero.nodeId ? [hero.nodeId] : []);
  const result: TaskItem[] = [];

  for (const task of tasks) {
    if (hero.taskId && task.id === hero.taskId) continue;
    if (seenHrefs.has(task.href)) continue;
    if (task.nodeId && seenNodes.has(task.nodeId)) continue;
    seenHrefs.add(task.href);
    if (task.nodeId) seenNodes.add(task.nodeId);
    result.push(task);
    if (result.length >= 3) break;
  }

  return result;
}

function resolveHeroMission(
  tasks: TaskItem[],
  frontier: KnowledgeNode[],
  openSlipCount: number,
  firstSlipNode: KnowledgeNode | undefined,
  focus: ReturnType<typeof summarizeDailyQueue>["focus"],
  diagnosticCompleted: boolean,
): HeroMission {
  const featured = tasks[0];
  const featuredNode = featured?.nodeId ? getNode(featured.nodeId) : undefined;

  if (focus === "slip-repair" && featured?.badge !== "Needs Repair") {
    const countLabel = openSlipCount === 1 ? "1 open mistake" : `${openSlipCount} open mistakes`;
    return {
      eyebrow: firstSlipNode ? `REPAIR · TIER ${firstSlipNode.tier}` : "REPAIR",
      tone: "ochre",
      title: firstSlipNode ? `Repair ${firstSlipNode.title}` : "Slip Repair",
      subtitle: `Clear ${countLabel} unassisted to lock in mastery.`,
      estMinutes: Math.max(3, openSlipCount * 3),
      visualNode: firstSlipNode ?? frontier[0],
      href: "/session/slips",
      ctaLabel: "Start Repair →",
      secondaryHref: firstSlipNode ? `/notebook?node=${firstSlipNode.id}` : "/review",
      secondaryLabel: firstSlipNode ? "Open in Codex" : "View Review Queue",
      taskId: null,
      nodeId: firstSlipNode?.id ?? null,
    };
  }

  if (!featured) {
    const fallbackNode = frontier[0];
    return {
      eyebrow: "ALL CAUGHT UP",
      tone: "ok",
      title: "Queue is clear",
      subtitle: "Explore the curriculum map or take a quick mixed mastery check.",
      estMinutes: null,
      visualNode: fallbackNode,
      href: "/map",
      ctaLabel: "Explore Map →",
      secondaryHref: "/session/quiz",
      secondaryLabel: "Mixed Check",
      taskId: null,
      nodeId: null,
    };
  }

  if (featured.kind === "diagnostic") {
    const startNode = frontier[0];
    return {
      eyebrow: "PLACEMENT",
      tone: "accent",
      title: "Placement Diagnostic",
      subtitle: "Skip what you already know and jump straight to your frontier.",
      estMinutes: featured.estMinutes,
      visualNode: startNode,
      href: featured.href,
      ctaLabel: "Start →",
      secondaryHref: startNode ? `/notebook?node=${startNode.id}` : null,
      secondaryLabel: startNode ? "Open in Codex" : null,
      taskId: featured.id,
      nodeId: null,
    };
  }

  if (featured.kind === "review") {
    const isRepair = featured.badge === "Needs Repair";
    return {
      eyebrow: isRepair
        ? featuredNode
          ? `REPAIR · TIER ${featuredNode.tier}`
          : "REPAIR"
        : featuredNode
          ? `REVIEW · TIER ${featuredNode.tier}`
          : "REVIEW",
      tone: isRepair ? "ochre" : "accent",
      title: featuredNode?.title ?? cleanTaskTitle(featured),
      subtitle: featuredNode?.idea ?? featured.subtitle,
      estMinutes: featured.estMinutes,
      visualNode: featuredNode ?? frontier[0],
      href: featured.href,
      ctaLabel: isRepair ? "Start Repair →" : "Start Review →",
      secondaryHref: featuredNode ? `/notebook?node=${featuredNode.id}` : "/review",
      secondaryLabel: featuredNode ? "Open in Codex" : "All Reviews",
      taskId: featured.id,
      nodeId: featuredNode?.id ?? null,
    };
  }

  if (featured.kind === "quiz") {
    return {
      eyebrow: "REVIEW · MIXED CHECK",
      tone: "accent",
      title: "Mixed Mastery Check",
      subtitle: featured.subtitle,
      estMinutes: featured.estMinutes,
      visualNode: frontier[0],
      href: featured.href,
      ctaLabel: "Start →",
      secondaryHref: "/review",
      secondaryLabel: "View Review Queue",
      taskId: featured.id,
      nodeId: null,
    };
  }

  const lessonNode = featuredNode ?? frontier[0];
  return {
    eyebrow: lessonNode ? `UP NEXT · TIER ${lessonNode.tier}` : "UP NEXT",
    tone: "accent",
    title: lessonNode?.title ?? featured.title,
    subtitle: lessonNode?.idea ?? featured.subtitle,
    estMinutes: featured.estMinutes,
    visualNode: lessonNode,
    href: featured.href,
    ctaLabel: "Start Lesson →",
    secondaryHref: lessonNode
      ? `/notebook?node=${lessonNode.id}`
      : diagnosticCompleted
        ? null
        : "/diagnostic",
    secondaryLabel: lessonNode
      ? "Open in Codex"
      : diagnosticCompleted
        ? null
        : "Take Placement",
    taskId: featured.id,
    nodeId: lessonNode?.id ?? null,
  };
}

export function TodayFeedClient() {
  const { state, ready, syncMode, retrySync, commitState } = useDeltaMuState();
  const now = ready ? Date.now() : 0;

  if (!ready) {
    return <div className="mx-auto min-h-[70vh] max-w-2xl" aria-busy="true" />;
  }

  const stats = getDailyStats(state, now);
  const tasks = buildTaskFeed(state, now);
  const summary = summarizeDailyQueue(state, now);
  const comeback = buildComebackPlan(state, now);
  const frontier = getFrontierNodes(state.mastery);
  const openSlips = activeMistakeSlips(state);
  const readySentinel = getNextReadySentinel(state);
  const sentinelProfile = readySentinel ? computeOperativeProfile(state, now) : null;
  const firstSlipNode = openSlips[0] ? getNode(openSlips[0].nodeId) : undefined;

  const baseHero = resolveHeroMission(
    tasks,
    frontier,
    summary.openSlipCount,
    firstSlipNode,
    summary.focus,
    Boolean(state.diagnosticCompletedAt),
  );
  const hero: HeroMission =
    comeback && summary.focus !== "slip-repair"
      ? {
          eyebrow:
            comeback.daysAway >= 3
              ? `WELCOME BACK · ${comeback.daysAway}D AWAY`
              : "2-MIN FIRE RESET",
          tone: "accent",
          title: "2-Minute FIRe Reset",
          subtitle: `No backlog wall — ${comeback.nodeIds.length} high-leverage problems implicitly refresh ${comeback.totalSkillsRefreshed} decaying ${comeback.totalSkillsRefreshed === 1 ? "skill" : "skills"} at once.`,
          estMinutes: comeback.estMinutes,
          visualNode: getNode(comeback.nodeIds[0]!) ?? baseHero.visualNode,
          href: "/session/review?comeback=1",
          ctaLabel: "Start 2-Min Reset →",
          secondaryHref: baseHero.href !== "/session/review" ? baseHero.href : "/review",
          secondaryLabel: baseHero.href !== "/session/review" ? baseHero.title : "Inspect Review Queue",
          taskId: "task-interleaved-review",
          nodeId: comeback.nodeIds[0] ?? null,
        }
      : baseHero;
  const laterTasks = buildLaterQueue(tasks, hero);
  const spine = computeMasterySpine(state);
  const spineHref = spine.activeTier ? `/map?view=tree&spine=1&tier=${spine.activeTier.tier}` : "/map?view=tree&spine=1";
  const heroNode = hero.nodeId ? getNode(hero.nodeId) : undefined;
  const heroBridges = heroNode ? getCalculusBridgesForNode(heroNode.id) : [];
  const heroCalculusBridge =
    heroBridges.find((b) => !isBridgeCompleted(state, b.slug)) ?? heroBridges[0] ?? null;
  const heroCalculusBridgeDone =
    heroCalculusBridge !== null && isBridgeCompleted(state, heroCalculusBridge.slug);
  const heroTransferPack =
    heroNode && state.mastery[heroNode.id]?.status === "mastered"
      ? getTransferCatalogForNode(heroNode.id)
      : null;
  const heroTransferDone =
    heroTransferPack !== null && isTransferCompleted(state, heroTransferPack.nodeId);
  const transferSummary = computeTransferBridgeSummary(state);
  const depthChipTarget =
    transferSummary.masteredTransferHubs > 0 &&
    transferSummary.recommendedTransfer &&
    !transferSummary.recommendedTransfer.completed
      ? {
          kicker: "Transfer",
          label: transferSummary.recommendedTransfer.shortTitle,
          href: transferSummary.recommendedTransfer.href,
          cta: "Drill →",
        }
      : transferSummary.recommendedBridge && !transferSummary.recommendedBridge.completed
        ? {
            kicker: "Calc I Bridge",
            label: transferSummary.recommendedBridge.title,
            href: transferSummary.recommendedBridge.href,
            cta: "Try →",
          }
        : transferSummary.masteredTransferHubs > 0 && transferSummary.recommendedTransfer
          ? {
              kicker: "Transfer",
              label: transferSummary.recommendedTransfer.shortTitle,
              href: transferSummary.recommendedTransfer.href,
              cta: "Revisit →",
            }
          : transferSummary.recommendedBridge
            ? {
                kicker: "Calc I Bridge",
                label: transferSummary.recommendedBridge.title,
                href: transferSummary.recommendedBridge.href,
                cta: "Revisit →",
              }
            : null;
  const primaryLabCandidates = heroNode ? [heroNode, ...frontier] : frontier;
  const unlockedLabFallbacks = KNOWLEDGE_GRAPH.filter(
    (node) => getTierUnlockSummary(node.tier, state.mastery).isTierReached,
  );
  const frontierLabTarget = pickFrontierLabMissionTarget(
    primaryLabCandidates,
    state,
    unlockedLabFallbacks,
  );

  const dotToneClass =
    hero.tone === "ochre"
      ? "bg-[var(--ochre)]"
      : hero.tone === "ok"
        ? "bg-[var(--ok)]"
        : "bg-[var(--accent)]";

  return (
    <div className="mx-auto w-full max-w-2xl min-w-0 space-y-5 pb-10">
      <section
        aria-label="Up next"
        className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[var(--sheet-shadow)] sm:p-8"
      >
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 shrink-0 rounded-full ${dotToneClass}`} aria-hidden="true" />
          <p className="os-kicker text-[var(--muted)]">{hero.eyebrow}</p>
        </div>

        <h1 className="atelier-serif mt-2.5 text-3xl font-normal leading-[1.12] tracking-tight text-[var(--ink)] sm:text-[2.25rem]">
          {hero.title}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          {hero.estMinutes !== null ? (
            <>
              <span className="tabular font-mono text-xs text-[var(--muted)]">~{hero.estMinutes} min</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
            </>
          ) : null}
          <MathText text={hero.subtitle} />
        </p>

        {heroNode?.calculusBridge && heroNode.tier <= 8 ? (
          <div
            data-testid="today-calculus-link"
            className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/65 px-3 py-2 text-xs leading-relaxed text-[var(--muted)]"
          >
            <p className="min-w-0 flex-1">
              <span className="mr-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--accent-text)]">
                Calculus link
              </span>
              <MathText text={heroNode.calculusBridge} />
            </p>
            {heroCalculusBridge ? (
              <Link
                href={`/session/${heroCalculusBridge.calcNodeId}?mode=review&bridge=${encodeURIComponent(heroCalculusBridge.slug)}`}
                data-testid="today-calculus-bridge-link"
                title={heroCalculusBridge.title}
                className="shrink-0 font-mono text-[11px] font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
              >
                {heroCalculusBridgeDone ? "✓ Bridge →" : "Try Bridge →"}
              </Link>
            ) : null}
          </div>
        ) : null}

        {hero.visualNode ? (
          <div className="mt-6 flex min-w-0 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)] px-4 py-5">
            <div className="w-full max-w-[400px]">
              <TopicPreview node={hero.visualNode} plate />
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link
            href={hero.href}
            className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            {hero.ctaLabel}
          </Link>

          {hero.secondaryHref && hero.secondaryLabel ? (
            <Link
              href={hero.secondaryHref}
              className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--muted)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline"
            >
              {hero.secondaryLabel}
            </Link>
          ) : null}

          {heroTransferPack ? (
            <Link
              href={`/session/${heroTransferPack.nodeId}?mode=review&transfer=1`}
              data-testid="today-transfer-link"
              className="inline-flex min-h-11 items-center text-xs font-medium text-[var(--accent-text)] underline-offset-4 transition-colors hover:underline"
            >
              {heroTransferDone ? "✓ Structural Transfer →" : "Structural Transfer →"}
            </Link>
          ) : null}

          {!state.diagnosticCompletedAt && hero.href !== "/diagnostic" ? (
            <Link
              href="/diagnostic"
              className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--muted)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline"
            >
              Take Placement
            </Link>
          ) : null}
        </div>
      </section>

      <section
        aria-label="Today's goal"
        className="flex min-w-0 items-center gap-3.5 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3"
      >
        <span className="shrink-0 text-xs font-medium text-[var(--muted)]">Today&rsquo;s goal</span>
        <div
          className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--sunken)]"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={summary.xpProgressPct}
          aria-label="Daily XP goal progress"
        >
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${summary.xpProgressPct}%` }}
          />
        </div>
        <button
          type="button"
          onClick={() => {
            const nextGoal = nextDailyGoal(state.dailyGoalXp);
            commitState({ ...state, dailyGoalXp: nextGoal, updatedAt: Date.now() });
          }}
          title="Click to adjust daily XP goal"
          aria-label={`Daily goal ${summary.todayXp} of ${summary.dailyGoalXp} XP. Click to cycle target.`}
          className="tabular shrink-0 rounded-md px-2 py-1 font-mono text-xs text-[var(--muted)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)]"
        >
          <span className="font-semibold text-[var(--ink)]">{summary.todayXp}</span>
          <span> / {summary.dailyGoalXp} XP{summary.dailyGoalXp === 15 ? " · Spark" : ""}</span>
        </button>
      </section>

      <Link
        href={spineHref}
        data-testid="today-spine-pulse"
        aria-label="Foundations to Calculus 1 Mastery Spine progress"
        className="group flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-xs transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--surface-2)]/60"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
            Spine I–IX
          </span>
          <span className="min-w-0 truncate font-medium text-[var(--ink)]">
            {spine.activeTier
              ? `Tier ${spine.activeTier.roman} · ${spine.activeTier.shortLabel} (${spine.activeTier.mastered}/${spine.activeTier.total})`
              : "Foundations → Calculus 1 Complete"}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2.5">
          <span className="tabular font-mono text-[11px] text-[var(--muted)]">
            {spine.masteredNodes}/{spine.totalNodes}
          </span>
          <span className="font-medium text-[var(--accent-text)] group-hover:underline">
            Map →
          </span>
        </span>
      </Link>

      {frontierLabTarget ? (
        <Link
          href={`/labs?lab=${encodeURIComponent(frontierLabTarget.node.id)}`}
          data-testid="today-lab-mission-chip"
          aria-label={`Concept Lab mission for ${frontierLabTarget.node.shortTitle}`}
          className="group flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-xs transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--surface-2)]/60"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden />
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
              Lab Mission
            </span>
            <span className="min-w-0 truncate font-medium text-[var(--ink)]">
              {frontierLabTarget.node.shortTitle}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-2.5">
            <span className="tabular font-mono text-[11px] text-[var(--muted)]">
              {frontierLabTarget.completed}/{frontierLabTarget.total} Missions
            </span>
            <span className="font-medium text-[var(--accent-text)] group-hover:underline">
              Open →
            </span>
          </span>
        </Link>
      ) : null}

      {depthChipTarget ? (
        <Link
          href={depthChipTarget.href}
          data-testid="today-transfer-bridge-chip"
          aria-label={`${depthChipTarget.kicker}: ${depthChipTarget.label}`}
          className="group flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-2.5 text-xs transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--surface-2)]/60"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent-text)]">
              {depthChipTarget.kicker}
            </span>
            <span className="min-w-0 truncate font-medium text-[var(--ink)]">
              {depthChipTarget.label}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-2.5">
            <span className="tabular hidden font-mono text-[11px] text-[var(--muted)] sm:inline">
              {transferSummary.completedTransferHubs}/{transferSummary.totalTransferHubs} Hubs ·{" "}
              {transferSummary.completedBridges}/{transferSummary.totalBridges} Bridges
            </span>
            <span className="font-medium text-[var(--accent-text)] group-hover:underline">
              {depthChipTarget.cta}
            </span>
          </span>
        </Link>
      ) : null}

      {readySentinel && sentinelProfile ? (
        <section
          aria-label={`Tier ${readySentinel.sentinel.roman} Sentinel Boss Checkpoint`}
          className="min-w-0 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--ochre)_42%,var(--hairline))] bg-[var(--surface)] p-5 shadow-[var(--sheet-shadow)]"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--ochre)_45%,var(--hairline))] bg-[color-mix(in_srgb,var(--ochre)_12%,var(--surface))] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ochre)]">
                  <Swords className="h-3 w-3" aria-hidden />
                  <span>Tier {readySentinel.sentinel.roman} Sentinel Ready</span>
                </span>
                <span className="tabular font-mono text-[11px] text-[var(--muted)]">
                  {readySentinel.masteredCount}/{readySentinel.totalCount} mastered · +{SENTINEL_CREST_XP} XP Crest
                </span>
              </div>
              <h2 className="atelier-serif mt-2 text-xl font-normal tracking-tight text-[var(--ink)]">
                {readySentinel.sentinel.shortTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                {SENTINEL_BOSS_SEGMENTS}-segment closed-book synthesis boss · {readySentinel.sentinel.synthesisChallengeFocus}
              </p>
            </div>
            <div className="shrink-0">
              <TierSingularity
                activeTier={readySentinel.tier <= 9 ? readySentinel.tier : undefined}
                states={sentinelProfile.tierProgress.map((t) => t.state)}
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link
              href={readySentinel.href}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--radius)] bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              <Swords className="h-3.5 w-3.5" aria-hidden />
              <span>Challenge Tier {readySentinel.sentinel.roman} Sentinel →</span>
            </Link>
            <Link
              href="/map?view=tree"
              className="inline-flex min-h-10 items-center text-xs font-medium text-[var(--muted)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
            >
              View Skill Tree
            </Link>
          </div>
        </section>
      ) : null}

      {laterTasks.length > 0 ? (
        <section aria-label="Later today" className="min-w-0 space-y-2.5 pt-1">
          <h2 className="os-kicker px-1 text-[var(--muted)]">Later today</h2>
          <ul className="space-y-2">
            {laterTasks.map((task) => (
              <li key={task.id}>
                <Link
                  href={task.href}
                  className="group flex min-h-12 items-center justify-between gap-4 rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-4 py-3 transition-colors hover:border-[var(--accent)]/40 hover:bg-[var(--surface-2)]/60"
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
                      {task.badge === "Needs Repair" ? "Repair" : task.kind === "review" ? "Review" : task.kind === "quiz" ? "Quiz" : "Lesson"}
                    </span>
                    <span className="min-w-0 truncate text-sm font-medium text-[var(--ink)]">
                      {cleanTaskTitle(task)}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="tabular font-mono text-xs text-[var(--muted)]">
                      ~{task.estMinutes} min
                    </span>
                    <span className="text-xs font-medium text-[var(--muted)] transition-colors group-hover:text-[var(--accent-text)]">
                      Open →
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="flex flex-wrap items-center justify-between gap-3 px-1 pt-2 text-xs text-[var(--muted)]">
        <span className="tabular">
          {stats.masteredCount} / {stats.totalNodes} topics mastered
        </span>
        <div className="flex flex-wrap items-center gap-4">
          {state.diagnosticCompletedAt ? (
            <Link
              href="/diagnostic"
              className="underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline"
            >
              Retake Placement
            </Link>
          ) : null}
          <SyncStatus syncMode={syncMode} onRetry={() => void retrySync()} />
        </div>
      </footer>
    </div>
  );
}

function SyncStatus({
  syncMode,
  onRetry,
}: {
  syncMode: "checking" | "local" | "cloud" | "syncing" | "error";
  onRetry: () => void;
}) {
  if (syncMode === "error") {
    return (
      <div className="flex items-center gap-2">
        <span>Sync paused</span>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--ink)] hover:border-[var(--accent)]"
        >
          Retry
        </button>
      </div>
    );
  }
  return (
    <span>
      {syncMode === "cloud" || syncMode === "syncing"
        ? syncMode === "syncing"
          ? "Syncing…"
          : "Cloud synced"
        : "Saved locally"}
    </span>
  );
}
