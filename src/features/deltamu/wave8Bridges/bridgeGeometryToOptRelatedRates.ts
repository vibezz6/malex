import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function intDistractors(ans: number, wrongs: number[]): string[] {
  const used = new Set<number>([ans]);
  const out: string[] = [];
  const candidates: number[] = [
    ...wrongs,
    ans + 1,
    ans - 1,
    ans + 2,
    ans - 2,
    ans + 3,
    ans - 3,
    ans + 4,
    ans - 4,
    ans + 5,
    ans - 5,
    ans * 2,
    -ans,
    ans + 6,
    ans - 6,
  ];
  for (const w of candidates) {
    if (used.has(w)) continue;
    used.add(w);
    out.push(String(w));
    if (out.length >= 5) break;
  }
  return out;
}

export function createBridgeGeometryToOptRelatedRatesGenerator(
  tools: CalcExpansionTools,
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng: Rng, difficulty?: DifficultyLevel): ProblemDraft => {
    const level: DifficultyLevel =
      difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const s = tools.randInt(rng, 3, 9);
      const variant = tools.pick(rng, ["full", "wall"] as const);

      if (variant === "full") {
        const ansNum = s * s;
        const ans = String(ansNum);
        const mistakes: MistakePattern[] = [
          {
            id: "returned-side-length",
            answer: String(s),
            diagnosis: "Returning a side length instead of the maximum area.",
          },
          {
            id: "squared-full-perimeter",
            answer: String(4 * s * s),
            diagnosis: "Squaring the full perimeter instead of halving it first.",
          },
        ];
        return tools.attachMentor(
          "bridge-geo-opt-d1",
          {
            prompt:
              "A rectangular garden has perimeter " +
              tex("P = " + 4 * s) +
              ". Let one side have length " +
              tex("x") +
              " and the other side be determined by the perimeter. What is the maximum possible area of the garden?",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(
              rng,
              ans,
              intDistractors(ansNum, [s, 4 * s * s, 2 * s * s, 2 * s, ansNum + s]),
            ),
            hint:
              "Write the area as a function of " +
              tex("x") +
              ", differentiate, set the derivative equal to zero, then substitute back.",
            steps: [
              "The other side is " +
                tex(2 * s + " - x") +
                " because the two side lengths add to half the perimeter.",
              "So " +
                tex("A(x) = x(" + 2 * s + " - x)") +
                ", and " +
                tex("A'(x) = " + 2 * s + " - 2x") +
                ".",
              "Setting " +
                tex("A'(x) = 0") +
                " gives " +
                tex("x = " + s) +
                ", so the other side is also " +
                tex(String(s)) +
                ".",
              "The maximum area is " +
                tex(s + " \\times " + s + " = " + ansNum) +
                ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }

      const ansNum = 2 * s * s;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "returned-perpendicular-side",
          answer: String(s),
          diagnosis: "Returning the perpendicular side length instead of the maximum area.",
        },
        {
          id: "used-square-formula",
          answer: String(s * s),
          diagnosis: "Using the square formula instead of accounting for the wall saving one side.",
        },
      ];
      return tools.attachMentor(
        "bridge-geo-opt-d1",
        {
          prompt:
            "A fence runs along a straight wall and encloses a rectangular pen using three sides only. The total fencing length is " +
            tex("P = " + 4 * s) +
            ". Let each side perpendicular to the wall have length " +
            tex("x") +
            ". What is the maximum possible area of the pen?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [s, s * s, 4 * s * s, 2 * s, ansNum - s]),
          ),
          hint:
            "Write the parallel side in terms of " +
            tex("x") +
            " from the fencing total, form the area function, and set its derivative equal to zero.",
          steps: [
            "The side parallel to the wall is " +
              tex(4 * s + " - 2x") +
              " from the total fencing length.",
            "So " +
              tex("A(x) = x(" + 4 * s + " - 2x)") +
              ", and " +
              tex("A'(x) = " + 4 * s + " - 4x") +
              ".",
            "Setting " +
              tex("A'(x) = 0") +
              " gives " +
              tex("x = " + s) +
              ", so the parallel side is " +
              tex(String(2 * s)) +
              ".",
            "The maximum area is " +
              tex(s + " \\times " + 2 * s + " = " + ansNum) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    if (level === 2) {
      const shape = tools.pick(rng, ["square", "cube"] as const);

      if (shape === "square") {
        const s0 = tools.randInt(rng, 4, 8);
        const v = tools.randInt(rng, 2, 4);
        const ansNum = 2 * s0 * v;
        const ans = String(ansNum);
        const mistakes: MistakePattern[] = [
          {
            id: "plugged-rate-into-area",
            answer: String(v * v),
            diagnosis: "Plugging the growth rate into the area formula instead of using the chain rule.",
          },
          {
            id: "dropped-square-factor",
            answer: String(s0 * v),
            diagnosis: "Dropping the factor from differentiating the squared side length.",
          },
        ];
        return tools.attachMentor(
          "bridge-geo-opt-d2",
          {
            prompt:
              "The side length of a square increases at a constant rate. At the moment when the side length is " +
              tex("s = " + s0) +
              ", the side length is growing at " +
              tex("ds/dt = " + v) +
              ". At this moment, what is the rate of change of the area?",
            answer: ans,
            acceptableAnswers: [ans],
            choices: tools.makeChoices(
              rng,
              ans,
              intDistractors(ansNum, [v * v, s0 * v, s0 + v, v, ansNum - v]),
            ),
            hint:
              "Differentiate " +
              tex("A = s^2") +
              " with respect to time before substituting the current values.",
            steps: [
              "Start with " + tex("A = s^2") + ".",
              "Differentiate with respect to time to get " + tex("dA/dt = 2s (ds/dt)") + ".",
              "Substitute " +
                tex("s = " + s0) +
                " and " +
                tex("ds/dt = " + v) +
                " to get " +
                tex("dA/dt = 2 \\times " + s0 + " \\times " + v + " = " + ansNum) +
                ".",
            ],
            formatConstraint: "evaluated-integer",
          },
          mistakes,
        );
      }

      const s0 = tools.randInt(rng, 3, 6);
      const v = tools.randInt(rng, 2, 4);
      const ansNum = 3 * s0 * s0 * v;
      const ans = String(ansNum);
      const mistakes: MistakePattern[] = [
        {
          id: "dropped-cube-factor",
          answer: String(s0 * s0 * v),
          diagnosis: "Dropping the factor from differentiating the cubed edge length.",
        },
        {
          id: "plugged-rate-into-volume",
          answer: String(v * v * v),
          diagnosis: "Plugging the growth rate into the volume formula instead of using the chain rule.",
        },
      ];
      return tools.attachMentor(
        "bridge-geo-opt-d2",
        {
          prompt:
            "The edge length of a cube increases at a constant rate. At the moment when the edge length is " +
            tex("s = " + s0) +
            ", the edge length is growing at " +
            tex("ds/dt = " + v) +
            ". At this moment, what is the rate of change of the volume?",
          answer: ans,
          acceptableAnswers: [ans],
          choices: tools.makeChoices(
            rng,
            ans,
            intDistractors(ansNum, [v * v * v, s0 * s0 * v, s0 * v, v, ansNum - v]),
          ),
          hint:
            "Differentiate " +
            tex("V = s^3") +
            " with respect to time before substituting the current values.",
          steps: [
            "Start with " + tex("V = s^3") + ".",
            "Differentiate with respect to time to get " + tex("dV/dt = 3s^2 (ds/dt)") + ".",
            "Substitute " +
              tex("s = " + s0) +
              " and " +
              tex("ds/dt = " + v) +
              " to get " +
              tex("dV/dt = 3 \\times " + s0 * s0 + " \\times " + v + " = " + ansNum) +
              ".",
          ],
          formatConstraint: "evaluated-integer",
        },
        mistakes,
      );
    }

    const triples: readonly (readonly [number, number, number])[] = [
      [3, 4, 5],
      [5, 12, 13],
      [6, 8, 10],
      [9, 12, 15],
      [8, 15, 17],
      [12, 16, 20],
      [7, 24, 25],
    ];
    const triple = tools.pick(rng, triples);
    const a = triple[0];
    const b = triple[1];
    const c = triple[2];
    const m = tools.randInt(rng, 1, 3);
    const dxDt = b * m;
    const ansNum = -a * m;
    const ans = String(ansNum);
    const mistakes: MistakePattern[] = [
      {
        id: "dropped-minus-sign",
        answer: String(a * m),
        diagnosis: "Dropping the minus sign even though the top of the ladder is moving downward.",
      },
      {
        id: "ignored-position-ratio",
        answer: String(-b * m),
        diagnosis: "Ignoring the ratio between the horizontal and vertical positions when solving for the vertical rate.",
      },
    ];
    return tools.attachMentor(
      "bridge-geo-opt-d3",
      {
        prompt:
          "A ladder of length " +
          tex("L = " + c) +
          " rests against a wall. When the base of the ladder is " +
          tex("x = " + a) +
          " from the wall, the top of the ladder is " +
          tex("y = " + b) +
          " above the ground. The base slides outward at " +
          tex("dx/dt = " + dxDt) +
          ". At this moment, what is the rate of change of the height of the top of the ladder?",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(
          rng,
          ans,
          intDistractors(ansNum, [a * m, -b * m, b * m, -a, a]),
        ),
        hint:
          "Use the Pythagorean theorem to relate " +
          tex("x") +
          ", " +
          tex("y") +
          ", and " +
          tex("L") +
          ", differentiate with respect to time, then solve for " +
          tex("dy/dt") +
          ".",
        steps: [
          "The ladder gives " + tex("x^2 + y^2 = " + c * c) + ".",
          "Differentiate with respect to time to get " + tex("2x (dx/dt) + 2y (dy/dt) = 0") + ".",
          "Substitute " +
            tex("x = " + a) +
            ", " +
            tex("y = " + b) +
            ", and " +
            tex("dx/dt = " + dxDt) +
            " to get " +
            tex("2 \\times " + a + " \\times " + dxDt + " + 2 \\times " + b + " (dy/dt) = 0") +
            ".",
          "Solve to obtain " + tex("dy/dt = -" + a * m) + ".",
        ],
        formatConstraint: "evaluated-integer",
      },
      mistakes,
    );
  };
}
