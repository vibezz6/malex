import { getClinicBySlug } from "./clinicRegistry";
import type { ClinicDraft, ClinicGenerator, ClinicRng, GeneratedClinicProblem } from "./clinicTypes";
import { createRng } from "./generatorTools";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

function randInt(rng: ClinicRng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: ClinicRng, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)]!;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function formatFrac(num: number, den: number): string {
  if (den === 0) return "0";
  const sign = num * den < 0 ? -1 : 1;
  const g = gcd(num, den);
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  if (d === 1) return String(sign * n);
  return (sign < 0 ? "-" : "") + String(n) + "/" + String(d);
}

function texFrac(num: number, den: number): string {
  const g = gcd(num, den);
  const sign = num * den < 0 ? "-" : "";
  const n = Math.abs(num) / g;
  const d = Math.abs(den) / g;
  if (d === 1) return sign + String(n);
  return sign + "\\frac{" + String(n) + "}{" + String(d) + "}";
}

// 1. Unit I · Order of Operations (Flawed Line 1)
function genPemdasLeftToRight(rng: ClinicRng): ClinicDraft {
  const a = randInt(rng, 3, 9);
  const b = randInt(rng, 2, 6);
  const c = randInt(rng, 3, 7);
  const d = randInt(rng, 1, 5);
  const prod = b * c;
  const correct = a + prod - d;
  const wrongGroup = (a + b) * c;
  const wrongFinal = wrongGroup - d;

  return {
    problemStatement:
      "Evaluate the numerical expression " +
      tex(String(a) + " + " + String(b) + " \\cdot " + String(c) + " - " + String(d)) +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Add the first two numbers left to right: " +
          tex(String(a) + " + " + String(b) + " = " + String(a + b)) +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Multiply the result by " +
          tex(String(c)) +
          ": " +
          tex(String(a + b) + " \\cdot " + String(c) + " = " + String(wrongGroup)) +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math:
          "Subtract " +
          tex(String(d)) +
          ": " +
          tex(String(wrongGroup) + " - " + String(d) + " = " + String(wrongFinal)) +
          ".",
      },
    ],
    flawedLine: 1,
    flawName: "Added before multiplying",
    flawExplanation:
      "Multiplication binds tighter than addition. Grouping " +
      tex(String(a) + " + " + String(b)) +
      " first accidentally multiplies " +
      tex(String(a)) +
      " by " +
      tex(String(c)) +
      " as well.",
    counterexample:
      tex("2 + 3 \\cdot 4 = 2 + 12 = 14") +
      ", whereas adding left to right gives " +
      tex("5 \\cdot 4 = 20") +
      ".",
    repairPrompt:
      "Repair the work from Line 1 and find the exact value of " +
      tex(String(a) + " + " + String(b) + " \\cdot " + String(c) + " - " + String(d)) +
      ".",
    repairAnswer: String(correct),
    acceptableAnswers: [String(correct)],
    formatConstraint: "evaluated-integer",
    repairHint:
      "Evaluate " + tex(String(b) + " \\cdot " + String(c)) + " first, then add and subtract left to right.",
    repairSteps: [
      "Multiply before adding: " + tex(String(b) + " \\cdot " + String(c) + " = " + String(prod)) + ".",
      "Add " + tex(String(a)) + ": " + tex(String(a) + " + " + String(prod) + " = " + String(a + prod)) + ".",
      "Subtract " + tex(String(d)) + ": " + tex(String(a + prod) + " - " + String(d) + " = " + String(correct)) + ".",
    ],
    mistakePatterns: [
      {
        id: "pemdas-added-before-mul",
        answer: String(wrongFinal),
        diagnosis: "You still added before multiplying—compute the product before combining sums.",
      },
      {
        id: "pemdas-added-last-term",
        answer: String(a + prod + d),
        diagnosis: "Check the final sign—the trailing constant is subtracted, not added.",
      },
    ],
  };
}

