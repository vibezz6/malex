import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;
type Triple = readonly [number, number, number];

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0 ? 1 : x;
}

function fracKey(num: number, den: number): string {
  const d = gcd(num, den);
  return String(num / d) + "/" + String(den / d);
}

function fracDistractors(
  tools: CalcExpansionTools,
  num: number,
  den: number,
  candidates: ReadonlyArray<readonly [number, number]>,
): string[] {
  const seen = new Set<string>();
  seen.add(fracKey(num, den));
  const out: string[] = [];
  const tryAdd = (n: number, d: number): void => {
    if (n <= 0 || d <= 0 || out.length >= 3) {
      return;
    }
    const key = fracKey(n, d);
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    out.push(tools.formatFrac(n, d));
  };
  candidates.forEach((pair) => tryAdd(pair[0], pair[1]));
  let offset = 1;
  while (out.length < 3 && offset <= 8) {
    tryAdd(num + offset, den);
    tryAdd(num, den + offset);
    tryAdd(num + offset, den + offset);
    offset += 1;
  }
  return out;
}

function intDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>();
  seen.add(answer);
  const out: string[] = [];
  const tryAdd = (value: number): void => {
    if (value <= 0 || seen.has(value) || out.length >= 3) {
      return;
    }
    seen.add(value);
    out.push(String(value));
  };
  candidates.forEach(tryAdd);
  let offset = 1;
  while (out.length < 3 && offset <= 10) {
    tryAdd(answer + offset);
    tryAdd(Math.max(1, answer - offset));
    offset += 1;
  }
  return out;
}

const TRIPLES: Triple[] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
];

function buildLevel1(tools: CalcExpansionTools, rng: Rng): ProblemDraft {
  const triple = tools.pick(rng, TRIPLES);
  const a = triple[0];
  const b = triple[1];
  const c = triple[2];
  const query = tools.pick(rng, ["tan", "cos"] as const);
  if (query === "tan") {
    const ans = tools.formatFrac(a, b);
    const mistakes: MistakePattern[] = [
      {
        id: "flipped-tangent-ratio",
        answer: tools.formatFrac(b, a),
        diagnosis: "Flipped the tangent ratio by placing the adjacent side over the opposite side.",
      },
      {
        id: "used-sine-for-tangent",
        answer: tools.formatFrac(a, c),
        diagnosis: "Used the sine ratio instead of the tangent ratio for the requested angle.",
      },
    ];
    return tools.attachMentor(
      "transfer-right-trig-d1",
      {
        prompt:
          "In a right triangle, " +
          tex("\\sin(\\theta) = " + a + "/" + c) +
          " with opposite side " +
          tex(String(a)) +
          " and hypotenuse " +
          tex(String(c)) +
          ". Find the exact value of " +
          tex("\\tan(\\theta)") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          fracDistractors(tools, a, b, [[b, a], [a, c], [c, b], [c, a], [a + 1, b]]),
        ),
        hint:
          "Tangent uses " +
          tex("\\tan(\\theta)") +
          " as opposite over adjacent. Find the adjacent side from the triple.",
        steps: [
          "Sine gives the opposite side as " + tex(String(a)) + " and the hypotenuse as " + tex(String(c)) + ".",
          "The remaining side of the triple, " + tex(String(b)) + ", is adjacent to angle " + tex("\\theta") + ".",
          "Therefore " + tex("\\tan(\\theta) = " + a + "/" + b) + ", which reduces to " + tex(ans) + ".",
        ],
        formatConstraint: "simplified-fraction",
      },
      mistakes,
    );
  }
  const ans = tools.formatFrac(b, c);
  const mistakes: MistakePattern[] = [
    {
      id: "used-sine-for-cosine",
      answer: tools.formatFrac(a, c),
      diagnosis: "Used the sine ratio instead of the cosine ratio for the requested angle.",
    },
    {
      id: "flipped-cosine-ratio",
      answer: tools.formatFrac(c, b),
      diagnosis: "Flipped the cosine ratio by placing the hypotenuse over the adjacent side.",
    },
  ];
  return tools.attachMentor(
    "transfer-right-trig-d1",
    {
      prompt:
        "In a right triangle, " +
        tex("\\sin(\\theta) = " + a + "/" + c) +
        " with opposite side " +
        tex(String(a)) +
        " and hypotenuse " +
        tex(String(c)) +
        ". Find the exact value of " +
        tex("\\cos(\\theta)") +
        ".",
      answer: ans,
      acceptableAnswers: [ans],
      choices: tools.makeChoices(
        rng,
        ans,
        fracDistractors(tools, b, c, [[a, c], [c, b], [a, b], [b + 1, c], [c, a]]),
      ),
      hint:
        "Cosine uses " +
        tex("\\cos(\\theta)") +
        " as adjacent over hypotenuse. Find the adjacent side from the triple.",
      steps: [
        "Sine gives the opposite side as " + tex(String(a)) + " and the hypotenuse as " + tex(String(c)) + ".",
        "The remaining side of the triple, " + tex(String(b)) + ", is adjacent to angle " + tex("\\theta") + ".",
        "Therefore " + tex("\\cos(\\theta) = " + b + "/" + c) + ", which reduces to " + tex(ans) + ".",
      ],
      formatConstraint: "simplified-fraction",
    },
    mistakes,
  );
}

