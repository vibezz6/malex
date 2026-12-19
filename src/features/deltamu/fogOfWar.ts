import { getNodesByTier, KNOWLEDGE_GRAPH } from "./graph";
import {
  ALL_TIERS,
  type DeltaMuState,
  type DiagnosticAnswerRecord,
  type DiagnosticResult,
  type MathTier,
} from "./types";

export const WARMUP_HOOK_EVENT_ID = "ev-warmup-hook";
export const WARMUP_HOOK_XP = 5;
export const LANDING_WARMUP_FLAG = "malex_warmup_v1";

/**
 * Idempotently bank +5 XP from the landing page's <5s live 1-move warm-up hook.
 * Safe to call on reload or retake: awards once per learner history.
 */
export function bankWarmupHookXp(
  state: DeltaMuState,
  now = Date.now(),
): { state: DeltaMuState; awarded: boolean } {
  if (state.events.some((ev) => ev.id === WARMUP_HOOK_EVENT_ID)) {
    return { state, awarded: false };
  }

  const prevEventsXp = state.events.reduce((sum, ev) => sum + ev.xpEarned, 0);
  const nextLifetimeXp = Math.max(state.lifetimeXp ?? 0, prevEventsXp) + WARMUP_HOOK_XP;

  const event = {
    id: WARMUP_HOOK_EVENT_ID,
    nodeId: "two-step-equations",
    kind: "diagnostic" as const,
    correct: true,
    responseMs: 4200,
    fluency: "fast" as const,
    xpEarned: WARMUP_HOOK_XP,
    createdAt: now,
  };

  return {
    awarded: true,
    state: {
      ...state,
      events: [event, ...state.events].slice(0, 500),
      lifetimeXp: nextLifetimeXp,
      updatedAt: now,
    },
  };
}

export interface CalibrationPulse {
  tone: "ok" | "accent" | "neutral";
  label: string;
  detail: string;
}

/**
 * Non-blocking per-question calibration feedback shown during adaptive placement.
 */
export function buildCalibrationPulse(
  prevTier: MathTier,
  nextTier: MathTier,
  outcome: DiagnosticAnswerRecord["outcome"],
): CalibrationPulse {
  if (outcome === "correct-fast") {
    if (nextTier > prevTier) {
      return {
        tone: "ok",
        label: `Tier ${nextTier} ↑`,
        detail: `Sharp recall — stepping up to Tier ${nextTier}`,
      };
    }
    return {
      tone: "ok",
      label: `Tier ${prevTier} ✓`,
      detail: `Mastery verified at Tier ${prevTier}`,
    };
  }

  if (outcome === "correct-slow") {
    if (nextTier > prevTier) {
      return {
        tone: "accent",
        label: `Tier ${nextTier} ↑`,
        detail: `Verified — advancing to Tier ${nextTier}`,
      };
    }
    return {
      tone: "accent",
      label: `Tier ${prevTier} · Calibrating`,
      detail: `Solid recall — pinpointing depth at Tier ${prevTier}`,
    };
  }

  if (outcome === "skipped") {
    return {
      tone: "neutral",
      label: "Frontier signal",
      detail:
        nextTier < prevTier
          ? `Noted — calibrating cleanly to Tier ${nextTier}`
          : `Noted — anchoring a fresh Tier ${nextTier} start`,
    };
  }

  return {
    tone: "neutral",
    label: "Frontier edge",
    detail:
      nextTier < prevTier
        ? `Edge found — refining placement at Tier ${nextTier}`
        : `Edge found — starting cleanly at Tier ${nextTier}`,
  };
}

export type FogNodeStatus = "credited" | "frontier" | "fog";

export interface FogStarNode {
  id: string;
  title: string;
  shortTitle: string;
  tier: MathTier;
  x: number;
  y: number;
  status: FogNodeStatus;
}

export interface FogFilament {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  kind: "lit" | "breach" | "fog";
}

