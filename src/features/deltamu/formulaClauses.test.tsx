// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import katex from "katex";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NotebookClient } from "@/app/(app)/notebook/NotebookClient";
import { saveNote } from "@/features/prep/study";
import { FormulaClauses, splitFormulaClauses } from "./FormulaClauses";
import { KNOWLEDGE_GRAPH } from "./graph";
import { createInitialState } from "./mastery";
import { answerMentorQuery, readableMath } from "./mentorEngine";
import { writeLocalDeltaMuState } from "./storage";

function installMemoryStorage(): void {
  const map = new Map<string, string>();
  const fake: Storage = {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key) {
      map.delete(key);
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
  };
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    enumerable: true,
    get: () => fake,
  });
}

beforeEach(() => {
  installMemoryStorage();
});

afterEach(() => {
  cleanup();
});

describe("FormulaClauses & Editorial Math Typography", () => {
  it("splits every formula in the 90-node knowledge graph into valid KaTeX clauses without errors", () => {
    let formulaCount = 0;
    for (const node of KNOWLEDGE_GRAPH) {
      if (!node.formula) continue;
      formulaCount += 1;
      const clauses = splitFormulaClauses(node.formula);
      expect(clauses.length).toBeGreaterThan(0);
      for (const clause of clauses) {
        expect(clause.length).toBeGreaterThan(0);
        // Must compile strictly with zero KaTeX errors
        const html = katex.renderToString(clause, { throwOnError: true, strict: false });
        expect(html).not.toContain("katex-error");
      }
    }
    expect(formulaCount).toBeGreaterThan(70);
  });

  it("splits multi-identity formulas cleanly while protecting tuples, angle vectors, and escaped spaces", () => {
    expect(
      splitFormulaClauses("x^a \\cdot x^b = x^{a+b}, \\quad (x^a)^b = x^{ab}, \\quad x^0 = 1"),
    ).toEqual(["x^a \\cdot x^b = x^{a+b}", "(x^a)^b = x^{ab}", "x^0 = 1"]);

    expect(
      splitFormulaClauses(
        "\\sin A = \\frac{\\text{opp}}{\\text{hyp}},\\ \\cos A = \\frac{\\text{adj}}{\\text{hyp}},\\ \\tan A = \\frac{\\text{opp}}{\\text{adj}}",
      ),
    ).toEqual([
      "\\sin A = \\frac{\\text{opp}}{\\text{hyp}}",
      "\\cos A = \\frac{\\text{adj}}{\\text{hyp}}",
      "\\tan A = \\frac{\\text{opp}}{\\text{adj}}",
    ]);

    expect(
      splitFormulaClauses("\\langle u_1,v_1\\rangle\\cdot\\langle u_2,v_2\\rangle=u_1u_2+v_1v_2"),
    ).toEqual(["\\langle u_1,v_1\\rangle\\cdot\\langle u_2,v_2\\rangle=u_1u_2+v_1v_2"]);

    expect(
      splitFormulaClauses("\\nabla f = (f_x, f_y), \\quad D_{\\mathbf{u}} f = \\nabla f \\cdot \\mathbf{u}"),
    ).toEqual(["\\nabla f = (f_x, f_y)", "D_{\\mathbf{u}} f = \\nabla f \\cdot \\mathbf{u}"]);
  });

  it("renders atomic nowrap clauses with zero katex-error elements", () => {
    const { container } = render(
      <FormulaClauses formula="x^a \cdot x^b = x^{a+b}, \quad (x^a)^b = x^{ab}, \quad x^0 = 1" />,
    );
    const wrapper = screen.getByTestId("formula-clauses");
    const clauseSpans = wrapper.querySelectorAll(":scope > span");
    expect(clauseSpans).toHaveLength(3);
    for (const span of clauseSpans) {
      expect(span.className).toContain("whitespace-nowrap");
    }
    expect(container.querySelectorAll(".katex-error")).toHaveLength(0);
    expect(container.querySelectorAll(".katex").length).toBe(3);
  });

  it("preserves balanced inline KaTeX in answerMentorQuery richReply while keeping plain reply dollar-free", () => {
    const res = answerMentorQuery({
      question: "Explain exponent rules simply",
      mentorMode: "socratic",
      pinnedNodeId: "integer-exponents",
      now: Date.now(),
    });
    expect(res.reply).not.toContain("$");
    expect(res.richReply).toBeTruthy();
    expect(res.richReply).toContain("$x^a \\cdot x^b = x^{a+b}$");
    expect((res.richReply!.match(/\$/g) ?? []).length % 2).toBe(0);

    const def = answerMentorQuery({
      question: "Explain place value",
      now: Date.now(),
    });
    expect(def.reply).toContain("Unit 1");
    expect(def.reply).not.toContain("Tier 1");
    expect(def.richReply).toContain("Unit 1");
  });

  it("keeps multi-character exponents grouped in readableMath", () => {
    expect(readableMath("$x^a \\cdot x^b = x^{a+b}$")).toBe("x^a · x^b = x^(a+b)");
  });

  it("renders saved notes with KaTeX in NotebookClient My Notes and wraps saved concept formulas", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    saveNote("Takeaway: $x^a \\cdot x^b = x^{a+b}$ when bases match.", null, "integer-exponents");

    const { container } = render(<NotebookClient />);
    const notesTab = await screen.findByRole("tab", { name: /my notes/i });
    fireEvent.click(notesTab);

    expect(container.querySelectorAll(".katex").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".katex-error")).toHaveLength(0);
    expect(container.textContent).not.toContain("$x^a");

    // Save a concept from Concept Guide and confirm its formula renders via KaTeX (not raw TeX)
    fireEvent.click(screen.getByRole("tab", { name: /concept guide/i }));
    fireEvent.click(screen.getByRole("button", { name: /save to my notes/i }));
    expect(container.querySelectorAll(".katex-error")).toHaveLength(0);
    expect(container.querySelectorAll(".katex-html").length).toBeGreaterThanOrEqual(3);
    const clone = container.cloneNode(true) as HTMLElement;
    clone.querySelectorAll(".katex-mathml").forEach((el) => el.remove());
    expect(clone.textContent).not.toContain("\\text");
    expect(clone.textContent).not.toContain("\\cdot");
    expect(clone.textContent).not.toContain("$");
  });
});
