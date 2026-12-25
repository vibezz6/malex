// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/session/place-value",
  useSearchParams: () => new URLSearchParams(""),
}));

import { checkMathAnswer } from "./answerCheck";
import { MathInputBox } from "./MathInputBox";
import { createEmptyMathDoc, deleteBackward, insertKeypadToken, type MathDoc } from "./mathInputModel";
import { MathKeypad } from "./MathKeypad";
import { createInitialState } from "./mastery";
import { SessionPlayer } from "./SessionPlayer";
import { writeLocalDeltaMuState } from "./storage";

function installMemoryStorage() {
  const map = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(idx) {
      return Array.from(map.keys())[idx] ?? null;
    },
    removeItem(k) {
      map.delete(k);
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
  Object.defineProperty(window, "sessionStorage", { configurable: true, value: storage });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function Harness() {
  const [doc, setDoc] = useState<MathDoc>(() => createEmptyMathDoc());
  return (
    <div>
      <MathInputBox doc={doc} onDocChange={setDoc} />
      <MathKeypad
        mode="algebra"
        onInsert={(token, offset) => setDoc((prev) => insertKeypadToken(prev, token, offset))}
        onBackspace={() => setDoc((prev) => deleteBackward(prev))}
      />
    </div>
  );
}

describe("MathInputBox & Step 2B Solving Loop", () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders live stacked fractions, exponents, and SVG radicals and syncs canonical checkMathAnswer strings", () => {
    render(<Harness />);
    const input = screen.getByLabelText("Answer input") as HTMLInputElement;

    // Keyboard typing: 3 / 4 -> live stacked fraction
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "3" });
    fireEvent.keyDown(input, { key: "/" });
    fireEvent.keyDown(input, { key: "4" });

    expect(input.value).toBe("3/4");
    expect(document.querySelector('[data-math-node="frac"]')).toBeTruthy();
    expect(checkMathAnswer(input.value, "3/4", [], "simplified-fraction")).toBe(true);

    // Programmatic change / paste: sqrt(3)/2 -> live fraction with nested radical
    fireEvent.change(input, { target: { value: "sqrt(3)/2" } });
    expect(input.value).toBe("sqrt(3)/2");
    expect(document.querySelector('[data-math-node="frac"]')).toBeTruthy();
    expect(document.querySelector('[data-math-node="sqrt"]')).toBeTruthy();
    expect(checkMathAnswer(input.value, "sqrt(3)/2", [], "exact-trig")).toBe(true);

    // Keypad exponent key builds live superscript
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.keyDown(input, { key: "x" });
    fireEvent.click(screen.getByRole("button", { name: "Insert exponent" }));
    fireEvent.keyDown(input, { key: "2" });
    expect(input.value).toBe("x^2");
    expect(document.querySelector('[data-math-node="sup"]')).toBeTruthy();
    expect(checkMathAnswer(input.value, "x^2")).toBe(true);
  });

  it("SessionPlayer shows plain-English guidance, KP gate status, topic-accurate wrong-answer fallback, and ONE primary CTA", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<SessionPlayer mode="lesson" nodeId="place-value" />);

    // Enter practice from Learn card
    const startBtns = await screen.findAllByRole("button", { name: /Start Practice/i });
    fireEvent.click(startBtns[0]!);

    // No compiler jargon ("Format: evaluated number"); KP gate starts at Point 1 · 0/2
    expect(screen.queryByText(/Format:/i)).toBeNull();
    expect((await screen.findByTestId("session-kp-gate-status")).textContent).toBe("Step 1 of 3 · 0/2");

    // Submit a deliberate wrong answer
    const input = screen.getByLabelText("Answer input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "999999" } });
    fireEvent.click(screen.getByRole("button", { name: /^Check$/i }));

    // Topic-accurate diagnosis (never generic algebra fallback)
    const bodyText = document.body.textContent ?? "";
    expect(bodyText).not.toContain("undoes the last move");
    expect(screen.getByTestId("session-kp-gate-status").textContent).toBe("Step 1 of 3 · Retry 0/2");

    // Exactly ONE primary pink CTA ("Try a Fresh Variation"), with subtle secondary "Next Problem"
    const primaryCtas = document.querySelectorAll('[data-primary-cta="true"]');
    expect(primaryCtas).toHaveLength(1);
    expect(primaryCtas[0]?.textContent).toContain("Try a Fresh Variation");
    expect(screen.getByTestId("session-next-problem-btn").getAttribute("data-primary-cta")).toBeNull();
    expect(document.querySelectorAll(".katex-error")).toHaveLength(0);
  });
});
