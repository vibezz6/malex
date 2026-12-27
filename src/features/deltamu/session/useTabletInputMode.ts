"use client";

import { useCallback, useEffect, useState } from "react";

export interface TabletInputModeApi {
  useThumbPad: boolean;
  hardwareKeyboardDetected: boolean;
  toggleThumbPad: () => void;
  setUseThumbPad: (next: boolean) => void;
}

/**
 * Starts in Thumb Pad mode on coarse-pointer devices (iPad / phone).
 * When a physical Magic Keyboard / Bluetooth keyboard sends a printable `keydown`
 * on the active problem surface, automatically collapses the Thumb Pad so the
 * learner gets immediate hardware typing and extra vertical fold room, while
 * exposing a 1-tap `Show Keypad` restore.
 */
export function useTabletInputMode(enabled = true): TabletInputModeApi {
  const [useThumbPad, setUseThumbPad] = useState(false);
  const [hardwareKeyboardDetected, setHardwareKeyboardDetected] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    if (window.matchMedia("(pointer: coarse)").matches) {
      setUseThumbPad(true);
    }
  }, []);

  useEffect(() => {
    if (!enabled || !useThumbPad) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
      if (event.key.length !== 1) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.closest("[data-workbench], [data-flag-note]")) return;
      setHardwareKeyboardDetected(true);
      setUseThumbPad(false);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [enabled, useThumbPad]);

  const toggleThumbPad = useCallback(() => {
    setUseThumbPad((prev) => !prev);
  }, []);

  return {
    useThumbPad,
    hardwareKeyboardDetected,
    toggleThumbPad,
    setUseThumbPad,
  };
}
