import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string { return "$" + math.trim() + "$"; }

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function distinctDistractors(answer: number, candidates: number[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  seen.add(String(answer));
  for (const candidate of candidates) {
    const value = String(candidate);
    if (!seen.has(value)) {
      seen.add(value);
      result.push(value);
    }
    if (result.length === 3) {
      break;
    }
  }
  let offset = 1;
  while (result.length < 3) {
    const value = String(answer + offset);
    if (!seen.has(value)) {
      seen.add(value);
      result.push(value);
    }
    offset += 1;
  }
  return result;
}

export function createLogicSetsProofsTransferGenerator(tools: CalcExpansionTools): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);
    if (level === 1) {
      let overlap = randInt(rng, 4, 16);
      let aOnly = randInt(rng, 6, 18);
      let bOnly = randInt(rng, 5, 17);
      while (overlap === aOnly || overlap === bOnly) {
        overlap = randInt(rng, 4, 16);
        aOnly = randInt(rng, 6, 18);
        bOnly = randInt(rng, 5, 17);
      }
      const a = aOnly + overlap;
      const b = bOnly + overlap;
      const u = aOnly + bOnly + overlap;
      const ansNum = overlap;
      const ans = String(ansNum);
      const distractors = distinctDistractors(ansNum, [a + b, bOnly, aOnly, u]);
      const patternId = "transfer-logic-sets-d1";
      const mistakes: MistakePattern[] = [
        { id: "transfer-logic-sets-d1-add", answer: String(a + b), diagnosis: "Adding both set sizes double counts the shared elements instead of subtracting the union." },
        { id: "transfer-logic-sets-d1-union-minus", answer: String(bOnly), diagnosis: "Subtracting one set size from the union leaves only the unshared part of the other set, not the shared overlap." },
        { id: "transfer-logic-sets-d1-union", answer: String(u), diagnosis: "Reporting the union size as the overlap ignores that the union also includes elements belonging to only one set." }
      ];
      const draft: ProblemDraft = {
        prompt: "Two finite sets satisfy " + tex("|A|=" + a) + ", " + tex("|B|=" + b) + ", and " + tex("|A\\cup{B}|=" + u) + ". Using inclusion-exclusion, find " + tex("|A\\cap{B}|") + ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Start from " + tex("|A\\cup{B}|=|A|+|B|-|A\\cap{B}|") + " and solve for the shared part by moving terms across.",
        steps: [
          "Write inclusion-exclusion as " + tex("|A\\cup{B}|=|A|+|B|-|A\\cap{B}|") + ".",
          "Substitute " + tex("|A|=" + a) + ", " + tex("|B|=" + b) + ", and " + tex("|A\\cup{B}|=" + u) + ".",
          "Rearrange to get " + tex("|A\\cap{B}|=|A|+|B|-|A\\cup{B}|") + ".",
          "Compute " + tex(String(a) + "+" + String(b) + "-" + String(u)) + " to obtain " + tex(String(ansNum)) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const n = tools.pick(rng, [3, 5, 6, 7, 8] as const);
      const ansNum = Math.pow(2, n);
      const ans = String(ansNum);
      const distractors = distinctDistractors(ansNum, [n * n, 2 * n, Math.pow(2, n - 1)]);
      const patternId = "transfer-logic-sets-d2";
      const mistakes: MistakePattern[] = [
        { id: "transfer-logic-sets-d2-square", answer: String(n * n), diagnosis: "Squaring the count of elements replaces repeated doubling with a single multiplication, which misses the exponential growth of subsets." },
        { id: "transfer-logic-sets-d2-double", answer: String(2 * n), diagnosis: "Doubling the count treats the power set as if only one extra choice existed instead of one binary choice for every element." },
        { id: "transfer-logic-sets-d2-half-power", answer: String(Math.pow(2, n - 1)), diagnosis: "Using one fewer factor of the base misses the contribution of one element and undercounts the subsets." }
      ];
      const draft: ProblemDraft = {
        prompt: "A finite set " + tex("S") + " has " + tex(String(n)) + " elements. Each element can be either included or excluded. Find the exact number of subsets in its power set, written as " + tex("|P(S)|") + ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "For each element there are " + tex("2") + " choices, so repeated multiplication gives " + tex("2^{" + n + "}") + ".",
        steps: [
          "The power set counts every subset formed by choosing elements from " + tex("S") + ".",
          "Each of the " + tex(String(n)) + " elements can be in or out, giving " + tex("2") + " choices per element.",
          "Multiply the choices for all elements to get " + tex("2^{" + n + "}") + ".",
          "Evaluate the power to obtain " + tex(String(ansNum)) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const n = randInt(rng, 6, 15);
      const ansNum = (n * (n + 1)) / 2;
      const flawedNum = (n * (n - 1)) / 2;
      const doubleNum = n * (n + 1);
      const ans = String(ansNum);
      const distractors = distinctDistractors(ansNum, [flawedNum, doubleNum, n * n]);
      const patternId = "transfer-logic-sets-d3";
      const mistakes: MistakePattern[] = [
        { id: "transfer-logic-sets-d3-flawed", answer: String(flawedNum), diagnosis: "The claimed formula uses the wrong offset, so the pairing does not account for the final term correctly." },
        { id: "transfer-logic-sets-d3-no-halving", answer: String(doubleNum), diagnosis: "Forgetting to divide by the pairing factor counts each pair twice and doubles the true total." },
        { id: "transfer-logic-sets-d3-square", answer: String(n * n), diagnosis: "Squaring the count ignores the triangular structure formed by pairing terms from opposite ends." }
      ];
      const draft: ProblemDraft = {
        prompt: "A student claimed that " + tex("1+2+\\cdots+n=\\frac{n(n-1)}{2}") + " for the sum of the first " + tex(String(n)) + " positive integers. Find the true exact integer sum for this value of " + tex("n") + ".",
        answer: ans,
        acceptableAnswers: [ans],
        choices: tools.makeChoices(rng, ans, distractors),
        hint: "Check the claimed formula at small values, then use the correct pairing formula " + tex("\\frac{n(n+1)}{2}") + " for the sum.",
        steps: [
          "The claimed formula uses the wrong offset in the product, so test it before trusting it.",
          "Pair terms from opposite ends to obtain " + tex("\\frac{n(n+1)}{2}") + " for the true sum.",
          "Substitute " + tex("n=" + n) + " into the correct formula.",
          "Evaluate the expression to obtain " + tex(String(ansNum)) + "."
        ],
        formatConstraint: "evaluated-integer"
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
