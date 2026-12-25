import type { KeyboardEvent as ReactKeyboardEvent } from "react";

export interface TabOption<T extends string> {
  id: T;
  disabled?: boolean;
}

/**
 * Standard WAI-ARIA horizontal tablist keyboard navigation:
 * ArrowLeft / ArrowRight / Home / End skip disabled tabs, activate the target tab,
 * and move focus directly to the newly selected tab button.
 */
export function handleTabListKeyDown<T extends string>(
  event: ReactKeyboardEvent,
  tabs: ReadonlyArray<TabOption<T>>,
  currentId: T,
  onSelect: (id: T) => void,
  idPrefix?: string,
): void {
  const enabled = tabs.filter((t) => !t.disabled);
  if (enabled.length < 2) return;
  const currentIdx = enabled.findIndex((t) => t.id === currentId);
  if (currentIdx === -1) return;

  let nextIdx: number | null = null;
  if (event.key === "ArrowRight") {
    nextIdx = (currentIdx + 1) % enabled.length;
  } else if (event.key === "ArrowLeft") {
    nextIdx = (currentIdx - 1 + enabled.length) % enabled.length;
  } else if (event.key === "Home") {
    nextIdx = 0;
  } else if (event.key === "End") {
    nextIdx = enabled.length - 1;
  }

  if (nextIdx === null) return;
  event.preventDefault();
  const nextTab = enabled[nextIdx]!;
  onSelect(nextTab.id);

  if (idPrefix && typeof document !== "undefined") {
    document.getElementById(`${idPrefix}-${nextTab.id}`)?.focus();
  }
}
