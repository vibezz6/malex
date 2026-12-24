// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MathKeypad } from "./MathKeypad";
import { keypadModeForProblem } from "./session/SessionChrome";
import type { GeneratedProblem } from "./types";

afterEach(cleanup);

function renderKeypad(tier?: number) {
  const inserted: Array<{ token: string; cursorOffset?: number }> = [];
  let backspaces = 0;
  const view = render(
    <MathKeypad
      tier={tier}
      onInsert={(token, cursorOffset) => inserted.push({ token, cursorOffset })}
      onBackspace={() => {
        backspaces += 1;
      }}
    />,
  );
  return {
    inserted,
    backspaces: () => backspaces,
    ...view,
  };
}

describe("MathKeypad", () => {
  it("inserts templates with an interior caret and keeps the exponent key plain", () => {
    const { inserted } = renderKeypad();
    fireEvent.click(screen.getByRole("button", { name: "Insert parentheses" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert closing parenthesis" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert square root" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert exponent" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert variable x" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert pi" }));

    expect(inserted).toEqual([
      { token: "()", cursorOffset: 1 },
      { token: ")" },
      { token: "√()", cursorOffset: 2 },
      { token: "^" },
      { token: "x" },
      { token: "π" },
    ]);
  });

  it("keeps mousedown from blurring the answer and adds backspace", () => {
    const { backspaces } = renderKeypad();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(16);
    for (const button of buttons) {
      expect(button.getAttribute("type")).toBe("button");
      expect(fireEvent.mouseDown(button)).toBe(false);
    }
    fireEvent.click(screen.getByRole("button", { name: "Backspace" }));
    expect(backspaces()).toBe(1);
  });

  it("starts collapsed below tier 7 and keeps a manual toggle across rerenders", () => {
    const { rerender } = renderKeypad(1);
    const toggle = screen.getByRole("button", { name: "Functions" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Insert sine" })).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("group", { name: "Function symbols" })).toBeTruthy();

    rerender(
      <MathKeypad
        tier={3}
        onInsert={() => undefined}
        onBackspace={() => undefined}
      />,
    );
    expect(screen.getByRole("button", { name: "Functions" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: "Insert sine" })).toBeTruthy();
  });

  it("starts expanded at tier 7 and inserts function templates at the interior caret", () => {
    const { inserted } = renderKeypad(7);
    const toggle = screen.getByRole("button", { name: "Functions" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Insert sine" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert cosine" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert tangent" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert natural log" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert logarithm" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert exponential" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert parenthesized exponent" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert absolute value" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert infinity" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert imaginary unit" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert comma" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert plus-minus" }));

    expect(inserted).toEqual([
      { token: "sin()", cursorOffset: 4 },
      { token: "cos()", cursorOffset: 4 },
      { token: "tan()", cursorOffset: 4 },
      { token: "ln()", cursorOffset: 3 },
      { token: "log()", cursorOffset: 4 },
      { token: "e^()", cursorOffset: 3 },
      { token: "^()", cursorOffset: 2 },
      { token: "||", cursorOffset: 1 },
      { token: "∞" },
      { token: "i" },
      { token: "," },
      { token: "±" },
    ]);

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Insert sine" })).toBeNull();
  });

  it("renders a 0–9 touch digit pad when showDigits is enabled for coarse thumb-pad mode", () => {
    const inserted: string[] = [];
    render(
      <MathKeypad
        mode="arithmetic"
        showDigits
        onInsert={(token) => inserted.push(token)}
        onBackspace={() => undefined}
      />,
    );

    const digitGroup = screen.getByTestId("math-keypad-digits");
    expect(digitGroup.querySelectorAll("button")).toHaveLength(10);

    fireEvent.click(screen.getByRole("button", { name: "Insert 4" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert 0" }));
    expect(inserted).toEqual(["4", "2", "0"]);

    const arithRow = screen.getByTestId("math-keypad-arithmetic-row");
    expect(arithRow.querySelectorAll("button")).toHaveLength(7);
    expect(screen.queryByRole("button", { name: "Functions" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Insert variable x" })).toBeNull();
  });

  it("selects compact arithmetic keypad for numeric answers even at Tier 5–9, algebra for symbolic, and full for trig/tuples", () => {
    const base: GeneratedProblem = {
      id: "p1",
      nodeId: "one-step-equations",
      prompt: "Solve",
      answer: "7",
      acceptableAnswers: ["7"],
      choices: ["7"],
      hint: "",
      steps: [],
      targetSeconds: 20,
    };

    expect(keypadModeForProblem(5, { ...base, answer: "7", formatConstraint: "evaluated-integer" })).toBe("arithmetic");
    expect(keypadModeForProblem(9, { ...base, answer: "-3/4", formatConstraint: "simplified-fraction" })).toBe("arithmetic");
    expect(keypadModeForProblem(6, { ...base, answer: "12.5", formatConstraint: "decimal" })).toBe("arithmetic");

    expect(keypadModeForProblem(5, { ...base, answer: "2x + 5" })).toBe("algebra");
    expect(keypadModeForProblem(5, { ...base, answer: "x >= -3" })).toBe("algebra");
    expect(keypadModeForProblem(4, { ...base, answer: "3^4", formatConstraint: "evaluated-exponent" })).toBe("algebra");
    expect(keypadModeForProblem(6, { ...base, answer: "2√5" })).toBe("algebra");

    expect(keypadModeForProblem(5, { ...base, answer: "(2, -5)" })).toBe("tuple");
    expect(keypadModeForProblem(8, { ...base, answer: "cos(x)" })).toBe("full");
    expect(keypadModeForProblem(7, { ...base, answer: "3 + 2i", formatConstraint: "standard-complex" })).toBe("full");
  });

  it("renders compact tuple keypad with comma and without algebra/inequality/function keys for ordered pairs", () => {
    const inserted: string[] = [];
    render(
      <MathKeypad
        mode="tuple"
        onInsert={(token) => inserted.push(token)}
        onBackspace={() => undefined}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Insert comma" }));
    expect(inserted).toEqual([", "]);
    expect(screen.queryByRole("button", { name: "Functions" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Insert variable x" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Insert greater than" })).toBeNull();
    const compactGrid = screen.getByTestId("math-keypad-compact-grid");
    expect(compactGrid.className).toContain("grid-cols-4");
    expect(compactGrid.querySelectorAll("button")).toHaveLength(8);
    for (const btn of compactGrid.querySelectorAll("button")) {
      expect(btn.className).toContain("min-h-11");
      expect(btn.className).toContain("min-w-11");
    }
  });
});
