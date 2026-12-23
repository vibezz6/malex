import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT5SystemIntersectionAreaGenerator(tools: CalcExpansionTools): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    let x0 = tools.randInt(rng, 4, 9);
    let y0 = tools.randInt(rng, 2, 6);
    while (y0 === x0 || (x0 - 2) * (y0 - 2) === 4) {
      x0 = tools.randInt(rng, 4, 9);
      y0 = tools.randInt(rng, 2, 6);
    }
    const a = tools.randInt(rng, 2, 4);
    const b = tools.randInt(rng, 2, 4);
    const c1 = a * x0 + y0;
    const c2 = b * x0 - y0;
    const area = x0 * y0;

    const setup =
      "Two lines intersect at a point " + tex("(x, y)") + " that satisfies " + tex(a + "x + y = " + c1) + " and " + tex(b + "x - y = " + c2) + ". The two equations form a system whose solution gives the coordinates of the intersection.";

    const partA = {
      label: "a" as const,
      title: "Eliminate y to find x",
      prompt:
        "Add the equations " + tex(a + "x + y = " + c1) + " and " + tex(b + "x - y = " + c2) + " to eliminate " + tex("y") + ", then solve for " + tex("x") + ".",
      answer: String(x0),
      acceptableAnswers: [String(x0)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Add the left sides and the right sides together. The " + tex("y") + " terms cancel, leaving a multiple of " + tex("x") + " equal to " + tex(String(c1 + c2)) + ". Divide both sides by " + tex(String(a + b)) + ".",
      steps: [
        "Add the equations: " + tex(a + "x + y = " + c1) + " plus " + tex(b + "x - y = " + c2) + ".",
        "The " + tex("y") + " terms cancel and the " + tex("x") + " terms combine to give " + tex((a + b) + "x = " + (c1 + c2)) + ".",
        "Divide both sides by " + tex(String(a + b)) + " to obtain " + tex("x = " + String(x0)) + "."
      ],
      mistakePatterns: [
        {
          id: "forgot-divide-by-sum",
          answer: String(c1 + c2),
          diagnosis: "Added the equations but forgot to divide by the combined coefficient of x"
        },
        {
          id: "sign-flip",
          answer: String(-x0),
          diagnosis: "Flipped the sign when isolating x after combining the equations"
        }
      ],
      carryForwardNote:
        "Part a found " + tex("x = " + String(x0)) + " from the system " + tex(a + "x + y = " + c1) + " and " + tex(b + "x - y = " + c2) + ". Carry " + tex("x = " + String(x0)) + " into Part b to solve for " + tex("y") + "."
    };

    const partB = {
      label: "b" as const,
      title: "Back-substitute to find y",
      prompt:
        "Substitute " + tex("x = " + String(x0)) + " into " + tex(a + "x + y = " + c1) + " and solve for " + tex("y") + ".",
      answer: String(y0),
      acceptableAnswers: [String(y0)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Replace " + tex("x") + " with " + tex(String(x0)) + " in " + tex(a + "x + y = " + c1) + ", then subtract " + tex(String(a * x0)) + " from both sides to isolate " + tex("y") + ".",
      steps: [
        "Substitute " + tex("x = " + String(x0)) + " into " + tex(a + "x + y = " + c1) + ".",
        "This gives " + tex(String(a * x0) + " + y = " + c1) + ".",
        "Subtract " + tex(String(a * x0)) + " from both sides to get " + tex("y = " + String(y0)) + "."
      ],
      mistakePatterns: [
        {
          id: "added-instead-of-subtracting",
          answer: String(c1 + a * x0),
          diagnosis: "Added the product term to the constant instead of subtracting it to isolate y"
        },
        {
          id: "forgot-to-subtract-product",
          answer: String(a * x0),
          diagnosis: "Stopped at the product term and forgot to subtract it from the constant to isolate y"
        }
      ],
      carryForwardNote:
        "Part b found " + tex("y = " + String(y0)) + " using " + tex("x = " + String(x0)) + ", so the intersection point is " + tex("(" + x0 + ", " + y0 + ")") + ". Carry this point into Part c to compute the area."
    };

    const partC = {
      label: "c" as const,
      title: "Compute the coordinate rectangle area",
      prompt:
        "Using the intersection point " + tex("(" + x0 + ", " + y0 + ")") + ", compute the area of the rectangle with side lengths " + tex(String(x0)) + " and " + tex(String(y0)) + ".",
      answer: String(area),
      acceptableAnswers: [String(area)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Area is found by multiplying the two side lengths, so multiply " + tex(String(x0)) + " by " + tex(String(y0)) + ".",
      steps: [
        "The side lengths are " + tex(String(x0)) + " and " + tex(String(y0)) + " from the point " + tex("(" + x0 + ", " + y0 + ")") + ".",
        "Multiply " + tex(String(x0)) + " by " + tex(String(y0)) + " to get " + tex("area = " + String(area)) + "."
      ],
      mistakePatterns: [
        {
          id: "added-coordinates",
          answer: String(x0 + y0),
          diagnosis: "Added the coordinates instead of multiplying the side lengths for area"
        },
        {
          id: "computed-perimeter",
          answer: String(2 * (x0 + y0)),
          diagnosis: "Computed the perimeter formula instead of multiplying the side lengths for area"
        }
      ],
      carryForwardNote:
        "Part c used the point " + tex("(" + x0 + ", " + y0 + ")") + " to find an area of " + tex(String(area)) + ", completing the chain from elimination through back-substitution."
    };

    return { setup, parts: [partA, partB, partC] };
  };
}