// 2. Unit II · Adding Fractions Straight Across (Flawed Line 1)
function genFractionSumAcross(rng: ClinicRng): ClinicDraft {
  const tuples: readonly [number, number, number, number][] = [
    [1, 3, 1, 4],
    [1, 4, 1, 6],
    [1, 3, 1, 5],
    [1, 5, 1, 2],
    [2, 5, 1, 4],
    [1, 6, 3, 8],
    [1, 8, 1, 3],
    [2, 3, 1, 4],
  ];
  const [a, d1, b, d2] = pick(rng, tuples);
  const lcd = (d1 * d2) / gcd(d1, d2);
  const s1 = a * (lcd / d1);
  const s2 = b * (lcd / d2);
  const sumNum = s1 + s2;
  const correct = formatFrac(sumNum, lcd);
  const wrongRaw = formatFrac(a + b, d1 + d2);
  const wrongProd = formatFrac(a * b, d1 * d2);

  return {
    problemStatement:
      "Add the fractions " +
      tex(texFrac(a, d1) + " + " + texFrac(b, d2)) +
      " and write the answer in lowest terms.",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Add numerators and denominators directly: " +
          tex(
            "\\frac{" +
              String(a) +
              " + " +
              String(b) +
              "}{" +
              String(d1) +
              " + " +
              String(d2) +
              "} = \\frac{" +
              String(a + b) +
              "}{" +
              String(d1 + d2) +
              "}",
          ) +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Reduce " +
          tex("\\frac{" + String(a + b) + "}{" + String(d1 + d2) + "}") +
          " by dividing out any common factor.",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math: "Conclude the sum is " + tex(texFrac(a + b, d1 + d2)) + ".",
      },
    ],
    flawedLine: 1,
    flawName: "Added denominators straight across",
    flawExplanation:
      "Fractions with different denominators measure pieces of different sizes. You must rewrite both fractions over a common denominator before adding numerators.",
    counterexample:
      tex("\\frac{1}{2} + \\frac{1}{2} = 1") +
      ", whereas adding straight across gives " +
      tex("\\frac{2}{4} = \\frac{1}{2}") +
      "—smaller than the sum!",
    repairPrompt:
      "Repair the work using a common denominator and compute " +
      tex(texFrac(a, d1) + " + " + texFrac(b, d2)) +
      " in lowest terms.",
    repairAnswer: correct,
    acceptableAnswers: [correct],
    formatConstraint: "simplified-fraction",
    repairHint:
      "Convert both fractions to denominator " + tex(String(lcd)) + " first, then add their numerators.",
    repairSteps: [
      "The least common denominator of " +
        tex(String(d1)) +
        " and " +
        tex(String(d2)) +
        " is " +
        tex(String(lcd)) +
        ".",
      "Rewrite both fractions: " +
        tex(
          texFrac(a, d1) +
            " = \\frac{" +
            String(s1) +
            "}{" +
            String(lcd) +
            "},\\quad " +
            texFrac(b, d2) +
            " = \\frac{" +
            String(s2) +
            "}{" +
            String(lcd) +
            "}",
        ) +
        ".",
      "Add numerators and simplify: " +
        tex(
          "\\frac{" +
            String(s1) +
            " + " +
            String(s2) +
            "}{" +
            String(lcd) +
            "} = " +
            texFrac(sumNum, lcd),
        ) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "frac-added-across",
        answer: wrongRaw,
        diagnosis: "Adding numerators and denominators straight across changes the unit size—use a common denominator instead.",
      },
      {
        id: "frac-multiplied-instead",
        answer: wrongProd,
        diagnosis: "You multiplied the fractions instead of adding them over a common denominator.",
      },
    ],
  };
}

// 3. Unit IV · Dropped Negative Distribution (Flawed Line 2)
function genNegativeDistribution(rng: ClinicRng): ClinicDraft {
  const A = randInt(rng, 5, 10);
  const b = randInt(rng, 2, 4);
  const c = randInt(rng, 2, 7);
  const x0 = randInt(rng, 2, 5);
  const coeff = A - b;
  const wrongVal = coeff * x0 - c;
  const correct = coeff * x0 + c;

  return {
    problemStatement:
      "Simplify " +
      tex(String(A) + "x - (" + String(b) + "x - " + String(c) + ")") +
      " and evaluate at " +
      tex("x = " + String(x0)) +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Identify the subtracted group " +
          tex("-(" + String(b) + "x - " + String(c) + ")") +
          " inside " +
          tex(String(A) + "x - (" + String(b) + "x - " + String(c) + ")") +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Remove parentheses: " +
          tex(
            String(A) +
              "x - " +
              String(b) +
              "x - " +
              String(c) +
              " = " +
              String(coeff) +
              "x - " +
              String(c),
          ) +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math:
          "Substitute " +
          tex("x = " + String(x0)) +
          ": " +
          tex(String(coeff) + "(" + String(x0) + ") - " + String(c) + " = " + String(wrongVal)) +
          ".",
      },
    ],
    flawedLine: 2,
    flawName: "Dropped the negative sign on the second term",
    flawExplanation:
      "Subtracting a group multiplies every term inside by " +
      tex("-1") +
      ". Subtracting " +
      tex("-" + String(c)) +
      " turns it into " +
      tex("+" + String(c)) +
      ".",
    counterexample:
      tex("10 - (4 - 1) = 10 - 3 = 7") +
      ", whereas dropping the second sign gives " +
      tex("10 - 4 - 1 = 5") +
      ".",
    repairPrompt:
      "Distribute the negative sign to both terms and find the exact value at " +
      tex("x = " + String(x0)) +
      ".",
    repairAnswer: String(correct),
    acceptableAnswers: [String(correct)],
    formatConstraint: "evaluated-integer",
    repairHint:
      "Rewrite " +
      tex("-(" + String(b) + "x - " + String(c) + ")") +
      " as " +
      tex("-" + String(b) + "x + " + String(c)) +
      ", then substitute " +
      tex("x = " + String(x0)) +
      ".",
    repairSteps: [
      "Distribute " +
        tex("-1") +
        " across both terms: " +
        tex(String(A) + "x - " + String(b) + "x + " + String(c)) +
        ".",
      "Combine like terms: " + tex(String(coeff) + "x + " + String(c)) + ".",
      "Substitute " +
        tex("x = " + String(x0)) +
        ": " +
        tex(String(coeff) + "(" + String(x0) + ") + " + String(c) + " = " + String(correct)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "neg-dist-dropped-second-sign",
        answer: String(wrongVal),
        diagnosis: "The negative sign outside parentheses must flip the sign of the subtracted constant too.",
      },
      {
        id: "neg-dist-added-x-term",
        answer: String((A + b) * x0 + c),
        diagnosis: "Remember to subtract the grouped variable term instead of adding it.",
      },
    ],
  };
}