function buildLevel2(tools: CalcExpansionTools, rng: Rng): ProblemDraft {
  const triple = tools.pick(rng, TRIPLES);
  const a = triple[0];
  const b = triple[1];
  const c = triple[2];
  const k = tools.pick(rng, [1, 2, 3] as const);
  const hyp = k * c;
  const opposite = k * a;
  const adjacent = k * b;
  const query = tools.pick(rng, ["BC", "AC"] as const);
  if (query === "BC") {
    const ans = String(opposite);
    const mistakes: MistakePattern[] = [
      {
        id: "used-adjacent-side-for-opposite",
        answer: String(adjacent),
        diagnosis: "Used the adjacent side instead of the side opposite angle A.",
      },
      {
        id: "subtracted-opposite-from-hypotenuse",
        answer: String(hyp - opposite),
        diagnosis: "Subtracted the opposite side from the hypotenuse instead of using the sine ratio.",
      },
    ];
    return tools.attachMentor(
      "transfer-right-trig-d2",
      {
        prompt:
          "In right triangle " +
          tex("ABC") +
          ", the right angle is at " +
          tex("C") +
          ", " +
          tex("AB = " + hyp) +
          ", and " +
          tex("\\sin(A) = " + a + "/" + c) +
          ". Find the length of " +
          tex("BC") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(opposite, [adjacent, hyp - opposite, hyp, a, b])),
        hint:
          "Sine of angle " +
          tex("A") +
          " uses the side opposite angle " +
          tex("A") +
          " over the hypotenuse. The side adjacent to angle " +
          tex("B") +
          " is the same side opposite angle " +
          tex("A") +
          ".",
        steps: [
          "By definition, " + tex("\\sin(A) = BC / AB") + ", so " + tex("BC / " + hyp + " = " + a + "/" + c) + ".",
          "Cross-multiply and divide by " + tex(String(c)) + " to get " + tex("BC = " + opposite) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }
  const ans = String(adjacent);
  const mistakes: MistakePattern[] = [
    {
      id: "used-opposite-side-for-adjacent",
      answer: String(opposite),
      diagnosis: "Used the opposite side instead of the side adjacent to angle A.",
    },
    {
      id: "subtracted-adjacent-from-hypotenuse",
      answer: String(hyp - adjacent),
      diagnosis: "Subtracted the adjacent side from the hypotenuse instead of using the Pythagorean theorem.",
    },
  ];
  return tools.attachMentor(
    "transfer-right-trig-d2",
    {
      prompt:
        "In right triangle " +
        tex("ABC") +
        ", the right angle is at " +
        tex("C") +
        ", " +
        tex("AB = " + hyp) +
        ", and " +
        tex("\\sin(A) = " + a + "/" + c) +
        ". Find the length of " +
        tex("AC") +
        ".",
      answer: ans,
      acceptableAnswers: [ans],
      choices: tools.makeChoices(rng, ans, intDistractors(adjacent, [opposite, hyp - adjacent, hyp, a, b])),
      hint:
        "First use " +
        tex("\\sin(A)") +
        " to find the other leg, then use the Pythagorean theorem to find the remaining leg.",
      steps: [
        "From sine, " + tex("BC = " + opposite) + ".",
        "Use Pythagoras: " + tex("AC^2 = " + hyp + "^2 - " + opposite + "^2") + ".",
        "Taking the positive square root gives " + tex("AC = " + adjacent) + ".",
      ],
      formatConstraint: "evaluated-integer",
    },
    mistakes,
  );
}

function buildLevel3(tools: CalcExpansionTools, rng: Rng): ProblemDraft {
  const triple = tools.pick(rng, TRIPLES);
  const a = triple[0];
  const b = triple[1];
  const c = triple[2];
  const k = tools.pick(rng, [2, 3, 4] as const);
  const hyp = k * c;
  const opposite = k * a;
  const adjacent = k * b;
  const query = tools.pick(rng, ["hyp-from-tan", "hyp-from-sin"] as const);
  if (query === "hyp-from-tan") {
    const ans = String(hyp);
    const mistakes: MistakePattern[] = [
      {
        id: "reported-opposite-side-as-hypotenuse",
        answer: String(opposite),
        diagnosis: "Reported the opposite side instead of scaling up to the hypotenuse.",
      },
      {
        id: "added-legs-instead-of-using-triple",
        answer: String(opposite + adjacent),
        diagnosis: "Added the two legs instead of using the Pythagorean triple ratio.",
      },
    ];
    return tools.attachMentor(
      "transfer-right-trig-d3",
      {
        prompt:
          "In a right triangle, angle " +
          tex("A") +
          " has " +
          tex("\\tan(A) = " + a + "/" + b) +
          " and the side adjacent to angle " +
          tex("A") +
          " has length " +
          tex(String(adjacent)) +
          ". Find the length of the hypotenuse.",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, intDistractors(hyp, [opposite + adjacent, opposite, adjacent, c])),
        hint:
          "The tangent ratio gives the leg ratio. Scale the whole triple so the adjacent side matches the given length.",
        steps: [
          "Tangent gives opposite to adjacent as " + tex(a + "/" + b) + ".",
          "The adjacent side " + tex(String(adjacent)) + " is " + tex(String(k)) + " times " + tex(String(b)) + ", so scale every side by " + tex(String(k)) + ".",
          "The hypotenuse is " + tex(String(k)) + " times " + tex(String(c)) + ", giving " + tex("AB = " + hyp) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  }
  const ans = String(hyp);
  const mistakes: MistakePattern[] = [
    {
      id: "reported-adjacent-side-as-hypotenuse",
      answer: String(adjacent),
      diagnosis: "Reported the adjacent side instead of scaling up to the hypotenuse.",
    },
    {
      id: "added-legs-instead-of-using-triple",
      answer: String(opposite + adjacent),
      diagnosis: "Added the two legs instead of using the Pythagorean triple ratio.",
    },
  ];
  return tools.attachMentor(
    "transfer-right-trig-d3",
    {
      prompt:
        "In a right triangle, angle " +
        tex("A") +
        " has " +
        tex("\\sin(A) = " + a + "/" + c) +
        " and the side opposite angle " +
        tex("A") +
        " has length " +
        tex(String(opposite)) +
        ". Find the length of the hypotenuse.",
      answer: ans,
      acceptableAnswers: [ans],
      choices: tools.makeChoices(rng, ans, intDistractors(hyp, [opposite + adjacent, adjacent, opposite, c])),
      hint:
        "The sine ratio gives the opposite side to hypotenuse ratio. Scale the triple so the opposite side matches the given length.",
      steps: [
        "Sine gives opposite to hypotenuse as " + tex(a + "/" + c) + ".",
        "The opposite side " + tex(String(opposite)) + " is " + tex(String(k)) + " times " + tex(String(a)) + ", so scale every side by " + tex(String(k)) + ".",
        "The hypotenuse is " + tex(String(k)) + " times " + tex(String(c)) + ", giving " + tex("AB = " + hyp) + ".",
      ],
      formatConstraint: "evaluated-integer",
    },
    mistakes,
  );
}

export function createRightTriangleTrigTransferGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      return buildLevel1(tools, rng);
    }
    if (level === 2) {
      return buildLevel2(tools, rng);
    }
    return buildLevel3(tools, rng);
  };
}
