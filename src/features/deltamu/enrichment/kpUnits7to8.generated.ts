import type { KnowledgePointSpec } from "../types";

export type NodeKnowledgePoints = [KnowledgePointSpec, KnowledgePointSpec, KnowledgePointSpec];

export const KP_UNITS_7_TO_8: Readonly<Record<string, NodeKnowledgePoints>> = {
  "polynomial-operations": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Add Linear Polynomials by Matching Powers",
      "intuition": "Only coefficients of the same power add; the powers themselves do not change.",
      "workedExample": {
        "title": "Add linear polynomials",
        "prompt": "Add $(x + 4) + (4x + 4)$.",
        "steps": [
          "$x$ terms: $1 + 4 = 5$.",
          "Constants: $4 + 4 = 8$.",
          "The sum is $5x + 8$."
        ],
        "answer": "5x + 8",
        "revealPrompt": "Add the coefficients of matching powers. The powers themselves stay put."
      },
      "commonTrap": {
        "title": "Adding unlike powers",
        "wrongMove": "Writing $x + 4x$ as $5x^2$ or combining $x$ terms with constants.",
        "whyItFails": "Only like powers combine; $x$ and constants are unlike terms.",
        "fix": "Group by power first, then add coefficients within each group."
      },
      "quickCheck": {
        "prompt": "Add $(x + 3) + (4x + 1)$.",
        "answer": "5x + 4",
        "hint": "Add the coefficients of matching powers. The powers themselves stay put."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Add Quadratics and Expand Monic Binomials",
      "intuition": "Addition groups by $x^2$, $x$, and constants. Expansion distributes every term, then combines the cross terms.",
      "workedExample": {
        "title": "Expand a monic binomial",
        "prompt": "Expand $(x+5)(x+4)$.",
        "steps": [
          "The product of the first terms is $x^2$.",
          "The cross terms add to $9x$, and the constants multiply to $20$.",
          "So $(x+5)(x+4) = x^2 + 9x + 20$."
        ],
        "answer": "x^2 + 9x + 20",
        "revealPrompt": "Distribute each term of the first binomial across the second, then combine like powers."
      },
      "commonTrap": {
        "title": "Dropping a cross term",
        "wrongMove": "Writing $(x+5)(x+4) = x^2 + 20$ by multiplying only first terms and constants.",
        "whyItFails": "Distribution requires both cross products: $x \\cdot 4$ and $5 \\cdot x$.",
        "fix": "Compute all four products, then combine the two $x$ terms."
      },
      "quickCheck": {
        "prompt": "Add $(4x^2 + 3x + 3) + (x^2 - x)$.",
        "answer": "5x^2 + 2x + 3",
        "hint": "Add the coefficients of matching powers. Leave unlike powers as they are."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Expand Nonmonic Binomials Without Dropping the Leading Coefficient",
      "intuition": "A leading coefficient such as $2$ in $2x$ multiplies every term it distributes to, changing both the $x^2$ coefficient and one cross term.",
      "workedExample": {
        "title": "Expand a nonmonic binomial",
        "prompt": "Expand $(2x + 5)(x + 5)$.",
        "steps": [
          "First terms: $2x \\cdot x = 2x^2$.",
          "Cross terms: $2x \\cdot 5 + 5 \\cdot x = 15x$.",
          "Constants: $5 \\cdot 5 = 25$. So $(2x + 5)(x + 5) = 2x^2 + 15x + 25$."
        ],
        "answer": "2x^2 + 15x + 25",
        "revealPrompt": "Distribute each term of the first binomial across the second. The middle coefficient adds both cross terms."
      },
      "commonTrap": {
        "title": "Treating $2x$ as $x$",
        "wrongMove": "Writing $(2x+5)(x+5) = x^2 + 15x + 25$ by ignoring the leading coefficient on the first product.",
        "whyItFails": "The first product is $2x \\cdot x = 2x^2$, not $x^2$.",
        "fix": "Multiply coefficients as well as powers in every product."
      },
      "quickCheck": {
        "prompt": "Expand $(2x + 4)(x + 2)$.",
        "answer": "2x^2 + 8x + 8",
        "hint": "Distribute each term of the first binomial across the second. The middle coefficient adds both cross terms."
      }
    }
  ],
  "quadratic-formula": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Read the discriminant",
      "intuition": "The discriminant $b^2 - 4ac$ is computed before solving. Its sign tells how many real solutions exist.",
      "workedExample": {
        "title": "Read the discriminant",
        "prompt": "Find the discriminant of $x^2 - 5x + 3 = 0$.",
        "steps": [
          "Here $a = 1$, $b = -5$, and $c = 3$.",
          "$b^2 - 4ac = (-5)^2 - 4 \\cdot 1 \\cdot 3 = 25 - 12 = 13$.",
          "The discriminant is $13$."
        ],
        "answer": "13",
        "revealPrompt": "What is $b^2 - 4ac$?"
      },
      "commonTrap": {
        "title": "Squaring a negative $b$",
        "wrongMove": "Using $b^2 = -25$ for $b = -5$.",
        "whyItFails": "Squaring a negative number gives a positive result: $(-5)^2 = 25$.",
        "fix": "Square the signed value of $b$ first, then subtract $4ac$."
      },
      "quickCheck": {
        "prompt": "Find the discriminant of $x^2 - 6x + 3 = 0$.",
        "answer": "24",
        "hint": "The discriminant is $b^2 - 4ac$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Use the discriminant and Vieta relations",
      "intuition": "A positive discriminant means two distinct real roots. For $x^2 + bx + c = 0$, the product of the roots is $c$.",
      "workedExample": {
        "title": "Discriminant with negative $c$",
        "prompt": "Find the discriminant of $x^2 - 2x - 24 = 0$.",
        "steps": [
          "Here $a = 1$, $b = -2$, and $c = -24$.",
          "$b^2 - 4ac = (-2)^2 - 4 \\cdot 1 \\cdot (-24) = 4 + 96 = 100$.",
          "The discriminant is $100$."
        ],
        "answer": "100",
        "revealPrompt": "What happens to $-4ac$ when $c$ is negative?"
      },
      "commonTrap": {
        "title": "Double negative in $-4ac$",
        "wrongMove": "Computing $4 - 96 = -92$ for $c = -24$.",
        "whyItFails": "The term is $-4ac$, so a negative $c$ makes $-4ac$ positive.",
        "fix": "Substitute the signed value of $c$ and simplify $-4ac$ before subtracting."
      },
      "quickCheck": {
        "prompt": "The equation $x^2 - 3x - 4 = 0$ has real solutions. What is their product?",
        "answer": "-4",
        "hint": "For $x^2 + bx + c = 0$, the product of the solutions is the constant term $c$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Solve with the quadratic formula and select a root",
      "intuition": "When $a \\neq 1$, divide through or use $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$ directly, then select the requested root.",
      "workedExample": {
        "title": "Larger root with $a = 2$",
        "prompt": "What is the larger real solution of $2x^2 - 22x + 60 = 0$?",
        "steps": [
          "Here $a = 2$, $b = -22$, and $c = 60$.",
          "$b^2 - 4ac = (-22)^2 - 4 \\cdot 2 \\cdot 60 = 484 - 480 = 4$.",
          "$x = \\frac{22 \\pm \\sqrt{4}}{4} = \\frac{22 \\pm 2}{4}$.",
          "The roots are $5$ and $6$. The larger root is $6$."
        ],
        "answer": "6",
        "revealPrompt": "Use $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$ with $a = 2$, $b = -22$, and $c = 60$."
      },
      "commonTrap": {
        "title": "Forgetting to divide by $2a$",
        "wrongMove": "Reporting $\\frac{22 \\pm 2}{2}$ instead of $\\frac{22 \\pm 2}{4}$.",
        "whyItFails": "The denominator is $2a$, not $2$, when $a = 2$.",
        "fix": "Keep the full denominator $2a$ until the final simplification."
      },
      "quickCheck": {
        "prompt": "What is the larger real solution of $2x^2 - 12x + 16 = 0$?",
        "answer": "4",
        "hint": "Use the quadratic formula, or factor as $(2x - p)(x - q)$. Take the larger root."
      }
    }
  ],
  "rational-radical-expressions": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Perfect-Square Square Roots",
      "intuition": "A perfect square has a whole-number square root because that number multiplies by itself to give the radicand.",
      "workedExample": {
        "title": "Pull out a perfect square root",
        "prompt": "Simplify $\\sqrt{49}$ to a whole number.",
        "steps": [
          "$7^2 = 49$.",
          "$\\sqrt{49} = 7$."
        ],
        "answer": "7",
        "revealPrompt": "Which whole number multiplies by itself to make 49?"
      },
      "commonTrap": {
        "title": "Guessing from small numbers only",
        "wrongMove": "Memorizing only $\\sqrt{4}$ and $\\sqrt{9}$ without checking $n^2$ for larger perfect squares.",
        "whyItFails": "Larger perfect squares such as $\\sqrt{49}$ and $\\sqrt{81}$ require the same square-check, not pattern guessing.",
        "fix": "Always verify by squaring the candidate root."
      },
      "quickCheck": {
        "prompt": "Simplify $\\sqrt{81}$ to a whole number.",
        "answer": "9",
        "hint": "Find $n$ such that $n^2 = 81$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Simplify Radicals and Cancel Rational Factors",
      "intuition": "Extract the largest perfect-square factor from a radical, and factor then cancel whole common factors in a rational expression while keeping the domain restriction.",
      "workedExample": {
        "title": "Pull out a perfect square",
        "prompt": "Simplify $\\sqrt{108}$. Write the exact radical in simplest form.",
        "steps": [
          "$108 = 36 \\cdot 3$, and $36$ is a perfect square.",
          "$\\sqrt{108} = \\sqrt{36} \\cdot \\sqrt{3} = 6\\sqrt{3}$."
        ],
        "answer": "6sqrt(3)",
        "revealPrompt": "What is the largest perfect square that divides 108?"
      },
      "commonTrap": {
        "title": "Pulling out a non-perfect-square factor",
        "wrongMove": "Writing $\\sqrt{108} = 3\\sqrt{36}$ and stopping, or writing $\\sqrt{108} = 3\\sqrt{12}$.",
        "whyItFails": "The factor pulled out must be a perfect square, and the remaining radicand must have no perfect-square factor.",
        "fix": "Factor out the largest perfect square, then check that the remaining radicand is square-free."
      },
      "quickCheck": {
        "prompt": "Simplify $\\dfrac{x^2 - 36}{x + 6}$ for $x \\neq -6$.",
        "answer": "x - 6",
        "hint": "Factor $x^2 - 36$ as a difference of squares, then cancel the whole factor $x + 6$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Squared-Binomial Cancellation and Domain Restrictions",
      "intuition": "A squared binomial is the binomial times itself, so exactly one whole factor can be canceled, and the excluded value from the original denominator remains excluded.",
      "workedExample": {
        "title": "Cancel a squared binomial factor",
        "prompt": "Simplify $\\dfrac{(x - 5)^2}{x - 5}$ for $x \\neq 5$.",
        "steps": [
          "$(x - 5)^2 = (x - 5)(x - 5)$.",
          "Cancel one whole factor of $x - 5$. The quotient is $x - 5$."
        ],
        "answer": "x - 5",
        "revealPrompt": "Expand the square as a product of two identical binomials before canceling."
      },
      "commonTrap": {
        "title": "Canceling terms instead of whole factors",
        "wrongMove": "Canceling $x$ and $5$ separately in $\\dfrac{(x - 5)^2}{x - 5}$, or forgetting that $x = 5$ is still excluded after cancellation.",
        "whyItFails": "Only whole factors can be canceled, and cancellation does not remove the original domain restriction.",
        "fix": "Cancel the entire binomial factor once and retain $x \\neq 5$."
      },
      "quickCheck": {
        "prompt": "Simplify $\\dfrac{x^2 - 25}{x - 5}$ and state the excluded value.",
        "answer": "x + 5, x != 5",
        "hint": "Factor the numerator, cancel $x - 5$, and keep the excluded value from the original denominator."
      }
    }
  ],
  "exponentials-logarithms": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Evaluate exponential expressions",
      "intuition": "An exponential $b^{x}$ multiplies by the base $b$ each time the exponent grows by $1$, so evaluate the power first and then apply the coefficient.",
      "workedExample": {
        "title": "Evaluate a power of 2",
        "prompt": "Evaluate $3 \\cdot 2^{2}$.",
        "steps": [
          "$2^{2} = 4$.",
          "$3 \\cdot 4 = 12$."
        ],
        "answer": "12",
        "revealPrompt": "Before revealing, predict the first step: do you evaluate $2^{2}$ first, or multiply $3 \\cdot 2$ first?"
      },
      "commonTrap": {
        "title": "Multiplying before exponentiating",
        "wrongMove": "Computing $3 \\cdot 2 = 6$ first and then squaring, or reading $2^{2}$ as $2 + 2$.",
        "whyItFails": "Exponents come before multiplication in order of operations, and $2^{2}$ means $2 \\cdot 2$, not $2 + 2$.",
        "fix": "Evaluate the power first: $2^{2} = 4$, then multiply by the coefficient."
      },
      "quickCheck": {
        "prompt": "Evaluate $2 \\cdot 2^{2}$.",
        "answer": "8",
        "hint": "Evaluate the power of $2$ first, then multiply by the coefficient."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Read logarithms as inverse exponents",
      "intuition": "A logarithm asks the inverse question: $\\log_b y$ is the exponent that turns $b$ into $y$.",
      "workedExample": {
        "title": "Read a logarithm",
        "prompt": "Evaluate $\\log_2 128$.",
        "steps": [
          "Ask which power of $2$ equals $128$.",
          "$2^{7} = 128$, so $\\log_2 128 = 7$."
        ],
        "answer": "7",
        "revealPrompt": "Before revealing, predict the key step: which power of $2$ should you test to reach $128$?"
      },
      "commonTrap": {
        "title": "Treating a logarithm as division",
        "wrongMove": "Computing $128 \\div 2 = 64$ and reporting that as $\\log_2 128$.",
        "whyItFails": "A logarithm is not division; it asks for the exponent, not a quotient.",
        "fix": "Rewrite as an exponential equation: find $x$ with $2^{x} = 128$."
      },
      "quickCheck": {
        "prompt": "Evaluate $5 \\cdot 2^{3}$.",
        "answer": "40",
        "hint": "Evaluate the power of $2$ first, then multiply by the coefficient."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Solve exponential equations by equating exponents",
      "intuition": "Equal powers of the same base have equal exponents, so $2^{x+1} = 2^{9}$ becomes $x + 1 = 9$.",
      "workedExample": {
        "title": "Solve an exponential equation with a shift",
        "prompt": "Solve $2^{x+1} = 2^{9}$.",
        "steps": [
          "The exponents match: $x + 1 = 9$.",
          "$x = 9 - 1 = 8$."
        ],
        "answer": "8",
        "revealPrompt": "Before revealing, predict the key step: after equating exponents, do you add $1$ or subtract $1$ to isolate $x$?"
      },
      "commonTrap": {
        "title": "Forgetting the shift",
        "wrongMove": "Reporting $x = 9$ directly, or expanding $2^{x+1}$ as $2x + 1$.",
        "whyItFails": "The left exponent is $x + 1$, not $x$, and exponents do not distribute over addition.",
        "fix": "Set $x + 1 = 9$ and subtract $1$ from both sides."
      },
      "quickCheck": {
        "prompt": "Solve $2^{x+1} = 2^{7}$.",
        "answer": "6",
        "hint": "Equal powers of the same base have equal exponents. The left exponent is $x + 1$, so subtract $1$."
      }
    }
  ],
  "complex-numbers": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Scale a complex number",
      "intuition": "A real multiplier scales the real part and the imaginary part separately.",
      "workedExample": {
        "title": "Scale a complex number",
        "prompt": "Write $2(4 + 3i)$ in the form $a + bi$.",
        "steps": [
          "$2 \\cdot 4 = 8$ and $2 \\cdot 3 = 6$.",
          "The product is $8 + 6i$."
        ],
        "answer": "8 + 6i",
        "revealPrompt": "Scale each part separately."
      },
      "commonTrap": {
        "title": "Scaling only the real part",
        "wrongMove": "Writing $8 + 3i$ by scaling only the real part.",
        "whyItFails": "The multiplier applies to both the real part and the imaginary part.",
        "fix": "Multiply both $4$ and $3$ by $2$."
      },
      "quickCheck": {
        "prompt": "Write $2(4 + 2i)$ in the form $a + bi$.",
        "answer": "8 + 4i",
        "hint": "A real multiplier scales the real part and the imaginary part."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Multiply complex numbers",
      "intuition": "Distribute all four products, replace $i^2$ with $-1$, then combine like parts.",
      "workedExample": {
        "title": "Multiply and replace i squared",
        "prompt": "Write $(5 + 2i)(2 + 2i)$ in the form $a + bi$.",
        "steps": [
          "Distribute: $10 + 10i + 4i + 4i^2$.",
          "Replace $i^2$ with $-1$: $4i^2 = -4$.",
          "Real part $10 - 4 = 6$. Imaginary part $10 + 4 = 14$. So $6 + 14i$."
        ],
        "answer": "6 + 14i",
        "revealPrompt": "Distribute, then replace $i^2$ with $-1$ before combining like parts."
      },
      "commonTrap": {
        "title": "Treating i squared as 1",
        "wrongMove": "Writing $10 + 4 = 14$ for the real part by treating $4i^2$ as $4$.",
        "whyItFails": "$i^2 = -1$, so $4i^2 = -4$, not $4$.",
        "fix": "Replace every $i^2$ with $-1$ before combining like parts."
      },
      "quickCheck": {
        "prompt": "Write $(4 + 4i)(1 + 2i)$ in the form $a + bi$.",
        "answer": "-4 + 12i",
        "hint": "Distribute, then replace $i^2$ with $-1$ before combining like parts."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Multiply conjugates",
      "intuition": "Conjugate factors cancel the imaginary cross terms and give $a^2 + b^2$.",
      "workedExample": {
        "title": "Multiply conjugates",
        "prompt": "Write $(6 + 5i)(6 - 5i)$ as a real number.",
        "steps": [
          "$(6)^2 - (5i)^2 = 36 - 25i^2$.",
          "$i^2 = -1$, so the product is $36 + 25 = 61$."
        ],
        "answer": "61",
        "revealPrompt": "Conjugate factors give $a^2 - (bi)^2$. Replace $i^2$ with $-1$, which turns the last term positive."
      },
      "commonTrap": {
        "title": "Writing a squared minus b squared",
        "wrongMove": "Writing $36 - 25 = 11$ for $(6 + 5i)(6 - 5i)$.",
        "whyItFails": "The subtracted term is $(5i)^2 = 25i^2 = -25$, so subtracting it adds $25$.",
        "fix": "Use $(a+bi)(a-bi) = a^2 + b^2$."
      },
      "quickCheck": {
        "prompt": "Write $(4 + 2i)(4 - 2i)$ as a real number.",
        "answer": "20",
        "hint": "Conjugate factors give $a^2 - (bi)^2$. Replace $i^2$ with $-1$, which turns the last term positive."
      }
    }
  ],
  "sequences-series": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Arithmetic next term",
      "intuition": "An arithmetic sequence moves by the same difference each step, so the next term is the current term plus one difference.",
      "workedExample": {
        "title": "One step from the start",
        "prompt": "An arithmetic sequence starts at $2$ and adds $8$ each step. What is the next term?",
        "steps": [
          "The next term is one difference past the start.",
          "$2 + 8 = 10$."
        ],
        "answer": "10",
        "revealPrompt": "What is one step past the start?"
      },
      "commonTrap": {
        "title": "Adding the difference twice",
        "wrongMove": "Adding $8$ twice because the word next feels like two steps.",
        "whyItFails": "The first term has had zero steps. The next term has had exactly one step.",
        "fix": "Count steps from the first term: next term means one addition of $d$."
      },
      "quickCheck": {
        "prompt": "An arithmetic sequence starts at $1$ and adds $8$ each step. What is the next term?",
        "answer": "9",
        "hint": "Add the difference once to the starting term."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Arithmetic and geometric nth terms",
      "intuition": "Both nth-term formulas use $n-1$ steps because the first term is step zero. Arithmetic adds $d$ each step; geometric multiplies by $r$ each step.",
      "workedExample": {
        "title": "Arithmetic term",
        "prompt": "An arithmetic sequence starts at $4$ and adds $3$ each step. What is the $6$th term?",
        "steps": [
          "The $n$th term is $a + (n - 1)d$.",
          "$4 + 5 \\cdot 3 = 4 + 15 = 19$."
        ],
        "answer": "19",
        "revealPrompt": "How many steps have happened after the first term?"
      },
      "commonTrap": {
        "title": "Using n instead of n-1",
        "wrongMove": "Computing $4 + 6 \\cdot 3 = 22$ for the $6$th term.",
        "whyItFails": "The first term already counts as term 1, so only $n-1$ differences have been added.",
        "fix": "Use $a + (n-1)d$ and count $5$ steps for the $6$th term."
      },
      "quickCheck": {
        "prompt": "A geometric sequence starts at $5$ and multiplies by $3$ each step. What is the $3$rd term?",
        "answer": "45",
        "hint": "Multiply by $3$ a total of $n-1 = 2$ times."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Arithmetic and geometric series",
      "intuition": "A series sums the terms. The arithmetic sum averages the first and last terms, while the geometric sum uses $S_n = a\\frac{r^n - 1}{r - 1}$ for $r \\ne 1$.",
      "workedExample": {
        "title": "Sum the first terms",
        "prompt": "Find the sum of the first $5$ terms of the arithmetic sequence $2, 5, 8, \\ldots$",
        "steps": [
          "First term $2$, difference $3$, and $n = 5$.",
          "$S_5 = \\dfrac{5}{2}(2 \\cdot 2 + 4 \\cdot 3) = \\dfrac{5}{2} \\cdot 16 = 40$."
        ],
        "answer": "40",
        "revealPrompt": "Which values of $a$, $d$, and $n$ go into the arithmetic sum formula?"
      },
      "commonTrap": {
        "title": "Using the r = 2 shortcut for every ratio",
        "wrongMove": "Using $a(2^n - 1)$ for a geometric sequence whose ratio is $3$.",
        "whyItFails": "That shortcut only works when $r = 2$. The general formula uses $r^n - 1$ divided by $r - 1$.",
        "fix": "Check the ratio first. For $r = 3$, use $S_n = a\\frac{3^n - 1}{2}$."
      },
      "quickCheck": {
        "prompt": "A geometric sequence starts at $5$ and multiplies by $2$ each step. What is the sum of the first $5$ terms?",
        "answer": "155",
        "hint": "For ratio $2$, the sum of the first $n$ terms is $a(2^n - 1)$."
      }
    }
  ],
  "unit-circle-radians": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Degrees to radians",
      "intuition": "A radian is the radius laid along the circle, so a half turn is $\\pi$ and a full turn is $2\\pi$.",
      "workedExample": {
        "title": "Degrees to radians",
        "prompt": "Convert $90^\\circ$ to radians in terms of $\\pi$.",
        "steps": [
          "Multiply by $\\pi / 180$.",
          "$90 \\cdot \\pi / 180 = \\pi / 2$."
        ],
        "answer": "pi/2",
        "revealPrompt": "What factor converts degrees to radians?"
      },
      "commonTrap": {
        "title": "Multiplying by the reciprocal factor",
        "wrongMove": "Multiplying by $180/\\pi$ instead of $\\pi/180$.",
        "whyItFails": "That converts radians to degrees, not degrees to radians.",
        "fix": "Degrees to radians uses $\\frac{\\pi}{180}$."
      },
      "quickCheck": {
        "prompt": "Convert $270^\\circ$ to radians. Write the exact value using $\\pi$.",
        "answer": "3pi/2",
        "hint": "Multiply by $\\frac{\\pi}{180}$ and reduce the fraction."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Sine and cosine on the unit circle",
      "intuition": "On the unit circle, cosine is the horizontal coordinate and sine is the vertical coordinate of the angle.",
      "workedExample": {
        "title": "Sine on the unit circle",
        "prompt": "What is $\\sin(\\pi / 6)$?",
        "steps": [
          "$\\pi / 6$ is $30^\\circ$.",
          "The vertical coordinate of $30^\\circ$ on the unit circle is $1/2$."
        ],
        "answer": "1/2",
        "revealPrompt": "Which coordinate is sine?"
      },
      "commonTrap": {
        "title": "Swapping sine and cosine",
        "wrongMove": "Reporting the horizontal coordinate for sine or the vertical coordinate for cosine.",
        "whyItFails": "Sine is vertical and cosine is horizontal on the unit circle.",
        "fix": "Use $(\\cos\\theta, \\sin\\theta)$ as the point on the unit circle."
      },
      "quickCheck": {
        "prompt": "What is $\\cos\\left(2\\pi/3\\right)$? Use a simplified fraction or an exact radical.",
        "answer": "-1/2",
        "hint": "$2\\pi/3$ is $120^\\circ$, in Quadrant II, where cosine is negative."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Reflex angles, reverse conversion, and the Pythagorean identity",
      "intuition": "Angles beyond $180^\\circ$ continue around the circle, and $\\sin^2\\theta + \\cos^2\\theta = 1$ holds for every angle.",
      "workedExample": {
        "title": "Reflex angle in radians",
        "prompt": "Convert $330^\\circ$ to radians. Write the exact value using $\\pi$.",
        "steps": [
          "$330 \\cdot \\pi / 180 = \\frac{330\\pi}{180}$.",
          "Divide numerator and denominator by $30$: $\\frac{11\\pi}{6}$."
        ],
        "answer": "11pi/6",
        "revealPrompt": "Reduce $330/180$ before attaching $\\pi$."
      },
      "commonTrap": {
        "title": "Dropping the sign in Quadrant III or IV",
        "wrongMove": "Reporting $\\sin\\left(4\\pi/3\\right)$ as $\\sqrt{3}/2$ instead of $-\\sqrt{3}/2$.",
        "whyItFails": "$4\\pi/3$ is $240^\\circ$, in Quadrant III, where sine is negative.",
        "fix": "Check the quadrant before reporting the sign."
      },
      "quickCheck": {
        "prompt": "Convert $5\\pi/3$ to degrees.",
        "answer": "300",
        "hint": "Multiply by $\\frac{180}{\\pi}$ and simplify."
      }
    }
  ],
  "trig-identities-equations": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Tangent as a ratio",
      "intuition": "Tangent is not a new coordinate. It is sine divided by cosine, so the common denominator cancels.",
      "workedExample": {
        "title": "Tangent from a 3-4-5 triangle",
        "prompt": "If $\\sin\\theta = 3/5$ and $\\cos\\theta = 4/5$, what is $\\tan\\theta$ as a simplified fraction?",
        "steps": [
          "Tangent is sine divided by cosine.",
          "$\\tan\\theta = \\dfrac{3/5}{4/5} = \\dfrac{3}{4}$."
        ],
        "answer": "3/4",
        "revealPrompt": "Divide sine by cosine and cancel the common denominator."
      },
      "commonTrap": {
        "title": "Inverting the ratio",
        "wrongMove": "Computing $\\cos\\theta / \\sin\\theta = 4/3$ instead of $\\sin\\theta / \\cos\\theta$.",
        "whyItFails": "Tangent is opposite over adjacent, sine over cosine, not cosine over sine.",
        "fix": "Write $\\tan\\theta = \\sin\\theta / \\cos\\theta$ before substituting numbers."
      },
      "quickCheck": {
        "prompt": "If $\\sin\\theta = 7/25$ and $\\cos\\theta = 24/25$, what is $\\tan\\theta$ as a simplified fraction?",
        "answer": "7/24",
        "hint": "Divide $7/25$ by $24/25$; the 25s cancel."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Double-angle sine",
      "intuition": "Doubling the angle does not double sine. The product $2\\sin\\theta\\cos\\theta$ builds the new sine from the old coordinates.",
      "workedExample": {
        "title": "A double angle",
        "prompt": "Using $\\sin\\theta = 3/5$ and $\\cos\\theta = 4/5$, find $\\sin 2\\theta$ as a simplified fraction.",
        "steps": [
          "$\\sin 2\\theta = 2 \\sin\\theta \\cos\\theta$.",
          "$2 \\cdot \\dfrac{3}{5} \\cdot \\dfrac{4}{5} = \\dfrac{24}{25}$."
        ],
        "answer": "24/25",
        "revealPrompt": "Multiply sine and cosine, then multiply by 2."
      },
      "commonTrap": {
        "title": "Doubling sine directly",
        "wrongMove": "Computing $2 \\cdot 3/5 = 6/5$ and reporting $\\sin 2\\theta = 6/5$.",
        "whyItFails": "A sine value cannot exceed 1, and the double-angle formula requires both sine and cosine.",
        "fix": "Use $\\sin 2\\theta = 2\\sin\\theta\\cos\\theta$ and check that the result is at most 1 in absolute value."
      },
      "quickCheck": {
        "prompt": "If $\\sin\\theta = 5/13$ and $\\cos\\theta = 12/13$, what is $\\sin 2\\theta$ as a simplified fraction?",
        "answer": "120/169",
        "hint": "Compute $2 \\cdot (5/13) \\cdot (12/13)$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Double-angle cosine",
      "intuition": "Cosine of the double angle is the difference of the squares, so order matters: square first, then subtract cosine squared minus sine squared.",
      "workedExample": {
        "title": "Double-angle cosine from a 7-24-25 triangle",
        "prompt": "If $\\sin\\theta = 7/25$ and $\\cos\\theta = 24/25$, what is $\\cos 2\\theta$ as a simplified fraction?",
        "steps": [
          "$\\cos 2\\theta = \\cos^2\\theta - \\sin^2\\theta$.",
          "$\\cos 2\\theta = \\left(\\dfrac{24}{25}\\right)^2 - \\left(\\dfrac{7}{25}\\right)^2 = \\dfrac{576 - 49}{625} = \\dfrac{527}{625}$."
        ],
        "answer": "527/625",
        "revealPrompt": "Square cosine, square sine, then subtract sine squared from cosine squared."
      },
      "commonTrap": {
        "title": "Subtracting before squaring",
        "wrongMove": "Computing $(24/25 - 7/25)^2 = (17/25)^2 = 289/625$.",
        "whyItFails": "The formula is a difference of squares, not the square of a difference.",
        "fix": "Square each term separately first: $576/625 - 49/625 = 527/625$."
      },
      "quickCheck": {
        "prompt": "If $\\sin\\theta = 8/17$ and $\\cos\\theta = 15/17$, what is $\\cos 2\\theta$ as a simplified fraction?",
        "answer": "161/289",
        "hint": "Compute $(15/17)^2 - (8/17)^2 = (225 - 64)/289$."
      }
    }
  ],
  "function-composition-inverses": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Compose two shifts",
      "intuition": "Composition is nested substitution: $(f \\circ g)(x)=f(g(x))$. The inner function acts first, so $g$ shifts the input before $f$ shifts it again. With only shifts, the constants add.",
      "workedExample": {
        "title": "Compose two shifts",
        "prompt": "Let $f(x) = x + 2$ and $g(x) = x + 7$. Write $f(g(x))$ as an expression in $x$.",
        "steps": [
          "Substitute $g(x)$ into $f$: $f(g(x)) = (x + 7) + 2$.",
          "$= x + 9$."
        ],
        "answer": "x + 9",
        "revealPrompt": "Before simplifying, what expression replaces $x$ in $f(x)=x+2$?"
      },
      "commonTrap": {
        "title": "Adding functions instead of composing",
        "wrongMove": "Writing $f(g(x)) = f(x) + g(x) = 2x + 9$.",
        "whyItFails": "Composition substitutes the inner output into the outer function; it does not add the two function values.",
        "fix": "Replace the input of $f$ with the whole expression $g(x)$, then simplify."
      },
      "quickCheck": {
        "prompt": "Let $f(x) = x + 1$ and $g(x) = x + 7$. Write $f(g(x))$ as an expression in $x$.",
        "answer": "x + 8",
        "hint": "Substitute $g(x)$ into $f$. Both rules only add a constant, so the constants add."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Compose a scaled function with a shift",
      "intuition": "The outer function acts on the whole inner expression. For $f(x)=mx+c$ and $g(x)=x+d$, substitution gives $m(x+d)+c$, so distribution and like-term combining are unavoidable. Order matters because $g$ acts first.",
      "workedExample": {
        "title": "Compose a scaled function with a shift",
        "prompt": "Let $f(x) = 2x + 7$ and $g(x) = x + 2$. Write $f(g(x))$ as an expression in $x$.",
        "steps": [
          "Substitute $g(x)=x+2$ into $f(x)=2x+7$: $f(g(x))=2(x+2)+7$.",
          "Distribute and combine like terms: $2x+4+7=2x+11$."
        ],
        "answer": "2x + 11",
        "revealPrompt": "After substitution, what must you distribute before combining constants?"
      },
      "commonTrap": {
        "title": "Distributing over only the variable",
        "wrongMove": "Writing $2(x+2)+7$ as $2x+2+7$.",
        "whyItFails": "The outer slope $2$ multiplies the entire inner expression $x+2$, including the constant $2$.",
        "fix": "Distribute $2$ over both terms: $2x+4+7=2x+11$."
      },
      "quickCheck": {
        "prompt": "Let $f(x) = 3x + 6$ and $g(x) = x + 4$. Write $f(g(x))$ as an expression in $x$.",
        "answer": "3x + 18",
        "hint": "Replace the input of $f$ with the whole expression $g(x)$, then simplify."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Compose a function with itself",
      "intuition": "Self-composition applies the same rule twice. For $f(x)=mx+b$, $f(f(x))=m^2x+mb+b$: the slope is squared, while the constant is scaled once by $m$ and then added again. The inverse direction reverses this by solving $mx+b=y$ for $x$.",
      "workedExample": {
        "title": "Compose a function with itself",
        "prompt": "Let $f(x) = 4x + 5$. Write $f(f(x))$ as an expression in $x$.",
        "steps": [
          "Substitute the inner output $f(x)=4x+5$ into the outer $f$: $f(f(x))=4(4x+5)+5$.",
          "Distribute the outer $4$ and combine constants: $16x+20+5=16x+25$."
        ],
        "answer": "16x + 25",
        "revealPrompt": "What is the inner $f(x)$ that you feed back into the outer $f$?"
      },
      "commonTrap": {
        "title": "Doubling instead of feeding back",
        "wrongMove": "Writing $f(f(x)) = f(x) + f(x) = 8x + 10$ for $f(x)=4x+5$.",
        "whyItFails": "Self-composition feeds the output back in as the new input; it does not add two copies of $f(x)$.",
        "fix": "Substitute $4x+5$ for the input of the outer $f$: $4(4x+5)+5=16x+25$."
      },
      "quickCheck": {
        "prompt": "Let $f(x) = 3x + 2$. Write $f(f(x))$ as an expression in $x$.",
        "answer": "9x + 8",
        "hint": "Feed $f(x)$ back into $f$. The slope is applied twice, and the constant is scaled and then added again."
      }
    }
  ],
  "vectors-polar-intro": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Scalar Multiplication",
      "intuition": "A scalar multiplies both components by the same factor.",
      "workedExample": {
        "title": "Scale by 2",
        "prompt": "Multiply $\\langle 4, 3 \\rangle$ by the scalar $2$. Write the result as an ordered pair $(x, y)$.",
        "steps": [
          "First component: $2 \\cdot 4 = 8$.",
          "Second component: $2 \\cdot 3 = 6$.",
          "The scaled vector is $(8, 6)$."
        ],
        "answer": "(8, 6)",
        "revealPrompt": "Multiply each component by 2."
      },
      "commonTrap": {
        "title": "Scaling only one component",
        "wrongMove": "Multiplying only the first component and leaving the second unchanged.",
        "whyItFails": "Scalar multiplication is componentwise; every component is multiplied by the scalar.",
        "fix": "Multiply both components by the same scalar."
      },
      "quickCheck": {
        "prompt": "Multiply $\\langle 6, 1 \\rangle$ by the scalar $4$.",
        "answer": "(24, 4)",
        "hint": "Multiply both components by 4."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Dot Product and Length",
      "intuition": "The dot product multiplies matching components and adds the products; length is the Pythagorean distance $\\sqrt{u^2 + v^2}$.",
      "workedExample": {
        "title": "Dot product",
        "prompt": "Find the dot product of $\\langle 3, 4 \\rangle$ and $\\langle 2, -1 \\rangle$.",
        "steps": [
          "Multiply matching components: $3 \\cdot 2 = 6$ and $4 \\cdot (-1) = -4$.",
          "Add those products: $6 + (-4) = 2$."
        ],
        "answer": "2",
        "revealPrompt": "Multiply matching components, then add."
      },
      "commonTrap": {
        "title": "Adding before multiplying",
        "wrongMove": "Adding components first, then multiplying the sums.",
        "whyItFails": "The dot product multiplies matching components first, then adds the two products.",
        "fix": "Compute $u_1u_2$ and $v_1v_2$ separately, then add."
      },
      "quickCheck": {
        "prompt": "Find the dot product of $\\langle 5, -2 \\rangle$ and $\\langle 3, 4 \\rangle$.",
        "answer": "7",
        "hint": "Compute $5 \\cdot 3$ and $(-2) \\cdot 4$, then add."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Vector Sum Then Length",
      "intuition": "Add vectors component by component first, then apply the length formula to the sum.",
      "workedExample": {
        "title": "Length of a vector sum",
        "prompt": "Find the length of $\\langle 7, 0 \\rangle + \\langle 0, 24 \\rangle$.",
        "steps": [
          "The sum is $\\langle 7, 24 \\rangle$.",
          "$7^2 + 24^2 = 49 + 576 = 625$, and $\\sqrt{625} = 25$."
        ],
        "answer": "25",
        "revealPrompt": "Add first, then use $\\sqrt{x^2 + y^2}$."
      },
      "commonTrap": {
        "title": "Taking lengths before adding",
        "wrongMove": "Finding the length of each vector separately and adding those lengths.",
        "whyItFails": "The length of a sum is not generally the sum of the lengths; components must be added first.",
        "fix": "Add components first, then compute one length."
      },
      "quickCheck": {
        "prompt": "Find the length of $\\langle 8, 0 \\rangle + \\langle 0, 15 \\rangle$.",
        "answer": "17",
        "hint": "The sum is $\\langle 8, 15 \\rangle$; use $\\sqrt{8^2 + 15^2}$."
      }
    }
  ],
  "domain-range-asymptotes": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Vertical asymptotes from a linear denominator",
      "intuition": "A rational function breaks where its denominator hits zero. For a linear denominator, set it equal to zero and solve.",
      "workedExample": {
        "title": "Find a vertical asymptote",
        "prompt": "Find the vertical asymptote of $f(x) = \\dfrac{3}{x - 4}$. Enter the $x$-value where $f$ is undefined.",
        "steps": [
          "Set the denominator equal to zero: $x - 4 = 0$.",
          "Add $4$ to both sides: $x = 4$."
        ],
        "answer": "4",
        "revealPrompt": "What value makes the denominator zero?"
      },
      "commonTrap": {
        "title": "Sign error",
        "wrongMove": "For $x + 6 = 0$, answering $6$ instead of $-6$.",
        "whyItFails": "The denominator zero is the value that cancels the constant term, so the sign must be opposite the constant.",
        "fix": "Move the constant to the other side and flip its sign."
      },
      "quickCheck": {
        "prompt": "Find the vertical asymptote of $f(x) = \\dfrac{2}{x + 6}$. Enter the $x$-value where $f$ is undefined.",
        "answer": "-6",
        "hint": "Set the denominator equal to zero and solve for $x$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Horizontal asymptotes from leading coefficients",
      "intuition": "When numerator and denominator have the same degree, large values of $x$ are dominated by the leading terms, so the ratio of leading coefficients sets the horizontal asymptote.",
      "workedExample": {
        "title": "Find a horizontal asymptote",
        "prompt": "Find the horizontal asymptote of $f(x) = \\dfrac{6x + 5}{2x - 1}$. Enter the $y$-value.",
        "steps": [
          "The degrees match, so divide the leading coefficients: $\\dfrac{6}{2}$.",
          "$\\dfrac{6}{2} = 3$, so the horizontal asymptote is $y = 3$."
        ],
        "answer": "3",
        "revealPrompt": "Do the numerator and denominator have the same degree?"
      },
      "commonTrap": {
        "title": "Using the wrong coefficients",
        "wrongMove": "Dividing constant terms or mixing numerator and denominator coefficients.",
        "whyItFails": "Only the leading coefficients control end behavior when degrees are equal.",
        "fix": "Compare degrees first, then divide only the coefficients of the highest-degree terms."
      },
      "quickCheck": {
        "prompt": "Find the horizontal asymptote of $f(x) = \\dfrac{12x + 4}{4x - 3}$. Enter the $y$-value.",
        "answer": "3",
        "hint": "When numerator and denominator have the same degree, divide their leading coefficients."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Holes versus vertical asymptotes",
      "intuition": "Factor the denominator first. A factor shared with the numerator cancels and creates a hole, while a remaining denominator factor creates a vertical asymptote.",
      "workedExample": {
        "title": "Distinguish a hole from a vertical asymptote",
        "prompt": "Find the vertical asymptote of $f(x) = \\dfrac{x - 5}{x^2 - 9x + 20}$. Enter the $x$-value (not the removable hole).",
        "steps": [
          "Factor the denominator: $x^2 - 9x + 20 = (x - 5)(x - 4)$.",
          "Cancel $x - 5$. That shared factor is a removable hole at $x = 5$.",
          "The remaining factor is zero at $x = 4$, which is the vertical asymptote."
        ],
        "answer": "4",
        "revealPrompt": "Which denominator factor also appears in the numerator?"
      },
      "commonTrap": {
        "title": "Reporting the hole",
        "wrongMove": "Answering $5$ because it makes the original denominator zero.",
        "whyItFails": "The factor $x - 5$ cancels, so the function has a hole there rather than a vertical asymptote.",
        "fix": "Cancel shared factors first, then find zeros of the remaining denominator."
      },
      "quickCheck": {
        "prompt": "Find the vertical asymptote of $f(x) = \\dfrac{x - 4}{x^2 - x - 12}$. Enter the $x$-value (not the removable hole).",
        "answer": "-3",
        "hint": "Factor the denominator and cancel the shared factor with the numerator. The remaining denominator root is the vertical asymptote."
      }
    }
  ],
  "completing-the-square": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Find the Perfect-Square Constant",
      "intuition": "For $x^2+bx+c$ to be a perfect square, $c$ must equal the square of half of $b$.",
      "workedExample": {
        "title": "Even linear coefficient",
        "prompt": "Find $c$ so that $x^2 + 6x + c$ is a perfect square.",
        "steps": [
          "Halve the linear coefficient: $6/2 = 3$.",
          "Square the result: $3^2 = 9$.",
          "Therefore $c = 9$."
        ],
        "answer": "9",
        "revealPrompt": "Reveal answer"
      },
      "commonTrap": {
        "title": "Squaring before halving",
        "wrongMove": "Using $6^2$ instead of $(6/2)^2$.",
        "whyItFails": "The square root of the constant is half of $b$, not $b$ itself.",
        "fix": "Halve first, then square."
      },
      "quickCheck": {
        "prompt": "Find $c$ so that $x^2 - 4x + c$ is a perfect square.",
        "answer": "4",
        "hint": "Halve $-4$ first, then square."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Rewrite in Vertex Form",
      "intuition": "Complete the square on $y = x^2 + bx + c$, then read the vertex from $(x-h)^2 + k$.",
      "workedExample": {
        "title": "Vertex form with leading coefficient one",
        "prompt": "Rewrite $y = x^2 + 6x + 7$ in vertex form and give the vertex.",
        "steps": [
          "Halve $6$ to get $3$ and square it to get $9$.",
          "Write $y = (x+3)^2 - 9 + 7$.",
          "Simplify to $y = (x+3)^2 - 2$, so the vertex is $(-3, -2)$."
        ],
        "answer": "(-3, -2)",
        "revealPrompt": "Reveal answer"
      },
      "commonTrap": {
        "title": "Sign reversal error",
        "wrongMove": "Reporting $h$ as $3$ from $(x+3)^2$.",
        "whyItFails": "Vertex form uses $(x-h)^2$, so $h$ is the opposite sign.",
        "fix": "Reverse the sign inside the parentheses."
      },
      "quickCheck": {
        "prompt": "Rewrite $y = x^2 - 4x + 3$ in vertex form and give the vertex.",
        "answer": "(2, -1)",
        "hint": "Halve $-4$, complete the square, then adjust the constant."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Vertex Form with $a \\ne 1$",
      "intuition": "Factor $a$ first, complete the square inside, then multiply the correction by $a$ before reading the vertex.",
      "workedExample": {
        "title": "Leading coefficient not one",
        "prompt": "Rewrite $y = 2x^2 + 4x + 1$ in the form $a(x-h)^2+k$ and give the vertex.",
        "steps": [
          "Factor $2$: $y = 2(x^2+2x) + 1$.",
          "Complete the square inside: $(x+1)^2 - 1$, so multiply the correction by $2$.",
          "Write $y = 2(x+1)^2 - 1$, so the vertex is $(-1, -1)$."
        ],
        "answer": "(-1, -1)",
        "revealPrompt": "Reveal answer"
      },
      "commonTrap": {
        "title": "Forgetting to scale the correction",
        "wrongMove": "Subtracting only $1$ outside instead of $a$ times the correction.",
        "whyItFails": "The correction was made inside parentheses multiplied by $a$.",
        "fix": "Multiply the completing amount by $a$ when moving it outside."
      },
      "quickCheck": {
        "prompt": "Rewrite $y = -x^2 + 4x - 1$ in the form $a(x-h)^2+k$ and give the vertex.",
        "answer": "(2, 3)",
        "hint": "Factor $-1$ first, complete the square inside, then adjust by the factor."
      }
    }
  ],
  "polynomial-division-roots": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Remainder Theorem",
      "intuition": "Dividing by $x - r$ leaves a constant remainder, and that constant is exactly the value of the polynomial at $r$.",
      "workedExample": {
        "title": "Remainder for a cubic",
        "prompt": "Find the remainder when $P(x) = x^3 - 2x^2 + 3x - 4$ is divided by $x - 2$.",
        "steps": [
          "By the Remainder Theorem, the remainder is $P(2)$.",
          "Substitute $x = 2$: $8 - 8 + 6 - 4$.",
          "Simplify to get the remainder."
        ],
        "answer": "2",
        "revealPrompt": "Reveal the remainder"
      },
      "commonTrap": {
        "title": "Substituting the wrong value",
        "wrongMove": "Using the coefficient of $x$ instead of the root value.",
        "whyItFails": "The Remainder Theorem requires evaluating at the value that makes the divisor zero.",
        "fix": "Set $x - r = 0$ first, then evaluate $P(r)$."
      },
      "quickCheck": {
        "prompt": "Find the remainder when $2x^2 - 5x + 7$ is divided by $x - 3$.",
        "answer": "10",
        "hint": "Evaluate the polynomial at $x = 3$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Synthetic Division of a Cubic",
      "intuition": "Synthetic division compresses long division into a row of coefficients and produces the quotient when the remainder is zero.",
      "workedExample": {
        "title": "Divide a cubic by a linear factor",
        "prompt": "Divide $P(x) = x^3 + 2x^2 - 3x - 10$ by $x - 2$ using synthetic division. Give the quotient polynomial.",
        "steps": [
          "Write coefficients in order: $1$, $2$, $-3$, $-10$.",
          "Bring down $1$, multiply by $2$, add, and repeat to get quotient coefficients $1$, $4$, $5$ with remainder $0$.",
          "The quotient has degree one less than the dividend."
        ],
        "answer": "x^2 + 4x + 5",
        "revealPrompt": "Reveal the quotient"
      },
      "commonTrap": {
        "title": "Sign of the divisor root",
        "wrongMove": "Using $-2$ as the synthetic division number for $x - 2$.",
        "whyItFails": "Synthetic division uses $r$ where the divisor is $x - r$, so the sign is already accounted for.",
        "fix": "For $x - 2$, use $2$; for $x + 2$, use $-2$."
      },
      "quickCheck": {
        "prompt": "Divide $x^3 - 4x^2 + 5x - 2$ by $x - 1$. Give the quotient polynomial.",
        "answer": "x^2 - 3x + 2",
        "hint": "Use synthetic division with the number one."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Factor Theorem and Unknown Parameters",
      "intuition": "The Factor Theorem says $x - r$ is a factor exactly when $P(r) = 0$, so setting that value to zero can solve for an unknown parameter.",
      "workedExample": {
        "title": "Find the parameter from a root",
        "prompt": "Find $k$ such that $x - 2$ divides $P(x) = x^3 - 3x^2 + 4x + k$.",
        "steps": [
          "By the Factor Theorem, require $P(2) = 0$.",
          "Substitute $x = 2$: $8 - 12 + 8 + k = 0$.",
          "Solve the resulting linear equation for $k$."
        ],
        "answer": "-4",
        "revealPrompt": "Reveal the value of k"
      },
      "commonTrap": {
        "title": "Forgetting to set the value to zero",
        "wrongMove": "Evaluating $P(r)$ and stopping without solving $P(r) = 0$.",
        "whyItFails": "Divisibility requires a zero remainder, not just any evaluated value.",
        "fix": "Set the evaluation equal to zero before solving for the parameter."
      },
      "quickCheck": {
        "prompt": "Find $k$ such that $x - 2$ divides $x^2 - 5x + k$.",
        "answer": "6",
        "hint": "Require the polynomial value at two to be zero."
      }
    }
  ],
  "binomial-probability-theorem": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Coefficient of $x^k$ in $(x + a)^n$",
      "intuition": "Choosing $k$ factors of $x$ leaves $n-k$ factors of $a$, and the number of choices is $\\binom{n}{k}$.",
      "workedExample": {
        "title": "Coefficient of $x^2$ in $(x + 3)^5$",
        "prompt": "Find the coefficient of $x^2$ in $(x + 3)^5$.",
        "steps": [
          "Use $\\binom{5}{2} a^{5-2}$ with $a = 3$.",
          "Compute $\\binom{5}{2} = 10$ and $3^3 = 27$.",
          "Multiply to get $270$."
        ],
        "answer": "270",
        "revealPrompt": "Reveal the coefficient"
      },
      "commonTrap": {
        "title": "Wrong exponent for $a$",
        "wrongMove": "Use $a^k$ instead of $a^{n-k}$.",
        "whyItFails": "The exponent of $a$ counts the factors not chosen as $x$.",
        "fix": "Subtract the power of $x$ from the total number of factors."
      },
      "quickCheck": {
        "prompt": "Find the coefficient of $x^3$ in $(x + 2)^4$.",
        "answer": "8",
        "hint": "Use $\\binom{4}{3} \\cdot 2^{1}$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Exact binomial probability",
      "intuition": "A specific sequence with $k$ successes has probability $p^k (1-p)^{n-k}$, and there are $\\binom{n}{k}$ such sequences.",
      "workedExample": {
        "title": "Probability of exactly two successes in four trials",
        "prompt": "Find $P(X = 2)$ when $n = 4$ and $p = \\frac{1}{2}$.",
        "steps": [
          "Use $\\binom{4}{2} p^2 (1-p)^2$.",
          "Compute $\\binom{4}{2} = 6$ and $p^2(1-p)^2 = \\frac{1}{16}$.",
          "Multiply to get $\\frac{6}{16} = \\frac{3}{8}$."
        ],
        "answer": "3/8",
        "revealPrompt": "Reveal the probability"
      },
      "commonTrap": {
        "title": "Swapped success and failure powers",
        "wrongMove": "Use $p^{n-k}(1-p)^k$.",
        "whyItFails": "The power of $p$ must equal the number of successes.",
        "fix": "Match each exponent to its own count."
      },
      "quickCheck": {
        "prompt": "Find $P(X = 1)$ when $n = 3$ and $p = \\frac{1}{3}$.",
        "answer": "4/9",
        "hint": "Use $\\binom{3}{1} \\cdot \\frac{1}{3} \\cdot \\left(\\frac{2}{3}\\right)^2$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Coefficient in $(ax + b)^n$",
      "intuition": "Choosing $k$ factors of $ax$ contributes $a^k x^k$, and the remaining factors contribute $b^{n-k}$.",
      "workedExample": {
        "title": "Coefficient of $x^2$ in $(2x + 3)^5$",
        "prompt": "Find the coefficient of $x^2$ in $(2x + 3)^5$.",
        "steps": [
          "Use $\\binom{5}{2} \\cdot 2^2 \\cdot 3^{5-2}$.",
          "Compute $\\binom{5}{2} = 10$, $2^2 = 4$, and $3^3 = 27$.",
          "Multiply to get $1080$."
        ],
        "answer": "1080",
        "revealPrompt": "Reveal the coefficient"
      },
      "commonTrap": {
        "title": "Swapped term powers",
        "wrongMove": "Use $a^{n-k} b^k$ instead of $a^k b^{n-k}$.",
        "whyItFails": "The power of $a$ must match the number of $x$ factors chosen.",
        "fix": "Tie each base to the count of its chosen factor."
      },
      "quickCheck": {
        "prompt": "Find the coefficient of $x^2$ in $(2x + 3)^4$.",
        "answer": "216",
        "hint": "Use $\\binom{4}{2} \\cdot 2^2 \\cdot 3^2$."
      }
    }
  ],
  "conditional-probability-bayes": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Conditional Probability from Counts",
      "intuition": "Once event B is known to have occurred, only outcomes inside B can happen, so B becomes the new total.",
      "workedExample": {
        "title": "Conditional probability from a contingency table",
        "prompt": "A class has thirty students. Sixteen students who passed a quiz also attended tutoring. Twenty students attended tutoring in total. Find $P(\\text{passed} \\mid \\text{tutoring})$ as a simplified fraction.",
        "steps": [
          "Identify the conditioning event: tutoring, with count twenty.",
          "Use $P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{16}{20}$.",
          "Simplify $\\frac{16}{20} = \\frac{4}{5}$."
        ],
        "answer": "4/5",
        "revealPrompt": "Restrict the denominator to the conditioning event, then simplify the ratio of counts."
      },
      "commonTrap": {
        "title": "Using the whole class as the denominator",
        "wrongMove": "Divide by the total number of students instead of the number in the conditioning event.",
        "whyItFails": "Conditioning means outcomes outside the given event are impossible, so they must be removed from the denominator.",
        "fix": "Make the count for the conditioning event the denominator."
      },
      "quickCheck": {
        "prompt": "If $P(A \\cap B) = \\frac{3}{10}$ and $P(B) = \\frac{3}{5}$, what is $P(A \\mid B)$?",
        "answer": "1/2",
        "hint": "Divide the joint probability by the probability of the conditioning event."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Dependent Draws Without Replacement",
      "intuition": "After a marble is drawn and not replaced, both the favorable count and the total count decrease for the next draw.",
      "workedExample": {
        "title": "Two red marbles without replacement",
        "prompt": "A bag has six red marbles and four blue marbles. Two marbles are drawn without replacement. Find the probability that both marbles are red as a simplified fraction.",
        "steps": [
          "First draw: $P(\\text{red}) = \\frac{6}{10}$.",
          "Given the first marble was red, five red marbles remain out of nine total: $P(\\text{red} \\mid \\text{red}) = \\frac{5}{9}$.",
          "Multiply dependent probabilities: $\\frac{6}{10} \\times \\frac{5}{9} = \\frac{30}{90} = \\frac{1}{3}$."
        ],
        "answer": "1/3",
        "revealPrompt": "Update both counts after the first draw, then multiply by the multiplication rule."
      },
      "commonTrap": {
        "title": "Keeping counts unchanged",
        "wrongMove": "Use $\\frac{6}{10} \\times \\frac{6}{10}$ for two draws without replacement.",
        "whyItFails": "The first marble stays removed, so the second draw has fewer red marbles and a smaller total.",
        "fix": "Decrease the favorable count and the total by one after a successful first draw."
      },
      "quickCheck": {
        "prompt": "A bag has four red and four blue marbles. Two are drawn without replacement. What is the probability both are red?",
        "answer": "3/14",
        "hint": "Multiply $\\frac{4}{8}$ by the updated second-draw fraction."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Bayes' Theorem",
      "intuition": "Bayes' theorem reverses the direction of conditioning by comparing how likely the evidence is under each hypothesis, weighted by prior probabilities.",
      "workedExample": {
        "title": "Reversing a test result",
        "prompt": "A condition occurs in one tenth of a population. A test detects the condition with probability $\\frac{3}{5}$ and gives a false positive with probability $\\frac{2}{5}$ when the condition is absent. Given a positive test, find the probability the person has the condition as a simplified fraction.",
        "steps": [
          "Write $P(H \\mid E) = \\frac{P(E \\mid H)P(H)}{P(E \\mid H)P(H) + P(E \\mid H^c)P(H^c)}$.",
          "Substitute: numerator $\\frac{3}{5} \\times \\frac{1}{10} = \\frac{3}{50}$ and complementary term $\\frac{2}{5} \\times \\frac{9}{10} = \\frac{18}{50}$.",
          "Compute $\\frac{3/50}{3/50 + 18/50} = \\frac{3}{21} = \\frac{1}{7}$."
        ],
        "answer": "1/7",
        "revealPrompt": "Weight each likelihood by its prior, then divide the hypothesis term by the total probability of the evidence."
      },
      "commonTrap": {
        "title": "Reporting the detection rate as the answer",
        "wrongMove": "Answer $\\frac{3}{5}$ after seeing a positive test.",
        "whyItFails": "The detection rate is $P(E \\mid H)$, not the reversed probability $P(H \\mid E)$ requested.",
        "fix": "Use Bayes' theorem to reverse the conditioning and include false positives."
      },
      "quickCheck": {
        "prompt": "If $P(E \\mid H) = \\frac{2}{3}$, $P(H) = \\frac{1}{3}$, $P(E \\mid H^c) = \\frac{1}{4}$, and $P(H^c) = \\frac{2}{3}$, what is $P(H \\mid E)$?",
        "answer": "4/7",
        "hint": "Form the numerator and denominator from likelihood times prior for both cases."
      }
    }
  ],
  "conic-sections": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Parabola Focus",
      "intuition": "A parabola opens around its vertex, and the focus sits $p$ units from the vertex in the opening direction.",
      "workedExample": {
        "title": "Focus from standard form",
        "prompt": "For the parabola $(x - 2)^2 = 12(y + 1)$, find the focus as an ordered pair.",
        "steps": [
          "Write $4p = 12$, so $p = 3$.",
          "The vertex is $(2, -1)$.",
          "Move up by $p$ to get the focus $(2, 2)$."
        ],
        "answer": "(2, 2)",
        "revealPrompt": "Reveal the focus"
      },
      "commonTrap": {
        "title": "Using $4p$ as $p$",
        "wrongMove": "Treating the coefficient of $y$ as $p$ itself.",
        "whyItFails": "The standard form uses $4p$, so divide by four first.",
        "fix": "Solve $4p = 12$ before shifting from the vertex."
      },
      "quickCheck": {
        "prompt": "For the parabola $(x + 1)^2 = -8(y - 3)$, find the focus as an ordered pair.",
        "answer": "(-1, 1)",
        "hint": "The negative sign means the parabola opens downward."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Ellipse Focal Distance",
      "intuition": "An ellipse has a larger semiaxis $a$ and smaller semiaxis $b$, and the focal distance satisfies $c^2 = a^2 - b^2$.",
      "workedExample": {
        "title": "Focal distance from semiaxes",
        "prompt": "For the ellipse $\\frac{x^2}{25} + \\frac{y^2}{16} = 1$, find the focal distance $c$.",
        "steps": [
          "Identify $a = 5$ and $b = 4$.",
          "Compute $c^2 = 25 - 16 = 9$.",
          "Take the positive square root to get $c = 3$."
        ],
        "answer": "3",
        "revealPrompt": "Reveal focal distance"
      },
      "commonTrap": {
        "title": "Adding instead of subtracting",
        "wrongMove": "Using $c^2 = a^2 + b^2$ for an ellipse.",
        "whyItFails": "The plus sign belongs to hyperbolas, not ellipses.",
        "fix": "Subtract the smaller squared semiaxis from the larger one."
      },
      "quickCheck": {
        "prompt": "For the ellipse with $a = 13$ and $b = 5$, find the eccentricity $c/a$ as a simplified fraction.",
        "answer": "12/13",
        "hint": "First find $c$ from $a^2 - b^2$, then divide by $a$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Hyperbola Center and Asymptotes",
      "intuition": "Completing the square moves a hyperbola to standard form, and its asymptotes have slopes $\\pm b/a$.",
      "workedExample": {
        "title": "Center from general form",
        "prompt": "Find the center of $9x^2 - 4y^2 - 36x + 8y - 4 = 0$ as an ordered pair.",
        "steps": [
          "Group terms: $9(x^2 - 4x) - 4(y^2 - 2y) - 4 = 0$.",
          "Complete squares to get $9(x-2)^2 - 4(y-1)^2 = 36$.",
          "Read the center from $(h, k)$ as $(2, 1)$."
        ],
        "answer": "(2, 1)",
        "revealPrompt": "Reveal center"
      },
      "commonTrap": {
        "title": "Forgetting to divide by nine and four",
        "wrongMove": "Reading the center before normalizing coefficients.",
        "whyItFails": "The standard form requires leading coefficients of one after factoring.",
        "fix": "Complete squares, then divide through by the constant term."
      },
      "quickCheck": {
        "prompt": "For the hyperbola $\\frac{x^2}{25} - \\frac{y^2}{16} = 1$, find the positive asymptote slope as a simplified fraction.",
        "answer": "4/5",
        "hint": "The positive slope is $b$ divided by $a$."
      }
    }
  ],
  "law-of-sines-cosines": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Triangle Area with Included Angle",
      "intuition": "Place one side horizontally and drop a perpendicular from the far endpoint; the height is the other side times the sine of the included angle. That gives $A = \\frac{1}{2}ab\\sin C$ for any included angle.",
      "workedExample": {
        "title": "Area at sixty degrees",
        "prompt": "Find the area of a triangle with sides $a = 6$, $b = 8$, and included angle $C = 60^\\circ$.",
        "steps": [
          "Use $A = \\frac{1}{2}ab\\sin C$.",
          "Substitute $\\sin 60^\\circ = \\frac{\\sqrt{3}}{2}$.",
          "Compute $A = \\frac{1}{2} \\cdot 6 \\cdot 8 \\cdot \\frac{\\sqrt{3}}{2} = 12\\sqrt{3}$.",
          "The exact area is $12\\sqrt{3}$ square units."
        ],
        "answer": "12*sqrt(3)",
        "revealPrompt": "Reveal the exact area"
      },
      "commonTrap": {
        "title": "Missing one-half factor",
        "wrongMove": "Multiply the two sides by the sine value without halving.",
        "whyItFails": "The product gives a parallelogram area, not the triangle formed by half of that base-height rectangle.",
        "fix": "Always include the factor $\\frac{1}{2}$ before multiplying by $ab\\sin C$."
      },
      "quickCheck": {
        "prompt": "Find the area of a triangle with sides $a = 4$, $b = 10$, and included angle $C = 30^\\circ$.",
        "answer": "10",
        "hint": "Use $\\sin 30^\\circ = \\frac{1}{2}$ in $A = \\frac{1}{2}ab\\sin C$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Law of Cosines for Sides and Angles",
      "intuition": "For a right triangle, $c^2 = a^2 + b^2$. Tilting one side changes the projection, and the correction term $-2ab\\cos C$ captures exactly how much the included angle adds or subtracts.",
      "workedExample": {
        "title": "Cosine from three sides",
        "prompt": "A triangle has sides $a = 5$, $b = 6$, and opposite side $c = 7$. Find $\\cos C$.",
        "steps": [
          "Use $c^2 = a^2 + b^2 - 2ab\\cos C$.",
          "Substitute the side lengths: $49 = 25 + 36 - 60\\cos C$.",
          "Solve to get $\\cos C = \\frac{12}{60} = \\frac{1}{5}$.",
          "The exact cosine value is $\\frac{1}{5}$."
        ],
        "answer": "1/5",
        "revealPrompt": "Reveal the exact cosine value"
      },
      "commonTrap": {
        "title": "Sign reversal for obtuse angles",
        "wrongMove": "Use a positive cosine value when the included angle is obtuse.",
        "whyItFails": "Cosine is negative past a right angle, so the minus sign in the formula becomes an addition.",
        "fix": "Check whether the angle is acute or obtuse before deciding the sign of the correction term."
      },
      "quickCheck": {
        "prompt": "Find $c$ when $a = 4$, $b = 6$, and included angle $C = 60^\\circ$.",
        "answer": "2*sqrt(7)",
        "hint": "Use $\\cos 60^\\circ = \\frac{1}{2}$ in $c^2 = a^2 + b^2 - 2ab\\cos C$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Law of Sines Proportions",
      "intuition": "Each side is proportional to the sine of the angle across from it, as in $\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$. Scaling by a ratio of special sine values moves from a known side to an unknown side.",
      "workedExample": {
        "title": "Unknown side from a sine ratio",
        "prompt": "A triangle has side $b = 5$ opposite $B = 60^\\circ$, and side $a$ opposite $A = 30^\\circ$. Find $a$.",
        "steps": [
          "Use $\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$, so $a = b \\cdot \\frac{\\sin A}{\\sin B}$.",
          "Substitute the special angles: $a = 5 \\cdot \\frac{\\sin 30^\\circ}{\\sin 60^\\circ} = 5 \\cdot \\frac{1/2}{\\sqrt{3}/2} = \\frac{5}{\\sqrt{3}}$.",
          "Rationalize the denominator to get $a = \\frac{5\\sqrt{3}}{3}$."
        ],
        "answer": "5*sqrt(3)/3",
        "revealPrompt": "Reveal the exact side length"
      },
      "commonTrap": {
        "title": "Reversed sine ratio",
        "wrongMove": "Divide by the known angle sine and multiply by the unknown angle sine in reverse order.",
        "whyItFails": "The proportion requires each side to stay paired with the sine of its own opposite angle.",
        "fix": "Write $\\frac{a}{\\sin A} = \\frac{b}{\\sin B}$ first, then solve for the unknown side."
      },
      "quickCheck": {
        "prompt": "A triangle has side $b = 6$ opposite $B = 45^\\circ$, and side $a$ opposite $A = 30^\\circ$. Find $a$.",
        "answer": "3*sqrt(2)",
        "hint": "Use $a = 6 \\cdot \\frac{\\sin 30^\\circ}{\\sin 45^\\circ}$ with $\\sin 30^\\circ = \\frac{1}{2}$ and $\\sin 45^\\circ = \\frac{\\sqrt{2}}{2}$."
      }
    }
  ],
  "parametric-polar-curves": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Convert Polar Coordinates to Cartesian Coordinates",
      "intuition": "A polar point gives distance from the origin and direction from the positive x-axis. Multiply the radius by cosine for the horizontal part and by sine for the vertical part.",
      "workedExample": {
        "title": "Convert (3, pi/3)",
        "prompt": "Convert the polar point with radius 3 and angle pi/3 to Cartesian coordinates.",
        "steps": [
          "Use $x = r \\cos(\\theta)$ and $y = r \\sin(\\theta)$.",
          "Substitute $r = 3$ and $\\theta = \\pi/3$.",
          "Evaluate $\\cos(\\pi/3) = 1/2$ and $\\sin(\\pi/3) = \\sqrt{3}/2$.",
          "Compute $x = 3 \\cdot 1/2 = 3/2$ and $y = 3 \\cdot \\sqrt{3}/2$."
        ],
        "answer": "(3/2, 3*sqrt(3)/2)",
        "revealPrompt": "Reveal the Cartesian ordered pair."
      },
      "commonTrap": {
        "title": "Swapping cosine and sine",
        "wrongMove": "Using sine for x and cosine for y.",
        "whyItFails": "Cosine gives the horizontal component and sine gives the vertical component.",
        "fix": "Remember x uses cos and y uses sin."
      },
      "quickCheck": {
        "prompt": "Convert the polar point with radius 4 and angle pi/6 to Cartesian coordinates.",
        "answer": "(2*sqrt(3), 2)",
        "hint": "Use cos(pi/6) = sqrt(3)/2 and sin(pi/6) = 1/2."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Eliminate the Parameter",
      "intuition": "Solve one parametric equation for t in terms of x, then substitute that expression into the equation for y. This produces an ordinary equation relating x and y.",
      "workedExample": {
        "title": "Eliminate t from x = 2t + 1 and y = 2t + 3",
        "prompt": "Given $x = 2t + 1$ and $y = 2t + 3$, eliminate t and write y as a function of x.",
        "steps": [
          "Solve the first equation for t: $t = (x - 1)/2$.",
          "Substitute into the second equation: $y = 2((x - 1)/2) + 3$.",
          "Simplify to $y = x - 1 + 3$.",
          "The resulting equation is $y = x + 2$."
        ],
        "answer": "y = x + 2",
        "revealPrompt": "Reveal the eliminated equation."
      },
      "commonTrap": {
        "title": "Substituting incorrectly",
        "wrongMove": "Replacing t with x instead of solving for t first.",
        "whyItFails": "The parameter must be isolated before substitution.",
        "fix": "Solve for t in terms of x, then substitute that whole expression."
      },
      "quickCheck": {
        "prompt": "Given x = 2t and y = t^2 + 4, eliminate t and write y as a function of x.",
        "answer": "y = x^2/4 + 4",
        "hint": "First write t = x/2, then substitute into y."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Parametric Slope at a Point",
      "intuition": "For parametric curves, slope is not dy/dx computed directly from the two formulas. Compute dy/dt and dx/dt separately, evaluate both at the given parameter value, then divide.",
      "workedExample": {
        "title": "Slope for x = 2t^2 - 1 and y = 3t^3 + 1 at t = 2",
        "prompt": "Find dy/dx when t = 2 for $x = 2t^2 - 1$ and $y = 3t^3 + 1$.",
        "steps": [
          "Compute $dx/dt = 4t$ and $dy/dt = 9t^2$.",
          "Evaluate at $t = 2$: $dx/dt = 8$ and $dy/dt = 36$.",
          "Divide: $dy/dx = (dy/dt)/(dx/dt) = 36/8$.",
          "Simplify to $9/2$."
        ],
        "answer": "9/2",
        "revealPrompt": "Reveal the parametric slope."
      },
      "commonTrap": {
        "title": "Differentiating y with respect to x directly",
        "wrongMove": "Treating t as if it were x.",
        "whyItFails": "Both coordinates depend on t, so derivatives must be taken with respect to t first.",
        "fix": "Form the ratio (dy/dt) / (dx/dt) and evaluate at the given t."
      },
      "quickCheck": {
        "prompt": "Find dy/dx when t = 3 for x = 2t^2 + 1 and y = t^3 - 2.",
        "answer": "9/4",
        "hint": "Compute dx/dt = 4t and dy/dt = 3t^2, then evaluate at t = 3."
      }
    }
  ],
  "expected-value-variance": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Expected Value of a Discrete Distribution",
      "intuition": "Multiply each outcome by its probability and add the results to get the long-run average.",
      "workedExample": {
        "title": "Three-outcome average",
        "prompt": "A random variable takes values $0$, $2$, and $4$ with probabilities $\\frac{1}{2}$, $\\frac{1}{3}$, and $\\frac{1}{6}$. Find $E[X]$.",
        "steps": [
          "Multiply each value by its probability.",
          "Add the three products.",
          "Simplify the resulting fraction."
        ],
        "answer": "11/6",
        "revealPrompt": "Reveal the weighted sum to check your fraction."
      },
      "commonTrap": {
        "title": "Averaging values without weights",
        "wrongMove": "Adding the values and dividing by the number of outcomes.",
        "whyItFails": "Outcomes with larger probabilities should influence the average more strongly.",
        "fix": "Weight every outcome by its probability before adding."
      },
      "quickCheck": {
        "prompt": "Values $0$ and $4$ occur with probabilities $\\frac{1}{3}$ and $\\frac{2}{3}$. Find $E[X]$.",
        "answer": "8/3",
        "hint": "Weight the nonzero value by its probability."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Linearity and Binomial Moments",
      "intuition": "Expectation distributes over sums and constants, and a binomial count has mean and variance determined by trials and success probability.",
      "workedExample": {
        "title": "Binomial variance",
        "prompt": "For a binomial distribution with $n = 8$ trials and success probability $p = \\frac{1}{4}$, find $\\mathrm{Var}(X)$.",
        "steps": [
          "Use $\\mathrm{Var}(X) = np(1-p)$.",
          "Substitute $p = \\frac{1}{4}$ and $1-p = \\frac{3}{4}$.",
          "Multiply to obtain a simplified fraction."
        ],
        "answer": "3/2",
        "revealPrompt": "Reveal the binomial variance calculation."
      },
      "commonTrap": {
        "title": "Using the mean formula for variance",
        "wrongMove": "Reporting $np$ as the variance.",
        "whyItFails": "Variance also includes the failure probability factor $1-p$.",
        "fix": "Multiply $np$ by $1-p$ for binomial variance."
      },
      "quickCheck": {
        "prompt": "Find $E[3X - 2Y + 4]$ when $E[X] = 5$ and $E[Y] = 2$.",
        "answer": "15",
        "hint": "Apply linearity term by term."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Variance from Squared Outcomes and Scaling",
      "intuition": "Variance can be computed from the mean of squares minus the squared mean, and scaling multiplies variance by the squared scale factor.",
      "workedExample": {
        "title": "Shifted and scaled variance",
        "prompt": "A random variable takes values $0$ and $3$ each with probability $\\frac{1}{2}$. Find $\\mathrm{Var}(2X + 1)$.",
        "steps": [
          "Compute $E[X] = \\frac{3}{2}$ and $E[X^2] = \\frac{9}{2}$.",
          "Find $\\mathrm{Var}(X) = \\frac{9}{4}$.",
          "Apply $\\mathrm{Var}(2X + 1) = 4\\mathrm{Var}(X)$."
        ],
        "answer": "9",
        "revealPrompt": "Reveal the scaling calculation."
      },
      "commonTrap": {
        "title": "Letting a shift change variance",
        "wrongMove": "Adding the constant to the variance.",
        "whyItFails": "A constant shift moves every outcome and the mean together, leaving deviations unchanged.",
        "fix": "Ignore additive constants in variance and square only the multiplier."
      },
      "quickCheck": {
        "prompt": "If $\\mathrm{Var}(X) = \\frac{5}{4}$, find $\\mathrm{Var}(2X)$.",
        "answer": "5",
        "hint": "Square the multiplier before applying it."
      }
    }
  ],
  "logic-sets-proofs": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Two-Set Inclusion-Exclusion and Power Sets",
      "intuition": "When two sets overlap, adding their sizes counts the shared part twice, so subtract it once. A power set doubles with each new element because each subset either includes it or not.",
      "workedExample": {
        "title": "Union of Two Clubs",
        "prompt": "A class has $28$ students in chess club and $22$ in art club. If $9$ students are in both clubs, how many students are in at least one club?",
        "steps": [
          "Add the two club sizes: $28 + 22 = 50$.",
          "Subtract the overlap counted twice: $50 - 9 = 41$.",
          "The union has $41$ students."
        ],
        "answer": "41",
        "revealPrompt": "Reveal the inclusion-exclusion calculation"
      },
      "commonTrap": {
        "title": "Forgetting the Overlap Correction",
        "wrongMove": "Adding the two set sizes and stopping there.",
        "whyItFails": "Elements in both sets are counted twice, so the total is too large.",
        "fix": "Subtract the size of the intersection exactly once."
      },
      "quickCheck": {
        "prompt": "A set has $5$ elements. How many subsets does it have?",
        "answer": "32",
        "hint": "Use $2^n$ for a power set."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Three-Set Inclusion-Exclusion",
      "intuition": "For three sets, add the singles, subtract each pairwise overlap, then add back the triple overlap because it was removed once too many times.",
      "workedExample": {
        "title": "Multiples Up to a Bound",
        "prompt": "How many integers from $1$ to $30$ inclusive are divisible by $2$, $3$, or $5$?",
        "steps": [
          "Count singles: $\\lfloor 30/2 \\rfloor = 15$, $\\lfloor 30/3 \\rfloor = 10$, and $\\lfloor 30/5 \\rfloor = 6$.",
          "Subtract pairwise overlaps for multiples of $6$, $10$, and $15$: $5 + 3 + 2 = 10$.",
          "Add back the triple overlap for multiples of $30$: $1$. The total is $15 + 10 + 6 - 10 + 1 = 22$."
        ],
        "answer": "22",
        "revealPrompt": "Reveal the three-set count"
      },
      "commonTrap": {
        "title": "Dropping the Triple Overlap",
        "wrongMove": "Subtracting pairwise overlaps but never adding back the triple intersection.",
        "whyItFails": "The triple overlap is subtracted in each pairwise term, leaving it undercounted.",
        "fix": "Add the triple intersection once at the end."
      },
      "quickCheck": {
        "prompt": "Sets $A$, $B$, and $C$ have sizes $10$, $8$, and $6$. Pairwise intersections have sizes $3$, $2$, and $2$, and the triple intersection has size $1$. Find $|A \\cup B \\cup C|$.",
        "answer": "18",
        "hint": "Add singles, subtract pairwise intersections, then add the triple intersection."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Induction Sums and Telescoping",
      "intuition": "To prove a sum formula by induction, verify it for the first case, then assume it holds for $n$ and show the extra term leads exactly to the formula for $n+1$.",
      "workedExample": {
        "title": "Sum of Squares Formula Check",
        "prompt": "Using $\\sum_{k=1}^n k^2 = \\frac{n(n+1)(2n+1)}{6}$, evaluate the sum for $n = 4$.",
        "steps": [
          "Substitute $n = 4$: $\\frac{4 \\cdot 5 \\cdot 9}{6}$.",
          "Multiply: $4 \\cdot 5 \\cdot 9 = 180$.",
          "Divide by $6$ to get $30$."
        ],
        "answer": "30",
        "revealPrompt": "Reveal the closed-form evaluation"
      },
      "commonTrap": {
        "title": "Checking Only the Base Case",
        "wrongMove": "Verifying the formula once and declaring it proved.",
        "whyItFails": "A single case does not show the pattern persists for every larger value.",
        "fix": "Also prove the induction step from $n$ to $n+1$."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\sum_{k=1}^{5} (3k + 2)$ using $\\sum k = \\frac{n(n+1)}{2}$.",
        "answer": "55",
        "hint": "Compute $3$ times the triangular sum plus $2$ repeated for each term."
      }
    }
  ],
  "modular-arithmetic-number-theory": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Least Nonnegative Residues",
      "intuition": "Every integer falls into one residue class modulo $m$, represented by the smallest nonnegative member.",
      "workedExample": {
        "title": "Sum of a negative and a positive integer modulo six",
        "prompt": "Find $(-19 + 27) \\bmod 6$.",
        "steps": [
          "Add first: $-19 + 27 = 8$.",
          "Divide by $6$: $8 = 6 + 2$.",
          "The least nonnegative residue is $2$."
        ],
        "answer": "2",
        "revealPrompt": "Add, then subtract multiples of the modulus until the result lies between zero and the modulus."
      },
      "commonTrap": {
        "title": "Keeping a negative remainder",
        "wrongMove": "Reporting $-4$ for $-19 \\bmod 6$ instead of adding the modulus.",
        "whyItFails": "Canonical residues must satisfy $0 \\le r < m$.",
        "fix": "Add $m$ repeatedly until the residue is nonnegative."
      },
      "quickCheck": {
        "prompt": "Find $(-23 + 18) \\bmod 7$.",
        "answer": "2",
        "hint": "First simplify $-23 + 18$, then add multiples of seven to reach the canonical range."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Modular Exponentiation and Cycles",
      "intuition": "Powers modulo $m$ repeat in cycles, so reduce the base first and use Fermat's Little Theorem when $m$ is prime and the base is not divisible by $m$.",
      "workedExample": {
        "title": "A power of two modulo five",
        "prompt": "Compute $2^7 \\bmod 5$.",
        "steps": [
          "Reduce the base: $2 \\bmod 5 = 2$.",
          "Use the cycle $2, 4, 3, 1$ for powers one through four.",
          "Since $7 = 4 + 3$, $2^7 \\equiv 2^3 = 8 \\equiv 3 \\pmod 5$."
        ],
        "answer": "3",
        "revealPrompt": "Find the cycle length, reduce the exponent modulo that length, then evaluate the smaller power."
      },
      "commonTrap": {
        "title": "Reducing the exponent by the modulus blindly",
        "wrongMove": "Replacing $2^7 \\bmod 5$ with $2^{7 \\bmod 5} = 2^2$.",
        "whyItFails": "The exponent cycle length is not always the modulus; for prime modulus it divides $m-1$ when Fermat applies.",
        "fix": "Use the observed cycle or Fermat's Little Theorem, not $k \\bmod m$, unless the cycle length is $m$."
      },
      "quickCheck": {
        "prompt": "Compute $3^8 \\bmod 5$.",
        "answer": "1",
        "hint": "List powers of three modulo five until the pattern repeats."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Modular Inverses and Linear Congruences",
      "intuition": "When $\\gcd(a,m)=1$, the Extended Euclidean Algorithm gives an inverse of $a$ modulo $m$, turning $ax \\equiv b \\pmod m$ into $x \\equiv a^{-1}b \\pmod m$.",
      "workedExample": {
        "title": "Solving a linear congruence modulo eleven",
        "prompt": "Solve $4x \\equiv 7 \\pmod{11}$ for $0 \\le x < 11$.",
        "steps": [
          "Find the inverse of four modulo eleven: $4 \\cdot 3 = 12 \\equiv 1 \\pmod{11}$, so $4^{-1} \\equiv 3$.",
          "Multiply both sides by three: $x \\equiv 3 \\cdot 7 = 21 \\pmod{11}$.",
          "Reduce: $21 \\bmod 11 = 10$."
        ],
        "answer": "10",
        "revealPrompt": "Invert the coefficient first, multiply by the right-hand side, then reduce to the canonical range."
      },
      "commonTrap": {
        "title": "Inverting the wrong side",
        "wrongMove": "Computing $4 \\cdot 7^{-1} \\bmod 11$ instead of $4^{-1} \\cdot 7 \\bmod 11$.",
        "whyItFails": "The coefficient must be isolated, so its inverse multiplies the right-hand side.",
        "fix": "Multiply by the inverse of the coefficient only."
      },
      "quickCheck": {
        "prompt": "Solve $3x \\equiv 9 \\pmod{10}$ for $0 \\le x < 10$.",
        "answer": "3",
        "hint": "The inverse of three modulo ten is seven; multiply nine by seven and reduce modulo ten."
      }
    }
  ]
};