// 4. Unit IV · Multiplying Exponents on Same-Base Products (Flawed Line 2)
function genExponentProductVsPower(rng: ClinicRng): ClinicDraft {
  const pairs: readonly [number, number][] = [
    [2, 3],
    [2, 4],
    [3, 2],
    [3, 4],
    [4, 2],
    [3, 5],
    [2, 5],
  ];
  const [p, q] = pick(rng, pairs);
  const r = randInt(rng, 1, 2);
  const correct = p + q + r;
  const wrongMul = p * q + r;
  const wrongDiff = Math.abs(p - q) + r;

  return {
    problemStatement:
      "Write " +
      tex("x^{" + String(p) + "} \\cdot x^{" + String(q) + "} \\cdot x^{" + String(r) + "}") +
      " as a single power " +
      tex("x^E") +
      " and find the exponent " +
      tex("E") +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Group the first two same-base factors: " +
          tex("(x^{" + String(p) + "} \\cdot x^{" + String(q) + "}) \\cdot x^{" + String(r) + "}") +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Multiply the first two exponents: " +
          tex("x^{" + String(p) + "} \\cdot x^{" + String(q) + "} = x^{" + String(p * q) + "}") +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math:
          "Combine with " +
          tex("x^{" + String(r) + "}") +
          " to report " +
          tex("E = " + String(wrongMul)) +
          ".",
      },
    ],
    flawedLine: 2,
    flawName: "Multiplied exponents instead of adding them",
    flawExplanation:
      "When multiplying powers with the same base, count total factors by adding exponents (" +
      tex("x^p \\cdot x^q = x^{p+q}") +
      "). Multiplying exponents only applies to a power raised to a power (" +
      tex("(x^p)^q = x^{pq}") +
      ").",
    counterexample:
      tex("2^2 \\cdot 2^3 = 4 \\cdot 8 = 32 = 2^5") +
      ", whereas multiplying exponents gives " +
      tex("2^6 = 64") +
      ".",
    repairPrompt:
      "Repair Line 2 and find the exact combined exponent " +
      tex("E") +
      " in " +
      tex("x^{" + String(p) + "} \\cdot x^{" + String(q) + "} \\cdot x^{" + String(r) + "} = x^E") +
      ".",
    repairAnswer: String(correct),
    acceptableAnswers: [String(correct)],
    formatConstraint: "evaluated-integer",
    repairHint: "Add all three exponents on the common base " + tex("x") + ".",
    repairSteps: [
      "Apply the product rule to the first two factors: " +
        tex("x^{" + String(p) + "} \\cdot x^{" + String(q) + "} = x^{" + String(p + q) + "}") +
        ".",
      "Multiply by " +
        tex("x^{" + String(r) + "}") +
        " and add exponents again: " +
        tex("E = " + String(p + q) + " + " + String(r) + " = " + String(correct)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "exp-multiplied-exponents",
        answer: String(wrongMul),
        diagnosis: "Same-base products add their exponents rather than multiplying them.",
      },
      {
        id: "exp-subtracted-exponents",
        answer: String(wrongDiff),
        diagnosis: "Subtracting exponents belongs to division, not multiplication of same-base powers.",
      },
    ],
  };
}

