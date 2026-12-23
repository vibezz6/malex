import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT8ParametricVelocityPositionGenerator(tools: CalcExpansionTools): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const triples: [number, number, number][] = [
      [3, 4, 5],
      [4, 3, 5],
      [5, 12, 13],
      [12, 5, 13],
      [6, 8, 10],
      [8, 6, 10],
      [8, 15, 17],
      [9, 12, 15],
    ];
    const triple = tools.pick(rng, triples);
    const vx = triple[0];
    const vy = triple[1];
    const speed = triple[2];
    const x0 = tools.randInt(rng, 1, 8);
    const y0 = tools.randInt(rng, 1, 8);
    const t0 = tools.randInt(rng, 2, 6);
    const xt = vx * t0 + x0;
    const yt = vy * t0 + y0;

    const setup =
      "A particle moves along the parametric equations " +
      tex("x(t) = " + vx + "t + " + x0) +
      " and " +
      tex("y(t) = " + vy + "t + " + y0) +
      ". The particle is observed at " +
      tex("t = " + t0) +
      ". Use the given time to evaluate both coordinates, then use the constant velocity components to find the speed.";

    const partA = {
      label: "a" as const,
      title: "Find the horizontal position",
      prompt:
        "Find the horizontal position at " +
        tex("t = " + t0) +
        " by evaluating " +
        tex("x(t) = " + vx + "t + " + x0) +
        ". Substitute " +
        tex("t = " + t0) +
        " for the variable and simplify to a whole number.",
      answer: String(xt),
      acceptableAnswers: [String(xt)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the coefficient by " +
        tex("t = " + t0) +
        " first, then add the initial horizontal offset.",
      steps: [
        "Substitute " + tex("t = " + t0) + " into " + tex("x(t) = " + vx + "t + " + x0) + ".",
        "Compute " + tex(vx + " \\cdot " + t0 + " + " + x0) + " by evaluating the product before adding.",
        "The horizontal position is " + tex("x = " + xt) + ".",
      ],
      mistakePatterns: [
        {
          id: "missing-horizontal-offset",
          answer: String(vx * t0),
          diagnosis: "Forgot to add the initial horizontal offset after substituting for time.",
        },
        {
          id: "ignored-time-horizontal",
          answer: String(vx + x0),
          diagnosis: "Added the coefficient and offset without multiplying by the given time.",
        },
      ],
      carryForwardNote:
        "Carried forward: at " +
        tex("t = " + t0) +
        ", the horizontal position is " +
        tex("x = " + xt) +
        " from " +
        tex(vx + " \\cdot " + t0 + " + " + x0) +
        ".",
    };

    const partB = {
      label: "b" as const,
      title: "Find the vertical position",
      prompt:
        "Find the vertical position at " +
        tex("t = " + t0) +
        " by evaluating " +
        tex("y(t) = " + vy + "t + " + y0) +
        ". Substitute " +
        tex("t = " + t0) +
        " for the variable and simplify to a whole number.",
      answer: String(yt),
      acceptableAnswers: [String(yt)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the coefficient by " +
        tex("t = " + t0) +
        " first, then add the initial vertical offset.",
      steps: [
        "Substitute " + tex("t = " + t0) + " into " + tex("y(t) = " + vy + "t + " + y0) + ".",
        "Compute " + tex(vy + " \\cdot " + t0 + " + " + y0) + " by evaluating the product before adding.",
        "The vertical position is " + tex("y = " + yt) + ".",
      ],
      mistakePatterns: [
        {
          id: "missing-vertical-offset",
          answer: String(vy * t0),
          diagnosis: "Forgot to add the initial vertical offset after substituting for time.",
        },
        {
          id: "ignored-time-vertical",
          answer: String(vy + y0),
          diagnosis: "Added the vertical coefficient and offset without multiplying by the given time.",
        },
      ],
      carryForwardNote:
        "Carried forward: at " +
        tex("t = " + t0) +
        ", the vertical position is " +
        tex("y = " + yt) +
        " from " +
        tex(vy + " \\cdot " + t0 + " + " + y0) +
        ".",
    };

    const partC = {
      label: "c" as const,
      title: "Compute the constant speed",
      prompt:
        "Using " +
        tex("\\frac{dx}{dt} = " + vx) +
        " and " +
        tex("\\frac{dy}{dt} = " + vy) +
        ", compute the speed " +
        tex("\\sqrt{\\left(\\frac{dx}{dt}\\right)^2 + \\left(\\frac{dy}{dt}\\right)^2}") +
        ". Simplify to a whole number.",
      answer: String(speed),
      acceptableAnswers: [String(speed)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Square each velocity component, add the squares, then take the square root of " +
        tex(vx + "^2 + " + vy + "^2") +
        ".",
      steps: [
        "Identify " + tex("\\frac{dx}{dt} = " + vx) + " and " + tex("\\frac{dy}{dt} = " + vy) + ".",
        "Square and add: " + tex("\\sqrt{" + vx + "^2 + " + vy + "^2}") + ".",
        "Simplify the radical to " + tex("speed = " + speed) + ".",
      ],
      mistakePatterns: [
        {
          id: "added-components-directly",
          answer: String(vx + vy),
          diagnosis: "Added the velocity components directly instead of combining them with the Pythagorean formula.",
        },
        {
          id: "squared-instead-of-root",
          answer: String(speed * speed),
          diagnosis: "Squared the result instead of taking the square root of the sum of squares.",
        },
      ],
      carryForwardNote:
        "Carried forward: with " +
        tex("\\frac{dx}{dt} = " + vx) +
        " and " +
        tex("\\frac{dy}{dt} = " + vy) +
        ", the constant speed is " +
        tex("speed = " + speed) +
        ".",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
