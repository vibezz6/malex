"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useOptionalDeltaMuContext } from "@/features/deltamu/DeltaMuContext";
import { isClinicUnlocked, listClinicCatalog } from "@/features/deltamu/clinicRegistry";
import type { ClinicCatalogItem } from "@/features/deltamu/clinicTypes";
import {
  DOMAIN_LABELS,
  KNOWLEDGE_GRAPH,
  TIER_LABELS,
} from "@/features/deltamu/graph";
import { createInitialState } from "@/features/deltamu/mastery";
import { isMultistepUnlocked, listMultistepCatalog } from "@/features/deltamu/multistepRegistry";
import type { MultistepCatalogItem } from "@/features/deltamu/multistepTypes";
import type { KnowledgeNode } from "@/features/deltamu/types";
import {
  computeFogSummary,
  getUnlockHint,
  type NodeVisibility,
} from "@/features/deltamu/unlocks";
import { applyThemeClass, storeTheme } from "@/lib/theme/theme";
import { cn } from "@/lib/cn";
import { useDialogFocus } from "@/lib/a11y/useDialogFocus";

const VISIBILITY_LABEL: Record<NodeVisibility, string> = {
  mastered: "Mastered",
  frontier: "Ready",
  "next-wave": "Up next",
  sealed: "Locked",
};

interface ConceptItem {
  kind: "concept";
  id: string;
  node: KnowledgeNode;
  visibility: NodeVisibility;
  score: number;
}

interface ActionItem {
  kind: "action";
  id: string;
  title: string;
  hint: string;
  score: number;
  run: () => void;
}

interface DepthItem {
  kind: "depth";
  id: string;
  badge: "Spot the Mistake" | "Multi-Step";
  title: string;
  subtitle: string;
  unlocked: boolean;
  href: string;
  score: number;
}

type PaletteItem = ActionItem | DepthItem | ConceptItem;

function isSubsequence(needle: string, haystack: string): boolean {
  let at = 0;
  for (const char of haystack) {
    if (char === needle[at]) at += 1;
    if (at >= needle.length) return true;
  }
  return needle.length === 0;
}

/** Lightweight fuzzy score: exact prefix beats substring beats subsequence. */
function fuzzyScore(query: string, fields: readonly string[]): number {
  const needle = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!needle) return 0;
  let best = -1;
  for (const field of fields) {
    const haystack = field.toLowerCase();
    if (haystack.startsWith(needle)) best = Math.max(best, 100);
    else if (haystack.includes(needle)) best = Math.max(best, 60 - haystack.indexOf(needle));
    else if (isSubsequence(needle.replace(/ /g, ""), haystack.replace(/ /g, ""))) {
      best = Math.max(best, 10);
    }
  }
  if (best >= 0) return best;
  const tokens = needle.split(" ").filter(Boolean);
  if (tokens.length > 1 && tokens.every((token) => fields.some((f) => f.toLowerCase().includes(token)))) {
    return 5;
  }
  return -1;
}