// 5. Unit V · Forgotten Inequality Flip Dividing by a Negative (Flawed Line 3)
function genInequalitySignFlip(rng: ClinicRng): ClinicDraft {
  const a = randInt(rng, 2, 6);
  const k = randInt(rng, 2, 8);
  const c = randInt(rng, 3, 12);
  const rhs = c - a * k;
  const correct = k + 1;

  return {
    problemStatement:
      "Solve " +
      tex("-" + String(a) + "x + " + String(c) + " < " + String(rhs)) +
      " and find the smallest integer " +
      tex("x") +
      " that satisfies it.",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Subtract " +
          tex(String(c)) +
          " from both sides: " +
          tex("-" + String(a) + "x < " + String(-a * k)) +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Divide both sides by " +
          tex("-" + String(a)) +
          ", noting " +
          tex("\\frac{" + String(-a * k) + "}{-" + String(a) + "} = " + String(k)) +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math:
          "Keep the same symbol to get " +
          tex("x < " + String(k)) +
          ", picking " +
          tex("x = " + String(k - 1)) +
          ".",
      },
    ],
    flawedLine: 3,
    flawName: "Forgot to reverse the inequality when dividing by a negative",
    flawExplanation:
      "Multiplying or dividing both sides of an inequality by a negative number reflects the number line and reverses the order from " +
      tex("<") +
      " to " +
      tex(">") +
      ".",
    counterexample:
      tex("-6 < -4") +
      " is true, but dividing both sides by " +
      tex("-2") +
      " gives " +
      tex("3 > 2") +
      "—keeping " +
      tex("<") +
      " would falsely claim " +
      tex("3 < 2") +
      ".",
    repairPrompt:
      "Reverse the inequality cleanly and enter the smallest integer " +
      tex("x") +
      " satisfying " +
      tex("-" + String(a) + "x + " + String(c) + " < " + String(rhs)) +
      ".",
    repairAnswer: String(correct),
    acceptableAnswers: [String(correct)],
    formatConstraint: "evaluated-integer",
    repairHint:
      "After dividing by " + tex("-" + String(a)) + ", you get " + tex("x > " + String(k)) + ".",
    repairSteps: [
      "Subtract " + tex(String(c)) + ": " + tex("-" + String(a) + "x < " + String(-a * k)) + ".",
      "Divide by " +
        tex("-" + String(a)) +
        " and flip the sign: " +
        tex("x > " + String(k)) +
        ".",
      "The smallest integer strictly greater than " +
        tex(String(k)) +
        " is " +
        tex(String(correct)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "ineq-no-flip",
        answer: String(k - 1),
        diagnosis: "Dividing by a negative reverses the inequality sign, so valid values lie above the boundary.",
      },
      {
        id: "ineq-included-strict-boundary",
        answer: String(k),
        diagnosis: "A strict inequality excludes the boundary point itself—step to the next integer above it.",
      },
    ],
  };
}

// 6. Unit V · Freshman's Dream (a + b)^2 (Flawed Line 1)
function genFreshmanDreamSquare(rng: ClinicRng): ClinicDraft {
  const a = randInt(rng, 2, 6);
  const b = randInt(rng, 2, 5);
  const wrongSq = a * a + b * b;
  const correct = (a + b) * (a + b);

  return {
    problemStatement:
      "Expand " +
      tex("(x + " + String(b) + ")^2") +
      " and evaluate the result at " +
      tex("x = " + String(a)) +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Square each term separately: " +
          tex("(x + " + String(b) + ")^2 = x^2 + " + String(b * b)) +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Substitute " +
          tex("x = " + String(a)) +
          ": " +
          tex(String(a) + "^2 + " + String(b * b) + " = " + String(a * a) + " + " + String(b * b)) +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math: "Add to get " + tex(String(wrongSq)) + ".",
      },
    ],
    flawedLine: 1,
    flawName: "Dropped the middle cross term when squaring a sum",
    flawExplanation:
      "Squaring a binomial multiplies the whole sum by itself: " +
      tex("(x + b)^2 = (x + b)(x + b) = x^2 + 2bx + b^2") +
      ", which always includes the cross term " +
      tex("2bx") +
      ".",
    counterexample:
      tex("(3 + 2)^2 = 5^2 = 25") +
      ", whereas dropping the cross term gives " +
      tex("3^2 + 2^2 = 13") +
      ".",
    repairPrompt:
      "Include the cross term and find the exact value of " +
      tex("(x + " + String(b) + ")^2") +
      " at " +
      tex("x = " + String(a)) +
      ".",
    repairAnswer: String(correct),
    acceptableAnswers: [String(correct)],
    formatConstraint: "evaluated-integer",
    repairHint:
      "Use " +
      tex("x^2 + " + String(2 * b) + "x + " + String(b * b)) +
      " (or evaluate " +
      tex("(" + String(a) + " + " + String(b) + ")^2") +
      ").",
    repairSteps: [
      "Expand properly: " +
        tex("(x + " + String(b) + ")^2 = x^2 + " + String(2 * b) + "x + " + String(b * b)) +
        ".",
      "Evaluate at " +
        tex("x = " + String(a)) +
        ": " +
        tex(String(a * a) + " + " + String(2 * a * b) + " + " + String(b * b) + " = " + String(correct)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "binomial-dropped-cross-term",
        answer: String(wrongSq),
        diagnosis: "You dropped the middle cross term when squaring the binomial.",
      },
      {
        id: "binomial-missed-double-cross",
        answer: String(a * a + a * b + b * b),
        diagnosis: "The cross product appears twice in FOIL—remember to double the middle term.",
      },
    ],
  };
}

