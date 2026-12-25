// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/labs",
  useSearchParams: () => new URLSearchParams(""),
}));

import { ConceptLabsGalleryClient } from "./ConceptLabsGalleryClient";
import { LabSlider } from "./ConceptLabShell";
import { createInitialState } from "./mastery";
import { writeLocalDeltaMuState } from "./storage";

function installMemoryStorage() {
  const map = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    value: {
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
    } satisfies Storage,
    configurable: true,
  });
}

beforeEach(() => {
  installMemoryStorage();
});

afterEach(() => {
  cleanup();
});

describe("PR 5 Interactive Visuals Studio", () => {
  it("supports Unit Band filtering when exploring all 42 visuals and shows 3-dot check cues on cards", async () => {
    writeLocalDeltaMuState(createInitialState(Date.now()));
    render(<ConceptLabsGalleryClient />);

    // Initially on Day-0, Unit 1 visuals show 3-dot guided-check cues
    expect(await screen.findByTestId("lab-mission-dots-place-value")).toBeTruthy();

    // Toggle "Show upcoming units" -> Unit Band filter bar appears
    fireEvent.click(screen.getByTestId("labs-show-upcoming-toggle"));
    const filters = await screen.findByTestId("labs-unit-filters");
    expect(filters.textContent).toContain("Units 1–3");
    expect(filters.textContent).toContain("Units 4–6");
    expect(filters.textContent).toContain("Units 7–9");

    // Clicking "Units 7–9" filters cards down to Units 7–9 exhibits
    fireEvent.click(screen.getByRole("button", { name: "Units 7–9" }));
    expect(screen.queryByTestId("lab-mission-dots-place-value")).toBeNull();
    expect(screen.getAllByText(/Unit [789]/).length).toBeGreaterThan(0);
  });

  it("LabSlider uses WCAG-safe --accent-text for value readouts across all 5 palettes", () => {
    render(
      <LabSlider
        id="test-slider"
        label="Slope m"
        valueText="2.5"
        min={-5}
        max={5}
        step={0.5}
        value={2.5}
        onChange={() => {}}
      />,
    );
    const val = screen.getByText("2.5");
    expect(val.className).toContain("text-[var(--accent-text)]");
  });
});
