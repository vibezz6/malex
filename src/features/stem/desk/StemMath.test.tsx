// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MathText } from "./StemMath";

afterEach(cleanup);

describe("MathText punctuation and short inline math glue", () => {
  it("keeps trailing punctuation glued inside a whitespace-nowrap wrapper with short inline math", () => {
    const { container } = render(
      <MathText text="Moving one column left multiplies value by $10$. What is $8$ in $865$?" />,
    );

    expect(container.querySelectorAll(".katex-error")).toHaveLength(0);
    expect(container.textContent).not.toContain("$");

    const nowrapSpans = Array.from(container.querySelectorAll("span.whitespace-nowrap"));
    expect(nowrapSpans.length).toBe(3);
    expect(nowrapSpans[0]!.textContent).toMatch(/10\.$/);
    expect(nowrapSpans[1]!.textContent).toMatch(/8$/);
    expect(nowrapSpans[2]!.textContent).toMatch(/865\?$/);
  });

  it("keeps short inline equations together so operators do not split mid-equation", () => {
    const { container } = render(
      <MathText text="The lines $y = x$ and $y = -x + 6$ intersect." />,
    );

    expect(container.querySelectorAll(".katex-error")).toHaveLength(0);
    const nowrapSpans = Array.from(container.querySelectorAll("span.whitespace-nowrap"));
    expect(nowrapSpans.length).toBe(2);
    expect(nowrapSpans[1]!.textContent).toContain("6");
  });

  it("allows long inline expressions to wrap without forcing nowrap across the whole formula", () => {
    const longLatex = "a + b + c + d + e + f + g + h + i + j";
    const { container } = render(<MathText text={`Consider $${longLatex}$.`} />);

    expect(container.querySelectorAll(".katex-error")).toHaveLength(0);
    const katexRoot = container.querySelector(".katex");
    expect(katexRoot).toBeTruthy();
    expect(katexRoot!.closest("span.whitespace-nowrap")).toBeNull();
    expect(container.textContent).toMatch(/\.$/);
  });
});