// 7. Unit VI · Splitting Square Root Over a Sum (Flawed Line 1)
function genRadicalSumSplit(rng: ClinicRng): ClinicDraft {
  const triples: readonly [number, number, number][] = [
    [3, 4, 5],
    [6, 8, 10],
    [5, 12, 13],
    [8, 15, 17],
    [9, 12, 15],
    [12, 16, 20],
    [7, 24, 25],
    [10, 24, 26],
  ];
  const [a, b, c] = pick(rng, triples);

  return {
    problemStatement:
      "Find the exact hypotenuse " +
      tex("h = \\sqrt{" + String(a) + "^2 + " + String(b) + "^2}") +
      " of a right triangle with legs " +
      tex(String(a)) +
      " and " +
      tex(String(b)) +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Split the square root over addition: " +
          tex("\\sqrt{" + String(a) + "^2 + " + String(b) + "^2} = \\sqrt{" + String(a) + "^2} + \\sqrt{" + String(b) + "^2}") +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Simplify each root: " +
          tex("\\sqrt{" + String(a) + "^2} + \\sqrt{" + String(b) + "^2} = " + String(a) + " + " + String(b)) +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math: "Conclude " + tex("h = " + String(a + b)) + ".",
      },
    ],
    flawedLine: 1,
    flawName: "Distributed a square root across addition",
    flawExplanation:
      "Square roots distribute across products (" +
      tex("\\sqrt{ab} = \\sqrt{a}\\sqrt{b}") +
      "), never across sums. You must add the squared terms inside the radical first.",
    counterexample:
      tex("\\sqrt{3^2 + 4^2} = \\sqrt{25} = 5") +
      ", whereas splitting across the sum gives " +
      tex("3 + 4 = 7") +
      ".",
    repairPrompt:
      "Add inside the radical first and find the exact hypotenuse " +
      tex("h = \\sqrt{" + String(a) + "^2 + " + String(b) + "^2}") +
      ".",
    repairAnswer: String(c),
    acceptableAnswers: [String(c)],
    formatConstraint: "evaluated-integer",
    repairHint:
      "Compute " + tex(String(a * a) + " + " + String(b * b)) + " inside the square root, then take the square root.",
    repairSteps: [
      "Square each leg and add first: " +
        tex(String(a) + "^2 + " + String(b) + "^2 = " + String(a * a) + " + " + String(b * b) + " = " + String(c * c)) +
        ".",
      "Take the square root of the sum: " +
        tex("h = \\sqrt{" + String(c * c) + "} = " + String(c)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "radical-split-sum",
        answer: String(a + b),
        diagnosis: "A square root cannot be split across addition—combine the squares inside the radical first.",
      },
      {
        id: "radical-forgot-root",
        answer: String(c * c),
        diagnosis: "You found the sum of squares, so remember to take the square root at the end.",
      },
    ],
  };
}

// 8. Unit VII · Canceling a Term Across a Sum (Flawed Line 2)
function genCancelAcrossSum(rng: ClinicRng): ClinicDraft {
  const a = randInt(rng, 2, 6);
  const m = randInt(rng, 2, 5);
  const b = a * m;
  const x0 = randInt(rng, 2, 6);
  const correct = x0 + m;
  const wrongCancel = x0 + b;

  return {
    problemStatement:
      "Simplify " +
      tex("\\frac{" + String(a) + "x + " + String(b) + "}{" + String(a) + "}") +
      " and evaluate at " +
      tex("x = " + String(x0)) +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Start with the rational expression " +
          tex("\\frac{" + String(a) + "x + " + String(b) + "}{" + String(a) + "}") +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Cancel " +
          tex(String(a)) +
          " from the first numerator term and denominator to get " +
          tex("x + " + String(b)) +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math:
          "Substitute " +
          tex("x = " + String(x0)) +
          ": " +
          tex(String(x0) + " + " + String(b) + " = " + String(wrongCancel)) +
          ".",
      },
    ],
    flawedLine: 2,
    flawName: "Canceled a factor from only one term of a sum",
    flawExplanation:
      "Division distributes over every term in the numerator. You can only cancel a factor after factoring it out of the entire numerator: " +
      tex("\\frac{ax + b}{a} = x + \\frac{b}{a}") +
      ".",
    counterexample:
      tex("\\frac{2(3) + 6}{2} = \\frac{12}{2} = 6") +
      ", whereas canceling only the first " +
      tex("2") +
      " gives " +
      tex("3 + 6 = 9") +
      ".",
    repairPrompt:
      "Factor the entire numerator before canceling and evaluate " +
      tex("\\frac{" + String(a) + "x + " + String(b) + "}{" + String(a) + "}") +
      " at " +
      tex("x = " + String(x0)) +
      ".",
    repairAnswer: String(correct),
    acceptableAnswers: [String(correct)],
    formatConstraint: "evaluated-integer",
    repairHint:
      "Factor " +
      tex(String(a)) +
      " out of both numerator terms: " +
      tex(String(a) + "(x + " + String(m) + ")") +
      ".",
    repairSteps: [
      "Factor the whole numerator: " +
        tex("\\frac{" + String(a) + "(x + " + String(m) + ")}{" + String(a) + "} = x + " + String(m)) +
        ".",
      "Evaluate at " +
        tex("x = " + String(x0)) +
        ": " +
        tex(String(x0) + " + " + String(m) + " = " + String(correct)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "cancel-skipped-constant",
        answer: String(wrongCancel),
        diagnosis: "Every term in the numerator must be divided by the denominator—not just the leading term.",
      },
      {
        id: "cancel-skipped-variable",
        answer: String(a * x0 + m),
        diagnosis: "Remember to divide the variable term by the denominator as well as the constant term.",
      },
    ],
  };
}

