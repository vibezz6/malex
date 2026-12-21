import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function drawInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function createCirclesTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const radius = drawInt(rng, 3, 11);
      const answer = String(radius * radius);
      const choices = tools.makeChoices(rng, answer, [
        String(4 * radius * radius),
        String(2 * radius),
        String(radius * radius + 2 * radius),
      ]);
      const draft: ProblemDraft = {
        prompt:
          "A circle has circumference " +
          tex(`C=${2 * radius}\\pi`) +
          " units. If its area is " +
          tex(`k\\pi`) +
          " square units, find the exact integer value of " +
          tex("k") +
          ".",
        answer,
        acceptableAnswers: [answer],
        choices,
        hint:
          "Halve the circumference coefficient to recover the radius, then square that radius for the area coefficient.",
        steps: [
          "The circumference formula is " +
            tex("C=2r\\pi") +
            ", so the radius is half of " +
            tex(`${2 * radius}`) +
            ", namely " +
            tex(`r=${radius}`) +
            ".",
          "The area formula is " +
            tex("A=r^2\\pi") +
            ", so the area coefficient is " +
            tex(`r^2=${radius * radius}`) +
            ".",
          "Therefore " + tex(`k=${radius * radius}`) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "diameter-squared",
          answer: String(4 * radius * radius),
          diagnosis:
            "Squaring the diameter instead of the radius inflates the area coefficient.",
        },
        {
          id: "circumference-coefficient",
          answer: String(2 * radius),
          diagnosis:
            "Returning the circumference coefficient instead of squaring the radius misses the transfer to area.",
        },
      ];
      return tools.attachMentor("transfer-circles-d1", draft, mistakes);
    } else if (level === 2) {
      const radius = tools.pick(rng, [6, 8, 10, 12] as const);
      const answer = String(2 * radius);
      const choices = tools.makeChoices(rng, answer, [
        String(radius),
        String((radius * radius) / 2),
        String(radius * radius),
      ]);
      const draft: ProblemDraft = {
        prompt:
          "A circle has area " +
          tex(`A=${radius * radius}\\pi`) +
          " square units. Find the exact integer value of its diameter.",
        answer,
        acceptableAnswers: [answer],
        choices,
        hint:
          "Take the square root of the area coefficient to recover the radius, then double it for the diameter.",
        steps: [
          "The area formula is " +
            tex("A=r^2\\pi") +
            ", so the radius is the square root of " +
            tex(`${radius * radius}`) +
            ", namely " +
            tex(`r=${radius}`) +
            ".",
          "The diameter is twice the radius, so the diameter is " +
            tex(`2r=${2 * radius}`) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "radius-only",
          answer: String(radius),
          diagnosis:
            "Stopping at the radius instead of doubling it misses the diameter.",
        },
        {
          id: "halved-area-coefficient",
          answer: String((radius * radius) / 2),
          diagnosis:
            "Halving the area coefficient instead of taking its square root and doubling it misses the diameter.",
        },
      ];
      return tools.attachMentor("transfer-circles-d2", draft, mistakes);
    } else {
      const inner = drawInt(rng, 2, 5);
      const outer = inner + drawInt(rng, 1, 4);
      const answer = String(outer * outer - inner * inner);
      const choices = tools.makeChoices(rng, answer, [
        String((outer - inner) * (outer - inner)),
        String(outer * outer),
        String(outer * outer + inner * inner),
      ]);
      const draft: ProblemDraft = {
        prompt:
          "Concentric circles have outer radius " +
          tex(`R=${outer}`) +
          " and inner radius " +
          tex(`r=${inner}`) +
          ". A student computed the ring area as " +
          tex(`(R-r)^2\\pi`) +
          " instead of " +
          tex(`(R^2-r^2)\\pi`) +
          ". If the true ring area is " +
          tex(`k\\pi`) +
          ", find the exact integer value of " +
          tex("k") +
          ".",
        answer,
        acceptableAnswers: [answer],
        choices,
        hint:
          "Subtract the inner area coefficient from the outer area coefficient; do not square their difference.",
        steps: [
          "The outer area coefficient is " +
            tex(`R^2=${outer * outer}`) +
            " and the inner area coefficient is " +
            tex(`r^2=${inner * inner}`) +
            ".",
          "Subtract the inner coefficient from the outer coefficient: " +
            tex(`R^2-r^2=${outer * outer}-${inner * inner}=${outer * outer - inner * inner}`) +
            ".",
          "Therefore " + tex(`k=${outer * outer - inner * inner}`) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "difference-squared",
          answer: String((outer - inner) * (outer - inner)),
          diagnosis:
            "Squaring the difference of the radii instead of subtracting the two area coefficients gives the wrong ring area.",
        },
        {
          id: "outer-area-only",
          answer: String(outer * outer),
          diagnosis:
            "Keeping only the outer area and forgetting to subtract the inner area overstates the ring area.",
        },
        {
          id: "areas-added",
          answer: String(outer * outer + inner * inner),
          diagnosis:
            "Adding the inner area instead of subtracting it overstates the ring area.",
        },
      ];
      return tools.attachMentor("transfer-circles-d3", draft, mistakes);
    }
  };
}
