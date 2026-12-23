import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT8ConicCircleCenterRadiusGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const h = tools.randInt(rng, 3, 7);
    let k = tools.randInt(rng, 3, 7);
    while (k === h) {
      k = tools.randInt(rng, 3, 7);
    }
    const r = tools.randInt(rng, 2, 4);
    const twoH = 2 * h;
    const twoK = 2 * k;
    const sum = h + k;
    const hSquared = h * h;
    const kSquared = k * k;
    const rSquared = r * r;
    const D = hSquared + kSquared - rSquared;
    const hSquaredPlusKSquared = hSquared + kSquared;

    return {
      setup:
        "A circle is given in general form by " +
        tex("x^2 - " + twoH + "x + y^2 - " + twoK + "y + " + D + " = 0") +
        ". Complete the square in each variable to convert it to standard form and recover its center and radius.",
      parts: [
        {
          label: "a",
          title: "Complete the square for " + tex("x"),
          prompt:
            "Complete the square in " +
            tex("x") +
            " for the equation " +
            tex("x^2 - " + twoH + "x + y^2 - " + twoK + "y + " + D + " = 0") +
            ", and enter the center's " +
            tex("x") +
            "-coordinate.",
          hint:
            "For " +
            tex("x^2 - " + twoH + "x") +
            ", half the linear coefficient is " +
            tex(String(h)) +
            ", so complete the square around that shift.",
          steps: [
            "Group the " +
              tex("x") +
              " terms as " +
              tex("x^2 - " + twoH + "x") +
              " and leave the remaining terms untouched.",
            "Add " +
              tex(String(hSquared)) +
              " inside the grouping and subtract the same amount outside to complete the square.",
            "Factor to obtain " +
              tex("(x - " + h + ")^2") +
              ", so the center's " +
              tex("x") +
              "-coordinate is " +
              tex(String(h)) +
              "."
          ],
          answer: String(h),
          acceptableAnswers: [String(h)],
          formatConstraint: "evaluated-integer",
          mistakePatterns: [
            {
              id: "forgot-to-halve",
              answer: String(twoH),
              diagnosis: "Forgot to halve the linear coefficient before completing the square."
            },
            {
              id: "sign-flip",
              answer: String(-h),
              diagnosis: "Reversed the sign when reading the center coordinate from the completed square."
            }
          ],
          carryForwardNote:
            "Carry forward the center " +
            tex("x") +
            "-coordinate " +
            tex(String(h)) +
            " to combine with the " +
            tex("y") +
            "-coordinate in part b."
        },
        {
          label: "b",
          title: "Find the center coordinate sum in " + tex("y"),
          prompt:
            "Complete the square in " +
            tex("y") +
            " for the term " +
            tex("y^2 - " + twoK + "y") +
            ", using the " +
            tex("x") +
            "-coordinate found in part a, then enter the sum of the two center coordinates.",
          hint:
            "After completing the square in " +
            tex("y") +
            ", the shift is " +
            tex(String(k)) +
            "; add it to the " +
            tex("x") +
            "-shift carried forward from part a.",
          steps: [
            "Group the " +
              tex("y") +
              " terms as " +
              tex("y^2 - " + twoK + "y") +
              " and keep the completed " +
              tex("x") +
              " part from part a.",
            "Add " +
              tex(String(kSquared)) +
              " inside the grouping and subtract the same amount outside to complete the square in " +
              tex("y") +
              ".",
            "Factor to obtain " +
              tex("(y - " + k + ")^2") +
              ", giving the center " +
              tex("(" + h + ", " + k + ")") +
              " and a coordinate sum of " +
              tex(String(sum)) +
              "."
          ],
          answer: String(sum),
          acceptableAnswers: [String(sum)],
          formatConstraint: "evaluated-integer",
          mistakePatterns: [
            {
              id: "forgot-to-halve-both",
              answer: String(2 * sum),
              diagnosis: "Forgot to halve both linear coefficients before adding the center coordinates."
            },
            {
              id: "sign-flip-sum",
              answer: String(-sum),
              diagnosis: "Reversed the sign of the combined center coordinates."
            }
          ],
          carryForwardNote:
            "Carry forward the center " +
            tex("(" + h + ", " + k + ")") +
            " and the coordinate sum " +
            tex(String(sum)) +
            " into part c for the radius calculation."
        },
        {
          label: "c",
          title: "Recover the exact radius " + tex("r"),
          prompt:
            "Using both center coordinates from parts a and b, move " +
            tex(String(D)) +
            " across the equation, add the squared shifts, take the positive square root, and enter the exact radius.",
          hint:
            "Move " +
            tex(String(D)) +
            " to the other side, add " +
            tex(String(hSquared)) +
            " and " +
            tex(String(kSquared)) +
            ", then take the positive square root.",
          steps: [
            "Move the constant term " +
              tex(String(D)) +
              " across the equation and collect the completed squares in " +
              tex("x") +
              " and " +
              tex("y") +
              ".",
            "The squared radius equals " +
              tex(String(hSquared) + " + " + String(kSquared) + " - " + String(D)) +
              ", which simplifies to " +
              tex(String(rSquared)) +
              ".",
            "Take the positive square root to recover the radius " +
              tex(String(r)) +
              ", since a radius is positive."
          ],
          answer: String(r),
          acceptableAnswers: [String(r)],
          formatConstraint: "evaluated-integer",
          mistakePatterns: [
            {
              id: "forgot-square-root",
              answer: String(rSquared),
              diagnosis: "Stopped at the squared radius and forgot to take the positive square root."
            },
            {
              id: "forgot-to-subtract-constant",
              answer: String(hSquaredPlusKSquared),
              diagnosis: "Forgot to subtract the constant term after adding the squared shifts."
            }
          ],
          carryForwardNote:
            "Carry forward the exact radius " +
            tex(String(r)) +
            " as the final result; the standard form is " +
            tex("(x - " + h + ")^2 + (y - " + k + ")^2 = " + String(rSquared)) +
            "."
        }
      ]
    };
  };
}