// 9. Unit VII · Splitting a Logarithm Over a Sum (Flawed Line 2)
function genLogOfSum(rng: ClinicRng): ClinicDraft {
  const p = randInt(rng, 2, 7);
  const A = Math.pow(2, p);
  const correct = p + 1;
  const wrongSplit = 2 * p;

  return {
    problemStatement:
      "Evaluate the exact logarithm " +
      tex("\\log_2(" + String(A) + " + " + String(A) + ")") +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Recognize that each addend is a power of two: " +
          tex(String(A) + " = 2^{" + String(p) + "}") +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Split the logarithm across addition: " +
          tex("\\log_2(" + String(A) + " + " + String(A) + ") = \\log_2(" + String(A) + ") + \\log_2(" + String(A) + ")") +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math:
          "Evaluate each log: " +
          tex(String(p) + " + " + String(p) + " = " + String(wrongSplit)) +
          ".",
      },
    ],
    flawedLine: 2,
    flawName: "Split a logarithm over a sum",
    flawExplanation:
      "Logarithms turn products into sums (" +
      tex("\\log_b(MN) = \\log_b M + \\log_b N") +
      "), never sums into sums. Always simplify the addition inside the logarithm first.",
    counterexample:
      tex("\\log_2(4 + 4) = \\log_2(8) = 3") +
      ", whereas splitting over the sum gives " +
      tex("\\log_2(4) + \\log_2(4) = 2 + 2 = 4") +
      ".",
    repairPrompt:
      "Combine inside the logarithm first and find the exact value of " +
      tex("\\log_2(" + String(A) + " + " + String(A) + ")") +
      ".",
    repairAnswer: String(correct),
    acceptableAnswers: [String(correct)],
    formatConstraint: "evaluated-integer",
    repairHint:
      "Write " +
      tex(String(A) + " + " + String(A) + " = 2 \\cdot 2^{" + String(p) + "} = 2^{" + String(correct) + "}") +
      ".",
    repairSteps: [
      "Add inside the logarithm first: " +
        tex(String(A) + " + " + String(A) + " = " + String(2 * A) + " = 2^{" + String(correct) + "}") +
        ".",
      "Apply the inverse log identity: " +
        tex("\\log_2(2^{" + String(correct) + "}) = " + String(correct)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "log-split-over-sum",
        answer: String(wrongSplit),
        diagnosis: "A logarithm only splits multiplication into a sum—combine the sum inside the parentheses first.",
      },
      {
        id: "log-ignored-doubling",
        answer: String(p),
        diagnosis: "Doubling the argument increases a base-two logarithm by one.",
      },
    ],
  };
}

// 10. Unit VIII · Pulling a Constant Out of sin(2theta) (Flawed Line 3)
function genTrigAngleLinearity(rng: ClinicRng): ClinicDraft {
  const triples: readonly [number, number, number][] = [
    [3, 4, 5],
    [4, 3, 5],
    [5, 12, 13],
    [12, 5, 13],
    [8, 15, 17],
    [7, 24, 25],
  ];
  const [p, q, r] = pick(rng, triples);
  const correct = formatFrac(2 * p * q, r * r);
  const wrongLinear = formatFrac(2 * p, r);
  const wrongNoTwo = formatFrac(p * q, r * r);

  return {
    problemStatement:
      "For an acute angle " +
      tex("\\theta") +
      " with " +
      tex("\\sin\\theta = " + texFrac(p, r)) +
      " and " +
      tex("\\cos\\theta = " + texFrac(q, r)) +
      ", find the exact value of " +
      tex("\\sin(2\\theta)") +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Record the given right-triangle ratios: " +
          tex("\\sin\\theta = " + texFrac(p, r)) +
          " and " +
          tex("\\cos\\theta = " + texFrac(q, r)) +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math: "Note that the target angle inside sine is doubled to " + tex("2\\theta") + ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math:
          "Factor the constant out of sine: " +
          tex("\\sin(2\\theta) = 2\\sin\\theta = " + texFrac(2 * p, r)) +
          ".",
      },
    ],
    flawedLine: 3,
    flawName: "Treated sine as a linear function",
    flawExplanation:
      "Constants inside a trig argument cannot be pulled outside. Use the double-angle identity " +
      tex("\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta") +
      ".",
    counterexample:
      tex("\\sin(2 \\cdot 45^\\circ) = \\sin(90^\\circ) = 1") +
      ", whereas " +
      tex("2\\sin(45^\\circ) = \\sqrt{2} > 1") +
      "—impossible for sine!",
    repairPrompt:
      "Apply the double-angle identity to compute the exact simplified fraction for " +
      tex("\\sin(2\\theta)") +
      ".",
    repairAnswer: correct,
    acceptableAnswers: [correct],
    formatConstraint: "simplified-fraction",
    repairHint:
      "Substitute into " +
      tex("\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta") +
      " and simplify.",
    repairSteps: [
      "Write the double-angle identity: " + tex("\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta") + ".",
      "Substitute both ratios: " +
        tex("2 \\cdot " + texFrac(p, r) + " \\cdot " + texFrac(q, r) + " = " + texFrac(2 * p * q, r * r)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "trig-pulled-constant-out",
        answer: wrongLinear,
        diagnosis: "You cannot factor a multiplier out of a trigonometric angle—multiply by cosine as well using the double-angle identity.",
      },
      {
        id: "trig-dropped-factor-two",
        answer: wrongNoTwo,
        diagnosis: "Remember the leading multiplier in the double-angle sine identity.",
      },
    ],
  };
}

