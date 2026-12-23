import type { CalcExpansionTools } from "../calcExpansionGenerators";
import type { MultistepRng, MultistepTaskDraft } from "../multistepTypes";

function tex(math: string): string { return "$" + math.trim() + "$"; }

export function createMsT9ProductChainTangentGenerator(tools: CalcExpansionTools): (rng: MultistepRng) => MultistepTaskDraft {
  return (rng) => {
    let x0 = 3;
    let u = 4;
    let up = 3;
    let v = 5;
    let vp = 2;
    for (let attempt = 0; attempt < 100; attempt++) {
      const candX0 = tools.randInt(rng, 2, 5);
      const candU = tools.randInt(rng, 2, 6);
      const candUp = tools.randInt(rng, 2, 5);
      const candV = tools.randInt(rng, 2, 6);
      const candVp = tools.randInt(rng, 2, 5);
      const candH0 = candU * candV;
      const candHp = candUp * candV + candU * candVp;
      if (candH0 !== candU + candV && candH0 !== candUp * candVp && candHp !== candUp * candVp && candHp !== candUp * candV && candU + candV !== candUp * candVp && candVp !== candV) {
        x0 = candX0;
        u = candU;
        up = candUp;
        v = candV;
        vp = candVp;
        break;
      }
    }
    const h0 = u * v;
    const hp = up * v + u * vp;
    const bInt = h0 - hp * x0;
    return {
      setup: "Let " + tex("h(x)=f(x)g(x)") + ". At " + tex("x=x_0") + ", we know " + tex("f(x_0)=" + String(u)) + ", " + tex("f'(x_0)=" + String(up)) + ", " + tex("g(x_0)=" + String(v)) + ", and " + tex("g'(x_0)=" + String(vp)) + ", where " + tex("x_0=" + String(x0)) + ".",
      parts: [
        {
          label: "a",
          title: "Evaluate the product value",
          prompt: "Using the values given in the setup, evaluate " + tex("h(x_0)=f(x_0)g(x_0)") + " when " + tex("f(x_0)=" + String(u)) + " and " + tex("g(x_0)=" + String(v)) + ".",
          answer: String(h0),
          acceptableAnswers: [String(h0)],
          formatConstraint: "evaluated-integer",
          hint: "Multiply the two function values at " + tex("x_0") + " together: " + tex("h(x_0)=f(x_0)g(x_0)") + ".",
          steps: [
            "Identify the two function values at " + tex("x_0") + ": " + tex("f(x_0)=" + String(u)) + " and " + tex("g(x_0)=" + String(v)) + ".",
            "Multiply them: " + tex("h(x_0)=" + String(u) + "\\cdot" + String(v) + "=" + String(h0)) + "."
          ],
          mistakePatterns: [
            { id: "a-added-values", answer: String(u + v), diagnosis: "Added the function values instead of multiplying them." },
            { id: "a-multiplied-derivatives", answer: String(up * vp), diagnosis: "Multiplied the derivative values instead of multiplying the function values." }
          ],
          carryForwardNote: "Carried forward: " + tex("h(x_0)=" + String(h0)) + " is the point height for the tangent line."
        },
        {
          label: "b",
          title: "Apply the Product Rule",
          prompt: "Use the product rule for " + tex("h(x)=f(x)g(x)") + " at " + tex("x=x_0") + " with " + tex("f'(x_0)=" + String(up)) + ", " + tex("g(x_0)=" + String(v)) + ", " + tex("f(x_0)=" + String(u)) + ", and " + tex("g'(x_0)=" + String(vp)) + " to find " + tex("h'(x_0)") + ".",
          answer: String(hp),
          acceptableAnswers: [String(hp)],
          formatConstraint: "evaluated-integer",
          hint: "The product rule gives " + tex("h'(x_0)=f'(x_0)g(x_0)+f(x_0)g'(x_0)") + ", so evaluate both terms and add them.",
          steps: [
            "Write the product rule at " + tex("x_0") + ": " + tex("h'(x_0)=f'(x_0)g(x_0)+f(x_0)g'(x_0)") + ".",
            "Substitute the given values: " + tex("h'(x_0)=" + String(up) + "\\cdot" + String(v) + "+" + String(u) + "\\cdot" + String(vp)) + ".",
            "Add the two terms: " + tex(String(up * v) + "+" + String(u * vp) + "=" + String(hp)) + "."
          ],
          mistakePatterns: [
            { id: "b-multiplied-derivatives", answer: String(up * vp), diagnosis: "Multiplied the two derivatives directly instead of applying the product rule." },
            { id: "b-single-term-only", answer: String(up * v), diagnosis: "Kept only one product rule term and omitted the second term." }
          ],
          carryForwardNote: "Carried forward: the slope is " + tex("h'(x_0)=" + String(hp)) + " and the point height is " + tex("h(x_0)=" + String(h0)) + " at " + tex("x_0=" + String(x0)) + "."
        },
        {
          label: "c",
          title: "Find the tangent line y-intercept",
          prompt: "The tangent line passes through " + tex("(" + String(x0) + "," + String(h0) + ")") + " with slope " + tex("h'(x_0)=" + String(hp)) + ". Find its " + tex("y") + "-intercept " + tex("b") + " using " + tex("b=h(x_0)-h'(x_0)x_0") + ".",
          answer: String(bInt),
          acceptableAnswers: [String(bInt)],
          formatConstraint: "evaluated-integer",
          hint: "Start from " + tex("y-h(x_0)=h'(x_0)(x-x_0)") + " and set " + tex("x=0") + " to isolate " + tex("b") + ".",
          steps: [
            "Use the rearranged tangent equation: " + tex("b=h(x_0)-h'(x_0)x_0") + ".",
            "Substitute the carried values: " + tex("h(x_0)=" + String(h0)) + ", " + tex("h'(x_0)=" + String(hp)) + ", and " + tex("x_0=" + String(x0)) + ", giving " + tex("b=" + String(h0) + "-" + String(hp) + "\\cdot" + String(x0)) + ".",
            "Compute the slope product and subtract: " + tex(String(hp) + "\\cdot" + String(x0) + "=" + String(hp * x0)) + " and " + tex("b=" + String(h0) + "-" + String(hp * x0) + "=" + String(bInt)) + "."
          ],
          mistakePatterns: [
            { id: "c-added-slope-product", answer: String(h0 + hp * x0), diagnosis: "Added the slope times input instead of subtracting it from the point height." },
            { id: "c-reported-point-height", answer: String(h0), diagnosis: "Reported the curve height instead of shifting back to the intercept." }
          ],
          carryForwardNote: "Result: the tangent line y-intercept is " + tex("b=" + String(bInt)) + " using point height " + tex("h(x_0)=" + String(h0)) + " and slope " + tex("h'(x_0)=" + String(hp)) + "."
        }
      ]
    };
  };
}
