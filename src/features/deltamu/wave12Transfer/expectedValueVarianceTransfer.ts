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

export function createExpectedValueVarianceTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-ev-var-d1";
      let target = 12;
      let v1 = 6;
      let v2 = 7;
      let v3 = 5;

      for (let attempt = 0; attempt < 200; attempt += 1) {
        const candidateTarget = randInt(rng, 8, 18);
        const candidateV1 = randInt(rng, 2, 16);
        const candidateV2 = randInt(rng, 2, 16);
        const candidateV3 = randInt(rng, 2, 16);
        const candidateSum = candidateV1 + candidateV2 + candidateV3;
        const candidateX = 4 * candidateTarget - candidateSum;
        const candidateByThree = 3 * candidateTarget - candidateSum;
        const candidateForget = candidateX + candidateV3;
        if (
          candidateX >= 2 &&
          candidateX !== candidateTarget &&
          candidateByThree >= 2 &&
          candidateByThree !== candidateX &&
          candidateByThree !== candidateTarget &&
          candidateForget !== candidateX &&
          candidateForget !== candidateTarget &&
          candidateForget !== candidateByThree
        ) {
          target = candidateTarget;
          v1 = candidateV1;
          v2 = candidateV2;
          v3 = candidateV3;
          break;
        }
      }

      const sum = v1 + v2 + v3;
      const x = 4 * target - sum;
      const byThree = 3 * target - sum;
      const forgetOne = x + v3;
      const ans = String(x);

      const draft: ProblemDraft = {
        patternId,
        prompt:
          "A fair spinner has four equal sectors. The first three sectors pay " +
          tex("v_1=" + v1) +
          ", " +
          tex("v_2=" + v2) +
          ", and " +
          tex("v_3=" + v3) +
          ", while the fourth sector pays an unknown amount " +
          tex("x") +
          ". The expected payout is " +
          tex("E[X]=" + target) +
          ". Find the exact integer value of " +
          tex("x") +
          " that makes the expected payout equal the target.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(byThree), String(target), String(forgetOne)]),
        hint:
          "The expected payout is the average of the four equally likely payouts, so their sum equals " +
          tex("4\\times" + target) +
          ". Solve that balance equation for " +
          tex("x") +
          ".",
        steps: [
          "Write the expected payout as the average of the four equally likely payouts: " +
            tex("E[X]=\\frac{v_1+v_2+v_3+x}{4}") +
            ".",
          "Set this average equal to the target and multiply both sides by four: " +
            tex("v_1+v_2+v_3+x=" + 4 * target) +
            ".",
          "Subtract the three known payouts from both sides: " +
            tex("x=" + 4 * target + "-" + sum) +
            ".",
          "Compute the remaining payout: " + tex("x=" + x) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "ev-var-d1-by-three",
          answer: String(byThree),
          diagnosis:
            "Multiplying the target by three instead of by four ignores one equally likely sector, so the total for " +
            tex("x") +
            " is understated.",
        },
        {
          id: "ev-var-d1-target",
          answer: String(target),
          diagnosis:
            "Reporting the target itself confuses the desired average with the unknown payout " +
            tex("x") +
            " needed to balance the other sectors.",
        },
      ];

      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-ev-var-d2";
      let variance = 4;
      let a = 3;
      let b = 5;

      for (let attempt = 0; attempt < 200; attempt += 1) {
        const candidateV = randInt(rng, 2, 9);
        const candidateA = randInt(rng, 2, 5);
        const candidateB = randInt(rng, 3, 15);
        const candidateAns = candidateA * candidateA * candidateV;
        const candidateLinear = candidateA * candidateV;
        const candidateShift = candidateAns + candidateB;
        const candidateLinearShift = candidateLinear + candidateB;
        if (
          candidateLinear !== candidateAns &&
          candidateShift !== candidateAns &&
          candidateLinearShift !== candidateAns &&
          candidateLinear !== candidateShift &&
          candidateLinear !== candidateLinearShift &&
          candidateShift !== candidateLinearShift
        ) {
          variance = candidateV;
          a = candidateA;
          b = candidateB;
          break;
        }
      }

      const ansNum = a * a * variance;
      const ans = String(ansNum);

      const draft: ProblemDraft = {
        patternId,
        prompt:
          "Let " +
          tex("X") +
          " be a random variable with variance " +
          tex("Var(X)=" + variance) +
          ". A new variable is formed by the linear transformation " +
          tex("Y=aX+b") +
          " where " +
          tex("a=" + a) +
          " and " +
          tex("b=" + b) +
          ". Find the exact integer value of " +
          tex("Var(Y)") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(a * variance), String(ansNum + b), String(a * variance + b)]),
        hint:
          "Variance responds to multiplication by squaring the multiplier, while adding a constant leaves the spread unchanged. Use " +
          tex("Var(aX+b)=a^2Var(X)") +
          " and substitute the given values.",
        steps: [
          "Apply the variance rule for a linear transformation: " + tex("Var(aX+b)=a^2Var(X)") + ".",
          "The shift " + tex("b=" + b) + " does not change the variance.",
          "Substitute " + tex("a=" + a) + " and " + tex("Var(X)=" + variance) + ": " + tex("Var(Y)=" + a + "^2\\times" + variance) + ".",
          "Compute the scaled variance: " + tex("Var(Y)=" + ansNum) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "ev-var-d2-linear",
          answer: String(a * variance),
          diagnosis:
            "Scaling variance by the multiplier instead of by its square understates how multiplication stretches the spread of " +
            tex("X") +
            ".",
        },
        {
          id: "ev-var-d2-shift",
          answer: String(ansNum + b),
          diagnosis:
            "Adding the shift constant to the variance is incorrect because a constant shift moves the center without changing the spread of " +
            tex("Y") +
            ".",
        },
      ];

      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-ev-var-d3";
      let m = 6;
      let d = 3;

      for (let attempt = 0; attempt < 200; attempt += 1) {
        const candidateM = randInt(rng, 4, 12);
        const candidateD = randInt(rng, 2, 7);
        if (candidateM > candidateD) {
          m = candidateM;
          d = candidateD;
          break;
        }
      }

      const ansNum = m * m + d * d;
      const ans = String(ansNum);

      const draft: ProblemDraft = {
        patternId,
        prompt:
          "A random variable " +
          tex("X") +
          " takes the values " +
          tex("(m-d)=" + (m - d)) +
          " and " +
          tex("(m+d)=" + (m + d)) +
          " with probability " +
          tex("\\frac{1}{2}") +
          " each. A student claimed " +
          tex("E[X^2]=(E[X])^2=" + m * m) +
          ". Find the true exact integer value of " +
          tex("E[X^2]") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, [String(m * m), String(m * m - d * d), String(m * m + d)]),
        hint:
          "Compute the mean first, then average the squares of the two possible values. Remember that " +
          tex("E[X^2]") +
          " is not generally equal to " +
          tex("(E[X])^2") +
          ".",
        steps: [
          "The two values are equally likely, so the mean is " + tex("E[X]=" + m) + ".",
          "Square each possible value and average the results: " + tex("E[X^2]=\\frac{(m-d)^2+(m+d)^2}{2}") + ".",
          "Expand and simplify using the given values: " + tex("E[X^2]=" + m + "^2+" + d + "^2") + ".",
          "Compute the true second moment: " + tex("E[X^2]=" + ansNum) + ".",
        ],
        formatConstraint: "evaluated-integer",
      };

      const mistakes: MistakePattern[] = [
        {
          id: "ev-var-d3-squared-mean",
          answer: String(m * m),
          diagnosis:
            "Claiming the second moment equals the square of the mean ignores the spread, so the contribution from " +
            tex("d") +
            " is missing.",
        },
        {
          id: "ev-var-d3-subtract-variance",
          answer: String(m * m - d * d),
          diagnosis:
            "Subtracting the variance instead of adding it reverses the role of the spread in the second moment for " +
            tex("X") +
            ".",
        },
      ];

      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