export interface FogTierColumn {
  tier: MathTier;
  x: number;
  creditedCount: number;
  frontierCount: number;
  totalCount: number;
  isBreachTier: boolean;
}

export interface FogOfWarConstellation {
  width: number;
  height: number;
  breachTier: MathTier;
  breachX: number;
  creditedCount: number;
  frontierCount: number;
  unchartedCount: number;
  nodes: FogStarNode[];
  filaments: FogFilament[];
  tiers: FogTierColumn[];
}

export function buildFogOfWarConstellation(result: DiagnosticResult): FogOfWarConstellation {
  const width = 640;
  const height = 220;
  const padX = 38;
  const padTop = 26;
  const padBottom = 42;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const masteredSet = new Set(result.masteredNodeIds);
  const frontierSet = new Set(result.frontierNodeIds);
  const byTier = getNodesByTier();

  const starById = new Map<string, FogStarNode>();
  const nodes: FogStarNode[] = [];

  for (let tIdx = 0; tIdx < ALL_TIERS.length; tIdx += 1) {
    const tier = ALL_TIERS[tIdx]!;
    const tierNodes = byTier[tier];
    const baseX = padX + (tIdx / (ALL_TIERS.length - 1)) * usableW;
    const count = tierNodes.length;

    for (let i = 0; i < count; i += 1) {
      const node = tierNodes[i]!;
      const frac = count === 1 ? 0.5 : i / (count - 1);
      const staggerX = count >= 6 ? (i % 2 === 0 ? -5 : 5) : 0;
      const x = Math.round((baseX + staggerX) * 10) / 10;
      const y = Math.round((padTop + frac * usableH) * 10) / 10;
      const status: FogNodeStatus = masteredSet.has(node.id)
        ? "credited"
        : frontierSet.has(node.id)
          ? "frontier"
          : "fog";

      const star: FogStarNode = {
        id: node.id,
        title: node.title,
        shortTitle: node.shortTitle,
        tier: node.tier,
        x,
        y,
        status,
      };
      starById.set(node.id, star);
      nodes.push(star);
    }
  }

  const filaments: FogFilament[] = [];
  for (const node of KNOWLEDGE_GRAPH) {
    const to = starById.get(node.id);
    if (!to) continue;
    for (const pid of node.prerequisites) {
      const from = starById.get(pid);
      if (!from) continue;
      let kind: FogFilament["kind"] = "fog";
      if (from.status === "credited" && to.status === "credited") {
        kind = "lit";
      } else if (
        (from.status === "credited" && to.status === "frontier") ||
        (from.status === "frontier" && to.status === "frontier")
      ) {
        kind = "breach";
      }
      filaments.push({
        id: `${pid}->${node.id}`,
        fromX: from.x,
        fromY: from.y,
        toX: to.x,
        toY: to.y,
        kind,
      });
    }
  }

  const frontierNodes = nodes.filter((n) => n.status === "frontier");
  const breachTier: MathTier =
    frontierNodes.length > 0
      ? (Math.min(...frontierNodes.map((n) => n.tier)) as MathTier)
      : 1;

  const tiers: FogTierColumn[] = ALL_TIERS.map((tier, tIdx) => {
    const tierNodes = nodes.filter((n) => n.tier === tier);
    const x = Math.round((padX + (tIdx / (ALL_TIERS.length - 1)) * usableW) * 10) / 10;
    return {
      tier,
      x,
      creditedCount: tierNodes.filter((n) => n.status === "credited").length,
      frontierCount: tierNodes.filter((n) => n.status === "frontier").length,
      totalCount: tierNodes.length,
      isBreachTier: tier === breachTier,
    };
  });

  const breachX = tiers.find((t) => t.tier === breachTier)?.x ?? padX;

  return {
    width,
    height,
    breachTier,
    breachX,
    creditedCount: nodes.filter((n) => n.status === "credited").length,
    frontierCount: frontierNodes.length,
    unchartedCount: nodes.filter((n) => n.status === "fog").length,
    nodes,
    filaments,
    tiers,
  };
}