// 11. Unit IX · Missing Inner Derivative in the Chain Rule (Flawed Line 2)
function genChainRuleInnerFactor(rng: ClinicRng): ClinicDraft {
  const a = randInt(rng, 2, 5);
  const b = randInt(rng, 1, 4);
  const x0 = randInt(rng, 1, 3);
  const n = pick(rng, [2, 3] as const);
  const u0 = a * x0 + b;
  const outerOnly = n * Math.pow(u0, n - 1);
  const correct = outerOnly * a;
  const noOuterFactor = Math.pow(u0, n - 1) * a;

  return {
    problemStatement:
      "For " +
      tex("f(x) = (" + String(a) + "x + " + String(b) + ")^{" + String(n) + "}") +
      ", find the exact derivative value " +
      tex("f'(" + String(x0) + ")") +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Identify outer power " +
          tex("u^{" + String(n) + "}") +
          " and inner linear function " +
          tex("u(x) = " + String(a) + "x + " + String(b)) +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "Apply the power rule to write " +
          tex(
            "f'(x) = " +
              String(n) +
              "(" +
              String(a) +
              "x + " +
              String(b) +
              ")" +
              (n - 1 === 1 ? "" : "^{" + String(n - 1) + "}"),
          ) +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math:
          "Evaluate at " +
          tex("x = " + String(x0)) +
          " (where " +
          tex("u(" + String(x0) + ") = " + String(u0)) +
          ") to get " +
          tex(String(outerOnly)) +
          ".",
      },
    ],
    flawedLine: 2,
    flawName: "Omitted the inner derivative in the Chain Rule",
    flawExplanation:
      "By the Chain Rule, " +
      tex("\\frac{d}{dx}[u(x)^n] = n\\,u(x)^{n-1}\\cdot u'(x)") +
      ". Dropping " +
      tex("u'(x) = " + String(a)) +
      " ignores how fast the inner expression changes.",
    counterexample:
      tex("\\frac{d}{dx}(2x)^2 = \\frac{d}{dx}(4x^2) = 8x") +
      ", whereas dropping the inner derivative gives " +
      tex("2(2x) = 4x") +
      ".",
    repairPrompt:
      "Multiply by the inner derivative and compute the exact value of " +
      tex("f'(" + String(x0) + ")") +
      ".",
    repairAnswer: String(correct),
    acceptableAnswers: [String(correct)],
    formatConstraint: "evaluated-integer",
    repairHint:
      "Multiply the outer derivative " + tex(String(outerOnly)) + " by " + tex("u'(x) = " + String(a)) + ".",
    repairSteps: [
      "Differentiate outer and inner together: " +
        tex(
          "f'(x) = " +
            String(n) +
            "(" +
            String(a) +
            "x + " +
            String(b) +
            ")" +
            (n - 1 === 1 ? "" : "^{" + String(n - 1) + "}") +
            " \\cdot " +
            String(a),
        ) +
        ".",
      "Evaluate at " +
        tex("x = " + String(x0)) +
        ": " +
        tex(String(outerOnly) + " \\cdot " + String(a) + " = " + String(correct)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "chain-missing-inner",
        answer: String(outerOnly),
        diagnosis: "You still need to multiply by the derivative of the inner linear expression.",
      },
      {
        id: "chain-missing-outer-power",
        answer: String(noOuterFactor),
        diagnosis: "Keep the leading exponent factor from differentiating the outer power.",
      },
    ],
  };
}

