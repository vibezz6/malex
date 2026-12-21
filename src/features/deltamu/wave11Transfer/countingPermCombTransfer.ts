import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { DifficultyLevel } from "../difficulty";
import type { GeneratedProblem, MistakePattern } from "../types";

type Rng = () => number;
type ProblemDraft = Omit<GeneratedProblem, "id" | "nodeId" | "targetSeconds">;

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function distinctDistractors(answer: number, candidates: readonly number[]): string[] {
  const seen = new Set<number>();
  seen.add(answer);
  const result: string[] = [];
  for (const candidate of candidates) {
    if (result.length >= 3) {
      break;
    }
    if (!Number.isInteger(candidate) || candidate <= 0) {
      continue;
    }
    if (seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
  }
  let offset = 1;
  while (result.length < 3) {
    const candidate = answer + offset;
    offset += 1;
    if (seen.has(candidate)) {
      continue;
    }
    seen.add(candidate);
    result.push(String(candidate));
  }
  return result;
}

export function createCountingPermCombTransferGenerator(
  tools: CalcExpansionTools
): (rng: Rng, difficulty?: DifficultyLevel) => ProblemDraft {
  return (rng, difficulty) => {
    const level: DifficultyLevel = difficulty ?? tools.pick(rng, [1, 2, 3] as const);

    if (level === 1) {
      const patternId = "transfer-counting-d1";
      const n = tools.pick(rng, [5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
      const ordered = n * (n - 1);
      const ansNum = ordered / 2;
      const ans = String(ansNum);
      const choices = tools.makeChoices(
        rng,
        ans,
        distinctDistractors(ansNum, [ordered, n * n, n - 1, n + 1])
      );
      const prompt = `A group has ${tex(`n=${n}`)} people. How many different two-person teams can be formed when order does not matter?`;
      const hint = `Swapping the two people does not create a new team, so adjust the ordered count ${tex("n(n-1)")} by a factor of ${tex("2")}.`;
      const steps = [
        `Order does not matter, so this is a combination of ${tex("n")} people taken two at a time.`,
        `The ordered count is ${tex("n(n-1)")}, but each unordered team appears twice.`,
        `Divide by ${tex("2")} using ${tex("\\frac{n(n-1)}{2}")}.`,
        `Substitute ${tex(`n=${n}`)} and simplify to get ${tex(String(ansNum))}.`
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "ordered-instead-of-combination",
          answer: String(ordered),
          diagnosis: `For ${tex("n")} people, counting ordered choices when order does not matter makes each team appear from both directions.`
        },
        {
          id: "square-instead-of-combination",
          answer: String(n * n),
          diagnosis: "Allowing the same person to appear twice and treating the two picks as independent, instead of choosing distinct people."
        }
      ];
      const draft: ProblemDraft = {
        patternId,
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer",
        mistakePatterns: []
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else if (level === 2) {
      const patternId = "transfer-counting-d2";
      const n = tools.pick(rng, [5, 6, 7, 8, 9, 10, 11, 12]);
      const P = n * (n - 1);
      const ans = String(n);
      const choices = tools.makeChoices(
        rng,
        ans,
        distinctDistractors(n, [n - 1, P / 2, n + 1])
      );
      const prompt = `A club chooses a president and a vice-president, two distinct ordered roles, from its members. The number of possible ordered choices is ${tex(`P=${P}`)}. How many members are in the club?`;
      const hint = `Think of an ordered product for two distinct roles and reverse the calculation to recover ${tex("n")}.`;
      const steps = [
        `The president and vice-president roles are ordered and distinct, so the total is ${tex("n(n-1)")} for ${tex("n")} members.`,
        `Set ${tex(`n(n-1)=${P}`)} and solve for the positive integer ${tex("n")}.`,
        `Checking ${tex(`n=${n}`)} gives ${tex(`${n}(${n - 1})=${P}`)}.`,
        `The club therefore has ${tex(String(n))} members.`
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "second-choice-as-total",
          answer: String(n - 1),
          diagnosis: `Confusing ${tex("n")} with the number of choices left after the first role is filled.`
        },
        {
          id: "divide-ordered-total",
          answer: String(P / 2),
          diagnosis: "Dividing the ordered total by two, as if the president and vice-president roles were interchangeable."
        }
      ];
      const draft: ProblemDraft = {
        patternId,
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer",
        mistakePatterns: []
      };
      return tools.attachMentor(patternId, draft, mistakes);
    } else {
      const patternId = "transfer-counting-d3";
      const m = tools.pick(rng, [4, 5, 6, 7]);
      const total = m * m * m;
      const complement = (m - 1) * (m - 1) * (m - 1);
      const ansNum = total - complement;
      const ans = String(ansNum);
      const choices = tools.makeChoices(
        rng,
        ans,
        distinctDistractors(ansNum, [3 * m * m, complement, total])
      );
      const prompt = `A code has length ${tex("3")} and uses symbols from a set of ${tex(`m=${m}`)} symbols. One symbol is special. How many codes contain the special symbol at least once?`;
      const hint = "Use the complement: count all codes, then subtract the codes that avoid the special symbol.";
      const steps = [
        `Count all codes first: each position can use any symbol, giving ${tex("m^3")} codes.`,
        `Count the complement: codes avoiding the special symbol use ${tex("m-1")} symbols per position, giving ${tex("(m-1)^3")} codes.`,
        `Subtract the complement from the total using ${tex("m^3-(m-1)^3")}.`,
        `Substitute ${tex(`m=${m}`)} and simplify to get ${tex(String(ansNum))}.`
      ];
      const mistakes: MistakePattern[] = [
        {
          id: "add-position-counts",
          answer: String(3 * m * m),
          diagnosis: `Adding separate counts for each position with ${tex("m")} symbols overcounts codes where the special symbol appears in more than one place.`
        },
        {
          id: "return-complement",
          answer: String(complement),
          diagnosis: "Returning the count of codes that avoid the special symbol instead of subtracting that complement from the total."
        }
      ];
      const draft: ProblemDraft = {
        patternId,
        prompt,
        answer: ans,
        acceptableAnswers: [ans],
        choices,
        hint,
        steps,
        formatConstraint: "evaluated-integer",
        mistakePatterns: []
      };
      return tools.attachMentor(patternId, draft, mistakes);
    }
  };
}
