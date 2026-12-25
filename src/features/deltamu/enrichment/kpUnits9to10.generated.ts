import type { KnowledgePointSpec } from "../types";

export type NodeKnowledgePoints = [KnowledgePointSpec, KnowledgePointSpec, KnowledgePointSpec];

export const KP_UNITS_9_TO_10: Readonly<Record<string, NodeKnowledgePoints>> = {
  "limits-continuity": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Polynomial limits by substitution",
      "intuition": "A polynomial has no holes or breaks, so as $x$ gets close to a number, the polynomial value gets close to the value obtained by substituting that number.",
      "workedExample": {
        "title": "Substitute into a polynomial",
        "prompt": "Evaluate $\\lim_{x \\to 3} (x + 7)$.",
        "steps": [
          "A linear polynomial is continuous, so substitute $x = 3$.",
          "$3 + 7 = 10$."
        ],
        "answer": "10",
        "revealPrompt": "Reveal the substitution step."
      },
      "commonTrap": {
        "title": "Do not treat the limit as undefined",
        "wrongMove": "Claiming the limit does not exist because $x$ is approaching rather than equaling $3$.",
        "whyItFails": "For a polynomial, values arbitrarily close to $3$ give values arbitrarily close to $10$, so the limit is $10$.",
        "fix": "Substitute the target value into a polynomial."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\lim_{x \\to 2} (x^2 + 3x)$.",
        "answer": "10",
        "hint": "Polynomials are continuous, so substitute $x = 2$. Then compute $2^2 + 3 \\cdot 2$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Removable limits from difference of squares",
      "intuition": "When direct substitution gives $\\dfrac{0}{0}$, the expression may still have a limit. Factor the numerator, cancel the factor that causes the hole, then substitute.",
      "workedExample": {
        "title": "Cancel, then evaluate",
        "prompt": "Evaluate $\\lim_{x \\to 6} \\dfrac{x^2 - 36}{x - 6}$.",
        "steps": [
          "Factor the numerator: $x^2 - 36 = (x - 6)(x + 6)$.",
          "For $x \\ne 6$, cancel the shared factor $x - 6$, leaving $x + 6$.",
          "The limit is $6 + 6 = 12$."
        ],
        "answer": "12",
        "revealPrompt": "Reveal the factoring and cancellation steps."
      },
      "commonTrap": {
        "title": "Substituting before cancelling",
        "wrongMove": "Substituting $x = 6$ into $\\dfrac{x^2 - 36}{x - 6}$ and concluding the limit is undefined.",
        "whyItFails": "Direct substitution gives $\\dfrac{0}{0}$, which is an indeterminate form, not a proof that no limit exists. The nearby values approach $12$.",
        "fix": "Factor and cancel first, then substitute into the simplified expression."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\lim_{x \\to 7} \\dfrac{x^2 - 49}{x - 7}$.",
        "answer": "14",
        "hint": "Factor $x^2 - 49$ as $(x - 7)(x + 7)$, cancel $x - 7$, then substitute $x = 7$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Difference-of-cubes limits and the $3a^2$ pattern",
      "intuition": "The same cancel-then-substitute idea works for cubes. Factoring $x^3 - a^3$ as $(x - a)(x^2 + ax + a^2)$ leaves $x^2 + ax + a^2$, whose value at $x = a$ is $3a^2$.",
      "workedExample": {
        "title": "Difference of cubes",
        "prompt": "Evaluate $\\lim_{x \\to 5} \\dfrac{x^3 - 125}{x - 5}$.",
        "steps": [
          "Recognize $125 = 5^3$, so factor $x^3 - 125 = (x - 5)(x^2 + 5x + 25)$.",
          "For $x \\ne 5$, cancel the shared factor $x - 5$, leaving $x^2 + 5x + 25$.",
          "The limit is $5^2 + 5 \\cdot 5 + 5^2 = 25 + 25 + 25 = 75$."
        ],
        "answer": "75",
        "revealPrompt": "Reveal the difference-of-cubes factorization."
      },
      "commonTrap": {
        "title": "Using the wrong cube factorization",
        "wrongMove": "Factoring $x^3 - a^3$ as $(x - a)(x^2 - ax + a^2)$.",
        "whyItFails": "The middle sign must be positive for a difference of cubes. The correct factor is $x^2 + ax + a^2$.",
        "fix": "Use $x^3 - a^3 = (x - a)(x^2 + ax + a^2)$ and check by expanding."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\lim_{x \\to 6} \\dfrac{x^3 - 216}{x - 6}$.",
        "answer": "108",
        "hint": "Factor $x^3 - 216$ as $(x - 6)(x^2 + 6x + 36)$, cancel $x - 6$, then substitute $x = 6$."
      }
    }
  ],
  "derivatives-power-chain": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Power Rule for Monomials",
      "intuition": "The power rule brings the exponent down as a multiplier and then lowers the exponent by $1$.",
      "workedExample": {
        "title": "Power rule",
        "prompt": "Find $\\dfrac{d}{dx}\\left(3x^4\\right)$.",
        "steps": [
          "Bring down the exponent $4$ and multiply by the coefficient $3$: $3 \\cdot 4 = 12$.",
          "Reduce the exponent by $1$: $4 - 1 = 3$.",
          "$\\dfrac{d}{dx}\\left(3x^4\\right) = 12x^3$."
        ],
        "answer": "12x^3",
        "revealPrompt": "What is $\\dfrac{d}{dx}\\left(3x^4\\right)$?"
      },
      "commonTrap": {
        "title": "Forgetting to reduce the exponent",
        "wrongMove": "Writing $12x^4$ instead of $12x^3$.",
        "whyItFails": "The power rule requires both bringing the exponent down and reducing the exponent by $1$.",
        "fix": "After multiplying by the old exponent, subtract $1$ from the exponent."
      },
      "quickCheck": {
        "prompt": "Find $\\dfrac{d}{dx}\\left(2x^5\\right)$.",
        "answer": "10x^4",
        "hint": "Multiply the coefficient by the exponent, then reduce the exponent by $1$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Chain Rule at a Point",
      "intuition": "For a function inside another function, differentiate the outer function, then multiply by the derivative of the inner function.",
      "workedExample": {
        "title": "Chain rule at a point",
        "prompt": "If $f(x) = (x^2 + 1)^2$, what is $f'(1)$?",
        "steps": [
          "The outer derivative is $2(x^2 + 1)$ and the inner derivative is $2x$, so $f'(x) = 2(x^2 + 1) \\cdot 2x = 4x(x^2 + 1)$.",
          "Substitute $x = 1$: $f'(1) = 4 \\cdot 1 \\cdot (1^2 + 1) = 4 \\cdot 1 \\cdot 2 = 8$."
        ],
        "answer": "8",
        "revealPrompt": "If $f(x) = (x^2 + 1)^2$, what is $f'(1)$?"
      },
      "commonTrap": {
        "title": "Omitting the inner derivative",
        "wrongMove": "Writing $f'(x) = 2(x^2 + 1)$ and evaluating to get $4$.",
        "whyItFails": "The chain rule requires multiplying by the derivative of the inner function $x^2 + 1$, which is $2x$.",
        "fix": "Always multiply the outer derivative by the inner derivative before substituting."
      },
      "quickCheck": {
        "prompt": "If $f(x) = (x^2 + 3)^2$, what is $f'(1)$?",
        "answer": "16",
        "hint": "Use $f'(x) = 2(x^2 + 3) \\cdot 2x$, then substitute $x = 1$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Chain Rule with a Coefficient",
      "intuition": "A constant coefficient multiplies the whole derivative, and the chain rule still requires the inner derivative after differentiating the outer power.",
      "workedExample": {
        "title": "Chain rule with a coefficient",
        "prompt": "If $f(x) = 2(x^3 - 1)^2$, what is $f'(2)$?",
        "steps": [
          "Differentiate with the chain rule: $f'(x) = 2 \\cdot 2(x^3 - 1) \\cdot 3x^2 = 12x^2(x^3 - 1)$.",
          "Substitute $x = 2$: $f'(2) = 12 \\cdot 2^2 \\cdot (2^3 - 1) = 12 \\cdot 4 \\cdot 7 = 336$."
        ],
        "answer": "336",
        "revealPrompt": "If $f(x) = 2(x^3 - 1)^2$, what is $f'(2)$?"
      },
      "commonTrap": {
        "title": "Dropping the coefficient or the inner derivative",
        "wrongMove": "Writing $f'(x) = 2(x^3 - 1) \\cdot 3x^2$ and evaluating to get $168$.",
        "whyItFails": "The leading coefficient $2$ and the outer power derivative factor $2$ both multiply the result.",
        "fix": "Track every factor: coefficient, outer derivative, and inner derivative."
      },
      "quickCheck": {
        "prompt": "If $f(x) = 3(x^2 - 2)^2$, what is $f'(2)$?",
        "answer": "144",
        "hint": "Use $f'(x) = 3 \\cdot 2(x^2 - 2) \\cdot 2x$, then substitute $x = 2$."
      }
    }
  ],
  "product-quotient-rules": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Product rule at a point: linear times quadratic",
      "intuition": "The derivative of a product is not the product of the derivatives. Each factor is differentiated once while the other factor is left unchanged, then the two terms are added.",
      "workedExample": {
        "title": "Product rule at a point",
        "prompt": "If $f(x) = (x + 1)(x^2 + 5)$, find $f'(2)$.",
        "steps": [
          "Let $u(x) = x + 1$ and $v(x) = x^2 + 5$, so $u'(x) = 1$ and $v'(x) = 2x$.",
          "The product rule gives $f'(x) = u'(x)v(x) + u(x)v'(x)$.",
          "$f'(2) = 1 \\cdot 9 + 3 \\cdot 4 = 21$."
        ],
        "answer": "21",
        "revealPrompt": "Use the product rule: $(uv)' = u'v + uv'$, then evaluate at the given input."
      },
      "commonTrap": {
        "title": "Multiplying the derivatives",
        "wrongMove": "Computing $u'(2) \\cdot v'(2) = 1 \\cdot 4 = 4$.",
        "whyItFails": "The product rule keeps one factor undifferentiated in each term; it does not differentiate both factors and multiply them.",
        "fix": "Write $u'(x)v(x) + u(x)v'(x)$ first, then substitute $x = 2$."
      },
      "quickCheck": {
        "prompt": "If $f(x) = (x + 5)(x^2 + 1)$, find $f'(3)$.",
        "answer": "58",
        "hint": "Use the product rule, then evaluate at $x = 3$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Product and quotient rules from given values",
      "intuition": "When function and derivative values are given in a table, substitute directly into the rule. For a quotient, keep the subtraction order $vu' - uv'$ and divide by $v^2$.",
      "workedExample": {
        "title": "Quotient rule from values",
        "prompt": "Suppose $u(2) = 6$, $u'(2) = 5$, $v(2) = 3$, and $v'(2) = 1$. For $q(x) = \\dfrac{u(x)}{v(x)}$, find $q'(2)$.",
        "steps": [
          "$q'(2) = \\dfrac{3 \\cdot 5 - 6 \\cdot 1}{3^2}$.",
          "$= \\dfrac{9}{9} = 1$."
        ],
        "answer": "1",
        "revealPrompt": "Apply the quotient rule $(vu' - uv')/v^2$ using the given values."
      },
      "commonTrap": {
        "title": "Reversing the quotient subtraction",
        "wrongMove": "Computing $\\dfrac{6 \\cdot 1 - 3 \\cdot 5}{3^2} = -1$.",
        "whyItFails": "The numerator is denominator times derivative of numerator minus numerator times derivative of denominator, in that exact order.",
        "fix": "Remember $vu' - uv'$: the derivative of the top factor comes first."
      },
      "quickCheck": {
        "prompt": "Suppose $u(5) = 3$, $u'(5) = 3$, $v(5) = 3$, and $v'(5) = 2$. If $h(x) = u(x)v(x)$, find $h'(5)$.",
        "answer": "15",
        "hint": "Use the product rule at $x = 5$: $h'(5) = u'(5)v(5) + u(5)v'(5)$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Quotient rule with a linear denominator and cancellation",
      "intuition": "After applying the quotient rule, simplify the numerator before evaluating. The $x$ terms often cancel, leaving a constant over a squared denominator.",
      "workedExample": {
        "title": "Quotient rule with cancellation",
        "prompt": "If $q(x) = \\dfrac{4x + 40}{x + 2}$, find $q'(2)$.",
        "steps": [
          "$q'(x) = \\dfrac{4(x + 2) - (4x + 40)}{(x + 2)^2}$.",
          "$q'(x) = \\dfrac{-32}{(x + 2)^2}$.",
          "At $x = 2$: $\\dfrac{-32}{16} = -2$."
        ],
        "answer": "-2",
        "revealPrompt": "Apply the quotient rule $(vu' - uv')/v^2$, simplify the numerator, and evaluate at $x = 2$."
      },
      "commonTrap": {
        "title": "Forgetting to square the denominator",
        "wrongMove": "Dividing by $x + 2$ instead of $(x + 2)^2$.",
        "whyItFails": "The quotient rule denominator is always the square of the original denominator.",
        "fix": "Square the entire denominator before substituting the evaluation point."
      },
      "quickCheck": {
        "prompt": "If $f(x) = (x - 3)(x^2 + 2)$, find $f'(2)$.",
        "answer": "2",
        "hint": "Use the product rule and keep the sign of $u(2) = -1$."
      }
    }
  ],
  "implicit-logarithmic-diff": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Implicit differentiation on a circle",
      "intuition": "Differentiate both sides with respect to $x$, treating $y$ as a function of $x$ and applying the chain rule to every $y$ term.",
      "workedExample": {
        "title": "Implicit slope on a circle",
        "prompt": "The circle $x^2 + y^2 = 26$ passes through $(-5, 1)$. Use implicit differentiation to find $\\frac{dy}{dx}$ at $(-5, 1)$.",
        "steps": [
          "$2x + 2y\\frac{dy}{dx} = 0$.",
          "$\\frac{dy}{dx} = -\\frac{x}{y}$.",
          "At $(-5, 1)$: $-\\frac{-5}{1} = 5$."
        ],
        "answer": "5",
        "revealPrompt": "Before revealing, predict the sign of the slope at $(-5, 1)$ from the general formula $\\frac{dy}{dx} = -\\frac{x}{y}$."
      },
      "commonTrap": {
        "title": "Forgetting the chain rule on $y^2$",
        "wrongMove": "Writing $2x + 2y = 0$ instead of $2x + 2y\\frac{dy}{dx} = 0$.",
        "whyItFails": "The derivative of $y^2$ with respect to $x$ is $2y\\frac{dy}{dx}$, not $2y$; omitting $\\frac{dy}{dx}$ removes the unknown being solved for.",
        "fix": "Attach $\\frac{dy}{dx}$ to every derivative of a $y$ term before solving."
      },
      "quickCheck": {
        "prompt": "The circle $x^2 + y^2 = 26$ passes through $(5, 1)$. Find $\\frac{dy}{dx}$ at $(5, 1)$.",
        "answer": "-5",
        "hint": "Use $\\frac{dy}{dx} = -\\frac{x}{y}$ and substitute $x = 5$ and $y = 1$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Implicit differentiation with coefficients",
      "intuition": "Coefficients multiply through the power rule, so $4x^2$ differentiates to $8x$. Solve for the general $\\frac{dy}{dx}$ before substituting the point.",
      "workedExample": {
        "title": "Implicit slope on an ellipse",
        "prompt": "The curve $4x^2 + y^2 = 17$ passes through $(2, 1)$. Find $\\frac{dy}{dx}$ at $(2, 1)$.",
        "steps": [
          "$8x + 2y\\frac{dy}{dx} = 0$.",
          "$\\frac{dy}{dx} = -\\frac{4x}{y}$.",
          "At $(2, 1)$: $-\\frac{4(2)}{1} = -8$."
        ],
        "answer": "-8",
        "revealPrompt": "Before revealing, predict the general form of $\\frac{dy}{dx}$ in terms of $x$ and $y$ after differentiating $4x^2 + y^2 = 17$."
      },
      "commonTrap": {
        "title": "Dropping the coefficient of $x^2$",
        "wrongMove": "Differentiating $4x^2$ as $2x$ instead of $8x$.",
        "whyItFails": "The power rule gives $4 \\cdot 2x = 8x$; dropping the $4$ halves the final slope.",
        "fix": "Multiply the coefficient by the exponent first, then reduce the exponent."
      },
      "quickCheck": {
        "prompt": "The curve $4x^2 + y^2 = 45$ passes through $(3, 3)$. Find $\\frac{dy}{dx}$ at $(3, 3)$.",
        "answer": "-4",
        "hint": "Use $\\frac{dy}{dx} = -\\frac{4x}{y}$ and substitute $x = 3$ and $y = 3$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Logarithmic differentiation for products of powers",
      "intuition": "Take $\\ln|f(x)|$ so products become sums and powers become coefficients, differentiate to get $\\frac{f'(x)}{f(x)}$, then multiply back by $f(x)$.",
      "workedExample": {
        "title": "Logarithmic differentiation at a point",
        "prompt": "Use logarithmic differentiation on $f(x) = 2x^5(x + 2)^3$ to find $f'(1)$.",
        "steps": [
          "$\\frac{f'(x)}{f(x)} = \\frac{5}{x} + \\frac{3}{x + 2}$.",
          "At $x = 1$: $f(1) = 2(1)^5(3)^3 = 54$ and $\\frac{f'(1)}{f(1)} = 5 + \\frac{3}{3} = 6$.",
          "$f'(1) = 54 \\cdot 6 = 324$."
        ],
        "answer": "324",
        "revealPrompt": "Before revealing, predict $\\frac{f'(1)}{f(1)}$ from $\\frac{5}{x} + \\frac{3}{x + 2}$ at $x = 1$, and predict $f(1)$."
      },
      "commonTrap": {
        "title": "Forgetting to multiply back by $f(x)$",
        "wrongMove": "Reporting $\\frac{f'(1)}{f(1)} = 6$ as $f'(1)$.",
        "whyItFails": "Logarithmic differentiation first yields the ratio $\\frac{f'(x)}{f(x)}$; the derivative itself requires multiplying by $f(1) = 54$.",
        "fix": "After evaluating the ratio, always multiply by $f(x)$ at the requested point."
      },
      "quickCheck": {
        "prompt": "Use logarithmic differentiation on $f(x) = 4x^3(x + 2)^3$ to find $f'(1)$.",
        "answer": "432",
        "hint": "Compute $\\frac{f'(1)}{f(1)} = 3 + \\frac{3}{3} = 4$ and $f(1) = 4(1)^3(3)^3 = 108$, then multiply."
      }
    }
  ],
  "lhopital-indeterminate-limits": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "One-pass 0/0 with exponentials",
      "intuition": "Check 0/0 first, differentiate top and bottom separately, then substitute.",
      "workedExample": {
        "title": "Indeterminate 0/0 limit",
        "prompt": "Evaluate $\\lim_{x \\to 0} \\dfrac{e^{6x} - 1}{2x}$.",
        "steps": [
          "Check $x = 0$: $\\dfrac{e^0 - 1}{0} = \\dfrac{0}{0}$, so L'Hôpital's rule applies.",
          "Differentiate top and bottom: $\\lim_{x \\to 0} \\dfrac{6e^{6x}}{2} = \\dfrac{6}{2} = 3$."
        ],
        "answer": "3",
        "revealPrompt": "What is the derivative of $e^{6x} - 1$?"
      },
      "commonTrap": {
        "title": "Check before differentiating",
        "wrongMove": "Differentiating $\\dfrac{5x + 12}{x + 3}$ gives $\\dfrac{5}{1} = 5$.",
        "whyItFails": "Direct substitution gives $\\dfrac{12}{3} = 4$, which is not indeterminate, so L'Hôpital's rule does not apply.",
        "fix": "Always test direct substitution first."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\lim_{x \\to 0} \\dfrac{e^{10x} - 1}{2x}$ using L'Hôpital's rule.",
        "answer": "5",
        "hint": "Verify the $0/0$ form, then differentiate numerator and denominator separately."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Infinity over infinity with polynomials",
      "intuition": "For $\\infty/\\infty$, differentiate repeatedly until the form is no longer indeterminate.",
      "workedExample": {
        "title": "Infinity over infinity, twice",
        "prompt": "Evaluate $\\lim_{x \\to \\infty} \\dfrac{12x^2 + 4x + 2}{4x^2 + 3}$.",
        "steps": [
          "First derivative ratio: $\\lim_{x \\to \\infty} \\dfrac{24x + 4}{8x}$ (still $\\infty/\\infty$).",
          "Second derivative ratio: $\\dfrac{24}{8}$.",
          "Simplify: $\\dfrac{24}{8} = 3$."
        ],
        "answer": "3",
        "revealPrompt": "Is the first derivative ratio still $\\infty/\\infty$?"
      },
      "commonTrap": {
        "title": "Stopping after one pass",
        "wrongMove": "Stopping at $\\dfrac{24x + 4}{8x}$ and treating it as final.",
        "whyItFails": "The first derivative ratio is still $\\infty/\\infty$; a second application is required.",
        "fix": "Recheck the form after every application."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\lim_{x \\to \\infty} \\dfrac{20x^2 + 1x + 2}{4x^2 + 3}$.",
        "answer": "5",
        "hint": "This is an $\\infty/\\infty$ form. Apply L'Hôpital's rule twice."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Two-pass 0/0 with exponentials",
      "intuition": "After one pass, $e^{ax} - 1$ still vanishes at $x = 0$, so a second pass is needed.",
      "workedExample": {
        "title": "Two passes required",
        "prompt": "Evaluate $\\lim_{x \\to 0} \\dfrac{5(e^{8x} - 1 - 8x)}{x^2}$ using L'Hôpital's rule.",
        "steps": [
          "First pass ($0/0$): $\\lim_{x \\to 0} \\dfrac{40(e^{8x} - 1)}{2x}$ (still $0/0$).",
          "Second pass ($0/0$): $\\lim_{x \\to 0} \\dfrac{320e^{8x}}{2}$.",
          "At $x = 0$: $\\dfrac{320}{2} = 160$."
        ],
        "answer": "160",
        "revealPrompt": "After the first pass, is the numerator still $0$ at $x = 0$?"
      },
      "commonTrap": {
        "title": "Dropping the outer constant",
        "wrongMove": "Ignoring the factor $5$ and answering $32$.",
        "whyItFails": "The outer constant multiplies the whole derivative ratio: $5 \\cdot \\dfrac{64}{2} = 160$.",
        "fix": "Carry constants through every pass."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\lim_{x \\to 0} \\dfrac{2(e^{6x} - 1 - 6x)}{x^2}$ using L'Hôpital's rule.",
        "answer": "36",
        "hint": "Apply L'Hôpital's rule once and check if the result is still $0/0$. If so, apply it a second time."
      }
    }
  ],
  "derivative-applications": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Locate the critical point",
      "intuition": "Set $f'(x) = 0$ and solve for $x$ to find where a quadratic changes from rising to falling.",
      "workedExample": {
        "title": "Locate the vertex",
        "prompt": "Find the $x$-coordinate of the minimum of $f(x) = x^2 - 6x + 5$.",
        "steps": [
          "$f'(x) = 2x - 6$.",
          "Set $f'(x) = 0$: $2x - 6 = 0$, so $x = 3$."
        ],
        "answer": "3",
        "revealPrompt": "What is the $x$-coordinate of the minimum?"
      },
      "commonTrap": {
        "title": "Reporting the function value instead of the $x$-coordinate",
        "wrongMove": "Evaluating $f(3) = -4$ and answering $-4$ when only the $x$-coordinate was requested.",
        "whyItFails": "The prompt asks for the $x$-coordinate, which is the solution of $f'(x) = 0$, not the value of $f$ there.",
        "fix": "Answer the $x$ that makes $f'(x) = 0$; only evaluate $f$ when the prompt asks for a maximum or minimum value."
      },
      "quickCheck": {
        "prompt": "Find the $x$-coordinate of the minimum of $f(x) = x^2 - 10x$.",
        "answer": "5",
        "hint": "Set $f'(x) = 0$. For $x^2 - sx$ the critical point is $s/2$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Find the maximum value",
      "intuition": "First find the critical point from $f'(x) = 0$, then evaluate $f$ at that point to get the maximum value.",
      "workedExample": {
        "title": "A maximum value",
        "prompt": "Find the maximum value of $f(x) = -x^2 + 6x$.",
        "steps": [
          "$f'(x) = -2x + 6 = 0$ gives $x = 3$.",
          "$f(3) = -9 + 18 = 9$."
        ],
        "answer": "9",
        "revealPrompt": "What is the maximum value?"
      },
      "commonTrap": {
        "title": "Confusing the $x$-coordinate with the maximum value",
        "wrongMove": "Answering $x = 3$ when the maximum value $f(3) = 9$ was requested.",
        "whyItFails": "The critical point locates the extremum horizontally; the extremum value is the height $f$ attains there.",
        "fix": "After solving $f'(x) = 0$, substitute that $x$ back into $f$ and report the resulting $y$-value."
      },
      "quickCheck": {
        "prompt": "Find the maximum value of $f(x) = -x^2 + 4x$.",
        "answer": "4",
        "hint": "The maximum sits where $f'(x) = 0$. Evaluate $f$ there. The $x$-coordinate is not the maximum value."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Extrema with a constant term and a scaled leading coefficient",
      "intuition": "The constant term shifts the extremum value without moving the critical point, and a leading coefficient other than $1$ or $-1$ changes both the derivative and the height.",
      "workedExample": {
        "title": "Maximum value with a constant term",
        "prompt": "Find the maximum value of $f(x) = -x^2 + 10x + 8$.",
        "steps": [
          "$f'(x) = -2x + 10 = 0$ gives $x = 5$.",
          "$f(5) = -(5)^2 + 10(5) + 8 = -25 + 50 + 8 = 33$."
        ],
        "answer": "33",
        "revealPrompt": "What is the maximum value?"
      },
      "commonTrap": {
        "title": "Dropping the constant term when evaluating",
        "wrongMove": "Computing $f(5) = -25 + 50 = 25$ and forgetting to add $8$.",
        "whyItFails": "The constant term does not affect $f'(x)$, but it does shift every value of $f$, including the maximum value.",
        "fix": "Evaluate the full expression $f(x) = -x^2 + 10x + 8$ at the critical point, including the constant term."
      },
      "quickCheck": {
        "prompt": "Find the maximum value of $f(x) = 2x^2 - 8x + 1$.",
        "answer": "-7",
        "hint": "Set $f'(x) = 0$ to find the critical point, then evaluate the full function there. The sign of $a$ tells you this is a minimum."
      }
    }
  ],
  "definite-integrals": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Antiderivative from Zero",
      "intuition": "A definite integral from $0$ to $b$ is the net change of an antiderivative. Differentiating $x^{n+1}/(n+1)$ returns $x^n$, so reversing the power rule undoes the derivative, and the lower term at $0$ vanishes for nonnegative powers.",
      "workedExample": {
        "title": "Power integral from zero",
        "prompt": "Evaluate $\\int_{0}^{2} x\\,dx$.",
        "steps": [
          "An antiderivative of $x$ is $\\dfrac{x^{2}}{2}$.",
          "At $x=2$, this gives $\\dfrac{4}{2}=2$.",
          "At $x=0$, this gives $0$, so the result is $2-0=2$."
        ],
        "answer": "2",
        "revealPrompt": "Cover the steps and rebuild them from the antiderivative $x^2/2$ before checking."
      },
      "commonTrap": {
        "title": "Missing division by increased exponent",
        "wrongMove": "Using $x^{n+1}$ without dividing by $n+1$.",
        "whyItFails": "Differentiation of $x^{n+1}$ produces a factor $n+1$, so the antiderivative must divide by that factor to return $x^n$.",
        "fix": "Increase the exponent first, then divide by the new exponent."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_{0}^{3} x\\,dx$.",
        "answer": "9/2",
        "hint": "Use $x^2/2$ and evaluate at $3$ minus $0$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Upper Minus Lower",
      "intuition": "The Fundamental Theorem says $\\int_a^b f(x)\\,dx = F(b)-F(a)$, where $F$ is an antiderivative. The value is not just $F(b)$; it is the change from $a$ to $b$, and it is signed when the curve crosses the axis.",
      "workedExample": {
        "title": "Subtracting the lower evaluation",
        "prompt": "Evaluate $\\int_{1}^{3} x^{2}\\,dx$.",
        "steps": [
          "An antiderivative of $x^2$ is $\\dfrac{x^{3}}{3}$.",
          "At the upper limit $x=3$, this gives $\\dfrac{27}{3}=9$.",
          "At the lower limit $x=1$, this gives $\\dfrac{1}{3}$, so subtract: $9-\\dfrac{1}{3}=\\dfrac{26}{3}$."
        ],
        "answer": "26/3",
        "revealPrompt": "Hide the evaluation and predict why subtracting the lower term is essential here."
      },
      "commonTrap": {
        "title": "Upper limit only",
        "wrongMove": "Reporting $F(b)$ alone when $a$ is nonzero.",
        "whyItFails": "A definite integral measures accumulation between both bounds, not from zero unless the lower bound is zero.",
        "fix": "Evaluate the antiderivative at both bounds and subtract the lower value."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_{2}^{4} x\\,dx$.",
        "answer": "6",
        "hint": "Use $x^2/2$ at $4$ and at $2$, then subtract."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Recognizing a Built-In Derivative",
      "intuition": "When an integrand contains a function and a constant multiple of its derivative, substitution collapses it to a power integral. If $u=g(x)$, then $du=g'(x)\\,dx$; with definite limits, change both bounds to $u$-values instead of returning to $x$.",
      "workedExample": {
        "title": "Linear inner function substitution",
        "prompt": "Evaluate $\\int_{0}^{4} 2x(x^{2}+1)\\,dx$.",
        "steps": [
          "Let $u=x^{2}+1$, so $du=2x\\,dx$ and the integrand becomes $u\\,du$.",
          "Change the bounds: $x=0$ gives $u=1$ and $x=4$ gives $u=17$.",
          "Integrate: $\\int_{1}^{17} u\\,du = \\dfrac{u^{2}}{2}$ evaluated from $1$ to $17$.",
          "Compute $\\dfrac{289}{2}-\\dfrac{1}{2}=144$."
        ],
        "answer": "144",
        "revealPrompt": "Before revealing, identify the inner function and its derivative factor, then convert the bounds."
      },
      "commonTrap": {
        "title": "Keeping old bounds after substitution",
        "wrongMove": "Changing the integrand to $u$ but keeping the original $x$-bounds.",
        "whyItFails": "The bounds belong to the variable of integration; after substitution they must be expressed in terms of $u$.",
        "fix": "Apply the substitution to both limits before integrating."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_{0}^{3} 3x^{2}(x^{3}+2)\\,dx$.",
        "answer": "837/2",
        "hint": "Let $u=x^3+2$; convert both bounds to $u$-values."
      }
    }
  ],
  "u-substitution-integrals": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Shifted power with du = dx",
      "intuition": "When the inner expression has slope 1, du equals dx exactly. The only new work is moving both bounds into u before integrating.",
      "workedExample": {
        "title": "Transform definite bounds",
        "prompt": "Evaluate $\\int_{0}^{3} 6(x + 1)^2\\,dx$ using $u$-substitution.",
        "steps": [
          "Let $u = x + 1$, so $du = dx$.",
          "Transform bounds: $x = 0 \\to u = 1$ and $x = 3 \\to u = 4$.",
          "$\\int_{1}^{4} 6u^2\\,du = 2\\left[4^3 - 1^3\\right] = 2(64 - 1) = 126$."
        ],
        "answer": "126",
        "revealPrompt": "Before computing, what are the new bounds in terms of u?"
      },
      "commonTrap": {
        "title": "Keeping the old bounds",
        "wrongMove": "Integrating from 0 to 3 in u instead of converting the bounds to 1 and 4.",
        "whyItFails": "The bounds must be expressed in the new variable; otherwise the integral is evaluated over the wrong interval.",
        "fix": "Substitute each original bound into u = x + 1 before integrating."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_{0}^{3} 3(x + 1)^2\\,dx$ using $u$-substitution.",
        "answer": "63",
        "hint": "Let $u = x + 1$ so $du = dx$, and convert both bounds $x = 0$ and $x = 3$ into $u$-values."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Scaled inner function and dx = du / a",
      "intuition": "When the inner expression has slope a, du = a dx, so dx = du / a. The factor 1/a must be absorbed into the coefficient before integrating.",
      "workedExample": {
        "title": "Account for the du scaling factor",
        "prompt": "Evaluate $\\int_{0}^{1} 12(4x + 1)^2\\,dx$ using $u$-substitution.",
        "steps": [
          "Let $u = 4x + 1$, so $du = 4\\,dx$ and $dx = \\dfrac{du}{4}$. Bounds become $u = 1$ to $u = 5$.",
          "Rewrite: $\\int_{1}^{5} 12u^2 \\cdot \\dfrac{du}{4} = \\int_{1}^{5} 3u^2\\,du$.",
          "Evaluate: $\\left[u^3\\right]_{1}^{5} = 5^3 - 1^3 = 125 - 1 = 124$."
        ],
        "answer": "124",
        "revealPrompt": "What factor must multiply the integrand because du = 4 dx?"
      },
      "commonTrap": {
        "title": "Forgetting the 1/a factor",
        "wrongMove": "Writing $\\int_{1}^{5} 12u^2\\,du$ and getting 496 instead of 124.",
        "whyItFails": "The differential conversion dx = du / 4 changes the coefficient; omitting it overcounts by a factor of 4.",
        "fix": "Divide the coefficient by the slope a when rewriting the integral in u."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_{0}^{1} 12(4x + 2)^2\\,dx$ using $u$-substitution.",
        "answer": "208",
        "hint": "Let $u = 4x + 2$ so $du = 4\\,dx$, giving $dx = \\frac{du}{4}$, and transform both limits."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Root as a power with shifted bounds",
      "intuition": "A square root is a fractional power. After substitution and scaling, integrate u^(1/2) with the power rule and evaluate at perfect-square bounds.",
      "workedExample": {
        "title": "Shifted bounds with a square root",
        "prompt": "Evaluate $\\int_{2}^{9} 9\\sqrt{3x - 2}\\,dx$ using $u$-substitution.",
        "steps": [
          "Let $u = 3x - 2$, so $du = 3\\,dx$ and $dx = \\dfrac{du}{3}$. Bounds become $u = 4$ to $u = 25$.",
          "Rewrite: $\\int_{4}^{25} 9u^{1/2} \\cdot \\dfrac{du}{3} = \\int_{4}^{25} 3u^{1/2}\\,du = \\left[2u^{3/2}\\right]_{4}^{25}$.",
          "Evaluate: $2\\left(25^{3/2} - 4^{3/2}\\right) = 2\\left(5^3 - 2^3\\right) = 2(125 - 8) = 234$."
        ],
        "answer": "234",
        "revealPrompt": "After substitution, what power of u are you integrating, and what are the new bounds?"
      },
      "commonTrap": {
        "title": "Integrating the root as if it were u^2",
        "wrongMove": "Treating $\\sqrt{u}$ as $u^2$ or forgetting to add 1 to the exponent 1/2.",
        "whyItFails": "The power rule requires exponent 1/2 + 1 = 3/2, not 2 or 1.",
        "fix": "Rewrite $\\sqrt{u}$ as $u^{1/2}$ first, then apply the power rule."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_{0}^{4} 18\\sqrt{3x + 4}\\,dx$ using $u$-substitution.",
        "answer": "224",
        "hint": "Let $u = 3x + 4$ so $dx = \\frac{du}{3}$, convert the bounds to $u = 4$ and $u = 16$, and integrate $u^{1/2}$."
      }
    }
  ],
  "related-rates-optimization": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Related Rates & Applied Optimization",
      "intuition": "Related rates differentiate a geometric equation implicitly with respect to time $t$ so changing quantities stay linked. Applied optimization expresses a target quantity in one variable and sets its derivative to zero to locate the maximum or minimum.",
      "workedExample": {
        "title": "Expanding circle rate",
        "prompt": "A circle's radius grows at $3$ cm/s. When $r = 5$ cm, the area grows at $k\\pi\\text{ cm}^2/\\text{s}$. Find $k$.",
        "steps": [
          "Differentiate $A = \\pi r^2$: $\\dfrac{dA}{dt} = 2\\pi r \\dfrac{dr}{dt}$.",
          "$k = 2 \\cdot 5 \\cdot 3 = 30$."
        ],
        "answer": "30",
        "revealPrompt": "Differentiate $A = \\pi r^2$ with respect to $t$, then substitute $r = 5$ and $\\dfrac{dr}{dt} = 3$."
      },
      "commonTrap": {
        "title": "Forgetting the chain-rule factor",
        "wrongMove": "Writing $\\dfrac{dA}{dt} = 2\\pi \\dfrac{dr}{dt}$ and omitting the factor $r$.",
        "whyItFails": "Differentiating $r^2$ with respect to $t$ requires both the power-rule factor $2r$ and $\\dfrac{dr}{dt}$.",
        "fix": "Always differentiate as $\\dfrac{d}{dt}(r^2) = 2r\\dfrac{dr}{dt}$ before substituting values."
      },
      "quickCheck": {
        "prompt": "A circle's radius increases at $2$ cm/s. When $r = 7$ cm, the area grows at $k\\pi\\text{ cm}^2/\\text{s}$. What is $k$?",
        "answer": "28",
        "hint": "Differentiate $A = \\pi r^2$ with respect to $t$: $\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt}$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Sliding Ladder Related Rates",
      "intuition": "For a ladder of fixed length, $x^2 + y^2 = L^2$ links the foot distance $x$ and height $y$. Differentiating with respect to $t$ gives $x\\dfrac{dx}{dt} + y\\dfrac{dy}{dt} = 0$, so the rates have opposite signs.",
      "workedExample": {
        "title": "Sliding ladder",
        "prompt": "A $17$-ft ladder slides down a vertical wall. When the foot is $15$ ft from the wall (height $y = 8$ ft), the foot moves away at $8$ ft/s. Find $\\dfrac{dy}{dt}$ in ft/s.",
        "steps": [
          "Differentiate $x^2 + y^2 = 17^2$: $x\\dfrac{dx}{dt} + y\\dfrac{dy}{dt} = 0$.",
          "Solve for $\\dfrac{dy}{dt} = -\\dfrac{x}{y}\\dfrac{dx}{dt} = -\\dfrac{15 \\cdot 8}{8}$.",
          "$\\dfrac{dy}{dt} = -15$ ft/s."
        ],
        "answer": "-15",
        "revealPrompt": "Differentiate $x^2 + y^2 = L^2$ with respect to $t$, then solve for $\\dfrac{dy}{dt}$."
      },
      "commonTrap": {
        "title": "Dropping the negative sign",
        "wrongMove": "Reporting $\\dfrac{dy}{dt} = 15$ ft/s.",
        "whyItFails": "As the foot moves away, the height decreases, so $\\dfrac{dy}{dt}$ must be negative.",
        "fix": "Keep the minus sign from $y\\dfrac{dy}{dt} = -x\\dfrac{dx}{dt}$ and check the physical direction."
      },
      "quickCheck": {
        "prompt": "A $17$-ft ladder slides down a vertical wall. When the foot is $8$ ft from the wall (height $y = 15$ ft), the foot moves away at $30$ ft/s. Find $\\dfrac{dy}{dt}$ in ft/s.",
        "answer": "-16",
        "hint": "Differentiate $x^2 + y^2 = L^2$ with respect to $t$: $2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$, so $\\frac{dy}{dt} = -\\frac{x}{y}\\frac{dx}{dt}$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Cone Volume Related Rates",
      "intuition": "When $r$ and $h$ are linked by similarity, substitute the relation into the volume formula first, reducing $V$ to a function of one variable before differentiating with respect to $t$.",
      "workedExample": {
        "title": "Filling conical tank",
        "prompt": "Water fills a conical tank with volume $V = \\dfrac{1}{3}\\pi r^2 h$ where $r = 2h$. When the depth is $h = 6$ cm and rising at $\\dfrac{dh}{dt} = 6$ cm/s, the volume rises at $k\\pi\\text{ cm}^3/\\text{s}$. Find $k$.",
        "steps": [
          "Substitute $r = 2h$: $V = \\dfrac{4}{3}\\pi h^3$.",
          "Differentiate with respect to time: $\\dfrac{dV}{dt} = 4\\pi h^2 \\dfrac{dh}{dt}$.",
          "At $h = 6$ and $\\dfrac{dh}{dt} = 6$: $k = 4 \\cdot 6^2 \\cdot 6 = 864$."
        ],
        "answer": "864",
        "revealPrompt": "Substitute $r = 2h$ into $V = \\frac{1}{3}\\pi r^2 h$ before differentiating with respect to $t$."
      },
      "commonTrap": {
        "title": "Differentiating before substituting",
        "wrongMove": "Treating $r$ as constant when differentiating $V = \\dfrac{1}{3}\\pi r^2 h$.",
        "whyItFails": "$r$ changes with $h$ because $r = 2h$; ignoring $\\dfrac{dr}{dt}$ misses most of the volume change.",
        "fix": "Eliminate one variable first, then differentiate the single-variable formula."
      },
      "quickCheck": {
        "prompt": "Water fills a conical tank with volume $V = \\dfrac{1}{3}\\pi r^2 h$ where $r = 2h$. When the depth is $h = 4$ cm and rising at $\\dfrac{dh}{dt} = 9$ cm/s, the volume rises at $k\\pi\\text{ cm}^3/\\text{s}$. Find $k$.",
        "answer": "576",
        "hint": "Substitute $r = 2h$ into $V = \\frac{1}{3}\\pi r^2 h$ before differentiating with respect to $t$."
      }
    }
  ],
  "matrix-operations": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Add entry by entry",
      "intuition": "Addition is position-by-position: the $(i,j)$ entry of a sum is the sum of the $(i,j)$ entries of the addends. No rows or columns are mixed.",
      "workedExample": {
        "title": "Add corresponding entries",
        "prompt": "Find the $(2,1)$ entry of $\\begin{pmatrix} 3 & 5 \\\\ 1 & 2 \\end{pmatrix} + \\begin{pmatrix} 4 & 1 \\\\ 6 & 3 \\end{pmatrix}$.",
        "steps": [
          "The $(2,1)$ entry sits in row $2$, column $1$.",
          "Those entries are $1$ and $6$.",
          "$1 + 6 = 7$."
        ],
        "answer": "7",
        "revealPrompt": "Before revealing, which two numbers sit in the $(2,1)$ position, and what will you add?"
      },
      "commonTrap": {
        "title": "Swapping row and column indices when locating entry $(i, j)$.",
        "wrongMove": "Reading entry $(2, 1)$ as row $1$, column $2$ instead of row $2$, column $1$.",
        "whyItFails": "Matrix coordinates always list the row index first and the column index second.",
        "fix": "Count down to row $i$ first, move right to column $j$, then add the matching entries."
      },
      "quickCheck": {
        "prompt": "Find the $(1, 2)$ entry of $\\begin{pmatrix} 2 & 5 \\\\ 3 & 1 \\end{pmatrix} + \\begin{pmatrix} 4 & 3 \\\\ 7 & 2 \\end{pmatrix}$.",
        "answer": "8",
        "hint": "Add the row $1$, column $2$ entries: $5 + 3$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Multiply by row-column dot products",
      "intuition": "For $AB$, the $(i,j)$ entry is the dot product of row $i$ of $A$ with column $j$ of $B$: multiply aligned pairs, then add. Order matters because rows come from the left factor and columns from the right factor.",
      "workedExample": {
        "title": "A product entry with a sign",
        "prompt": "Find the $(1,2)$ entry of $\\begin{pmatrix} 2 & -3 \\\\ 1 & 4 \\end{pmatrix}\\begin{pmatrix} 3 & 5 \\\\ 2 & 1 \\end{pmatrix}$.",
        "steps": [
          "Row $1$ of the first matrix is $(2, -3)$ and column $2$ of the second matrix is $(5, 1)$.",
          "Multiply aligned pairs: $2 \\cdot 5 = 10$ and $(-3) \\cdot 1 = -3$.",
          "Add the products: $10 + (-3) = 7$."
        ],
        "answer": "7",
        "revealPrompt": "Before revealing, which row and which column pair for the $(1,2)$ entry, and what sign does the $-3$ contribute after multiplying?"
      },
      "commonTrap": {
        "title": "Multiplying matrices entry-by-entry instead of taking row-column dot products.",
        "wrongMove": "Computing $(AB)_{12}$ as $A_{12} \\cdot B_{12}$ instead of row $1$ of $A$ dotted with column $2$ of $B$.",
        "whyItFails": "Matrix multiplication represents function composition, which combines an entire row of the left matrix with a column of the right matrix.",
        "fix": "Pair row $i$ of the left matrix with column $j$ of the right matrix, multiply aligned entries, and sum."
      },
      "quickCheck": {
        "prompt": "Find the $(1, 1)$ entry of $\\begin{pmatrix} 2 & 1 \\\\ 0 & 3 \\end{pmatrix}\\begin{pmatrix} 4 & 2 \\\\ 5 & 1 \\end{pmatrix}$.",
        "answer": "13",
        "hint": "Take the dot product of row $1$ $(2, 1)$ with column $1$ $(4, 5)$: $2 \\cdot 4 + 1 \\cdot 5$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Trace of a product",
      "intuition": "The trace of a $2 \\times 2$ product is the sum of its two diagonal entries, $(AB)_{11} + (AB)_{22}$. Each diagonal entry is still a row-column dot product, but the rows and columns change, and signs must be kept through both products.",
      "workedExample": {
        "title": "Trace with a negative diagonal entry",
        "prompt": "Find the trace of $\\begin{pmatrix} 2 & 3 \\\\ 1 & -1 \\end{pmatrix}\\begin{pmatrix} 4 & 2 \\\\ 3 & 5 \\end{pmatrix}$.",
        "steps": [
          "The $(1,1)$ entry is $2 \\cdot 4 + 3 \\cdot 3 = 8 + 9 = 17$.",
          "The $(2,2)$ entry is $1 \\cdot 2 + (-1) \\cdot 5 = 2 - 5 = -3$.",
          "Add the diagonal entries: $17 + (-3) = 14$."
        ],
        "answer": "14",
        "revealPrompt": "Before revealing, which two diagonal dot products make the trace, and will the $(2,2)$ entry be positive or negative?"
      },
      "commonTrap": {
        "title": "Multiplying the two individual traces instead of summing the diagonal entries of $AB$.",
        "wrongMove": "Assuming $\\operatorname{tr}(AB) = \\operatorname{tr}(A)\\operatorname{tr}(B)$.",
        "whyItFails": "Off-diagonal entries contribute to the diagonal dot products of $AB$, so the trace of a product is not the product of traces.",
        "fix": "Compute $(AB)_{11}$ and $(AB)_{22}$ via row-column dot products first, then add them."
      },
      "quickCheck": {
        "prompt": "Find the trace of $\\begin{pmatrix} 1 & 2 \\\\ 3 & 0 \\end{pmatrix}\\begin{pmatrix} 2 & 1 \\\\ 1 & 4 \\end{pmatrix}$.",
        "answer": "7",
        "hint": "Compute $(AB)_{11} = 1\\cdot 2 + 2\\cdot 1 = 4$ and $(AB)_{22} = 3\\cdot 1 + 0\\cdot 4 = 3$, then add."
      }
    }
  ],
  "determinants-inverses": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Determinant of a diagonal $2 \\times 2$ matrix",
      "intuition": "When $b = 0$ and $c = 0$, the term $bc$ vanishes, so the determinant is just the product of the diagonal entries.",
      "workedExample": {
        "title": "Diagonal determinant",
        "prompt": "Find the determinant of $\\begin{pmatrix} 3 & 0 \\\\ 0 & 8 \\end{pmatrix}$.",
        "steps": [
          "$ad - bc = 3 \\cdot 8 - 0 \\cdot 0$.",
          "$24 - 0 = 24$."
        ],
        "answer": "24",
        "revealPrompt": "Before you calculate, predict: which product is $0$ here, and why does that leave only the diagonal product?"
      },
      "commonTrap": {
        "title": "Adding the diagonal instead of multiplying",
        "wrongMove": "Computing $3 + 8 = 11$ instead of $3 \\cdot 8 = 24$.",
        "whyItFails": "The determinant uses products $ad$ and $bc$, not sums of entries.",
        "fix": "Write $ad - bc$ first, then substitute the four entries."
      },
      "quickCheck": {
        "prompt": "Find the determinant of $\\begin{pmatrix} 4 & 0 \\\\ 0 & 5 \\end{pmatrix}$.",
        "answer": "20",
        "hint": "The off-diagonal product is $0$, so multiply the diagonal entries."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Determinant of a general $2 \\times 2$ matrix",
      "intuition": "Compute the two products separately, $ad$ and $bc$, then subtract. The order matters: it is $ad - bc$, not $bc - ad$.",
      "workedExample": {
        "title": "General determinant",
        "prompt": "Find the determinant of $\\begin{pmatrix} 6 & 1 \\\\ 2 & 3 \\end{pmatrix}$.",
        "steps": [
          "$ad = 6 \\cdot 3 = 18$.",
          "$bc = 1 \\cdot 2 = 2$.",
          "$ad - bc = 18 - 2 = 16$."
        ],
        "answer": "16",
        "revealPrompt": "Predict $ad$ and $bc$ separately before subtracting."
      },
      "commonTrap": {
        "title": "Reversing the subtraction",
        "wrongMove": "Computing $bc - ad = 2 - 18 = -16$.",
        "whyItFails": "The formula is $ad - bc$; reversing it flips the sign of the determinant.",
        "fix": "Label the diagonal product first, then subtract the off-diagonal product."
      },
      "quickCheck": {
        "prompt": "Find the determinant of $\\begin{pmatrix} 4 & -1 \\\\ 3 & 2 \\end{pmatrix}$.",
        "answer": "11",
        "hint": "First find the sign of $bc$, then compute $ad - bc$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Determinant properties and $2 \\times 2$ inverses",
      "intuition": "Determinants multiply under matrix multiplication, so $\\det(A^2) = (\\det(A))^2$. A nonzero determinant also gives the inverse by swapping the diagonal, negating the off-diagonal entries, and dividing by the determinant.",
      "workedExample": {
        "title": "Determinant of a squared matrix",
        "prompt": "Let $A = \\begin{pmatrix} 5 & 3 \\\\ 1 & 3 \\end{pmatrix}$. Find $\\det(A^2)$.",
        "steps": [
          "$\\det(A) = 5 \\cdot 3 - 3 \\cdot 1 = 15 - 3 = 12$.",
          "$\\det(A^2) = \\det(A) \\cdot \\det(A) = 12^2 = 144$."
        ],
        "answer": "144",
        "revealPrompt": "Predict the shortcut before squaring the matrix: can you square $\\det(A)$ instead of computing $A^2$ first?"
      },
      "commonTrap": {
        "title": "Squaring the matrix before taking the determinant",
        "wrongMove": "Computing $A^2$ entry by entry and then taking its determinant, or squaring each entry of $A$.",
        "whyItFails": "The multiplicative property $\\det(A^2) = (\\det(A))^2$ is faster and avoids entrywise squaring errors.",
        "fix": "Find $\\det(A)$ first, then square that single number."
      },
      "quickCheck": {
        "prompt": "Find the inverse of $\\begin{pmatrix} 4 & 2 \\\\ 1 & 3 \\end{pmatrix}$.",
        "answer": "$\\begin{pmatrix} 3/10 & -1/5 \\\\ -1/10 & 2/5 \\end{pmatrix}$",
        "hint": "The determinant is $10$. Swap the diagonal, negate the off-diagonal entries, and divide by $10$."
      }
    }
  ],
  "eigenvalues-transformations": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Eigenvalues of Triangular and Scalar Matrices",
      "intuition": "For a triangular matrix, the eigenvalues are read directly from the diagonal. A scalar matrix $kI$ scales every nonzero vector by $k$.",
      "workedExample": {
        "title": "Larger eigenvalue of a triangular matrix",
        "prompt": "What is the larger eigenvalue of $\\begin{pmatrix} 5 & 3 \\\\ 0 & 7 \\end{pmatrix}$?",
        "steps": [
          "The matrix is upper triangular, so its eigenvalues are the diagonal entries $5$ and $7$.",
          "The larger eigenvalue is $7$."
        ],
        "answer": "7",
        "revealPrompt": "Check whether the matrix is triangular before reading the diagonal."
      },
      "commonTrap": {
        "title": "Reading the off-diagonal entry",
        "wrongMove": "Choosing $3$ because it is the largest-looking entry in the first row.",
        "whyItFails": "Only diagonal entries are eigenvalues for a triangular matrix; off-diagonal entries do not determine the eigenvalues.",
        "fix": "First confirm triangularity, then list only the diagonal entries."
      },
      "quickCheck": {
        "prompt": "What is an eigenvalue of $\\begin{pmatrix} 8 & 0 \\\\ 0 & 8 \\end{pmatrix}$?",
        "answer": "8",
        "hint": "A scalar matrix $kI$ stretches every nonzero vector by $k$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Trace as the Sum of Eigenvalues",
      "intuition": "The trace is the sum of the diagonal entries, and for a $2 \\times 2$ matrix it also equals the sum of the eigenvalues.",
      "workedExample": {
        "title": "Trace from eigenvalues",
        "prompt": "A $2 \\times 2$ matrix has eigenvalues $5$ and $5$. What is their sum, the trace?",
        "steps": [
          "The trace equals the sum of the eigenvalues.",
          "$5 + 5 = 10$."
        ],
        "answer": "10",
        "revealPrompt": "Use $\\lambda_1 + \\lambda_2 = \\mathrm{tr}(A)$."
      },
      "commonTrap": {
        "title": "Confusing trace with determinant",
        "wrongMove": "Answering $25$ by multiplying $5 \\cdot 5$.",
        "whyItFails": "The product of the eigenvalues is the determinant, not the trace.",
        "fix": "Sum for trace, product for determinant."
      },
      "quickCheck": {
        "prompt": "What is the trace of $\\begin{pmatrix} 2 & 5 \\\\ 0 & 6 \\end{pmatrix}$?",
        "answer": "8",
        "hint": "Add the diagonal entries, or add the eigenvalues $2$ and $6$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Product of Eigenvalues and the Characteristic Equation",
      "intuition": "The product of the eigenvalues equals the determinant. For a non-triangular matrix, eigenvalues come from solving $\\det(A-\\lambda I)=0$, which is a quadratic in $\\lambda$.",
      "workedExample": {
        "title": "Product of eigenvalues of a triangular matrix",
        "prompt": "What is the product of the eigenvalues of $\\begin{pmatrix} 5 & 4 \\\\ 0 & 3 \\end{pmatrix}$?",
        "steps": [
          "The matrix is upper triangular, so the eigenvalues are $5$ and $3$.",
          "Their product is $5 \\cdot 3 = 15$, which also equals the determinant."
        ],
        "answer": "15",
        "revealPrompt": "Confirm triangularity first, then multiply the diagonal entries."
      },
      "commonTrap": {
        "title": "Overgeneralizing the diagonal rule",
        "wrongMove": "Reading eigenvalues from the diagonal of a non-triangular matrix such as $\\begin{pmatrix} 1 & 1 \\\\ 1 & 1 \\end{pmatrix}$.",
        "whyItFails": "The diagonal rule applies only to triangular matrices. In general, solve $\\det(A-\\lambda I)=0$.",
        "fix": "Check triangularity first; otherwise expand the characteristic equation and solve the quadratic."
      },
      "quickCheck": {
        "prompt": "What is the product of the eigenvalues of $\\begin{pmatrix} 6 & 2 \\\\ 0 & 6 \\end{pmatrix}$?",
        "answer": "36",
        "hint": "The eigenvalues are the diagonal entries $6$ and $6$; multiply them."
      }
    }
  ],
  "mean-value-theorem-curve-sketching": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Mean Value Theorem for a Quadratic",
      "intuition": "The secant slope over an interval must occur as a tangent slope somewhere inside the interval.",
      "workedExample": {
        "title": "Quadratic on a short interval",
        "prompt": "Find c in (1, 3) guaranteed by the Mean Value Theorem for f(x) = x^2.",
        "steps": [
          "Compute the secant slope: (f(3) - f(1)) / (3 - 1) = (9 - 1) / 2 = 4.",
          "Differentiate: f'(x) = 2x.",
          "Set 2c = 4 and solve to get c = 2."
        ],
        "answer": "2",
        "revealPrompt": "Reveal the interior point"
      },
      "commonTrap": {
        "title": "Using an endpoint",
        "wrongMove": "Choosing c as an endpoint instead of solving f'(c) equal to the secant slope.",
        "whyItFails": "The Mean Value Theorem guarantees an interior point, not an endpoint.",
        "fix": "Set the derivative equal to the secant slope and solve for the interior value."
      },
      "quickCheck": {
        "prompt": "Find c in (1, 5) guaranteed by the Mean Value Theorem for f(x) = x^2.",
        "answer": "3",
        "hint": "The secant slope is (25 - 1) / 4 = 6, and f'(x) = 2x."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Inflection Point of a Cubic",
      "intuition": "An inflection point occurs where concavity changes, which for a cubic happens where the second derivative is zero.",
      "workedExample": {
        "title": "Cubic inflection point",
        "prompt": "Find the x-coordinate of the inflection point of f(x) = 2x^3 + 3x^2 - 5x + 1.",
        "steps": [
          "Differentiate twice: f'(x) = 6x^2 + 6x - 5 and f''(x) = 12x + 6.",
          "Set f''(x) = 0: 12x + 6 = 0.",
          "Solve to get x = -1/2."
        ],
        "answer": "-1/2",
        "revealPrompt": "Reveal the inflection x-coordinate"
      },
      "commonTrap": {
        "title": "Stopping at the first derivative",
        "wrongMove": "Setting f'(x) = 0 instead of f''(x) = 0.",
        "whyItFails": "Critical points come from the first derivative; inflection points come from the second derivative.",
        "fix": "Differentiate twice before setting the result equal to zero."
      },
      "quickCheck": {
        "prompt": "Find the x-coordinate of the inflection point of f(x) = 3x^3 - 6x^2 + x.",
        "answer": "2/3",
        "hint": "The second derivative is 18x - 12; set it equal to zero."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Second Derivative Test and MVT on a Rational Function",
      "intuition": "The sign of the second derivative classifies concavity, and the Mean Value Theorem still applies to non-polynomial differentiable functions.",
      "workedExample": {
        "title": "Rational function MVT",
        "prompt": "Find c in (1, 4) guaranteed by the Mean Value Theorem for f(x) = 1/x.",
        "steps": [
          "Compute the secant slope: (f(4) - f(1)) / (4 - 1) = (1/4 - 1) / 3 = -1/4.",
          "Differentiate: f'(x) = -1/x^2.",
          "Set -1/c^2 = -1/4, so c^2 = 4; choose the positive root inside the interval, c = 2."
        ],
        "answer": "2",
        "revealPrompt": "Reveal the interior point"
      },
      "commonTrap": {
        "title": "Keeping the negative root",
        "wrongMove": "Choosing the negative square root for c.",
        "whyItFails": "The guaranteed point must lie strictly inside the given interval.",
        "fix": "Select the root that lies between the interval endpoints."
      },
      "quickCheck": {
        "prompt": "For f(x) = x^3 - 6x^2 + 9x + 1, evaluate f''(1).",
        "answer": "-6",
        "hint": "Compute f''(x) = 6x - 12 first, then substitute x = 1."
      }
    }
  ],
  "linear-approximation-differentials": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Tangent-Line Linearization",
      "intuition": "Near a known point, a smooth curve is approximated by its tangent line.",
      "workedExample": {
        "title": "Linearize $f(x) = x^2$ at $a = 3$",
        "prompt": "Use the tangent line to estimate $f\\left(\\frac{31}{10}\\right)$ for $f(x) = x^2$ at $a = 3$.",
        "steps": [
          "Find $f(3) = 9$ and $f'(3) = 6$.",
          "Write $L(x) = 9 + 6(x - 3)$.",
          "Evaluate at $x = \\frac{31}{10}$ to get $\\frac{48}{5}$."
        ],
        "answer": "48/5",
        "revealPrompt": "Reveal the tangent-line estimate."
      },
      "commonTrap": {
        "title": "Forgetting the anchor value",
        "wrongMove": "Using only the slope times the offset.",
        "whyItFails": "The linearization must start from $f(a)$, not from zero.",
        "fix": "Add $f(a)$ before adding $f'(a)(x-a)$."
      },
      "quickCheck": {
        "prompt": "Use the tangent line to estimate $f\\left(\\frac{21}{10}\\right)$ for $f(x) = x^2$ at $a = 2$.",
        "answer": "22/5",
        "hint": "Find $f(2)$ and $f'(2)$, then move along the tangent by one tenth."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Differentials and Small Changes",
      "intuition": "$dy = f'(x)\\,dx$ estimates how much a function changes when its input changes slightly.",
      "workedExample": {
        "title": "Estimate a volume change for a sphere",
        "prompt": "A sphere has radius $r = 2$. Estimate the change in volume when the radius increases by $\\frac{1}{10}$ using differentials.",
        "steps": [
          "Write $V(s) = \\frac{4}{3}\\pi s^3$, so $V'(s) = 4\\pi s^2$.",
          "Evaluate at $s = 2$ and multiply by $\\frac{1}{10}$."
        ],
        "answer": "8pi/5",
        "revealPrompt": "Reveal the differential estimate."
      },
      "commonTrap": {
        "title": "Differentiating incorrectly",
        "wrongMove": "Lowering the power without bringing down the exponent.",
        "whyItFails": "The derivative of $s^3$ is $3s^2$, not $s^2$.",
        "fix": "Apply the power rule fully before evaluating."
      },
      "quickCheck": {
        "prompt": "A circle has radius $r = 4$. Estimate the change in area when the radius increases by $\\frac{1}{10}$ using differentials.",
        "answer": "4pi/5",
        "hint": "Differentiate $\\pi s^2$, evaluate at $s = 4$, then multiply by one tenth."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "One Newton Step",
      "intuition": "Newton's method replaces a curve by its tangent line and moves to where that line crosses the horizontal axis.",
      "workedExample": {
        "title": "One Newton step for $x^2 - 2$",
        "prompt": "Perform one step of Newton's method for $f(x) = x^2 - 2$ starting from $x_0 = 2$. Give $x_1$.",
        "steps": [
          "Compute $f(2) = 2$ and $f'(2) = 4$.",
          "Use $x_1 = 2 - \\frac{2}{4}$.",
          "Simplify to $\\frac{3}{2}$."
        ],
        "answer": "3/2",
        "revealPrompt": "Reveal the first Newton iterate."
      },
      "commonTrap": {
        "title": "Adding instead of subtracting",
        "wrongMove": "Using $x_0 + \\frac{f(x_0)}{f'(x_0)}$.",
        "whyItFails": "Newton's step moves opposite the signed ratio to reach the tangent line's intercept.",
        "fix": "Subtract $\\frac{f(x_0)}{f'(x_0)}$ from $x_0$."
      },
      "quickCheck": {
        "prompt": "Perform one step of Newton's method for $f(x) = x^2 - 3$ starting from $x_0 = 2$. Give $x_1$.",
        "answer": "7/4",
        "hint": "Evaluate $f(2)$ and $f'(2)$, then subtract their ratio."
      }
    }
  ],
  "integration-by-parts": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "One parts step with an exponential",
      "intuition": "Differentiate the polynomial and integrate the exponential once, then evaluate the boundary terms.",
      "workedExample": {
        "title": "Scaling a known exponential integral",
        "prompt": "Evaluate $\\int_0^1 3x e^x \\, dx$ using integration by parts.",
        "steps": [
          "Set $u = 3x$ and $dv = e^x \\, dx$, so $du = 3 \\, dx$ and $v = e^x$.",
          "Apply the formula to get $3x e^x - 3\\int_0^1 e^x \\, dx$.",
          "Evaluate from $0$ to $1$ and simplify to $3$."
        ],
        "answer": "3",
        "revealPrompt": "Reveal the boundary evaluation"
      },
      "commonTrap": {
        "title": "Dropping the subtracted integral",
        "wrongMove": "Stop after writing the boundary product $uv$.",
        "whyItFails": "The remaining integral still contains an exponential, so it is not yet a boundary-only evaluation.",
        "fix": "Integrate the remaining term and evaluate both parts from lower to upper limit."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_0^1 4x e^x \\, dx$ using integration by parts.",
        "answer": "4",
        "hint": "Set $u = 4x$ and $dv = e^x \\, dx$, then subtract the integral of a constant multiple of $e^x$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Exponential rate changes the antiderivative",
      "intuition": "Integrating $e^{kx}$ introduces a factor of $1/k$, and that factor appears twice after one parts step.",
      "workedExample": {
        "title": "A rate-two exponential integral",
        "prompt": "Evaluate $\\int_0^1 x e^{2x} \\, dx$ using integration by parts.",
        "steps": [
          "Set $u = x$ and $dv = e^{2x} \\, dx$, so $du = dx$ and $v = e^{2x} / 2$.",
          "Apply the formula to get $x e^{2x} / 2 - \\int_0^1 e^{2x} / 2 \\, dx$, then integrate the remaining exponential.",
          "Evaluate the antiderivative $e^{2x} (2x - 1) / 4$ from $0$ to $1$ and simplify."
        ],
        "answer": "(e^2 * (2 - 1) + 1) / 4",
        "revealPrompt": "Reveal the simplified exact value"
      },
      "commonTrap": {
        "title": "Missing the rate divisor",
        "wrongMove": "Write the antiderivative of $x e^{kx}$ without dividing by $k^2$.",
        "whyItFails": "One division comes from integrating the exponential and another comes from integrating the remaining exponential.",
        "fix": "Track every factor of $1/k$ through both integration steps before evaluating."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_0^1 x e^{3x} \\, dx$ using integration by parts.",
        "answer": "(e^3 * (3 - 1) + 1) / 9",
        "hint": "Set $u = x$ and $dv = e^{3x} \\, dx$; remember the constant that appears when integrating an exponential with a rate."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Tabular parts for powers times logarithms",
      "intuition": "Differentiate the logarithm repeatedly while integrating the power, then combine diagonal products with alternating signs.",
      "workedExample": {
        "title": "Power times logarithm from one to e",
        "prompt": "Evaluate $\\int_1^e x^2 \\ln(x) \\, dx$ using integration by parts.",
        "steps": [
          "Set $u = \\ln(x)$ and $dv = x^2 \\, dx$, so $du = dx / x$ and $v = x^3 / 3$.",
          "Apply the formula and integrate the remaining power times $x^{-1}$ term to obtain $x^3 (3\\ln(x) - 1) / 9$.",
          "Evaluate from $1$ to $e$ using $\\ln(e) = 1$ and $\\ln(1) = 0$, then simplify."
        ],
        "answer": "(2 * e^3 + 1) / 9",
        "revealPrompt": "Reveal the exact tabular result"
      },
      "commonTrap": {
        "title": "Using the unshifted denominator",
        "wrongMove": "Divide by the original power instead of the increased exponent after integrating.",
        "whyItFails": "Integrating $x^k$ gives $x^{k+1} / (k+1)$, so the shifted exponent controls both powers and denominators.",
        "fix": "Increase the exponent by one when integrating, then use that shifted value in every later term."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_1^e x \\ln(x) \\, dx$ using integration by parts.",
        "answer": "(e^2 + 1) / 4",
        "hint": "Let the logarithm be $u$ and integrate $x$ for $dv$, then use $\\ln(e) = 1$ and $\\ln(1) = 0$."
      }
    }
  ],
  "partial-fractions-integration": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Heaviside Cover-Up",
      "intuition": "Multiply by the factor being isolated and substitute its root to read off one coefficient directly.",
      "workedExample": {
        "title": "Find A for \\frac{3x+4}{(x-1)(x-3)}",
        "prompt": "Use cover-up at x equals one to find A in \\frac{3x+4}{(x-1)(x-3)} = \\frac{A}{x-1} + \\frac{B}{x-3}.",
        "steps": [
          "Cover the factor x minus one and substitute x equals one.",
          "Compute three times one plus four, giving seven.",
          "Divide by one minus three, giving negative seven halves."
        ],
        "answer": "-7/2",
        "revealPrompt": "Reveal the cover-up value"
      },
      "commonTrap": {
        "title": "Wrong root or sign",
        "wrongMove": "Substituting the other root or dividing by the reversed difference flips or changes the coefficient.",
        "whyItFails": "Cover-up must isolate the factor whose coefficient is sought and preserve the order of the remaining denominator.",
        "fix": "Cover only the target factor, substitute its root, then divide by the untouched factor evaluated at that root."
      },
      "quickCheck": {
        "prompt": "Find A in \\frac{2x+5}{(x-1)(x+2)} = \\frac{A}{x-1} + \\frac{B}{x+2}.",
        "answer": "7/3",
        "hint": "Cover x minus one and substitute one."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Definite Integral of a Simple Rational Function",
      "intuition": "Partial fractions give two logarithms; definite evaluation combines them into one exact logarithm.",
      "workedExample": {
        "title": "Evaluate \\int_3^6 \\frac{1}{x(x-2)}\\,dx",
        "prompt": "Evaluate the definite integral exactly, with no plus constant term.",
        "steps": [
          "Write the integrand as one half times the difference of reciprocals for x minus two and x.",
          "Integrate to obtain one half times negative ln absolute x plus ln absolute x minus two.",
          "Evaluate from three to six and simplify using logarithm rules."
        ],
        "answer": "ln(2)",
        "revealPrompt": "Reveal the exact logarithmic value"
      },
      "commonTrap": {
        "title": "Missing denominator difference",
        "wrongMove": "Integrating each reciprocal with coefficient one ignores the factor determined by the distance between roots.",
        "whyItFails": "The partial-fraction coefficients are reciprocals of root differences, not both one.",
        "fix": "Compute the common coefficient as c divided by r2 minus r1 before integrating."
      },
      "quickCheck": {
        "prompt": "Evaluate \\int_4^7 \\frac{3}{(x-1)(x-3)}\\,dx exactly.",
        "answer": "3/2*ln(2)",
        "hint": "The endpoint ratio simplifies to two."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Repeated Linear Factors and Improper Fractions",
      "intuition": "A squared linear factor produces both a logarithm and a rational term; improper fractions need polynomial division first.",
      "workedExample": {
        "title": "Evaluate \\int_2^3 \\frac{2x+1}{(x-1)^2}\\,dx",
        "prompt": "Evaluate the definite integral exactly.",
        "steps": [
          "Rewrite two x plus one as two times x minus one plus three.",
          "Integrate to obtain two ln absolute x minus one minus three divided by x minus one.",
          "Evaluate from two to three and simplify."
        ],
        "answer": "3/2 + 2*ln(2)",
        "revealPrompt": "Reveal the combined exact value"
      },
      "commonTrap": {
        "title": "Omitting the rational term",
        "wrongMove": "Keeping only the logarithm discards the contribution from the squared factor.",
        "whyItFails": "Integration of a reciprocal square produces a negative reciprocal, not zero.",
        "fix": "Split the numerator relative to x minus r and integrate both the logarithmic and reciprocal-square parts."
      },
      "quickCheck": {
        "prompt": "Evaluate \\int_3^4 \\frac{x+1}{(x-2)^2}\\,dx exactly.",
        "answer": "3/2 + ln(2)",
        "hint": "Rewrite x plus one as x minus two plus three."
      }
    }
  ],
  "trig-integrals-substitution": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Odd-Power Substitution",
      "intuition": "Peel one sine factor to make the derivative appear.",
      "workedExample": {
        "title": "Odd power with substitution",
        "prompt": "Evaluate $\\int_0^{\\pi/2} \\sin^3(x)\\,dx$.",
        "steps": [
          "Write $\\sin^3(x)=\\sin^2(x)\\sin(x)=(1-\\cos^2(x))\\sin(x)$.",
          "Set $u=\\cos(x)$, so $du=-\\sin(x)\\,dx$ and the endpoints become $u=1$ and $u=0$.",
          "Integrate $-\\int_1^0 (1-u^2)\\,du = \\int_0^1 (1-u^2)\\,du = \\frac{2}{3}$."
        ],
        "answer": "2/3",
        "revealPrompt": "Peel one sine and substitute the cosine."
      },
      "commonTrap": {
        "title": "Keeping angle endpoints after substitution",
        "wrongMove": "Integrating in $u$ from zero to pi over two.",
        "whyItFails": "The transformed variable has different endpoint values than the original angle.",
        "fix": "Convert both endpoints through the substitution before integrating."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_0^{\\pi/2} \\sin^2(x)\\cos(x)\\,dx$.",
        "answer": "1/3",
        "hint": "Set $u=\\sin(x)$ and integrate $u^2$ from zero to one."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Even Powers by Half-Angle",
      "intuition": "Half-angle identities turn squared trig functions into constants plus a double-angle term.",
      "workedExample": {
        "title": "Even power over a full period",
        "prompt": "Evaluate $\\int_0^{\\pi} 4\\sin^2(x)\\,dx$.",
        "steps": [
          "Use $\\sin^2(x)=\\frac{1-\\cos(2x)}{2}$, giving $2-2\\cos(2x)$.",
          "Integrate term by term over the interval from zero to pi.",
          "The cosine term integrates to a sine term that vanishes at both endpoints, leaving $2\\pi$."
        ],
        "answer": "2*pi",
        "revealPrompt": "Apply the half-angle identity first."
      },
      "commonTrap": {
        "title": "Forgetting the one-half factor",
        "wrongMove": "Replacing squared sine by one minus cosine of double angle without halving.",
        "whyItFails": "The average value over a period is one half, not one.",
        "fix": "Keep the denominator from the half-angle identity throughout."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_0^{\\pi} 3\\cos^2(x)\\,dx$.",
        "answer": "3*pi/2",
        "hint": "Use the cosine half-angle identity and note the double-angle term vanishes."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Trig Substitution for Radicands",
      "intuition": "A right-triangle substitution converts a circular radicand into a squared cosine.",
      "workedExample": {
        "title": "Quarter circle by sine substitution",
        "prompt": "Evaluate $\\int_0^2 \\sqrt{4-x^2}\\,dx$.",
        "steps": [
          "Set $x=2\\sin(\\theta)$, so $\\sqrt{4-x^2}=2\\cos(\\theta)$ and $dx=2\\cos(\\theta)\\,d\\theta$.",
          "Convert the endpoints $x=0$ and $x=2$ to $\\theta=0$ and $\\theta=\\pi/2$.",
          "Evaluate $\\int_0^{\\pi/2} 4\\cos^2(\\theta)\\,d\\theta = 2\\int_0^{\\pi/2} (1+\\cos(2\\theta))\\,d\\theta = \\pi$."
        ],
        "answer": "pi",
        "revealPrompt": "Set $x=2\\sin(\\theta)$ and convert the endpoints."
      },
      "commonTrap": {
        "title": "Using the full circle area",
        "wrongMove": "Reporting the area of the whole circle for a quarter interval.",
        "whyItFails": "The given limits correspond to only a quarter of the circle.",
        "fix": "Convert the endpoints first and integrate over the corresponding angle range."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_0^2 \\frac{1}{4+x^2}\\,dx$.",
        "answer": "pi/8",
        "hint": "Set $x=2\\tan(\\theta)$ and convert the endpoints."
      }
    }
  ],
  "improper-integrals": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Type I $p$-Integrals",
      "intuition": "Replace an infinite upper limit by a finite bound $B$ and let $B$ grow. For $\\frac{c}{x^p}$ with $p>1$, the antiderivative tends to zero at infinity.",
      "workedExample": {
        "title": "Power decay from one to infinity",
        "prompt": "Evaluate $\\int_1^\\infty \\frac{6}{x^4}\\,dx$.",
        "steps": [
          "Write the antiderivative as $-2x^{-3}$.",
          "Evaluate from $1$ to a finite bound $B$.",
          "Let $B$ tend to infinity, leaving $2$."
        ],
        "answer": "2",
        "revealPrompt": "Reveal the power integral"
      },
      "commonTrap": {
        "title": "Wrong reduced exponent",
        "wrongMove": "Using $-6x^{-3}$ as the antiderivative of $\\frac{6}{x^4}$.",
        "whyItFails": "The coefficient must be divided by the new exponent, not kept unchanged.",
        "fix": "Divide by the reduced exponent magnitude when forming the antiderivative."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_1^\\infty \\frac{8}{x^3}\\,dx$.",
        "answer": "4",
        "hint": "The antiderivative is $-4x^{-2}$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Exponential Decay and Vertical Asymptotes",
      "intuition": "For exponential decay, the antiderivative vanishes at infinity. Near a vertical asymptote, an integrable singularity can still give a finite limit.",
      "workedExample": {
        "title": "Exponential decay from zero to infinity",
        "prompt": "Evaluate $\\int_0^\\infty 5e^{-2x}\\,dx$.",
        "steps": [
          "Write the antiderivative as $-\\frac{5}{2}e^{-2x}$.",
          "Evaluate from $0$ to a finite bound $B$.",
          "Let $B$ tend to infinity, leaving $\\frac{5}{2}$."
        ],
        "answer": "5/2",
        "revealPrompt": "Reveal the exponential integral"
      },
      "commonTrap": {
        "title": "Multiplying by the rate constant",
        "wrongMove": "Writing the antiderivative of $ce^{-kx}$ as $ck e^{-kx}$.",
        "whyItFails": "Differentiation brings down $-k$, so integration divides by $k$.",
        "fix": "Use $-\\frac{c}{k}e^{-kx}$ as the antiderivative."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_0^4 \\frac{6}{\\sqrt{x}}\\,dx$.",
        "answer": "24",
        "hint": "The antiderivative is $12\\sqrt{x}$, and evaluating at four gives twenty-four."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Arctangent Improper Integrals",
      "intuition": "A substitution of the form $u=x/b$ converts $\\frac{a}{x^2+b^2}$ into an arctangent. The limiting value at infinity is a quarter of a full turn in radians.",
      "workedExample": {
        "title": "Arctangent integral to infinity",
        "prompt": "Evaluate $\\int_0^\\infty \\frac{4}{x^2+9}\\,dx$.",
        "steps": [
          "Substitute $u=x/3$ to obtain $\\frac{4}{3}\\arctan(u)$.",
          "Evaluate from $0$ to a finite bound and let it grow.",
          "Use the limiting arctangent value to get $\\frac{2\\pi}{3}$."
        ],
        "answer": "2pi/3",
        "revealPrompt": "Reveal the arctangent integral"
      },
      "commonTrap": {
        "title": "Missing scale factor",
        "wrongMove": "Using $a\\arctan(x)$ without scaling by $b$.",
        "whyItFails": "The denominator constant changes both the coefficient and the argument scale.",
        "fix": "Substitute $u=x/b$ before applying the arctangent antiderivative."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\int_0^\\infty \\frac{2}{x^2+4}\\,dx$.",
        "answer": "pi/2",
        "hint": "Here $a=2$ and $b=2$."
      }
    }
  ],
  "area-between-curves-volumes": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Area Between a Line and a Parabola",
      "intuition": "On an interval where one curve stays above another, the vertical gap is their difference. Integrating that gap accumulates the area between them.",
      "workedExample": {
        "title": "Line above a parabola on a unit interval",
        "prompt": "Find the area between $y = 2x$ and $y = x^2$ on $[0, 1]$.",
        "steps": [
          "Confirm the line lies above the parabola on the interval.",
          "Integrate the gap: $\\int_0^1 (2x - x^2)\\,dx = [x^2 - x^3/3]_0^1$.",
          "Evaluate: $1 - 1/3 = 2/3$."
        ],
        "answer": "2/3",
        "revealPrompt": "Which curve is on top, and why does that determine the order of subtraction?"
      },
      "commonTrap": {
        "title": "Subtracting in the wrong order",
        "wrongMove": "Integrating $x^2 - 2x$ instead of $2x - x^2$.",
        "whyItFails": "Area must be positive, so the upper function minus the lower function is required.",
        "fix": "Identify the top and bottom curves first, then integrate top minus bottom."
      },
      "quickCheck": {
        "prompt": "Find the area between $y = 3x$ and $y = x^2$ on $[0, 2]$.",
        "answer": "10/3",
        "hint": "Integrate $3x - x^2$ from zero to two."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Disk Method About the x-axis",
      "intuition": "Rotating a curve about the x-axis creates disks whose radii are given by the function. The volume is pi times the integral of the squared radius.",
      "workedExample": {
        "title": "Volume from a line through the origin",
        "prompt": "Find the volume generated by rotating $y = 2x$ about the $x$-axis for $0 \\le x \\le 1$.",
        "steps": [
          "Use radius $r = 2x$ and disk area $\\pi r^2$.",
          "Integrate: $V = \\pi \\int_0^1 (2x)^2\\,dx = \\pi \\int_0^1 4x^2\\,dx$.",
          "Evaluate: $V = \\pi [4x^3/3]_0^1 = 4\\pi/3$."
        ],
        "answer": "4*pi/3",
        "revealPrompt": "Why must the radius be squared before integrating?"
      },
      "commonTrap": {
        "title": "Forgetting to square the radius",
        "wrongMove": "Integrating $\\pi (2x)$ instead of $\\pi (2x)^2$.",
        "whyItFails": "A disk area depends on the square of its radius, not on the radius itself.",
        "fix": "Square the radius function before integrating, then multiply by $\\pi$."
      },
      "quickCheck": {
        "prompt": "Find the volume generated by rotating $y = x$ about the $x$-axis for $0 \\le x \\le 2$.",
        "answer": "8*pi/3",
        "hint": "Square $x$ first, then integrate the resulting power."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Washer Method With an Inner Radius",
      "intuition": "When a hole remains, each cross-section is an annulus: an outer disk minus an inner disk. Integrating $\\pi (R^2 - r^2)$ over the interval gives the hollow volume.",
      "workedExample": {
        "title": "Washer between a line and a constant",
        "prompt": "Find the volume generated by rotating the region between $y = 2$ and $y = x$ about the $x$-axis for $0 \\le x \\le 1$.",
        "steps": [
          "Use outer radius $R = 2$ and inner radius $r = x$.",
          "Integrate: $V = \\pi \\int_0^1 (4 - x^2)\\,dx = \\pi [4x - x^3/3]_0^1$.",
          "Evaluate: $V = \\pi (4 - 1/3) = 11\\pi/3$."
        ],
        "answer": "11*pi/3",
        "revealPrompt": "Which function supplies the outer radius, and which supplies the inner radius?"
      },
      "commonTrap": {
        "title": "Subtracting radii instead of areas",
        "wrongMove": "Using $\\pi (R - r)^2$ or $\\pi (R^2 - r)$ instead of $\\pi (R^2 - r^2)$.",
        "whyItFails": "The washer area is the difference of two disk areas, so each radius must be squared before subtracting.",
        "fix": "Square both radii first, then subtract and integrate."
      },
      "quickCheck": {
        "prompt": "Find the volume generated by rotating the region between $y = 3$ and $y = 2x$ about the $x$-axis for $0 \\le x \\le 1$.",
        "answer": "23*pi/3",
        "hint": "Square both boundary functions before subtracting them."
      }
    }
  ],
  "infinite-series-convergence": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Geometric Series Sum",
      "intuition": "A geometric series shrinks by the same factor each step, so its infinite sum is a simple fraction when the ratio has absolute value below one.",
      "workedExample": {
        "title": "Sum of a geometric series",
        "prompt": "Find $\\sum_{n=0}^{\\infty} 8 \\left(\\frac{1}{4}\\right)^n$.",
        "steps": [
          "Identify $a = 8$ and $r = \\frac{1}{4}$.",
          "Since $|r| < 1$, use $\\frac{a}{1-r}$.",
          "Compute $\\frac{8}{1-\\frac{1}{4}} = \\frac{8}{\\frac{3}{4}} = \\frac{32}{3}$."
        ],
        "answer": "32/3",
        "revealPrompt": "Reveal the geometric sum"
      },
      "commonTrap": {
        "title": "Using the formula when the ratio is too large",
        "wrongMove": "Applying $\\frac{a}{1-r}$ without checking $|r| < 1$.",
        "whyItFails": "The partial sums do not settle to a finite limit when $|r| \\geq 1$.",
        "fix": "Check $|r| < 1$ before using the closed form."
      },
      "quickCheck": {
        "prompt": "Find $\\sum_{n=0}^{\\infty} 5 \\left(\\frac{1}{2}\\right)^n$.",
        "answer": "10",
        "hint": "Use $\\frac{a}{1-r}$ with $a = 5$ and $r = \\frac{1}{2}$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Telescoping Series Sum",
      "intuition": "When consecutive terms cancel, only a few initial terms survive in the partial sum, making the infinite sum easy to read off.",
      "workedExample": {
        "title": "Sum of a telescoping series",
        "prompt": "Find $\\sum_{n=1}^{\\infty} \\left(\\frac{2}{n} - \\frac{2}{n+3}\\right)$.",
        "steps": [
          "Write the partial sum and cancel overlapping terms.",
          "The surviving terms are $2 + \\frac{2}{2} + \\frac{2}{3}$.",
          "Compute $2 + 1 + \\frac{2}{3} = \\frac{11}{3}$."
        ],
        "answer": "11/3",
        "revealPrompt": "Reveal the telescoping sum"
      },
      "commonTrap": {
        "title": "Keeping cancelled terms",
        "wrongMove": "Adding every term as if no cancellation occurs.",
        "whyItFails": "Most terms cancel in pairs, so only the first few positive terms remain.",
        "fix": "Write several partial sums and identify which terms survive."
      },
      "quickCheck": {
        "prompt": "Find $\\sum_{n=1}^{\\infty} \\left(\\frac{4}{n} - \\frac{4}{n+3}\\right)$.",
        "answer": "22/3",
        "hint": "The surviving terms are $4 + 2 + \\frac{4}{3}$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Ratio Test and Radius of Convergence",
      "intuition": "Comparing successive terms reveals whether a series converges, and for power series the same comparison determines how far the variable can move before convergence fails.",
      "workedExample": {
        "title": "Ratio test limit",
        "prompt": "Find $L = \\lim_{n \\to \\infty} \\left|\\frac{a_{n+1}}{a_n}\\right|$ for $a_n = \\frac{n^2}{3^n}$.",
        "steps": [
          "Form the ratio $\\frac{(n+1)^2 / 3^{n+1}}{n^2 / 3^n} = \\frac{1}{3} \\left(\\frac{n+1}{n}\\right)^2$.",
          "Take the absolute value, which does not change this positive ratio.",
          "As $n$ grows, $\\left(\\frac{n+1}{n}\\right)^2$ tends to one, so $L = \\frac{1}{3}$."
        ],
        "answer": "1/3",
        "revealPrompt": "Reveal the ratio limit"
      },
      "commonTrap": {
        "title": "Reversing the ratio",
        "wrongMove": "Computing $\\left|\\frac{a_n}{a_{n+1}}\\right|$ instead of $\\left|\\frac{a_{n+1}}{a_n}\\right|$.",
        "whyItFails": "The reversed ratio gives the reciprocal limit and can flip a convergence conclusion.",
        "fix": "Always place the next term in the numerator."
      },
      "quickCheck": {
        "prompt": "Find the radius of convergence $R$ for $\\sum_{n=1}^{\\infty} \\frac{2^n x^n}{n^3}$.",
        "answer": "1/2",
        "hint": "The ratio limit is $2|x|$, and convergence requires $2|x| < 1$."
      }
    }
  ],
  "taylor-maclaurin-series": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Maclaurin Polynomials",
      "intuition": "A Maclaurin polynomial uses derivatives at zero to build a local approximation term by term. Keeping terms through the quadratic power captures curvature while staying simple.",
      "workedExample": {
        "title": "Degree-two Maclaurin polynomial for an exponential",
        "prompt": "Find the degree-two Maclaurin polynomial $P_2(x)$ of $e^{2x}$.",
        "steps": [
          "Differentiate to get $f(x) = e^{2x}$, $f'(x) = 2e^{2x}$, and $f''(x) = 4e^{2x}$.",
          "Evaluate at zero: $f(0) = 1$, $f'(0) = 2$, and $f''(0) = 4$.",
          "Apply the factorial scaling: $P_2(x) = 1 + \\frac{2}{1!}x + \\frac{4}{2!}x^2$.",
          "Simplify to expanded form."
        ],
        "answer": "1 + 2*x + 2*x^2",
        "revealPrompt": "Reveal the degree-two Maclaurin polynomial"
      },
      "commonTrap": {
        "title": "Missing factorial scaling",
        "wrongMove": "Writing the quadratic coefficient as $f''(0)$ instead of $\\frac{f''(0)}{2!}$.",
        "whyItFails": "Higher-order terms must be divided by factorials, otherwise the polynomial grows too fast and no longer matches derivatives at zero.",
        "fix": "Divide every derivative value by the factorial of its power before combining terms."
      },
      "quickCheck": {
        "prompt": "Find the degree-two Maclaurin polynomial of $\\cos(2x)$.",
        "answer": "1 - 2*x^2",
        "hint": "The first derivative vanishes at zero and the second derivative is $-4$ there."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Taylor Coefficients",
      "intuition": "Each Taylor coefficient is a derivative value at the center divided by the factorial of its power. This scaling keeps higher-order terms from growing too quickly relative to the variable powers.",
      "workedExample": {
        "title": "Coefficient of the cubic term for sine",
        "prompt": "Find the coefficient $c_3$ of $x^3$ in the Maclaurin series for $\\sin(x)$.",
        "steps": [
          "Differentiate three times: $f'''(x) = -\\cos(x)$.",
          "Evaluate at zero: $f'''(0) = -1$.",
          "Divide by $3!$: $c_3 = \\frac{-1}{6}$."
        ],
        "answer": "-1/6",
        "revealPrompt": "Reveal the cubic coefficient"
      },
      "commonTrap": {
        "title": "Forgetting the factorial divisor",
        "wrongMove": "Reporting the raw derivative value at zero as the coefficient.",
        "whyItFails": "The power-series coefficient is not the derivative itself; it is the derivative divided by the factorial of the exponent.",
        "fix": "Always apply $c_n = \\frac{f^{(n)}(a)}{n!}$ before reporting a coefficient."
      },
      "quickCheck": {
        "prompt": "Find the coefficient of $x^4$ in the Maclaurin series for $\\cos(x)$.",
        "answer": "1/24",
        "hint": "The fourth derivative at zero is $1$, and $4!$ equals twenty-four."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Limits and Series Substitution",
      "intuition": "When direct substitution leaves an indeterminate form, a Maclaurin expansion exposes the first surviving term after cancellation. Dividing by the denominator power then isolates a finite limit.",
      "workedExample": {
        "title": "Limit from the exponential expansion",
        "prompt": "Evaluate $\\lim_{x \\to 0} \\frac{e^{3x} - 1 - 3x}{x^2}$ using a Maclaurin expansion.",
        "steps": [
          "Expand: $e^{3x} = 1 + 3x + \\frac{9}{2}x^2 + \\cdots$.",
          "Subtract $1$ and $3x$ to leave $\\frac{9}{2}x^2$ plus higher-order terms.",
          "Divide by $x^2$ and take the limit to obtain $\\frac{9}{2}$."
        ],
        "answer": "9/2",
        "revealPrompt": "Reveal the limit"
      },
      "commonTrap": {
        "title": "Stopping at the linear term",
        "wrongMove": "Expanding only through $x$ and concluding the expression tends to zero.",
        "whyItFails": "The constant and linear terms cancel exactly, so the quadratic term is the first one that survives after division.",
        "fix": "Expand far enough that a nonzero term remains after all subtractions and cancellation."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\lim_{x \\to 0} \\frac{\\sin(x) - x}{x^3}$ using a Maclaurin expansion.",
        "answer": "-1/6",
        "hint": "The cubic coefficient of sine is negative one sixth."
      }
    }
  ],
  "separable-first-order-odes": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Exponential Growth and Decay",
      "intuition": "A rate proportional to the current value produces exponential change.",
      "workedExample": {
        "title": "Exponential growth initial value problem",
        "prompt": "Solve $\\frac{dy}{dx}=2y$ with $y(0)=3$. Find $y(x)$.",
        "steps": [
          "Separate variables: $\\frac{dy}{y}=2\\,dx$.",
          "Integrate and apply $y(0)=3$ to obtain $y(x)=3e^{2x}$.",
          "The solution grows exponentially because the rate is positive."
        ],
        "answer": "3*e^(2*x)",
        "revealPrompt": "Use separation and the initial condition."
      },
      "commonTrap": {
        "title": "Forgetting the initial value",
        "wrongMove": "Writing $y=e^{2x}$ without using $y(0)=3$.",
        "whyItFails": "The constant of integration must be fixed by the initial condition.",
        "fix": "Apply $y(0)=y_0$ after integrating."
      },
      "quickCheck": {
        "prompt": "Solve $\\frac{dy}{dx}=3y$ with $y(0)=2$. Find $y(\\ln 2)$.",
        "answer": "16",
        "hint": "Use $e^{3\\ln 2}=2^3$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Separable Equations of the Form $ax^m/y$",
      "intuition": "Move all $y$ terms and all $x$ terms to opposite sides, integrate, then solve for $y$.",
      "workedExample": {
        "title": "Separable initial value problem",
        "prompt": "Solve $\\frac{dy}{dx}=\\frac{2x}{y}$ with $y(0)=3$. Find $y(2)$.",
        "steps": [
          "Separate: $y\\,dy=2x\\,dx$.",
          "Integrate to get $\\frac{y^2}{2}=x^2+C$, and use $y(0)=3$ to find $C=\\frac{9}{2}$.",
          "Thus $y^2=9+2x^2$. Since $y$ starts positive, take $y=\\sqrt{9+2x^2}$, so $y(2)=\\sqrt{17}$."
        ],
        "answer": "sqrt(17)",
        "revealPrompt": "Separate, integrate, use the initial condition, then evaluate at the requested point."
      },
      "commonTrap": {
        "title": "Dropping the positive root",
        "wrongMove": "Writing $y=\\pm\\sqrt{9+2x^2}$ as the final answer.",
        "whyItFails": "The initial value is positive and the solution remains on the positive branch.",
        "fix": "Take the positive square root when $y(0)>0$."
      },
      "quickCheck": {
        "prompt": "Solve $\\frac{dy}{dx}=\\frac{x}{y}$ with $y(0)=4$. Find $y(2)$.",
        "answer": "2*sqrt(5)",
        "hint": "Integrate $y\\,dy=x\\,dx$ and use the positive root."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "First-Order Linear Equations and Equilibrium",
      "intuition": "An integrating factor converts a linear equation into an exact derivative, revealing a long-term equilibrium value.",
      "workedExample": {
        "title": "Linear equation with equilibrium limit",
        "prompt": "Solve $\\frac{dy}{dx}+2y=6$ with $y(0)=1$. Find $\\lim_{x\\to\\infty} y(x)$.",
        "steps": [
          "Use integrating factor $\\mu(x)=e^{2x}$ to obtain $y(x)=3-2e^{-2x}$.",
          "The initial condition gives the constant term correctly.",
          "As $x$ grows, $e^{-2x}$ tends to zero, so the limit is $3$."
        ],
        "answer": "3",
        "revealPrompt": "Find the closed form with an integrating factor and let the decaying term vanish."
      },
      "commonTrap": {
        "title": "Confusing equilibrium with initial value",
        "wrongMove": "Answering with $y(0)$ instead of the long-term limit.",
        "whyItFails": "The transient exponential term decays, leaving the equilibrium value.",
        "fix": "Take the limit as $x$ tends to infinity after solving."
      },
      "quickCheck": {
        "prompt": "Solve $\\frac{dy}{dx}+y=2$ with $y(0)=5$. Find $y(x)$.",
        "answer": "2+3*e^(-x)",
        "hint": "Use integrating factor $e^x$ and apply the initial condition."
      }
    }
  ],
  "gaussian-elimination-rref": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "One Row Operation on an Augmented Matrix",
      "intuition": "Subtracting a multiple of one row from another keeps the solution set unchanged while simplifying entries.",
      "workedExample": {
        "title": "Eliminate Below the Pivot",
        "prompt": "Apply $R_2 \\leftarrow R_2 - 2R_1$ to $\\begin{pmatrix} 2 & 1 & 5 \\\\ 4 & 3 & 9 \\end{pmatrix}$ and report the new entry in row two, column three.",
        "steps": [
          "Multiply the first row by two: $2 \\cdot 5 = 10$.",
          "Subtract from the third entry of the second row: $9 - 10 = -1$.",
          "Only the targeted row changes; the first row stays fixed."
        ],
        "answer": "-1",
        "revealPrompt": "Compute the new third entry directly as nine minus twice five."
      },
      "commonTrap": {
        "title": "Subtracting in the Wrong Direction",
        "wrongMove": "Computing $2 \\cdot 9 - 5$ instead of $9 - 2 \\cdot 5$.",
        "whyItFails": "The operation scales the pivot row first, then subtracts it from the target row.",
        "fix": "Always form target minus multiple times pivot row."
      },
      "quickCheck": {
        "prompt": "Apply $R_2 \\leftarrow R_2 - 2R_1$ to $\\begin{pmatrix} 2 & 1 & 8 \\\\ 3 & 2 & 11 \\end{pmatrix}$ and report the new entry in row two, column three.",
        "answer": "-5",
        "hint": "Compute eleven minus twice eight."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Rank from Row Dependence",
      "intuition": "Dependent rows do not add pivots. Counting independent rows after elimination gives the rank.",
      "workedExample": {
        "title": "A Dependent Middle Row",
        "prompt": "Find the rank of $\\begin{pmatrix} 1 & 2 & 3 \\\\ 2 & 4 & 6 \\\\ 1 & 1 & 1 \\end{pmatrix}$.",
        "steps": [
          "The second row is twice the first row, so it adds no pivot.",
          "The first and third rows are independent, giving two pivots.",
          "Hence the rank is two."
        ],
        "answer": "2",
        "revealPrompt": "Check whether any row is a scalar multiple of another row."
      },
      "commonTrap": {
        "title": "Counting Rows Instead of Pivots",
        "wrongMove": "Reporting three because the matrix has three rows.",
        "whyItFails": "Rank counts independent rows, not total rows.",
        "fix": "Reduce first and count nonzero pivot rows."
      },
      "quickCheck": {
        "prompt": "Find the rank of $\\begin{pmatrix} 1 & 0 & 1 \\\\ 0 & 1 & 1 \\\\ 1 & 1 & 2 \\end{pmatrix}$.",
        "answer": "2",
        "hint": "Notice the third row is the sum of the first two rows."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Triangular Systems and Rank-Deficient Parameters",
      "intuition": "Back substitution solves triangular systems, and a parameter makes rank drop exactly when the determinant vanishes.",
      "workedExample": {
        "title": "Solve by Back Substitution",
        "prompt": "Solve $x + y + z = 6$, $y + 2z = 5$, and $3z = 6$. Report $x$, then $y$, then $z$.",
        "steps": [
          "From $3z = 6$, get $z = 2$.",
          "Substitute into $y + 2z = 5$ to get $y = 1$.",
          "Substitute into the first equation to get $x = 3$."
        ],
        "answer": "3, 1, 2",
        "revealPrompt": "Start from the last equation and substitute upward."
      },
      "commonTrap": {
        "title": "Substituting in the Wrong Order",
        "wrongMove": "Trying to solve for $x$ before knowing $z$.",
        "whyItFails": "Triangular systems are designed for backward substitution from the last variable.",
        "fix": "Solve the simplest equation first and propagate upward."
      },
      "quickCheck": {
        "prompt": "Find $k$ so that $\\begin{pmatrix} 2 & 1 & 3 \\\\ 1 & 2 & 3 \\\\ 3 & 1 & k \\end{pmatrix}$ is rank-deficient.",
        "answer": "4",
        "hint": "Set the determinant equal to zero and solve for $k$."
      }
    }
  ],
  "vector-spaces-span-basis": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Coordinates in a Span",
      "intuition": "When two nonparallel vectors span the plane, every target vector has one coordinate pair.",
      "workedExample": {
        "title": "Express a target as a combination",
        "prompt": "Express $\\mathbf{b} = (5, 4)$ as $c_1\\mathbf{v}_1 + c_2\\mathbf{v}_2$ where $\\mathbf{v}_1 = (1, 2)$ and $\\mathbf{v}_2 = (2, 1)$. Return $(c_1, c_2)$.",
        "steps": [
          "Write the component equations $c_1 + 2c_2 = 5$ and $2c_1 + c_2 = 4$.",
          "Solve by elimination to get $c_1 = 1$ and $c_2 = 2$.",
          "Check that $(1, 2) + 2(2, 1) = (5, 4)$."
        ],
        "answer": "(1, 2)",
        "revealPrompt": "Solve the two component equations for the coordinates."
      },
      "commonTrap": {
        "title": "Swapping coordinates",
        "wrongMove": "Returning $(2, 1)$ instead of $(1, 2)$.",
        "whyItFails": "The first coordinate multiplies the first vector and the second coordinate multiplies the second vector.",
        "fix": "Substitute each candidate pair back into the combination before answering."
      },
      "quickCheck": {
        "prompt": "Express $\\mathbf{b} = (3, 1)$ as $c_1\\mathbf{v}_1 + c_2\\mathbf{v}_2$ where $\\mathbf{v}_1 = (1, 1)$ and $\\mathbf{v}_2 = (1, -1)$. Return $(c_1, c_2)$.",
        "answer": "(2, 1)",
        "hint": "Solve $c_1 + c_2 = 3$ and $c_1 - c_2 = 1$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Parameter for Dependence",
      "intuition": "Two vectors are dependent exactly when one is a scalar multiple of the other, which makes their determinant zero.",
      "workedExample": {
        "title": "Find k for dependence",
        "prompt": "Find $k$ so that $\\mathbf{v}_1 = (2, 3)$ and $\\mathbf{v}_2 = (4, k)$ are linearly dependent.",
        "steps": [
          "Set the determinant equal to zero: $2k - 3 \\cdot 4 = 0$.",
          "Isolate $k$ by adding $12$ and dividing by $2$.",
          "Return $k = 6$."
        ],
        "answer": "6",
        "revealPrompt": "Use the determinant condition for dependence."
      },
      "commonTrap": {
        "title": "Inverting the ratio",
        "wrongMove": "Returning $(a c)/b$ instead of $(b c)/a$.",
        "whyItFails": "The cross product must be set to zero before solving, not matched component by component.",
        "fix": "Write $ak - bc = 0$ and solve for $k$."
      },
      "quickCheck": {
        "prompt": "Find $k$ so that $\\mathbf{v}_1 = (2, 3)$ and $\\mathbf{v}_2 = (4, k)$ are linearly dependent.",
        "answer": "6",
        "hint": "Set $2k - 12 = 0$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Rank-Nullity Dimension Count",
      "intuition": "Pivot columns count the column-space dimension and free variables count the null-space dimension, and together they account for every column.",
      "workedExample": {
        "title": "Nullity from rank",
        "prompt": "A matrix $A$ has $n = 5$ columns and rank $r = 3$. Find $\\dim(\\mathrm{Nul}\\,A)$.",
        "steps": [
          "Recall $\\dim(\\mathrm{Col}\\,A) + \\dim(\\mathrm{Nul}\\,A) = n$.",
          "Substitute $\\dim(\\mathrm{Col}\\,A) = 3$ and $n = 5$.",
          "Subtract rank from the number of columns to get $2$."
        ],
        "answer": "2",
        "revealPrompt": "Apply rank-nullity and solve for nullity."
      },
      "commonTrap": {
        "title": "Reporting rank",
        "wrongMove": "Returning $r$ instead of $n - r$.",
        "whyItFails": "Rank measures the column space, not the solution-space dimension.",
        "fix": "Subtract the rank from the total number of columns."
      },
      "quickCheck": {
        "prompt": "A matrix $A$ has $n = 5$ columns and rank $r = 2$. Find $\\dim(\\mathrm{Nul}\\,A)$.",
        "answer": "3",
        "hint": "Compute $n - r$."
      }
    }
  ],
  "orthogonality-projections": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Orthogonality and the Dot Product",
      "intuition": "Two vectors are orthogonal exactly when their dot product is zero, so every component must contribute to the equation.",
      "workedExample": {
        "title": "Find $k$ for Orthogonal Vectors",
        "prompt": "Find $k$ so that $\\mathbf{u}=(2, 1, 1)$ and $\\mathbf{v}=(1, 2, k)$ are orthogonal.",
        "steps": [
          "Compute the dot product: $\\mathbf{u}\\cdot\\mathbf{v} = 2(1) + 1(2) + 1(k) = 4 + k$.",
          "Set the dot product equal to zero because orthogonal vectors have dot product zero.",
          "Solve $4 + k = 0$ to get $k = -4$."
        ],
        "answer": "-4",
        "revealPrompt": "Why must all three products appear before solving for $k$?"
      },
      "commonTrap": {
        "title": "Forgetting a Component",
        "wrongMove": "Setting only two products equal and ignoring the third component.",
        "whyItFails": "Orthogonality requires the full dot product to vanish, not a partial sum.",
        "fix": "Expand all three products before solving for the parameter."
      },
      "quickCheck": {
        "prompt": "Find $k$ so that $\\mathbf{u}=(1, 2, -1)$ and $\\mathbf{v}=(3, -2, k)$ are orthogonal.",
        "answer": "-1",
        "hint": "Expand the full dot product, set it to zero, then isolate $k$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Orthogonal Projection onto a Vector",
      "intuition": "A projection keeps the shadow of one vector along another direction. Its length comes from the dot-product ratio, scaled by the target vector.",
      "workedExample": {
        "title": "Project onto $(2, 1)$",
        "prompt": "Find $\\mathrm{proj}_{\\mathbf{u}}(\\mathbf{v})$ where $\\mathbf{u}=(2, 1)$ and $\\mathbf{v}=(3, -1)$.",
        "steps": [
          "Compute $\\mathbf{v}\\cdot\\mathbf{u} = 3(2) + (-1)(1) = 5$.",
          "Compute $\\mathbf{u}\\cdot\\mathbf{u} = 4 + 1 = 5$, so the coefficient is $5/5 = 1$.",
          "Multiply the coefficient by $\\mathbf{u}$ to get $(2, 1)$."
        ],
        "answer": "(2, 1)",
        "revealPrompt": "What does the ratio $(\\mathbf{v}\\cdot\\mathbf{u})/(\\mathbf{u}\\cdot\\mathbf{u})$ give before scaling?"
      },
      "commonTrap": {
        "title": "Dividing by Length, Not Squared Length",
        "wrongMove": "Dividing the dot product by $\\|\\mathbf{u}\\|$ instead of $\\mathbf{u}\\cdot\\mathbf{u}$.",
        "whyItFails": "The scalar projection formula uses the squared length in the denominator.",
        "fix": "Always use $\\mathbf{u}\\cdot\\mathbf{u}$ as the denominator."
      },
      "quickCheck": {
        "prompt": "Find $\\mathrm{proj}_{\\mathbf{u}}(\\mathbf{v})$ where $\\mathbf{u}=(1, 2)$ and $\\mathbf{v}=(4, 3)$.",
        "answer": "(2, 4)",
        "hint": "Compute both dot products first, then scale the target vector."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "One Gram-Schmidt Step",
      "intuition": "Gram-Schmidt removes from a new vector its projection onto an earlier direction. The remainder is orthogonal to that direction and starts a new orthogonal set.",
      "workedExample": {
        "title": "Orthogonalize $(3, 1)$ Against $(1, 1)$",
        "prompt": "Given $\\mathbf{v}_1=(1, 1)$ and $\\mathbf{v}_2=(3, 1)$, find $\\mathbf{w}_2 = \\mathbf{v}_2 - \\mathrm{proj}_{\\mathbf{v}_1}(\\mathbf{v}_2)$.",
        "steps": [
          "Compute $\\mathbf{v}_2\\cdot\\mathbf{v}_1 = 4$ and $\\mathbf{v}_1\\cdot\\mathbf{v}_1 = 2$, so the coefficient is $2$.",
          "The projection is $2(1, 1) = (2, 2)$.",
          "Subtract: $(3, 1) - (2, 2) = (1, -1)$."
        ],
        "answer": "(1, -1)",
        "revealPrompt": "Why is subtracting the projection guaranteed to leave a vector orthogonal to $\\mathbf{v}_1$?"
      },
      "commonTrap": {
        "title": "Stopping at the Projection",
        "wrongMove": "Reporting $\\mathrm{proj}_{\\mathbf{v}_1}(\\mathbf{v}_2)$ as the Gram-Schmidt vector.",
        "whyItFails": "The new vector must be the remainder after removing that projection.",
        "fix": "Finish with the subtraction from $\\mathbf{v}_2$."
      },
      "quickCheck": {
        "prompt": "Given $\\mathbf{v}_1=(2, 1)$ and $\\mathbf{v}_2=(3, -1)$, find $\\mathbf{w}_2 = \\mathbf{v}_2 - \\mathrm{proj}_{\\mathbf{v}_1}(\\mathbf{v}_2)$.",
        "answer": "(1, -2)",
        "hint": "Find the projection first, then subtract it component by component."
      }
    }
  ],
  "diagonalization-matrix-powers": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Trace and Determinant from Eigenvalues",
      "intuition": "Diagonalization moves a power inside the diagonal matrix, so each eigenvalue is simply raised to that power. The trace and determinant of the result then come directly from those powered eigenvalues.",
      "workedExample": {
        "title": "Trace of a Squared Diagonalizable Matrix",
        "prompt": "Suppose $A = P D P^{-1}$ where $D = \\mathrm{diag}(3, 4)$ and $P$ is invertible. Find the trace of $A^2$.",
        "steps": [
          "Write $A^2 = P D^2 P^{-1}$.",
          "Raise each diagonal entry to the second power to get $\\mathrm{diag}(9, 16)$.",
          "Add the diagonal entries for the trace."
        ],
        "answer": "25",
        "revealPrompt": "Reveal the trace"
      },
      "commonTrap": {
        "title": "Powering Only One Eigenvalue",
        "wrongMove": "Squaring only one eigenvalue and leaving the other unchanged before adding them.",
        "whyItFails": "Every diagonal entry of $D$ is raised to the same power when forming $D^k$, so both eigenvalues must be powered.",
        "fix": "Raise each eigenvalue to the given power first, then take the trace or determinant of the resulting diagonal matrix."
      },
      "quickCheck": {
        "prompt": "Suppose $A = P D P^{-1}$ where $D = \\mathrm{diag}(2, 3)$ and $P$ is invertible. Find the trace of $A^2$.",
        "answer": "13",
        "hint": "Square each diagonal entry separately, then add the results."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "The $(1,1)$ Entry of a Matrix Power",
      "intuition": "For a matrix with two known eigenvectors, forming $P D^k P^{-1}$ expresses the power through powered eigenvalues. The diagonal entries of that product are averages or combinations of those powered eigenvalues.",
      "workedExample": {
        "title": "First Diagonal Entry of a Symmetric Power",
        "prompt": "Let $A = \\begin{pmatrix} 3 & 1 \\\\ 1 & 3 \\end{pmatrix}$. Find the $(1,1)$ entry of $A^2$.",
        "steps": [
          "Identify eigenvalues $4$ and $2$ with eigenvectors $(1, 1)$ and $(1, -1)$.",
          "Form $P D^2 P^{-1}$ with $D = \\mathrm{diag}(4, 2)$.",
          "The first diagonal entry averages the powered eigenvalues, giving $(16 + 4) / 2$."
        ],
        "answer": "10",
        "revealPrompt": "Reveal the entry"
      },
      "commonTrap": {
        "title": "Adding Instead of Averaging",
        "wrongMove": "Adding the powered eigenvalues directly for a diagonal entry.",
        "whyItFails": "The inverse change of basis introduces averaging factors, so the entry is not simply the sum of the powered eigenvalues.",
        "fix": "Multiply through by $P^{-1}$ or use the eigenvector decomposition to get the correct combination weights."
      },
      "quickCheck": {
        "prompt": "Let $A = \\begin{pmatrix} 3 & 1 \\\\ 1 & 3 \\end{pmatrix}$. Find the $(1,1)$ entry of $A^3$.",
        "answer": "36",
        "hint": "Cube the eigenvalues $4$ and $2$, then average them."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Applying a Power to a Vector",
      "intuition": "Writing a vector as a combination of eigenvectors lets a matrix power act on each component separately. Each eigenvector is scaled by its eigenvalue raised to the given power before recombining.",
      "workedExample": {
        "title": "Powering a Triangular Matrix on a Vector",
        "prompt": "Let $A = \\begin{pmatrix} 4 & 1 \\\\ 0 & 2 \\end{pmatrix}$ and $\\mathbf{v} = \\begin{pmatrix} 3 \\\\ -2 \\end{pmatrix}$. Find $A^2 \\mathbf{v}$.",
        "steps": [
          "Write $\\mathbf{v} = 5 \\mathbf{u}_1 + (-2) \\mathbf{u}_2$, where $\\mathbf{u}_1 = (1, 0)$ and $\\mathbf{u}_2 = (1, 2)$.",
          "Apply the power by scaling the first eigenvector by $4^2$ and the second by $2^2$.",
          "Combine the scaled eigenvectors coordinate by coordinate."
        ],
        "answer": "(36, -8)",
        "revealPrompt": "Reveal the vector"
      },
      "commonTrap": {
        "title": "Scaling Coordinates Instead of Eigencomponents",
        "wrongMove": "Multiplying each coordinate of the original vector by a different eigenvalue.",
        "whyItFails": "Eigenvalues act on eigenvectors, not on standard coordinate axes, unless the matrix is already diagonal.",
        "fix": "First decompose the vector into eigenvector components, scale those components, then recombine."
      },
      "quickCheck": {
        "prompt": "Let $A = \\begin{pmatrix} 4 & 1 \\\\ 0 & 2 \\end{pmatrix}$ and $\\mathbf{v} = \\begin{pmatrix} 3 \\\\ 2 \\end{pmatrix}$. Find $A^2 \\mathbf{v}$.",
        "answer": "(44, 8)",
        "hint": "Decompose the vector using eigenvectors $(1, 0)$ and $(1, 2)$, scale by $16$ and $4$, then recombine."
      }
    }
  ],
  "partial-derivatives-gradients": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "First Partial Derivatives",
      "intuition": "Hold every variable except the one being differentiated constant and apply ordinary differentiation rules.",
      "workedExample": {
        "title": "Evaluate $f_x(2, 1)$",
        "prompt": "Let $f(x, y) = x^3 + 2xy^2 - 3y + 5$. Evaluate $f_x(2, 1)$.",
        "steps": [
          "Differentiate with respect to $x$, treating $y$ as constant: $f_x(x, y) = 3x^2 + 2y^2$.",
          "Substitute $x = 2$ and $y = 1$: $f_x(2, 1) = 3(4) + 2(1)$.",
          "Simplify to obtain the value."
        ],
        "answer": "14",
        "revealPrompt": "Reveal the evaluated partial derivative"
      },
      "commonTrap": {
        "title": "Differentiating the held variable",
        "wrongMove": "Treating $y$ as a function of $x$ or differentiating terms that do not involve $x$.",
        "whyItFails": "A partial derivative holds the other variables constant, so only terms involving the chosen variable change.",
        "fix": "Freeze all variables except the differentiation variable before applying power and product rules."
      },
      "quickCheck": {
        "prompt": "Let $f(x, y) = x^2y + 4x - y^2$. Evaluate $f_y(1, 3)$.",
        "answer": "-5",
        "hint": "Differentiate with respect to $y$ only, then substitute the point."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Gradients and Mixed Partials",
      "intuition": "The gradient collects both first partials as an ordered pair. Differentiating a mixed partial in either order gives the same result for smooth polynomial functions.",
      "workedExample": {
        "title": "Evaluate the gradient at $(1, 2)$",
        "prompt": "Let $f(x, y) = 2x^2 + 3xy - y^2 + 4x$. Evaluate $\\nabla f(1, 2)$ as an ordered pair.",
        "steps": [
          "Compute $f_x(x, y) = 4x + 3y + 4$ and $f_y(x, y) = 3x - 2y$.",
          "Evaluate both partials at $(1, 2)$.",
          "Assemble the results as $(f_x(1, 2), f_y(1, 2))$."
        ],
        "answer": "(14, -1)",
        "revealPrompt": "Reveal the gradient vector"
      },
      "commonTrap": {
        "title": "Swapping gradient components",
        "wrongMove": "Writing the $y$-partial first and the $x$-partial second.",
        "whyItFails": "The gradient is ordered as $(f_x, f_y)$, matching the coordinate order of the input point.",
        "fix": "Always list the $x$-derivative first, then the $y$-derivative."
      },
      "quickCheck": {
        "prompt": "Let $f(x, y) = x^3y^2 + 2xy$. Evaluate $f_{xy}(1, 2)$.",
        "answer": "14",
        "hint": "Differentiate with respect to $x$ first, then differentiate the result with respect to $y$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Directional Derivatives",
      "intuition": "A directional derivative measures the rate of change along a unit direction. Evaluate the gradient at the point first, then dot it with the unit direction vector.",
      "workedExample": {
        "title": "Directional derivative along $(\\frac{3}{5}, \\frac{4}{5})$",
        "prompt": "Let $f(x, y) = x^2 + 3xy + y^2$. Evaluate $D_{\\mathbf{u}} f(2, 1)$ for $\\mathbf{u} = (\\frac{3}{5}, \\frac{4}{5})$.",
        "steps": [
          "Compute $f_x(x, y) = 2x + 3y$ and $f_y(x, y) = 3x + 2y$.",
          "Evaluate the gradient at $(2, 1)$ to get $(7, 8)$.",
          "Dot the gradient with $(\\frac{3}{5}, \\frac{4}{5})$ and simplify to a reduced fraction."
        ],
        "answer": "53/5",
        "revealPrompt": "Reveal the directional derivative"
      },
      "commonTrap": {
        "title": "Using an unnormalized direction",
        "wrongMove": "Dotting the gradient with $(3, 4)$ instead of the unit vector $(\\frac{3}{5}, \\frac{4}{5})$.",
        "whyItFails": "Directional derivatives require a unit direction vector; using $(3, 4)$ scales the answer by its length.",
        "fix": "Normalize the direction vector before taking the dot product."
      },
      "quickCheck": {
        "prompt": "Let $f(x, y) = 2x^2 + y^2$. Evaluate $D_{\\mathbf{u}} f(1, 2)$ for $\\mathbf{u} = (\\frac{5}{13}, \\frac{12}{13})$.",
        "answer": "68/13",
        "hint": "Find the gradient at the point, then dot with the given unit vector."
      }
    }
  ]
};
