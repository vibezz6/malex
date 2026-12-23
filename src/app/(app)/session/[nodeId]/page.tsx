import type { Metadata } from "next";
import { SessionPlayer } from "@/features/deltamu/SessionPlayer";
import { getNode } from "@/features/deltamu/graph";
import { getTierSentinel } from "@/features/deltamu/sentinels";
import type { MathTier } from "@/features/deltamu/types";

interface SessionPageProps {
  params: Promise<{ nodeId: string }>;
  searchParams: Promise<{
    mode?: string;
    tier?: string | string[];
    comeback?: string;
    boss?: string;
    transfer?: string;
    bridge?: string;
  }>;
}

function parseQuizTier(value: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw == null) return undefined;
  const trimmed = raw.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10) return undefined;
  return parsed;
}

export async function generateMetadata({
  params,
  searchParams,
}: SessionPageProps): Promise<Metadata> {
  const { nodeId } = await params;
  const { tier, boss } = await searchParams;
  if (nodeId === "quiz") {
    const parsedTier = parseQuizTier(tier);
    if (boss === "1" && parsedTier) {
      const sentinel = getTierSentinel(parsedTier as MathTier);
      return { title: `Unit ${sentinel.roman} Mastery Exam · ${sentinel.shortTitle}` };
    }
    return { title: parsedTier ? `Tier ${parsedTier} Mastery Checkpoint` : "Mastery Quiz" };
  }
  if (nodeId === "review") return { title: "Interleaved Review" };
  if (nodeId === "slips") return { title: "Slip Repair" };
  const node = getNode(nodeId);
  return { title: node?.title ?? "Study Session" };
}

export default async function SessionPage({
  params,
  searchParams,
}: SessionPageProps) {
  const { nodeId } = await params;
  const { mode, tier, comeback, boss, transfer, bridge } = await searchParams;

  if (nodeId === "quiz") {
    const parsedTier = parseQuizTier(tier);
    return (
      <SessionPlayer
        mode="quiz"
        tier={parsedTier}
        boss={boss === "1" && parsedTier !== undefined}
      />
    );
  }

  if (nodeId === "review") {
    return <SessionPlayer mode="review" comeback={comeback === "1"} />;
  }

  if (nodeId === "slips") {
    return <SessionPlayer mode="slips" />;
  }

  const bridgeSlug = typeof bridge === "string" && bridge.trim() ? bridge.trim() : undefined;
  return (
    <SessionPlayer
      mode={mode === "review" ? "review" : "lesson"}
      nodeId={nodeId}
      transfer={transfer === "1"}
      bridgeSlug={bridgeSlug}
    />
  );
}
