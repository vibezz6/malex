import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function randomSign(rng: Rng): number {
  return rng() < 0.5 ? -1 : 1;
}

function buildDistractors(correct: number, candidates: number[]): string[] {
  const correctStr = String(correct);
  const seen = new Set<string>([correctStr]);
  const out: string[] = [];
  for (const candidate of candidates) {
    const s = String(candidate);
    if (!seen.has(s)) {
      out.push(s);
      seen.add(s);
    }
    if (out.length === 3) {
      return out;
    }
  }
  let step = 1;
  while (out.length < 3) {
    for (const delta of [step, -step]) {
      if (out.length === 3) {
        break;
      }
      const s = String(correct + delta);
      if (!seen.has(s)) {
        out.push(s);
        seen.add(s);
      }
    }
    step += 1;
  }
  return out;
}

export function createDistanceMidpointTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      const xm = randInt(rng, -5, 5);
      const delta = tools.pick(rng, [-6, -4, -2, 2, 4, 6] as const);
      const x1 = xm + delta;
      const x2 = 2 * xm - x1;
      const y1 = randInt(rng, -6, 6);
      const ym = randInt(rng, -6, 6);
      const avg = (x1 + xm) / 2;
      const addWrong = 2 * xm + x1;
      const swapWrong = 2 * x1 - xm;
      const ans = String(x2);
      const distractors = buildDistractors(x2, [avg, addWrong, swapWrong]);
      const choices = tools.makeChoices(rng, ans, distractors);
      const draft: ProblemDraft = {
        patternId: "transfer-distance-midpoint-d1",
        prompt:
          "Segment " +
          tex("AB") +
          " has endpoint " +
          tex("A=(" + x1 + "," + y1 + ")") +
          " and midpoint " +
          tex("M=(" + xm + "," + ym + ")") +
          ". Find the exact " +
          tex("x") +
          " coordinate of endpoint " +
          tex("B") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint:
          "Double the midpoint coordinate and subtract the known endpoint coordinate: " +
          tex("x_2=2x_m-x_1") +
          ".",
        steps: [
          "The midpoint is halfway between the endpoints, so " + tex("x_m=(x_1+x_2)/2") + ".",
          "Solve for " + tex("x_2") + " by doubling both sides and subtracting " + tex("x_1") + ": " + tex("x_2=2x_m-x_1") + ".",
          "Substitute " + tex("x_m=" + xm) + " and " + tex("x_1=" + x1) + " to get " + tex("x_2=" + x2) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakeCandidates: MistakePattern[] = [
        {
          id: "d1-average",
          answer: String(avg),
          diagnosis:
            "Averaging the known endpoint and the midpoint instead of doubling the midpoint and subtracting the known endpoint.",
        },
        {
          id: "d1-add",
          answer: String(addWrong),
          diagnosis:
            "Doubling the midpoint and adding the known endpoint instead of subtracting the known endpoint.",
        },
        {
          id: "d1-swap",
          answer: String(swapWrong),
          diagnosis:
            "Doubling the known endpoint and subtracting the midpoint instead of doubling the midpoint and subtracting the known endpoint.",
        },
      ];
      const seenMistakes = new Set<string>();
      const mistakes: MistakePattern[] = [];
      for (const candidate of mistakeCandidates) {
        if (candidate.answer !== ans && !seenMistakes.has(candidate.answer)) {
          mistakes.push(candidate);
          seenMistakes.add(candidate.answer);
        }
      }
      return tools.attachMentor("transfer-distance-midpoint-d1", draft, mistakes);
    } else if (level === 2) {
      const triple = tools.pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17]] as const);
      const scale = tools.pick(rng, [1, 2] as const);
      const legA = triple[0];
      const legB = triple[1];
      const hyp = triple[2];
      const dx = legA * scale * randomSign(rng);
      const dy = legB * scale * randomSign(rng);
      const x1 = randInt(rng, -12, 12);
      const y1 = randInt(rng, -12, 12);
      const x2 = x1 + dx;
      const y2 = y1 + dy;
      const d = hyp * scale;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      const manhattan = absDx + absDy;
      const diffAbs = Math.abs(absDx - absDy);
      const maxLeg = Math.max(absDx, absDy);
      const ans = String(d);
      const distractors = buildDistractors(d, [manhattan, diffAbs, maxLeg]);
      const choices = tools.makeChoices(rng, ans, distractors);
      const draft: ProblemDraft = {
        patternId: "transfer-distance-midpoint-d2",
        prompt:
          "Points " +
          tex("A=(" + x1 + "," + y1 + ")") +
          " and " +
          tex("B=(" + x2 + "," + y2 + ")") +
          ". Find the exact distance " +
          tex("d") +
          " between the points.",
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint:
          "Square the horizontal and vertical changes, add them, then take the square root: " +
          tex("d^2=(x_2-x_1)^2+(y_2-y_1)^2") +
          ".",
        steps: [
          "The horizontal change is " + tex("x_2-x_1=" + dx) + " and the vertical change is " + tex("y_2-y_1=" + dy) + ".",
          "Square and add the changes: " + tex("d^2=" + absDx + "^2+" + absDy + "^2=" + d * d) + ".",
          "Take the square root: " + tex("d=" + d) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "d2-manhattan",
          answer: String(manhattan),
          diagnosis:
            "Adding the absolute horizontal and vertical changes instead of combining them with the Pythagorean theorem.",
        },
        {
          id: "d2-difference",
          answer: String(diffAbs),
          diagnosis:
            "Taking the absolute difference of the horizontal and vertical changes instead of combining them with the Pythagorean theorem.",
        },
      ];
      return tools.attachMentor("transfer-distance-midpoint-d2", draft, mistakes);
    } else {
      let a = randInt(rng, 1, 7);
      const delta = tools.pick(rng, [-6, -4, -2, 2, 4, 6] as const);
      let b = a + delta;
      if (b < 1) {
        b = a + Math.abs(delta);
      }
      if (b === 3 * a) {
        b += 2;
      }
      a = a;
      const y1 = randInt(rng, -6, 6);
      const y2 = randInt(rng, -6, 6);
      const answerNum = (b - a) / 2;
      const signWrong = (b + a) / 2;
      const noHalfWrong = b - a;
      const flipWrong = (a - b) / 2;
      const ans = String(answerNum);
      const distractors = buildDistractors(answerNum, [signWrong, noHalfWrong, flipWrong]);
      const choices = tools.makeChoices(rng, ans, distractors);
      const draft: ProblemDraft = {
        patternId: "transfer-distance-midpoint-d3",
        prompt:
          "The endpoints are " +
          tex("P=(-" + a + "," + y1 + ")") +
          " and " +
          tex("Q=(" + b + "," + y2 + ")") +
          ". A student used " +
          tex("(" + b + "-(-" + a + "))/2") +
          " instead of " +
          tex("(" + b + "+(-" + a + "))/2") +
          ". Find the true " +
          tex("x") +
          " coordinate of the midpoint.",
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint:
          "Add the two x coordinates and halve the sum: " +
          tex("x_m=(x_1+x_2)/2") +
          ".",
        steps: [
          "Add the x coordinates: " + tex("-" + a + "+" + b + "=" + (b - a)) + ".",
          "Halve the sum: " + tex("(" + (b - a) + ")/2=" + answerNum) + ".",
          "So the true midpoint x coordinate is " + tex("x_m=" + answerNum) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "d3-sign",
          answer: String(signWrong),
          diagnosis:
            "Subtracting the negative endpoint instead of adding it, which flips the sign handling for the first coordinate.",
        },
        {
          id: "d3-no-half",
          answer: String(noHalfWrong),
          diagnosis:
            "Adding the coordinates but forgetting to halve the sum to find the midpoint.",
        },
      ];
      return tools.attachMentor("transfer-distance-midpoint-d3", draft, mistakes);
    }
  };
}