function toggleThemePersisted(): void {
  const currentlyDark = document.documentElement.classList.contains("dark");
  const next = currentlyDark ? "light" : "dark";
  applyThemeClass(next);
  storeTheme(next);
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const context = useOptionalDeltaMuContext();
  const state = context?.state ?? createInitialState(0);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const rowRefs = useRef(new Map<number, HTMLLIElement>());

  const close = () => onOpenChange(false);

  useDialogFocus({
    open,
    containerRef: dialogRef,
    initialFocusRef: inputRef,
    onClose: close,
    lockScroll: true,
    trapFocus: true,
    restoreFocus: true,
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
        return;
      }
      if (open && event.key === "Escape") {
        event.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      inputRef.current?.focus();
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const fog = computeFogSummary(state.mastery);
    const nextFrontier =
      KNOWLEDGE_GRAPH.filter((node) => fog.byNode[node.id] === "frontier").sort(
        (a, b) => a.tier - b.tier,
      )[0] ?? null;

    const actions: ActionItem[] = [
      {
        kind: "action",
        id: "action-next-lesson",
        title: "Continue Next Lesson",
        hint: nextFrontier ? nextFrontier.shortTitle : "Today",
        score: 0,
        run: () => router.push(nextFrontier ? `/session/${nextFrontier.id}` : "/today"),
      },
      {
        kind: "action",
        id: "action-review",
        title: "Smart Review",
        hint: "Due topics & past mistakes",
        score: 0,
        run: () => router.push("/review"),
      },
      {
        kind: "action",
        id: "action-skill-tree",
        title: "Course Map",
        hint: "Units 1–9",
        score: 0,
        run: () => router.push("/map?view=tree"),
      },
      {
        kind: "action",
        id: "action-universe",
        title: "Star Map View",
        hint: "Full course overview",
        score: 0,
        run: () => router.push("/map?view=universe"),
      },
      {
        kind: "action",
        id: "action-progress",
        title: "Progress",
        hint: "Units 1–9 & daily pace",
        score: 0,
        run: () => router.push("/character"),
      },
      {
        kind: "action",
        id: "action-labs",
        title: "Visuals",
        hint: "Interactive math visuals",
        score: 0,
        run: () => router.push("/labs"),
      },
      {
        kind: "action",
        id: "action-clinics",
        title: "Spot the Mistake",
        hint: "Find & fix common errors",
        score: 0,
        run: () => router.push("/session/clinic"),
      },
      {
        kind: "action",
        id: "action-multistep",
        title: "Multi-Step",
        hint: "Connected multi-part problems",
        score: 0,
        run: () => router.push("/map?view=tree&filter=has-multistep"),
      },
      {
        kind: "action",
        id: "action-mentor",
        title: "Tutor",
        hint: "Step-by-step math help",
        score: 0,
        run: () => router.push("/mentor"),
      },
      {
        kind: "action",
        id: "action-notes",
        title: "Notes",
        hint: "Guides & personal notes",
        score: 0,
        run: () => router.push("/notebook"),
      },
      {
        kind: "action",
        id: "action-settings",
        title: "Settings",
        hint: "Theme, account & backup",
        score: 0,
        run: () => router.push("/settings"),
      },
      {
        kind: "action",
        id: "action-theme",
        title: "Toggle Light / Dark Theme",
        hint: "Sakura Light / Obsidian Rose",
        score: 0,
        run: toggleThemePersisted,
      },
    ];

    const searching = query.trim().length > 0;
    const scoredActions = actions
      .map((action) => ({
        ...action,
        score: searching ? fuzzyScore(query, [action.title, action.hint]) : 0,
      }))
      .filter((action) => !searching || action.score >= 0)
      .sort((a, b) => b.score - a.score);

    const scoredDepth: DepthItem[] = searching
      ? [
          ...listClinicCatalog().map((clinic: ClinicCatalogItem) => {
            const unlocked = isClinicUnlocked(clinic, state);
            return {
              kind: "depth" as const,
              id: `clinic-${clinic.slug}`,
              badge: "Spot the Mistake" as const,
              title: clinic.title,
              subtitle: `Unit ${clinic.tier} · ${clinic.flawTag}`,
              unlocked,
              href: unlocked
                ? `/session/clinic/${encodeURIComponent(clinic.slug)}`
                : "/session/clinic",
              score: fuzzyScore(query, [clinic.title, clinic.flawTag, clinic.subtitle, "mistake", "spot", "clinic", "flaw"]),
            };
          }),
          ...listMultistepCatalog().map((task: MultistepCatalogItem) => {
            const unlocked = isMultistepUnlocked(task, state);
            return {
              kind: "depth" as const,
              id: `multistep-${task.slug}`,
              badge: "Multi-Step" as const,
              title: task.title,
              subtitle: `Unit ${task.tier} · Multi-part problem`,
              unlocked,
              href: unlocked
                ? `/session/multistep/${encodeURIComponent(task.slug)}`
                : "/map?view=tree&filter=has-multistep",
              score: fuzzyScore(query, [task.title, task.subtitle, "multi-step", "multistep", "synthesis"]),
            };
          }),
        ]
          .filter((item) => item.score >= 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 8)
      : [];

    const scoredConcepts: ConceptItem[] = KNOWLEDGE_GRAPH.map((node) => ({
      kind: "concept" as const,
      id: `concept-${node.id}`,
      node,
      visibility: fog.byNode[node.id] ?? "sealed",
      score: searching
        ? fuzzyScore(query, [
            node.title,
            node.shortTitle,
            node.id,
            `Unit ${node.tier}`, TIER_LABELS[node.tier].title,
            DOMAIN_LABELS[node.domain],
          ])
        : 0,
    }))
      .filter((item) => !searching || item.score >= 0)
      .sort((a, b) => b.score - a.score || a.node.tier - b.node.tier)
      .slice(0, searching ? 16 : 24);

    return [...scoredActions, ...scoredDepth, ...scoredConcepts];
  }, [query, router, state]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    rowRefs.current.get(activeIndex)?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex, open]);

  if (!open) return null;

  const execute = (item: PaletteItem) => {
    close();
    if (item.kind === "action") {
      item.run();
      return;
    }
    if (item.kind === "depth") {
      router.push(item.href);
      return;
    }
    if (item.visibility === "sealed") {
      router.push("/map?view=tree");
      return;
    }
    router.push(`/session/${item.node.id}`);
  };

  const onInputKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length > 0) setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length > 0) {
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = items[activeIndex];
      if (item) execute(item);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  const actionItems = items.filter((item): item is ActionItem => item.kind === "action");
  const depthItems = items.filter((item): item is DepthItem => item.kind === "depth");
  const conceptItems = items.filter((item): item is ConceptItem => item.kind === "concept");

  const renderItem = (item: PaletteItem, index: number) => {
    const active = index === activeIndex;
    const rowClass = cn(
      "flex min-w-0 items-center gap-2 rounded-[var(--radius)] border-l-2 px-3 py-2 transition-colors",
      active
        ? "border-[var(--accent)] bg-[var(--surface-2)]"
        : "border-transparent bg-transparent",
    );
    const linkClass =
      "inline-flex min-h-10 shrink-0 items-center rounded-[var(--radius)] px-2 text-xs font-medium text-[var(--muted)] outline-none hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)]";

    if (item.kind === "action") {
      return (
        <li
          key={item.id}
          ref={(el) => {
            if (el) rowRefs.current.set(index, el);
            else rowRefs.current.delete(index);
          }}
          data-palette-index={index}
          data-active={active ? "true" : undefined}
          aria-current={active ? "true" : undefined}
          className={rowClass}
          onMouseEnter={() => setActiveIndex(index)}
        >
          <button
            type="button"
            id={`palette-item-${item.id}`}
            data-active={active ? "true" : undefined}
            aria-current={active ? "true" : undefined}
            onClick={() => execute(item)}
            className="flex min-h-8 min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:shadow-[var(--focus-ring)]"
          >
            <span className="min-w-0 flex-1 break-words text-sm text-[var(--ink)]">{item.title}</span>
            <span className="shrink-0 truncate font-mono text-[11px] text-[var(--muted)]">
              {item.hint}
            </span>
          </button>
        </li>
      );
    }

    if (item.kind === "depth") {
      return (
        <li
          key={item.id}
          ref={(el) => {
            if (el) rowRefs.current.set(index, el);
            else rowRefs.current.delete(index);
          }}
          data-palette-index={index}
          data-active={active ? "true" : undefined}
          aria-current={active ? "true" : undefined}
          className={rowClass}
          onMouseEnter={() => setActiveIndex(index)}
        >
          <button
            type="button"
            id={`palette-item-${item.id}`}
            data-active={active ? "true" : undefined}
            aria-current={active ? "true" : undefined}
            onClick={() => execute(item)}
            className="flex min-h-9 min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:shadow-[var(--focus-ring)]"
          >
            <span className="shrink-0 rounded-full border border-[var(--hairline)] bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-text)]">
              {item.badge}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-sm text-[var(--ink)]">{item.title}</span>
              <span className="block break-words text-xs text-[var(--muted)]">{item.subtitle}</span>
            </span>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
              {item.unlocked ? "Open →" : "Locked"}
            </span>
          </button>
        </li>
      );
    }

    const { node, visibility } = item;
    if (visibility === "sealed") {
      return (
        <li
          key={item.id}
          ref={(el) => {
            if (el) rowRefs.current.set(index, el);
            else rowRefs.current.delete(index);
          }}
          data-palette-index={index}
          data-active={active ? "true" : undefined}
          aria-current={active ? "true" : undefined}
          className={rowClass}
          onMouseEnter={() => setActiveIndex(index)}
        >
          <button
            type="button"
            id={`palette-item-${item.id}`}
            data-active={active ? "true" : undefined}
            aria-current={active ? "true" : undefined}
            onClick={() => execute(item)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:shadow-[var(--focus-ring)]"
          >
            <span className="min-w-0 flex-1">
              <span className="block break-words text-sm text-[var(--muted)]">
                Locked topic · Unit {node.tier}
              </span>
              <span className="block break-words text-xs text-[var(--muted)]">
                {getUnlockHint(node.id, state.mastery)}
              </span>
            </span>
            <span className="shrink-0 rounded-full border border-[var(--hairline)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--muted)]">
              Locked
            </span>
          </button>
        </li>
      );
    }

    return (
      <li
        key={item.id}
        ref={(el) => {
          if (el) rowRefs.current.set(index, el);
          else rowRefs.current.delete(index);
        }}
        data-palette-index={index}
        data-active={active ? "true" : undefined}
        aria-current={active ? "true" : undefined}
        className={rowClass}
        onMouseEnter={() => setActiveIndex(index)}
      >
        <button
          type="button"
          id={`palette-item-${item.id}`}
          data-active={active ? "true" : undefined}
          aria-current={active ? "true" : undefined}
          onClick={() => execute(item)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none focus-visible:shadow-[var(--focus-ring)]"
        >
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm text-[var(--ink)]">{node.title}</span>
            <span className="block break-words text-xs text-[var(--muted)]">
              Unit {node.tier} · {DOMAIN_LABELS[node.domain]}
            </span>
          </span>
          <span className="tabular shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--accent-text)]">
            {VISIBILITY_LABEL[visibility]}
          </span>
          <span aria-hidden className="shrink-0 text-sm text-[var(--accent-text)]">
            →
          </span>
        </button>
        <Link href={`/notebook?node=${node.id}`} onClick={close} className={linkClass}>
          Notes
        </Link>
        <Link href={`/mentor?node=${node.id}&topic=${node.id}`} onClick={close} className={linkClass}>
          Tutor
        </Link>
      </li>
    );
  };

  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center px-3 pt-[7vh]">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={close}
        className="absolute inset-0 cursor-default bg-[color-mix(in_srgb,var(--bg)_74%,transparent)] backdrop-blur-[3px]"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        tabIndex={-1}
        className="malex-dialog-enter relative w-full min-w-0 max-w-xl overflow-hidden rounded-[var(--radius-lg)] border border-[var(--hairline)] bg-[var(--surface)] shadow-[var(--sheet-hero-shadow)] outline-none"
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--hairline)] px-3.5 transition-colors focus-within:border-[var(--focus-color)] focus-within:bg-[var(--surface-2)]/35">
          <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            role="searchbox"
            aria-label="Search commands and concepts"
            aria-activedescendant={
              items[activeIndex] ? `palette-item-${items[activeIndex]!.id}` : undefined
            }
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Search topics, visuals, multi-step, or actions…"
            className="min-h-12 min-w-0 flex-1 bg-transparent text-sm text-[var(--ink)] outline-none ring-0 placeholder:text-[var(--muted)] focus:outline-none focus:ring-0 focus-visible:outline-none"
          />
          <kbd className="shrink-0 rounded-[5px] border border-[var(--hairline)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-1.5">
          {actionItems.length > 0 ? (
            <div>
              <p className="px-3 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Quick actions
              </p>
              <ul>{actionItems.map((item) => renderItem(item, items.indexOf(item)))}</ul>
            </div>
          ) : null}
          {depthItems.length > 0 ? (
            <div>
              <p className="px-3 pb-1 pt-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Extra practice
              </p>
              <ul>{depthItems.map((item) => renderItem(item, items.indexOf(item)))}</ul>
            </div>
          ) : null}
          {conceptItems.length > 0 ? (
            <div>
              <p className="px-3 pb-1 pt-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
                Math topics
              </p>
              <ul>{conceptItems.map((item) => renderItem(item, items.indexOf(item)))}</ul>
            </div>
          ) : null}
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-[var(--muted)]">No matches</p>
          ) : null}
        </div>

        <p className="border-t border-[var(--hairline)] bg-[var(--surface-2)]/60 px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
          ↑↓ navigate · Enter opens · Esc closes
        </p>
      </div>
    </div>
  );
}
