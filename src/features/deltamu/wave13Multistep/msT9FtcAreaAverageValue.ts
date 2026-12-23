import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string {
  return "$" + math.trim() + "$";
}

export function createMsT9FtcAreaAverageValueGenerator(
  tools: CalcExpansionTools
): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng: MultistepRng) => {
    const k = tools.randInt(rng, 1, 4);
    const m = tools.randInt(rng, 2, 5);
    const b = tools.randInt(rng, 3, 6);
    const coeffX2 = 3 * k;
    const coeffX = 2 * m;
    const integralValue = k * b * b * b + m * b * b;
    const averageValue = k * b * b + m * b;
    const endpointValue = 3 * k * b * b + 2 * m * b;
    const answerA = String(k);
    const answerB = String(integralValue);
    const answerC = String(averageValue);

    return {
      setup:
        "Consider the continuous rate function " +
        tex("f(x)=(" + String(coeffX2) + ")x^2+(" + String(coeffX) + ")x") +
        " on the closed interval " +
        tex("[0," + String(b) + "]") +
        ". The function accumulates over this interval, and its antiderivative will give the exact total through the Fundamental Theorem of Calculus and then the average rate over the interval.",
      parts: [
        {
          label: "a",
          title: "Find the antiderivative cubic coefficient",
          prompt:
            "Find an antiderivative of the form " +
            tex("F(x)=Ax^3+Bx^2") +
            " with " +
            tex("F(0)=0") +
            " for the rate function " +
            tex("f(x)=(" + String(coeffX2) + ")x^2+(" + String(coeffX) + ")x") +
            ". What is the exact integer coefficient " +
            tex("A") +
            " of " +
            tex("x^3") +
            "?",
          answer: answerA,
          acceptableAnswers: [answerA],
          formatConstraint: "evaluated-integer",
          hint:
            "Integrate term by term, increasing each exponent and dividing by the new exponent. For " +
            tex("x^2") +
            ", the new exponent is " +
            tex("3") +
            ", so divide the coefficient " +
            tex(String(coeffX2)) +
            " by three.",
          steps: [
            "Integrate the quadratic term " +
              tex("(" + String(coeffX2) + ")x^2") +
              " by raising the exponent and dividing by " +
              tex("3") +
              ", giving coefficient " +
              tex("A=" + String(k)) +
              " for " +
              tex("x^3") +
              ".",
            "Integrate the linear term " +
              tex("(" + String(coeffX) + ")x") +
              " similarly to obtain coefficient " +
              tex("B=" + String(m)) +
              " for " +
              tex("x^2") +
              ".",
            "The constant term is zero because " +
              tex("F(0)=0") +
              ", so the antiderivative is " +
              tex("F(x)=(" + String(k) + ")x^3+(" + String(m) + ")x^2") +
              " and " +
              tex("A=" + String(k)) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "forgot-divide-by-new-exponent",
              answer: String(3 * k),
              diagnosis: "Forgot to divide by the new exponent when integrating the quadratic term.",
            },
            {
              id: "differentiated-instead-of-integrating",
              answer: String(6 * k),
              diagnosis:
                "Differentiated the quadratic term instead of integrating it, which increased the coefficient rather than reducing it through division.",
            },
          ],
          carryForwardNote:
            "Carried forward: the cubic coefficient is " +
            tex("A=" + String(k)) +
            ", so the antiderivative is " +
            tex("F(x)=(" + String(k) + ")x^3+(" + String(m) + ")x^2") +
            " with " +
            tex("F(0)=0") +
            ". Use this antiderivative for the definite integral in part b.",
        },
        {
          label: "b",
          title: "Evaluate the definite integral",
          prompt:
            "Using the Fundamental Theorem of Calculus and the antiderivative from part a, evaluate the definite integral " +
            tex("\\int_0^" + String(b) + "f(x)dx") +
            " on the closed interval " +
            tex("[0," + String(b) + "]") +
            ". The integral equals " +
            tex("F(" + String(b) + ")-F(0)") +
            ". What is the exact integer value?",
          answer: answerB,
          acceptableAnswers: [answerB],
          formatConstraint: "evaluated-integer",
          hint:
            "Evaluate the antiderivative at both endpoints and subtract: " +
            tex("F(" + String(b) + ")-F(0)") +
            ". Use " +
            tex("F(x)=(" + String(k) + ")x^3+(" + String(m) + ")x^2") +
            " and remember " +
            tex("F(0)=0") +
            ".",
          steps: [
            "Apply the Fundamental Theorem of Calculus: " +
              tex("\\int_0^" + String(b) + "f(x)dx=F(" + String(b) + ")-F(0)") +
              ".",
            "Evaluate the antiderivative at the upper endpoint: " +
              tex(
                "F(" + String(b) + ")=" + String(k) + "(" + String(b) + ")^3+" + String(m) + "(" + String(b) + ")^2"
              ) +
              ".",
            "Since " +
              tex("F(0)=0") +
              ", the integral value is " +
              tex("\\int_0^" + String(b) + "f(x)dx=" + String(integralValue)) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "evaluated-rate-function-instead-of-antiderivative",
              answer: String(endpointValue),
              diagnosis: "Evaluated the original rate function at the endpoint instead of evaluating its antiderivative.",
            },
            {
              id: "omitted-quadratic-term",
              answer: String(k * b * b * b),
              diagnosis: "Omitted the quadratic contribution when evaluating the antiderivative at the upper endpoint.",
            },
          ],
          carryForwardNote:
            "Carried forward: the definite integral equals " +
            tex("\\int_0^" + String(b) + "f(x)dx=" + String(integralValue)) +
            ". Use this accumulated total and divide by the interval width in part c.",
        },
        {
          label: "c",
          title: "Find the average value on [0, b]",
          prompt:
            "Compute the average value of the rate function on the interval " +
            tex("[0," + String(b) + "]") +
            " using " +
            tex("f_{\\text{avg}}=\\frac{1}{" + String(b) + "}\\int_0^" + String(b) + "f(x)dx") +
            ". Use the integral value found in part b. What is the exact integer average value?",
          answer: answerC,
          acceptableAnswers: [answerC],
          formatConstraint: "evaluated-integer",
          hint:
            "Divide the integral from part b by the interval width " +
            tex(String(b)) +
            ", which is the length of " +
            tex("[0," + String(b) + "]") +
            ". This gives " +
            tex("f_{\\text{avg}}=\\frac{1}{" + String(b) + "}\\int_0^" + String(b) + "f(x)dx") +
            ".",
          steps: [
            "The average value divides the accumulated integral by the interval width " +
              tex(String(b)) +
              ": " +
              tex("f_{\\text{avg}}=\\frac{1}{" + String(b) + "}\\int_0^" + String(b) + "f(x)dx") +
              ".",
            "Substitute the integral from part b: " +
              tex("f_{\\text{avg}}=\\frac{" + String(integralValue) + "}{" + String(b) + "}") +
              ".",
            "Simplify the fraction to obtain " +
              tex("f_{\\text{avg}}=" + String(averageValue)) +
              ".",
          ],
          mistakePatterns: [
            {
              id: "forgot-to-divide-by-interval-width",
              answer: String(integralValue),
              diagnosis: "Forgot to divide the accumulated integral by the interval width.",
            },
            {
              id: "reported-endpoint-value-instead-of-average",
              answer: String(endpointValue),
              diagnosis: "Reported the right endpoint value instead of averaging over the whole interval.",
            },
          ],
          carryForwardNote:
            "Carried forward: the average value is " +
            tex("f_{\\text{avg}}=" + String(averageValue)) +
            " on the interval " +
            tex("[0," + String(b) + "]") +
            ". This completes the chain from antiderivative to integral to average value.",
        },
      ],
    };
  };
}