// 12. Unit IX · Reversed Subtraction in the Quotient Rule (Flawed Line 3)
function genQuotientRuleOrder(rng: ClinicRng): ClinicDraft {
  const x0 = pick(rng, [1, 2] as const);
  const d = x0 + 1;
  const k = randInt(rng, 2, 6);
  const b = randInt(rng, 1, 5);
  const a = b + k * d * d;
  const fVal = a * x0 + b;
  const numVal = a * d - fVal; // equals a - b = k * d^2

  return {
    problemStatement:
      "For " +
      tex("h(x) = \\frac{" + String(a) + "x + " + String(b) + "}{x + 1}") +
      ", find the exact derivative value " +
      tex("h'(" + String(x0) + ")") +
      ".",
    studentLines: [
      {
        lineNumber: 1,
        label: "Line 1",
        math:
          "Set " +
          tex("f(x) = " + String(a) + "x + " + String(b) + ",\\; g(x) = x + 1") +
          ", so " +
          tex("f'(x) = " + String(a) + ",\\; g'(x) = 1") +
          ".",
      },
      {
        lineNumber: 2,
        label: "Line 2",
        math:
          "At " +
          tex("x = " + String(x0)) +
          ", compute " +
          tex("f(" + String(x0) + ") = " + String(fVal) + ",\\; g(" + String(x0) + ") = " + String(d)) +
          " and " +
          tex("g(" + String(x0) + ")^2 = " + String(d * d)) +
          ".",
      },
      {
        lineNumber: 3,
        label: "Line 3",
        math:
          "Assemble " +
          tex(
            "h'(" +
              String(x0) +
              ") = \\frac{f(" +
              String(x0) +
              ")g'(" +
              String(x0) +
              ") - f'(" +
              String(x0) +
              ")g(" +
              String(x0) +
              ")}{g(" +
              String(x0) +
              ")^2} = \\frac{" +
              String(fVal) +
              " - " +
              String(a * d) +
              "}{" +
              String(d * d) +
              "} = " +
              String(-k),
          ) +
          ".",
      },
    ],
    flawedLine: 3,
    flawName: "Reversed subtraction order in the Quotient Rule",
    flawExplanation:
      "The Quotient Rule numerator is always " +
      tex("f'(x)g(x) - f(x)g'(x)") +
      " (bottom times derivative of top, minus top times derivative of bottom). Reversing the subtraction negates the slope.",
    counterexample:
      "For " +
      tex("h(x) = \\frac{x}{1} = x") +
      ", " +
      tex("f'g - fg' = 1 \\cdot 1 - x \\cdot 0 = +1") +
      ", whereas reversing gives " +
      tex("-1") +
      ".",
    repairPrompt:
      "Use the correct Quotient Rule order " +
      tex("f'g - fg'") +
      " to compute " +
      tex("h'(" + String(x0) + ")") +
      ".",
    repairAnswer: String(k),
    acceptableAnswers: [String(k)],
    formatConstraint: "evaluated-integer",
    repairHint:
      "Compute " +
      tex("\\frac{" + String(a * d) + " - " + String(fVal) + "}{" + String(d * d) + "}") +
      ".",
    repairSteps: [
      "Compute the true numerator: " +
        tex("f'(" + String(x0) + ")g(" + String(x0) + ") - f(" + String(x0) + ")g'(" + String(x0) + ") = " + String(a * d) + " - " + String(fVal) + " = " + String(numVal)) +
        ".",
      "Divide by " +
        tex("g(" + String(x0) + ")^2 = " + String(d * d)) +
        ": " +
        tex("h'(" + String(x0) + ") = \\frac{" + String(numVal) + "}{" + String(d * d) + "} = " + String(k)) +
        ".",
    ],
    mistakePatterns: [
      {
        id: "quotient-reversed-order",
        answer: String(-k),
        diagnosis: "The Quotient Rule subtracts top-times-bottom-prime from bottom-times-top-prime, not the reverse.",
      },
      {
        id: "quotient-forgot-denom-square",
        answer: String(numVal),
        diagnosis: "Remember to divide the numerator by the square of the denominator.",
      },
    ],
  };
}

const CLINIC_GENERATORS: Record<string, ClinicGenerator> = {
  "clinic-pemdas-left-to-right": genPemdasLeftToRight,
  "clinic-fraction-sum-across": genFractionSumAcross,
  "clinic-negative-distribution": genNegativeDistribution,
  "clinic-exponent-product-vs-power": genExponentProductVsPower,
  "clinic-inequality-sign-flip": genInequalitySignFlip,
  "clinic-freshman-dream-square": genFreshmanDreamSquare,
  "clinic-radical-sum-split": genRadicalSumSplit,
  "clinic-cancel-across-sum": genCancelAcrossSum,
  "clinic-log-of-sum": genLogOfSum,
  "clinic-trig-angle-linearity": genTrigAngleLinearity,
  "clinic-chain-rule-inner-factor": genChainRuleInnerFactor,
  "clinic-quotient-rule-order": genQuotientRuleOrder,
};

/** Generates a deterministic seeded Algebraic Flaw Clinic problem (strictly isolated to /session/clinic/*). */
export function generateClinicProblem(slug: string, seed: number): GeneratedClinicProblem | null {
  const meta = getClinicBySlug(slug);
  const gen = CLINIC_GENERATORS[slug];
  if (!meta || !gen) return null;
  const actualSeed = (seed >>> 0) || 1;
  const draft = gen(createRng(actualSeed));
  return {
    id: `${meta.slug}-${actualSeed.toString(36)}`,
    ...meta,
    ...draft,
    seed: actualSeed,
  };
}

/** Generates a fresh seeded variation with strictly different problem statement or answer. */
export function generateFreshClinicVariation(
  current: GeneratedClinicProblem,
  seed: number,
): GeneratedClinicProblem {
  const base = (seed >>> 0) || 1;
  for (let i = 1; i <= 40; i += 1) {
    const candidate = generateClinicProblem(current.slug, (base + i * 7919) >>> 0);
    if (
      candidate &&
      (candidate.problemStatement !== current.problemStatement ||
        candidate.repairAnswer !== current.repairAnswer)
    ) {
      return candidate;
    }
  }
  return generateClinicProblem(current.slug, (base + 104729) >>> 0) ?? current;
}
