"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'summary:not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

let activeScrollLocks = 0;
let savedBodyOverflow = "";

function lockBodyScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  if (activeScrollLocks === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  activeScrollLocks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeScrollLocks = Math.max(0, activeScrollLocks - 1);
    if (activeScrollLocks === 0) {
      document.body.style.overflow = savedBodyOverflow;
    }
  };
}

function isHiddenByStyle(el: HTMLElement): boolean {
  if (el.hidden || el.getAttribute("aria-hidden") === "true") return true;
  if (el.closest("[hidden], [inert], [aria-hidden='true']")) return true;
  if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return true;
  }
  return false;
}

export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !isHiddenByStyle(el),
  );
}

export interface UseDialogFocusOptions {
  open: boolean;
  containerRef: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  onClose?: () => void;
  /** Lock document.body scroll while open (true for modal dialogs & mobile sheets). */
  lockScroll?: boolean;
  /** Keep Tab / Shift+Tab contained within containerRef (default true). */
  trapFocus?: boolean;
  /** Restore focus to the trigger element when closed (default true). */
  restoreFocus?: boolean;
}

/**
 * Small, zero-dependency focus-trap + Escape + trigger-focus-restoration hook
 * for Malex dialogs, popovers, drawers, and mobile bottom sheets.
 */
export function useDialogFocus({
  open,
  containerRef,
  initialFocusRef,
  onClose,
  lockScroll = false,
  trapFocus = true,
  restoreFocus = true,
}: UseDialogFocusOptions): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const triggerEl =
      typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
    const releaseScroll = lockScroll ? lockBodyScroll() : () => {};

    const focusTarget = () => {
      const container = containerRef.current;
      if (!container) return;
      if (initialFocusRef?.current && container.contains(initialFocusRef.current)) {
        initialFocusRef.current.focus({ preventScroll: true });
        return;
      }
      const focusables = getFocusableElements(container);
      if (focusables[0]) {
        focusables[0].focus({ preventScroll: true });
      } else {
        container.focus({ preventScroll: true });
      }
    };

    // Move focus immediately when already mounted (sync for tests + instant UX).
    focusTarget();

    const onKeyDown = (event: KeyboardEvent) => {
      const container = containerRef.current;
      if (!container) return;

      if (event.key === "Escape") {
        if (onCloseRef.current) {
          event.preventDefault();
          event.stopPropagation();
          onCloseRef.current();
        }
        return;
      }

      if (!trapFocus || event.key !== "Tab") return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !container.contains(active)) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (!active || active === last || !container.contains(active)) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      releaseScroll();
      if (restoreFocus && triggerEl && typeof document !== "undefined" && document.contains(triggerEl)) {
        triggerEl.focus({ preventScroll: true });
      }
    };
  }, [open, containerRef, initialFocusRef, lockScroll, trapFocus, restoreFocus]);
}
