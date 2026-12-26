// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/mentor",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("./soundEngine", () => ({
  playCorrectChime: vi.fn(),
}));

import { CopilotPad } from "./CopilotPad";
import { generateProblem } from "./generators";
import { getNode } from "./graph";
import { createInitialState } from "./mastery";
import { MentorClient } from "./MentorClient";
import { writeLocalDeltaMuState } from "./storage";
import {
  formatRateLimitCountdown,
  parseRetryAfterSeconds,
  parseTutorRateLimit,
} from "./tutorRateLimit";

function installMemoryStorage() {
  const make = (): Storage => {
    const map = new Map<string, string>();
    return {
      get length() {
        return map.size;
      },
      clear: () => map.clear(),
      getItem: (k: string) => map.get(k) ?? null,
      key: (i: number) => Array.from(map.keys())[i] ?? null,
      removeItem: (k: string) => {
        map.delete(k);
      },
      setItem: (k: string, v: string) => {
        map.set(k, String(v));
      },
    };
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: make() });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
  if (!HTMLElement.prototype.scrollTo) {
    HTMLElement.prototype.scrollTo = () => {};
  }
}

describe("Wave 2 PR 2 — Tutor 429 Retry-After UX & Client Request Cancellation", () => {
  beforeEach(() => {
    installMemoryStorage();
    vi.useRealTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("parses numeric, HTTP-date, and body fallback Retry-After values into calm plain-English copy", () => {
    expect(parseRetryAfterSeconds("7", undefined, 0)).toBe(7);
    expect(parseRetryAfterSeconds("999", undefined, 0)).toBe(120);
    const now = Date.UTC(2026, 5, 1, 12, 0, 0);
    const futureHeader = new Date(now + 12_000).toUTCString();
    expect(parseRetryAfterSeconds(futureHeader, undefined, now)).toBe(12);
    expect(parseRetryAfterSeconds(null, 5, now)).toBe(5);
    expect(parseRetryAfterSeconds(null, undefined, now)).toBe(10);

    const parsed = parseTutorRateLimit(
      new Response(null, { status: 429, headers: { "Retry-After": "4" } }),
      { error: "Too many requests" },
    );
    expect(parsed.isRateLimited).toBe(true);
    expect(parsed.retryAfterSec).toBe(4);
    expect(parsed.message).toBe("You're asking fast — pause for 4 seconds, then try again.");
    expect(formatRateLimitCountdown(1)).toBe(
      "You're asking fast — pause for 1 second, then try again.",
    );
    expect(formatRateLimitCountdown(0)).toContain("Ready");
  });

  it("CopilotPad shows live 429 Retry-After countdown, disables controls during cooldown, and re-enables cleanly", async () => {
    vi.useFakeTimers();
    const node = getNode("two-step-equations")!;
    const problem = generateProblem(node.id, 7);

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error: "Too many requests", retryAfterSec: 3 }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "3" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <CopilotPad
        context={{
          node,
          problem,
          userDraft: "",
          consecutiveMisses: 0,
        }}
      />,
    );

    const nudgeBtn = screen.getByRole("button", { name: /1 · Nudge/i }) as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(nudgeBtn);
      await Promise.resolve();
      await Promise.resolve();
    });

    const notice = screen.getByTestId("copilot-rate-limit-notice");
    expect(notice.textContent).toContain("3 seconds");
    expect(nudgeBtn.disabled).toBe(true);

    await act(async () => {
      vi.advanceTimersByTime(2_000);
    });
    expect(screen.getByTestId("copilot-rate-limit-notice").textContent).toContain("1 second");
    expect(nudgeBtn.disabled).toBe(true);

    await act(async () => {
      vi.advanceTimersByTime(1_000);
    });
    expect(screen.queryByTestId("copilot-rate-limit-notice")).toBeNull();
    expect(nudgeBtn.disabled).toBe(false);
  });

  it("CopilotPad aborts an in-flight stream request when the active problem/topic changes or on unmount", async () => {
    const nodeA = getNode("two-step-equations")!;
    const nodeB = getNode("linear-systems")!;
    const problemA = generateProblem(nodeA.id, 1);
    const problemB = generateProblem(nodeB.id, 2);

    const signals: AbortSignal[] = [];
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
      if (init?.signal) signals.push(init.signal);
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
        });
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { rerender, unmount } = render(
      <CopilotPad
        context={{ node: nodeA, problem: problemA, userDraft: "", consecutiveMisses: 0 }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /1 · Nudge/i }));
    expect(signals).toHaveLength(1);
    expect(signals[0]!.aborted).toBe(false);

    // Switching topic/problem cancels the in-flight request cleanly
    rerender(
      <CopilotPad
        context={{ node: nodeB, problem: problemB, userDraft: "", consecutiveMisses: 0 }}
      />,
    );
    expect(signals[0]!.aborted).toBe(true);

    // Trigger another request on nodeB, then unmount -> also aborted cleanly
    fireEvent.click(screen.getByRole("button", { name: /1 · Nudge/i }));
    expect(signals).toHaveLength(2);
    expect(signals[1]!.aborted).toBe(false);
    unmount();
    expect(signals[1]!.aborted).toBe(true);
  });

  it("MentorClient displays live 429 Retry-After countdown, unlocks Retry when ready, and aborts on topic change/unmount", async () => {
    vi.useFakeTimers();
    writeLocalDeltaMuState(createInitialState(Date.now()));

    const signals: AbortSignal[] = [];
    let mentorCalls = 0;
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (!String(url).includes("/api/mentor")) {
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, authenticated: false }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }
      mentorCalls += 1;
      if (mentorCalls === 1) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ ok: false, error: "Too many mentor requests", retryAfterSec: 2 }),
            {
              status: 429,
              headers: { "Content-Type": "application/json", "Retry-After": "2" },
            },
          ),
        );
      }
      if (init?.signal) signals.push(init.signal);
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
        });
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = render(<MentorClient />);

    const starterBtn = screen.getByRole("button", { name: /Explain this simply/i });
    await act(async () => {
      fireEvent.click(starterBtn);
      await Promise.resolve();
      await Promise.resolve();
    });

    const notice = screen.getByTestId("mentor-rate-limit-notice");
    expect(notice.textContent).toContain("2 seconds");
    expect(notice.textContent).toContain("Retry in 2s");

    await act(async () => {
      vi.advanceTimersByTime(2_000);
    });
    const readyBanner = screen.getByTestId("mentor-rate-limit-ready");
    expect(readyBanner.textContent).toContain("Ready whenever you are");

    // Click Retry -> starts second request, then switch topic via drawer -> aborts in-flight fetch
    fireEvent.click(screen.getByRole("button", { name: /^Retry$/i }));
    expect(signals).toHaveLength(1);
    expect(signals[0]!.aborted).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: /Change topic/i }));
    const chooseBtn = screen.getAllByRole("button", { name: /^Select /i })[0]!;
    fireEvent.click(chooseBtn);
    expect(signals[0]!.aborted).toBe(true);

    // Send another request then unmount -> also aborts cleanly
    const input = screen.getByRole("textbox", { name: "Ask Math Tutor" });
    fireEvent.change(input, { target: { value: "Explain exponents" } });
    fireEvent.click(screen.getByRole("button", { name: /^Send/i }));
    expect(signals).toHaveLength(2);
    expect(signals[1]!.aborted).toBe(false);

    unmount();
    expect(signals[1]!.aborted).toBe(true);
  });
});
