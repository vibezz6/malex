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

function buildDistractors(answer: string, candidates: readonly number[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  seen.add(answer);
  for (const candidate of candidates) {
    const text = String(candidate);
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
    if (result.length === 3) {
      break;
    }
  }
  let offset = 1;
  const base = Number(answer);
  while (result.length < 3) {
    const text = String(base + offset);
    offset += 1;
    if (!seen.has(text)) {
      seen.add(text);
      result.push(text);
    }
  }
  return result;
}

export function createModularArithmeticTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-mod-nt-d1";
      const m = tools.pick(rng, [7, 9, 11, 13]);
      let x = randInt(rng, 2, m - 2);
      let y = randInt(rng, 2, m - 2);
      while (x * y <= m || (x * y) % m === (x + y) % m) {
        x = randInt(rng, 2, m - 2);
        y = randInt(rng, 2, m - 2);
      }
      const q1 = randInt(rng, 2, 5);
      const q2 = randInt(rng, 2, 5);
      const a = m * q1 + x;
      const b = m * q2 + y;
      const ansNum = (a * b) % m;
      const ans = String(ansNum);
      const distractors = buildDistractors(ans, [x * y, (x + y) % m, x, y]);
      const draft: ProblemDraft = {
        prompt:
          "Find the least nonnegative remainder when the product " +
          tex("a\\cdot b") +
          " is divided by " +
          tex(String(m)) +
          ", where " +
          tex("a = " + String(a)) +
          " and " +
          tex("b = " + String(b)) +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Reduce " +
          tex("a") +
          " and " +
          tex("b") +
          " modulo " +
          tex(String(m)) +
          " first, then multiply the residues and reduce the product again.",
        steps: [
          "Reduce each factor modulo " +
            tex(String(m)) +
            ": " +
            tex("a \\equiv " + String(x) + " \\pmod{" + String(m) + "}") +
            " and " +
            tex("b \\equiv " + String(y) + " \\pmod{" + String(m) + "}") +
            ".",
          "Multiply the reduced residues: " + tex("x\\cdot y = " + String(x * y)) + ".",
          "Reduce the product modulo " +
            tex(String(m)) +
            ": " +
            tex("(" + String(x * y) + ") \\bmod " + String(m) + " = " + String(ansNum)) +
            ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "unreduced-product",
          answer: String(x * y),
          diagnosis:
            "This kept the product of the residues without reducing it modulo the modulus. Reduce " +
            tex("x\\cdot y") +
            " by the modulus once more.",
        },
        {
          id: "added-residues",
          answer: String((x + y) % m),
          diagnosis:
            "This added the residues instead of multiplying them. The product respects " +
            tex("x\\cdot y") +
            ", not " +
            tex("x + y") +
            ".",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-mod-nt-d2";
      const pair = tools.pick(
        rng,
        [[2, 3], [2, 5], [3, 4], [3, 5], [3, 7], [4, 5], [5, 6], [5, 7]] as const
      );
      const p = pair[0];
      const q = pair[1];
      const g = randInt(rng, 2, 7);
      const a = g * p;
      const b = g * q;
      const L = g * p * q;
      const ans = String(b);
      const distractors = buildDistractors(ans, [q, g * a, a, p, L]);
      const draft: ProblemDraft = {
        prompt:
          "Two positive integers " +
          tex("a") +
          " and " +
          tex("b") +
          " satisfy " +
          tex("\\gcd(a, b) = " + String(g)) +
          " and " +
          tex("\\operatorname{lcm}(a, b) = " + String(L)) +
          ". Given " +
          tex("a = " + String(a)) +
          ", find the exact value of " +
          tex("b") +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Use the identity linking the greatest common divisor, the least common multiple, and the product of the pair: " +
          tex("a\\cdot b = \\gcd(a, b)\\cdot\\operatorname{lcm}(a, b)") +
          ", then solve for " +
          tex("b") +
          ".",
        steps: [
          "Write the identity: " + tex("a\\cdot b = \\gcd(a, b)\\cdot\\operatorname{lcm}(a, b)") + ".",
          "Substitute the given values: " + tex(String(a) + "\\cdot b = " + String(g) + "\\cdot " + String(L)) + ".",
          "Divide by " + tex(String(a)) + " to isolate " + tex("b") + ".",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "forgot-common-factor",
          answer: String(q),
          diagnosis:
            "This divided the least common multiple by the given value but forgot the common factor. Include " +
            tex("g\\cdot L") +
            " in the numerator before dividing.",
        },
        {
          id: "multiplied-given-value",
          answer: String(g * a),
          diagnosis:
            "This multiplied the given value by the common factor instead of solving for the partner. Use " +
            tex("a\\cdot b") +
            " to recover the partner value.",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-mod-nt-d3";
      const m = tools.pick(rng, [7, 9, 11, 13]);
      const r = randInt(rng, 1, m - 2);
      const q = randInt(rng, 1, 3);
      const k = m * q + r;
      const ansNum = m - r;
      const ans = String(ansNum);
      const distractors = buildDistractors(ans, [r, -r, m, k]);
      const draft: ProblemDraft = {
        prompt:
          "A value " +
          tex("k = " + String(k)) +
          " is congruent to " +
          tex(String(r)) +
          " modulo " +
          tex(String(m)) +
          ". A student claimed the least nonnegative residue of " +
          tex("-k") +
          " modulo " +
          tex(String(m)) +
          " is " +
          tex(String(r)) +
          ". Find the true least nonnegative residue of " +
          tex("-k") +
          " modulo " +
          tex(String(m)) +
          ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint:
          "Negate the congruence for " +
          tex("k") +
          ", then add the modulus to the negative residue until it lies in the required range. The shift gives " +
          tex("m - r") +
          ".",
        steps: [
          "Reduce " +
            tex("k") +
            " modulo " +
            tex(String(m)) +
            ": " +
            tex("k \\equiv " + String(r) + " \\pmod{" + String(m) + "}") +
            ".",
          "Negate the congruence: " + tex("-k \\equiv -" + String(r) + " \\pmod{" + String(m) + "}") + ".",
          "Add the modulus to the negative residue: " +
            tex("m - " + String(r) + " = " + String(ansNum)) +
            ", which is least and nonnegative.",
        ],
        formatConstraint: "evaluated-integer",
      };
      const mistakes: MistakePattern[] = [
        {
          id: "dropped-minus-sign",
          answer: String(r),
          diagnosis:
            "This dropped the minus sign and reused the positive residue. Negating the congruence gives " +
            tex("-r") +
            " before the shift by the modulus.",
        },
        {
          id: "left-negative-residue",
          answer: String(-r),
          diagnosis:
            "This left the residue negative instead of shifting it into range. Add the modulus to reach " +
            tex("m - r") +
            ".",
        },
      ];
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
