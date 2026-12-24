import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT1GcfLcmPacksGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng): MultistepTaskDraft => {
    const pairs: [number, number][] = [
      [2, 3],
      [2, 5],
      [3, 4],
      [3, 5],
      [4, 5],
      [3, 7],
    ];
    const pair = tools.pick(rng, pairs);
    const p = pair[0];
    const q = pair[1];
    let g = tools.randInt(rng, 3, 8);
    if (g === p + q) {
      g = g + 1;
    }
    const A = g * p;
    const B = g * q;
    const T = p + q;
    const L = g * p * q;

    let smallerFactor = Math.floor(g / 2) || 1;
    if (smallerFactor === g) {
      smallerFactor = 1;
    }

    const setup =
      "A workshop prepares identical kits using " +
      tex(String(A)) +
      " brass bolts and " +
      tex(String(B)) +
      " steel washers. It also checks when two machines with cycle lengths " +
      tex(String(A)) +
      " and " +
      tex(String(B)) +
      " align again. Work through the greatest common factor, the size of each kit, and the least common multiple.";

    return {
      setup,
      parts: [
        {
          label: "a",
          title: "Find the greatest common factor",
          prompt:
            "Find the greatest common factor of " +
            tex(String(A)) +
            " and " +
            tex(String(B)) +
            " so the bolts and washers can be split into the greatest number of identical kits.",
          answer: String(g),
          acceptableAnswers: [String(g)],
          formatConstraint: "evaluated-integer",
          hint:
            "List the common factors of " +
            tex(String(A)) +
            " and " +
            tex(String(B)) +
            ", then choose the greatest one.",
          steps: [
            "Write the totals as " +
              tex("A=" + String(A)) +
              " and " +
              tex("B=" + String(B)) +
              ".",
            "Find every common factor of " +
              tex(String(A)) +
              " and " +
              tex(String(B)) +
              ".",
            "The greatest common factor is " +
              tex("\\gcd(" + String(A) + "," + String(B) + ")=" + String(g)) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "used-smaller-total",
              answer: String(A),
              diagnosis:
                "Used the smaller total instead of the greatest common factor.",
            },
            {
              id: "stopped-at-smaller-factor",
              answer: String(smallerFactor),
              diagnosis:
                "Stopped at a smaller common factor instead of the greatest common factor.",
            },
          ],
          carryForwardNote:
            "Use " +
            tex(String(g)) +
            " kits in the next part to divide both totals equally.",
        },
        {
          label: "b",
          title: "Count items per kit",
          prompt:
            "Dividing " +
            tex(String(A)) +
            " bolts and " +
            tex(String(B)) +
            " washers into " +
            tex(String(g)) +
            " identical kits gives " +
            tex(String(p)) +
            " bolts and " +
            tex(String(q)) +
            " washers per kit. Find the total number of items per kit.",
          answer: String(T),
          acceptableAnswers: [String(T)],
          formatConstraint: "evaluated-integer",
          hint:
            "Add the bolts per kit to the washers per kit, using " +
            tex(String(p)) +
            " and " +
            tex(String(q)) +
            ".",
          steps: [
            "Divide " +
              tex(String(A)) +
              " by " +
              tex(String(g)) +
              " to get " +
              tex(String(p)) +
              " bolts per kit.",
            "Divide " +
              tex(String(B)) +
              " by " +
              tex(String(g)) +
              " to get " +
              tex(String(q)) +
              " washers per kit.",
            "Add " +
              tex(String(p)) +
              " and " +
              tex(String(q)) +
              " to get " +
              tex(String(T)) +
              " items per kit.",
          ],
          mistakePatterns: [
            {
              id: "multiplied-per-kit-counts",
              answer: String(p * q),
              diagnosis:
                "Multiplied the per-kit counts instead of adding them for the total per kit.",
            },
            {
              id: "summed-workshop-totals",
              answer: String(A + B),
              diagnosis:
                "Summed the workshop totals without dividing by the number of kits.",
            },
          ],
          carryForwardNote:
            "Keep the kit count " +
            tex(String(g)) +
            " from the previous part for the next calculation.",
        },
        {
          label: "c",
          title: "Find the least common multiple",
          prompt:
            "Two machines have cycle lengths " +
            tex(String(A)) +
            " and " +
            tex(String(B)) +
            ". Using the greatest common factor " +
            tex(String(g)) +
            ", find the least common multiple of " +
            tex(String(A)) +
            " and " +
            tex(String(B)) +
            ".",
          answer: String(L),
          acceptableAnswers: [String(L)],
          formatConstraint: "evaluated-integer",
          hint:
            "Multiply " +
            tex(String(A)) +
            " and " +
            tex(String(B)) +
            ", then divide the product by the greatest common factor " +
            tex(String(g)) +
            ".",
          steps: [
            "Compute the product " +
              tex(String(A) + "\\times" + String(B) + "=" + String(A * B)) +
              ".",
            "Divide that product by the greatest common factor " +
              tex(String(g)) +
              " to get " +
              tex(String(L)) +
              ".",
            "The least common multiple is " +
              tex(
                "\\operatorname{lcm}(" +
                  String(A) +
                  "," +
                  String(B) +
                  ")=" +
                  String(L)
              ) +
              ", the first time both machines align again.",
          ],
          mistakePatterns: [
            {
              id: "multiplied-without-dividing",
              answer: String(A * B),
              diagnosis:
                "Multiplied the cycle lengths without dividing by the greatest common factor.",
            },
            {
              id: "added-cycle-lengths",
              answer: String(A + B),
              diagnosis:
                "Added the cycle lengths instead of finding a common multiple.",
            },
          ],
          carryForwardNote:
            "This least common multiple completes the chain by using the greatest common factor found earlier.",
        },
      ],
    };
  };
}
