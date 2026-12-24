import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT3UnitRateForecastGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    const r = tools.randInt(rng, 12, 28);
    const t1 = tools.randInt(rng, 3, 6);
    const t2 = tools.randInt(rng, t1 + 2, t1 + 6);
    const M1 = r * t1;
    const M2 = r * t2;
    let Q = tools.randInt(rng, M1 + 5, M2 - 6);
    if (Math.abs(Q - M1) === M2 - Q) {
      if (Q < M2 - 6) {
        Q = Q + 1;
      } else {
        Q = Q - 1;
      }
    }
    const S = M2 - Q;

    const answerA = String(r);
    const answerB = String(M2);
    const answerC = String(S);

    const setup =
      "A three-dimensional printer finishes " +
      tex(String(M1)) +
      " brackets in " +
      tex(String(t1)) +
      " hours at a constant rate. You plan a " +
      tex(String(t2)) +
      "-hour run against a quota of " +
      tex(String(Q)) +
      " brackets.";

    const partA = {
      label: "a" as const,
      title: "Find the hourly unit rate",
      prompt:
        "Divide the opening total by the opening time to find the hourly rate. Compute " +
        tex("\\frac{M_1}{t_1}") +
        " with " +
        tex(String(M1)) +
        " brackets and " +
        tex(String(t1)) +
        " hours.",
      answer: answerA,
      acceptableAnswers: [answerA],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "A unit rate divides the total by the time. Set up " +
        tex("\\frac{M_1}{t_1}") +
        " and divide the opening total by the opening hours.",
      steps: [
        "Write the unit rate as total divided by hours: " + tex("\\frac{M_1}{t_1}"),
        "Substitute the opening values: " + tex("\\frac{" + String(M1) + "}{" + String(t1) + "}"),
        "Divide to get the hourly rate: " + tex(String(r)) + " brackets per hour.",
      ],
      mistakePatterns: [
        {
          id: "a-multiply-total-by-hours",
          answer: String(M1 * t1),
          diagnosis:
            "Multiplied the total by the hours instead of dividing the total by the hours to form the unit rate.",
        },
        {
          id: "a-subtract-hours-from-total",
          answer: String(M1 - t1),
          diagnosis:
            "Subtracted the hours from the total instead of dividing the total by the hours.",
        },
      ],
      carryForwardNote:
        "Carry " +
        tex(String(r)) +
        " brackets per hour into the next part, where this rate scales with the longer run of " +
        tex(String(t2)) +
        " hours.",
    };

    const partB = {
      label: "b" as const,
      title: "Project output over the longer run",
      prompt:
        "Using the hourly rate from part a, project the output for the longer run. Compute " +
        tex("r\\times{t_2}") +
        " with " +
        tex(String(r)) +
        " brackets per hour for " +
        tex(String(t2)) +
        " hours.",
      answer: answerB,
      acceptableAnswers: [answerB],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Multiply the hourly rate by the new number of hours instead of adding the extra hours. Use " +
        tex("r\\times{t_2}") +
        ".",
      steps: [
        "Write the forecast output as rate times time: " + tex("r\\times{t_2}"),
        "Substitute the rate and the longer time: " + tex(String(r) + "\\times{" + String(t2) + "}"),
        "Multiply to get the projected total: " + tex(String(M2)) + " brackets.",
      ],
      mistakePatterns: [
        {
          id: "b-add-extra-hours-only",
          answer: String(M1 + (t2 - t1)),
          diagnosis:
            "Added the extra hours directly to the opening total instead of multiplying the extra hours by the hourly rate.",
        },
        {
          id: "b-add-rate-and-time",
          answer: String(r + t2),
          diagnosis:
            "Added the rate and the time together instead of multiplying the rate by the time.",
        },
      ],
      carryForwardNote:
        "Carry the projected total " +
        tex(String(M2)) +
        " brackets into the next part, where it will be compared with the quota of " +
        tex(String(Q)) +
        " brackets.",
    };

    const partC = {
      label: "c" as const,
      title: "Find the surplus above quota",
      prompt:
        "Using the projected total from part b, find how many brackets exceed the quota. Compute " +
        tex("M_2-Q") +
        " with " +
        tex(String(M2)) +
        " projected and " +
        tex(String(Q)) +
        " required.",
      answer: answerC,
      acceptableAnswers: [answerC],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Surplus means forecast minus quota, so subtract the quota from the projected total. Use " +
        tex("M_2-Q") +
        ".",
      steps: [
        "Write the surplus as forecast minus quota: " + tex("M_2-Q"),
        "Substitute the projected total and the quota: " + tex(String(M2) + "-" + String(Q)),
        "Subtract to get the surplus: " + tex(String(S)) + " brackets.",
      ],
      mistakePatterns: [
        {
          id: "c-add-quota-to-forecast",
          answer: String(M2 + Q),
          diagnosis:
            "Added the quota to the forecast total instead of subtracting the quota from the forecast total.",
        },
        {
          id: "c-compare-quota-with-short-run",
          answer: String(Math.abs(Q - M1)),
          diagnosis:
            "Compared the quota against the shorter opening run instead of comparing it against the longer forecast run.",
        },
      ],
      carryForwardNote:
        "This surplus shows the margin above the quota for the longer run, completing the forecast comparison against " +
        tex(String(Q)) +
        " brackets.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
