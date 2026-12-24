import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT3TwoLegRateBoostGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const v1 = tools.pick(rng, [20, 30, 40, 50, 60]);
    const p = tools.pick(rng, [10, 20, 30, 40, 50]);
    const t1 = tools.randInt(rng, 2, 4);
    const t2 = tools.randInt(rng, 2, 5);

    const boost = (v1 * p) / 100;
    const v2 = v1 + boost;
    const d1 = v1 * t1;
    const d2 = v2 * t2;
    const total = d1 + d2;

    const setup =
      "A delivery train travels at " +
      tex("v_1=" + String(v1)) +
      " kilometers per hour for " +
      tex("t_1=" + String(t1)) +
      " hours on the first leg. " +
      "On the second leg, it increases its speed by " +
      tex(String(p)) +
      " percent and travels for " +
      tex("t_2=" + String(t2)) +
      " hours. " +
      "Distance for a leg is rate times time.";

    const partA = {
      label: "a" as const,
      title: "Compute Leg 1 distance",
      prompt:
        "Compute the distance traveled on the first leg using speed " +
        tex("v_1=" + String(v1)) +
        " and time " +
        tex("t_1=" + String(t1)) +
        ". Use " +
        tex("d_1=v_1\\times t_1") +
        " and give the distance in kilometers.",
      answer: String(d1),
      acceptableAnswers: [String(d1)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "Distance is rate times time, so multiply the speed by the time for the first leg: " +
        tex("d_1=" + String(v1) + "\\times" + String(t1)) +
        ".",
      steps: [
        "Identify the first-leg speed and time: " +
          tex("v_1=" + String(v1)) +
          " and " +
          tex("t_1=" + String(t1)) +
          ".",
        "Multiply speed by time: " +
          tex("d_1=" + String(v1) + "\\times" + String(t1)) +
          ".",
        "Evaluate: " + tex("d_1=" + String(d1)) + ".",
      ],
      mistakePatterns: [
        {
          id: "added-speed-and-time",
          answer: String(v1 + t1),
          diagnosis:
            "Added the speed and the time instead of multiplying them to find the distance.",
        },
        {
          id: "divided-speed-by-time",
          answer: String(Math.floor(v1 / t1)),
          diagnosis:
            "Divided the speed by the time instead of multiplying speed by time.",
        },
      ],
      carryForwardNote:
        "Carry this first-leg distance forward: " +
        tex("d_1=" + String(d1)) +
        ". You will need it again when adding the second-leg distance in the final part.",
    };

    const partB = {
      label: "b" as const,
      title: "Find the boosted Leg 2 speed",
      prompt:
        "Find the boosted speed for the second leg. The speed increases from " +
        tex("v_1=" + String(v1)) +
        " by " +
        tex(String(p)) +
        " percent. Use " +
        tex("v_2=v_1+\\frac{" + String(p) + "}{100}\\times v_1") +
        " and give the new speed in kilometers per hour.",
      answer: String(v2),
      acceptableAnswers: [String(v2)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "First find " +
        tex(String(p)) +
        " percent of the original speed, then add that increase to the original speed. Compute the increase as " +
        tex("\\frac{" + String(p) + "}{100}\\times" + String(v1)) +
        ", then add it to " +
        tex(String(v1)) +
        ".",
      steps: [
        "Find the percent increase: " +
          tex("\\frac{" + String(p) + "}{100}\\times" + String(v1) + "=" + String(boost)) +
          ".",
        "Add the increase to the original speed: " +
          tex("v_2=" + String(v1) + "+" + String(boost)) +
          ".",
        "Evaluate: " + tex("v_2=" + String(v2)) + ".",
      ],
      mistakePatterns: [
        {
          id: "added-percent-number-directly",
          answer: String(v1 + p),
          diagnosis:
            "Added the percent number directly to the speed instead of finding the percent of the speed.",
        },
        {
          id: "reported-only-the-increase",
          answer: String(boost),
          diagnosis:
            "Reported only the amount of the increase instead of adding that increase to the original speed.",
        },
      ],
      carryForwardNote:
        "Carry this boosted speed forward: " +
        tex("v_2=" + String(v2)) +
        ". Use it with the second-leg time in the final part.",
    };

    const partC = {
      label: "c" as const,
      title: "Compute total two-leg distance",
      prompt:
        "Compute the total distance for both legs. Use the first-leg distance " +
        tex("d_1=" + String(d1)) +
        ", the boosted speed " +
        tex("v_2=" + String(v2)) +
        ", and the second-leg time " +
        tex("t_2=" + String(t2)) +
        ". Use " +
        tex("D=d_1+v_2\\times t_2") +
        ".",
      answer: String(total),
      acceptableAnswers: [String(total)],
      formatConstraint: "evaluated-integer" as const,
      hint:
        "First find the second-leg distance by multiplying the boosted speed by the second-leg time, then add the first-leg distance: " +
        tex("D=" + String(d1) + "+" + String(v2) + "\\times" + String(t2)) +
        ".",
      steps: [
        "Find the second-leg distance: " +
          tex("d_2=" + String(v2) + "\\times" + String(t2) + "=" + String(d2)) +
          ".",
        "Add the first-leg distance: " +
          tex("D=" + String(d1) + "+" + String(d2)) +
          ".",
        "Evaluate: " + tex("D=" + String(total)) + ".",
      ],
      mistakePatterns: [
        {
          id: "used-unboosted-speed-for-both-legs",
          answer: String(v1 * (t1 + t2)),
          diagnosis:
            "Used the unboosted speed for both legs instead of using the boosted speed for the second leg.",
        },
        {
          id: "reported-only-second-leg-distance",
          answer: String(d2),
          diagnosis:
            "Reported only the second-leg distance instead of adding the first-leg distance.",
        },
      ],
      carryForwardNote:
        "This total completes the journey: " +
        tex("D=" + String(total)) +
        ". The value combines both legs using the boosted speed for the second leg.",
    };

    return {
      setup,
      parts: [partA, partB, partC],
    };
  };
}
