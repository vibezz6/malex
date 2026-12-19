/**
 * Zero-dependency WebAudio pentatonic synth + micro-haptics for Malex Study Studio.
 * Designed for calm, tactile acoustic feedback (never harsh buzzers or loud confetti).
 * Completely SSR-safe and silently no-ops when muted or unsupported.
 */

const MUTE_KEY = "malex:sound-muted";

// Warm C-major pentatonic scale (Hz): C5, D5, E5, G5, A5, C6
const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5] as const;

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function isSoundMuted(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    // ignore storage failures in private browsing
  }
}

function pulseHaptic(pattern: number | number[]): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported haptic contexts
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType = "triangle",
): void {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/** Play a rising pentatonic chime scaled to the active Flow Combo streak (1..6+). */
export function playCorrectChime(streak = 1, reclaimed = false): void {
  if (isSoundMuted()) return;
  pulseHaptic(reclaimed ? [10, 30, 14] : 10);
  const ctx = getAudioContext();
  if (!ctx) return;
  const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, streak - 1));
  const root = PENTATONIC_HZ[idx]!;
  playTone(ctx, root, 0, 0.16, 0.075, "triangle");
  if (streak >= 4 || reclaimed) {
    // Harmonic fifth shimmer at Flow Shield / Reclaim
    playTone(ctx, root * 1.498, 0.045, 0.18, 0.05, "sine");
  }
}

/** Play a calm, warm low two-note resolve on miss (zero harsh buzzer). */
export function playMissSoft(shieldAbsorbed = false): void {
  if (isSoundMuted()) return;
  pulseHaptic(shieldAbsorbed ? [8, 24, 8] : 18);
  const ctx = getAudioContext();
  if (!ctx) return;
  if (shieldAbsorbed) {
    playTone(ctx, 392.0, 0, 0.14, 0.055, "sine");
    playTone(ctx, 440.0, 0.07, 0.16, 0.05, "sine");
  } else {
    playTone(ctx, 293.66, 0, 0.18, 0.05, "sine");
  }
}

/** Play a crisp ascending pentatonic triad on Concept Mastered or FIRe Cascade. */
export function playMasteryArpeggio(): void {
  if (isSoundMuted()) return;
  pulseHaptic([12, 35, 12, 35, 18]);
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.18, 0.065, "triangle");
  playTone(ctx, 659.25, 0.075, 0.2, 0.065, "triangle");
  playTone(ctx, 783.99, 0.15, 0.24, 0.07, "triangle");
  playTone(ctx, 1046.5, 0.23, 0.34, 0.065, "sine");
}
