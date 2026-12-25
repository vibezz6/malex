import type { KnowledgePointSpec } from "../types";

export type NodeKnowledgePoints = [KnowledgePointSpec, KnowledgePointSpec, KnowledgePointSpec];

export const KP_UNITS_4_TO_6: Readonly<Record<string, NodeKnowledgePoints>> = {
  "exponents-roots": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Squares and Square Roots as Inverses",
      "intuition": "Squaring and taking a square root undo each other for nonnegative numbers: if $4^2 = 16$, then $\\sqrt{16} = 4$.",
      "workedExample": {
        "title": "Pair a square with its root",
        "prompt": "Evaluate $5^2$ and $\\sqrt{25}$.",
        "steps": [
          "$5^2 = 5 \\cdot 5 = 25$.",
          "$\\sqrt{25} = 5$ because $5^2 = 25$."
        ],
        "answer": "25 and 5",
        "revealPrompt": "What number squared gives 25?"
      },
      "commonTrap": {
        "title": "Confusing $3^2$ with $3 \\cdot 2$",
        "wrongMove": "Answering $3^2 = 6$ by multiplying the base by the exponent.",
        "whyItFails": "The exponent counts repeated multiplication of the base, so $3^2 = 3 \\cdot 3 = 9$, not $3 \\cdot 2$.",
        "fix": "Expand the power first: $3^2 = 3 \\cdot 3 = 9$."
      },
      "quickCheck": {
        "prompt": "Evaluate $\\sqrt{36}$.",
        "answer": "6",
        "hint": "Find the whole number whose square is $36$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Evaluate Powers and Roots Together",
      "intuition": "Evaluate each power and each square root separately first, then combine the results.",
      "workedExample": {
        "title": "Evaluate powers and roots together",
        "prompt": "Evaluate $3^3 + \\sqrt{64}$.",
        "steps": [
          "$3^3 = 3 \\times 3 \\times 3 = 27$.",
          "$\\sqrt{64} = 8$ because $8^2 = 64$.",
          "Add: $27 + 8 = 35$."
        ],
        "answer": "35",
        "revealPrompt": "Compute $3^3$ and $\\sqrt{64}$ separately before adding."
      },
      "commonTrap": {
        "title": "Adding before evaluating powers",
        "wrongMove": "Adding $3 + 64$ first in $3^3 + \\sqrt{64}$.",
        "whyItFails": "Powers and roots are evaluated before addition, so the terms must be reduced to $27$ and $8$ first.",
        "fix": "Evaluate $3^3 = 27$ and $\\sqrt{64} = 8$, then add to get $35$."
      },
      "quickCheck": {
        "prompt": "Evaluate $2^3 + \\sqrt{121}$.",
        "answer": "19",
        "hint": "Compute $2^3$ and find what squared equals $121$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Signed Bases, Subtraction, and Reverse Exponents",
      "intuition": "Parentheses control whether the negative sign is part of the base. Even powers of a negative base are positive, odd powers stay negative, and a known power can be reversed to find its exponent.",
      "workedExample": {
        "title": "Signed cube plus root",
        "prompt": "Evaluate $(-2)^3 + \\sqrt{49}$.",
        "steps": [
          "$( -2)^3 = (-2) \\cdot (-2) \\cdot (-2) = -8$.",
          "$\\sqrt{49} = 7$ because $7^2 = 49$.",
          "Add: $-8 + 7 = -1$."
        ],
        "answer": "-1",
        "revealPrompt": "The exponent 3 is odd, so the negative sign survives in $(-2)^3$."
      },
      "commonTrap": {
        "title": "Treating $-3^2$ as $(-3)^2$",
        "wrongMove": "Answering $-3^2 = 9$ by squaring $-3$.",
        "whyItFails": "Without parentheses, the exponent applies only to $3$, so $-3^2 = -(3 \\cdot 3) = -9$, while $(-3)^2 = 9$.",
        "fix": "Check for parentheses first: $(-3)^2 = 9$ but $-3^2 = -9$."
      },
      "quickCheck": {
        "prompt": "Find $n$ such that $3^n = 27$.",
        "answer": "3",
        "hint": "Write $27$ as repeated multiplication by $3$."
      }
    }
  ],
  "scientific-notation": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Whole-number powers of 10",
      "intuition": "A whole-number coefficient times $10^n$ appends $n$ zeros.",
      "workedExample": {
        "title": "Expand a whole-number power of 10",
        "prompt": "Write $3 \\times 10^{2}$ as a whole number.",
        "steps": [
          "Exponent $+2$ moves the decimal $2$ places right.",
          "$3 \\to 30 \\to 300$."
        ],
        "answer": "300",
        "revealPrompt": "Move the decimal point $2$ places to the right."
      },
      "commonTrap": {
        "title": "Appending the wrong number of zeros",
        "wrongMove": "Writing $3 \\times 10^{2}$ as $30$ by shifting only once.",
        "whyItFails": "The exponent counts every shift, so $10^{2}$ requires two shifts.",
        "fix": "Count one zero for each power of $10$."
      },
      "quickCheck": {
        "prompt": "Write $5 \\times 10^{1}$ as a whole number.",
        "answer": "50",
        "hint": "Move the decimal point $1$ place to the right."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Expand decimal coefficients",
      "intuition": "Shift the decimal in a coefficient such as $4.2$ by $n$ places, padding with zeros if needed.",
      "workedExample": {
        "title": "Expand a decimal coefficient",
        "prompt": "Write $4.2 \\times 10^{4}$ as a standard whole number.",
        "steps": [
          "Exponent $+4$ moves the decimal $4$ places right.",
          "$4.2 \\to 42 \\to 420 \\to 4200 \\to 42000$."
        ],
        "answer": "42000",
        "revealPrompt": "Move the decimal point $4$ places to the right."
      },
      "commonTrap": {
        "title": "Dropping the decimal digit",
        "wrongMove": "Writing $4.2 \\times 10^{4}$ as $40000$ by treating it as $4 \\times 10^{4}$.",
        "whyItFails": "The digit $2$ must move with the decimal point before zeros are added.",
        "fix": "Shift the entire coefficient first, then pad with zeros."
      },
      "quickCheck": {
        "prompt": "Write $2.2 \\times 10^{4}$ as a standard whole number.",
        "answer": "22000",
        "hint": "Move the decimal point $4$ places to the right."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Larger exponents and reverse conversion",
      "intuition": "Larger positive exponents require more shifts, and converting back requires counting shifts from the original decimal position.",
      "workedExample": {
        "title": "Expand a larger power of 10",
        "prompt": "Write $9.3 \\times 10^{5}$ as a whole number.",
        "steps": [
          "Exponent $+5$ moves the decimal $5$ places right.",
          "$9.3 \\to 93 \\to 930 \\to 9300 \\to 93000 \\to 930000$."
        ],
        "answer": "930000",
        "revealPrompt": "The decimal in $9.3$ moves $5$ places to the right."
      },
      "commonTrap": {
        "title": "Miscounting shifts on larger exponents",
        "wrongMove": "Writing $9.3 \\times 10^{5}$ as $93000$ by shifting only $4$ places.",
        "whyItFails": "The exponent $5$ requires five shifts, not four.",
        "fix": "Count each shift explicitly until the exponent is exhausted."
      },
      "quickCheck": {
        "prompt": "What is the exponent $n$ when $65,000 = 6.5 \\times 10^n$?",
        "answer": "n = 4",
        "hint": "Move the decimal from the end of $65,000$ left to $6.5$."
      }
    }
  ],
  "algebra-expressions": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Substitute and add",
      "intuition": "A variable is a placeholder. Replace it with the given number, then perform the remaining operation.",
      "workedExample": {
        "title": "Evaluate a sum",
        "prompt": "Evaluate $x + 8$ when $x = 3$.",
        "steps": [
          "Substitute $x = 3$: $3 + 8$.",
          "$3 + 8 = 11$."
        ],
        "answer": "11",
        "revealPrompt": "Replace $x$ with $3$, then add $8$."
      },
      "commonTrap": {
        "title": "Adding before substituting",
        "wrongMove": "Trying to combine $x$ and $8$ before a value is given.",
        "whyItFails": "The expression has no numerical value until $x$ is replaced.",
        "fix": "Substitute first, then calculate."
      },
      "quickCheck": {
        "prompt": "Evaluate $x + 5$ when $x = 4$.",
        "answer": "9",
        "hint": "Replace $x$ with $4$, then add $5$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Multiply before adding or subtracting",
      "intuition": "After substitution, multiplication comes before addition and subtraction under PEMDAS.",
      "workedExample": {
        "title": "Evaluate a two-term expression",
        "prompt": "Evaluate $3x + 8$ when $x = 6$.",
        "steps": [
          "Substitute $x = 6$: $3(6) + 8$.",
          "Multiply first: $18 + 8 = 26$."
        ],
        "answer": "26",
        "revealPrompt": "Plug $6$ in for $x$, multiply by $3$ first, then add $8$."
      },
      "commonTrap": {
        "title": "Adding before multiplying",
        "wrongMove": "Computing $6 + 8$ before multiplying by $3$.",
        "whyItFails": "Multiplication has higher precedence than addition.",
        "fix": "Multiply the coefficient by the substituted value first."
      },
      "quickCheck": {
        "prompt": "Evaluate $4x - 7$ when $x = 5$.",
        "answer": "13",
        "hint": "Substitute $5$, multiply by $4$ first, then subtract $7$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Square first and handle negatives safely",
      "intuition": "Square the substituted value before multiplying by a coefficient, and use parentheses around negative values.",
      "workedExample": {
        "title": "Evaluate a squared term",
        "prompt": "Evaluate $5x^2 - 63$ when $x = 6$.",
        "steps": [
          "Square first: $6^2 = 36$, so $5x^2 = 5 \\times 36 = 180$.",
          "$180 - 63 = 117$."
        ],
        "answer": "117",
        "revealPrompt": "Square $6$ before multiplying by $5$, then subtract $63$."
      },
      "commonTrap": {
        "title": "Squaring a negative as negative",
        "wrongMove": "Computing $(-3)^2$ as $-9$.",
        "whyItFails": "Squaring a negative number gives a positive result.",
        "fix": "Use parentheses and square the whole value: $(-3)^2 = 9$."
      },
      "quickCheck": {
        "prompt": "Evaluate $2x^2 - 5$ when $x = -3$.",
        "answer": "13",
        "hint": "Square $-3$ first, multiply by $2$, then subtract $5$."
      }
    }
  ],
  "like-terms-distributive": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Combine Like Terms Only",
      "intuition": "Like terms share the same variable and power. Add only the coefficients and keep the variable: $2x + 5x = 7x$. Never add the variable letters.",
      "workedExample": {
        "title": "Combine two like terms",
        "prompt": "Simplify $2x + 5x$.",
        "steps": [
          "Both terms have the same variable, $x$, so they are like terms.",
          "Add coefficients: $2 + 5 = 7$.",
          "Keep one $x$: $2x + 5x = 7x$."
        ],
        "answer": "7x",
        "revealPrompt": "Predict: do you add the coefficients or add the $x$'s?"
      },
      "commonTrap": {
        "title": "Adding the variables",
        "wrongMove": "Writing $2x + 5x = 7x^2$ or $7xx$.",
        "whyItFails": "The variable is not added. Only the coefficients combine, and the variable stays as $x$ to the same power.",
        "fix": "Add the numbers in front, then copy the variable once."
      },
      "quickCheck": {
        "prompt": "Simplify $9x - 4x$.",
        "answer": "5x",
        "hint": "Subtract the coefficients and keep the $x$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Distribute, Then Combine Constants",
      "intuition": "The outside factor hits every term inside: $a(b - c) = ab - ac$. Distribute first, then combine matching constants, e.g. $-4 + 5 = 1$.",
      "workedExample": {
        "title": "Distribute then simplify",
        "prompt": "Simplify $2(4x - 2) + 5$.",
        "steps": [
          "Multiply $2$ by $4x$ to get $8x$, and by $-2$ to get $-4$: $8x - 4 + 5$.",
          "Combine constants: $-4 + 5 = 1$.",
          "Result: $8x + 1$."
        ],
        "answer": "8x + 1",
        "revealPrompt": "Predict: what does $2$ multiply inside the parentheses before you combine anything?"
      },
      "commonTrap": {
        "title": "Distributing to only the first term",
        "wrongMove": "Writing $2(4x - 2) + 5 = 8x - 2 + 5$.",
        "whyItFails": "The outside factor must multiply every term inside the parentheses, including $-2$.",
        "fix": "Multiply the outside factor by each inside term, then combine like terms."
      },
      "quickCheck": {
        "prompt": "Simplify $3(2x + 1) + 4x$.",
        "answer": "10x + 3",
        "hint": "Distribute $3$ first, then combine the $x$-terms."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Distribute a Minus and Combine Both Types",
      "intuition": "A minus before parentheses is a distributor too: $-(x - 3) = -x + 3$. Distribute both brackets first, then combine $x$-terms and constants separately.",
      "workedExample": {
        "title": "Distribute then subtract",
        "prompt": "Simplify $5(x + 5) - (x - 3)$.",
        "steps": [
          "Distribute $5$: $5x + 25$.",
          "Distribute the minus: $-(x - 3) = -x + 3$, so the full expression is $5x + 25 - x + 3$.",
          "Combine $x$-terms: $5x - x = 4x$. Combine constants: $25 + 3 = 28$.",
          "Result: $4x + 28$."
        ],
        "answer": "4x + 28",
        "revealPrompt": "Predict: what happens to both terms inside $-(x - 3)$ when you remove the parentheses?"
      },
      "commonTrap": {
        "title": "Flipping only the first sign",
        "wrongMove": "Writing $-(x - 3) = -x - 3$.",
        "whyItFails": "The minus changes the sign of every term inside, so $-3$ becomes $+3$.",
        "fix": "Change both signs when removing parentheses after a minus."
      },
      "quickCheck": {
        "prompt": "Simplify $5(x + 5) - 2(x - 3)$.",
        "answer": "3x + 31",
        "hint": "Distribute both factors first, then combine $x$-terms and constants."
      }
    }
  ],
  "integer-exponents": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Product of Powers: Add Exponents",
      "intuition": "One operation only: multiply two powers with the same base and add their exponents.",
      "workedExample": {
        "title": "Product of powers",
        "prompt": "Simplify $x^{2} \\cdot x^{5}$. What is the exponent of $x$?",
        "steps": [
          "$x^{2} \\cdot x^{5} = x^{2+5}$ by the product-of-powers rule.",
          "$2 + 5 = 7$, so the exponent of $x$ is $7$."
        ],
        "answer": "7",
        "revealPrompt": "Before revealing: will you add or multiply the exponents $2$ and $5$?"
      },
      "commonTrap": {
        "title": "Multiplying the exponents when multiplying powers with the same base.",
        "wrongMove": "Simplifying $x^2 \\cdot x^5$ to $x^{10}$ instead of $x^7$.",
        "whyItFails": "Multiplying $2$ copies of $x$ by $5$ copies of $x$ produces $2 + 5 = 7$ total factors, not $10$.",
        "fix": "Add exponents whenever you multiply matching bases: $x^a \\cdot x^b = x^{a+b}$."
      },
      "quickCheck": {
        "prompt": "Simplify $x^4 \\cdot x^3$ as $x^n$. What is $n$?",
        "answer": "7",
        "hint": "With the same base, add the exponents $4 + 3$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Product Then Quotient: Add, Then Subtract",
      "intuition": "Combine two rules in sequence: first multiply powers in the numerator, then divide by subtracting the denominator exponent.",
      "workedExample": {
        "title": "Product and quotient of powers",
        "prompt": "Simplify $\\frac{x^{3} \\cdot x^{5}}{x^{2}}$ as $x^n$. What is $n$?",
        "steps": [
          "Numerator: $x^{3} \\cdot x^{5} = x^{3+5} = x^{8}$.",
          "Divide by $x^{2}$: $x^{8-2} = x^{6}$.",
          "So $n = 6$."
        ],
        "answer": "6",
        "revealPrompt": "Before revealing: do the numerator exponents first, then subtract the denominator exponent. What two numbers will you subtract?"
      },
      "commonTrap": {
        "title": "Dividing the exponents instead of subtracting them in a quotient of powers.",
        "wrongMove": "Simplifying $\\frac{x^8}{x^2}$ to $x^4$ instead of $x^6$.",
        "whyItFails": "Canceling $2$ factors of $x$ from $8$ factors leaves $8 - 2 = 6$ factors, not $8 \\div 2$.",
        "fix": "Add exponents in the numerator first, then subtract the denominator exponent."
      },
      "quickCheck": {
        "prompt": "Simplify $\\frac{x^5 \\cdot x^4}{x^3}$ as $x^n$. What is $n$?",
        "answer": "6",
        "hint": "Add $5 + 4 = 9$ in the numerator, then subtract $3$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Power of a Power, Then Divide",
      "intuition": "Synthesize the hardest ordering: multiply exponents inside a power of a power first, then subtract for division. Watch for exponents that cancel to $0$.",
      "workedExample": {
        "title": "Power of a power divided by a power",
        "prompt": "Simplify $(x^{4})^{3} \\div x^{2}$. What is the exponent of $x$?",
        "steps": [
          "$(x^{4})^{3} = x^{4 \\cdot 3} = x^{12}$.",
          "Divide by $x^{2}$: $x^{12-2} = x^{10}$."
        ],
        "answer": "10",
        "revealPrompt": "Before revealing: do you multiply $4$ and $3$ first, or subtract $2$ first?"
      },
      "commonTrap": {
        "title": "Adding exponents inside a power of a power instead of multiplying them.",
        "wrongMove": "Rewriting $(x^4)^3$ as $x^7$ instead of $x^{12}$.",
        "whyItFails": "Raising $x^4$ to the $3$rd power repeats the $4$-factor block three times, giving $4 \\times 3 = 12$ factors.",
        "fix": "Multiply exponents for a power of a power first, then subtract the divisor exponent."
      },
      "quickCheck": {
        "prompt": "Simplify $(x^3)^4 \\div x^5$ as $x^n$. What is $n$?",
        "answer": "7",
        "hint": "Multiply $3 \\times 4 = 12$ first, then subtract $5$."
      }
    }
  ],
  "one-step-equations": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Warm-up: Undo Addition and Subtraction",
      "intuition": "Isolate $x$ by undoing one addition or subtraction with positive numbers. Predict the inverse operation, apply it to both sides, then check by substitution.",
      "workedExample": {
        "title": "Undo addition or subtraction",
        "prompt": "Solve $x + 9 = 14$.",
        "steps": [
          "Subtract $9$ from both sides: $x + 9 - 9 = 14 - 9$.",
          "$x = 5$. Check: $5 + 9 = 14$."
        ],
        "answer": "5",
        "revealPrompt": "What is the inverse of adding $9$, and what do you subtract from both sides?"
      },
      "commonTrap": {
        "title": "Undoing subtraction with the wrong sign",
        "wrongMove": "For $x - 3 = 10$, subtracting $3$ again gives $x = 7$.",
        "whyItFails": "Subtraction is undone by addition, not by repeating subtraction.",
        "fix": "Add $3$ to both sides: $x = 10 + 3 = 13$. Check: $13 - 3 = 10$."
      },
      "quickCheck": {
        "prompt": "Solve for $x$: $x - 3 = 10$.",
        "answer": "13",
        "hint": "Add $3$ to both sides."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Core: Undo Multiplication and Division",
      "intuition": "Handle all four inverse operations, including multiplication in the form $5x = 35$ and negative results such as $x = -12$. The inverse operation and the sign are the two decisions that matter.",
      "workedExample": {
        "title": "Undo multiplication or division",
        "prompt": "Solve $\\frac{x}{4} = -3$.",
        "steps": [
          "Multiply both sides by $4$: $x = -3 \\times 4$.",
          "$x = -12$."
        ],
        "answer": "-12",
        "revealPrompt": "Dividing $x$ by $4$ was the operation on $x$, so what do you multiply both sides by, and what happens to the sign?"
      },
      "commonTrap": {
        "title": "Dropping the negative sign",
        "wrongMove": "For $\\frac{x}{4} = -3$, writing $x = 12$ after multiplying by $4$.",
        "whyItFails": "Multiplying a negative number by a positive number keeps the result negative.",
        "fix": "Keep the sign: $x = -3 \\times 4 = -12$. Check: $-12 \\div 4 = -3$."
      },
      "quickCheck": {
        "prompt": "Solve for $x$: $x + 6 = 24$.",
        "answer": "18",
        "hint": "Subtract $6$ from both sides to isolate $x$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Mastery: Signed Division and Subtraction",
      "intuition": "Master division with larger multipliers and signed right-hand sides, including cases like $\\frac{x}{9} = 8$ and $x - 15 = -4$, where a sign error flips the answer. Predict the key step and the sign before calculating.",
      "workedExample": {
        "title": "Undo division with a larger multiplier",
        "prompt": "Solve for $x$: $\\frac{x}{9} = 8$.",
        "steps": [
          "$x = 8 \\times 9$.",
          "$x = 72$. Check: $72 \\div 9 = 8$."
        ],
        "answer": "72",
        "revealPrompt": "What do you multiply both sides by to undo division by $9$?"
      },
      "commonTrap": {
        "title": "Sign flip when undoing subtraction",
        "wrongMove": "For $x - 15 = -4$, writing $x = -19$ by subtracting $15$ again.",
        "whyItFails": "Subtraction is undone by addition, and $-4 + 15$ is positive.",
        "fix": "Add $15$ to both sides: $x = -4 + 15 = 11$. Check: $11 - 15 = -4$."
      },
      "quickCheck": {
        "prompt": "Solve for $x$: $\\frac{x}{7} = -4$.",
        "answer": "-28",
        "hint": "Predict the sign first, then multiply both sides by $7$."
      }
    }
  ],
  "two-step-equations": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Positive coefficient, add constant",
      "intuition": "Undo the addition first, then undo the multiplication, doing the same operation to both sides each time.",
      "workedExample": {
        "title": "Standard two-step solve",
        "prompt": "Solve $3x - 5 = 16$.",
        "steps": [
          "Add $5$ to both sides: $3x = 21$.",
          "Divide both sides by $3$: $x = 7$."
        ],
        "answer": "7",
        "revealPrompt": "What operation is undone first, and why?"
      },
      "commonTrap": {
        "title": "Dividing before undoing the constant",
        "wrongMove": "Divide by the coefficient before adding or subtracting the constant.",
        "whyItFails": "The constant is added after the multiplication, so it must be removed first.",
        "fix": "Peel off operations in reverse order: constant first, coefficient second."
      },
      "quickCheck": {
        "prompt": "Solve for $x$: $2x + 5 = 9$.",
        "answer": "2",
        "hint": "First subtract $5$ on both sides, then divide by $2$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Larger numbers and subtraction form",
      "intuition": "The same reverse-order peel works when the constant is subtracted instead of added; only the inverse operation changes.",
      "workedExample": {
        "title": "Subtraction form",
        "prompt": "Solve $4x - 11 = 13$.",
        "steps": [
          "Add $11$ to both sides: $4x = 24$.",
          "Divide both sides by $4$: $x = 6$."
        ],
        "answer": "6",
        "revealPrompt": "Why do we add $11$ when the equation shows $-11$?"
      },
      "commonTrap": {
        "title": "Subtracting instead of adding",
        "wrongMove": "Subtract the constant when undoing $ax - b = c$.",
        "whyItFails": "Undoing subtraction requires addition.",
        "fix": "Use the opposite operation of the one shown in the equation."
      },
      "quickCheck": {
        "prompt": "Solve for $x$: $3x + 9 = 36$.",
        "answer": "9",
        "hint": "First subtract $9$ on both sides, then divide by $3$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Negative coefficients and negative results",
      "intuition": "Sign discipline is the final check: dividing a negative by a negative gives a positive, and dividing a negative by a positive gives a negative.",
      "workedExample": {
        "title": "Negative coefficient",
        "prompt": "Solve $10 - 2x = 4$.",
        "steps": [
          "Subtract $10$ from both sides: $-2x = -6$.",
          "Divide by $-2$: $x = 3$."
        ],
        "answer": "3",
        "revealPrompt": "Why is the answer positive when both sides are negative?"
      },
      "commonTrap": {
        "title": "Dropping the sign of the coefficient",
        "wrongMove": "Divide $-48$ by $6$ instead of by $-6$ in $-6x + 4 = -44$.",
        "whyItFails": "The coefficient is $-6$, not $6$, so the sign of the quotient changes.",
        "fix": "Keep the sign attached to the coefficient through the division step."
      },
      "quickCheck": {
        "prompt": "Solve for $x$: $-6x + 4 = -44$.",
        "answer": "8",
        "hint": "Subtract $4$, then divide by $-6$."
      }
    }
  ],
  "multi-step-equations": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Gather x-terms, then undo the constant",
      "intuition": "Move the smaller x-term first so one side holds all x-terms, then undo the constant and divide. Every move applies to both sides.",
      "workedExample": {
        "title": "Variables on both sides",
        "prompt": "Solve for x: 6x + 8 = 2x + 32.",
        "steps": [
          "Subtract 2x from both sides: 4x + 8 = 32.",
          "Subtract 8 from both sides: 4x = 24.",
          "Divide both sides by 4: x = 6."
        ],
        "answer": "6",
        "revealPrompt": "Before you look: which x-term moves first, and what coefficient remains on the left?"
      },
      "commonTrap": {
        "title": "Moving only one side",
        "wrongMove": "Subtracting 2x only from the right side, leaving 6x + 8 = 32.",
        "whyItFails": "An equation stays balanced only when the same operation is applied to both sides.",
        "fix": "Write the operation on both sides before simplifying."
      },
      "quickCheck": {
        "prompt": "For 6x + 8 = 2x + 32, which term moves first and what equation results?",
        "answer": "Subtract 2x from both sides, giving 4x + 8 = 32.",
        "hint": "Move the smaller x-coefficient so the remaining coefficient stays positive."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Handle a negative constant while gathering x-terms",
      "intuition": "Gather x-terms first, then reverse a subtraction on the left by adding, and finish by dividing. Signs change when a term crosses the equals sign.",
      "workedExample": {
        "title": "Negative constant on the left",
        "prompt": "Solve for x: 4x - 5 = 2x + 1.",
        "steps": [
          "Subtract 2x from both sides: 2x - 5 = 1.",
          "Add 5 to both sides: 2x = 6.",
          "Divide both sides by 2: x = 3."
        ],
        "answer": "3",
        "revealPrompt": "Before you look: after gathering the x-terms, do you add or subtract 5, and what coefficient will divide the result?"
      },
      "commonTrap": {
        "title": "Subtracting the negative constant again",
        "wrongMove": "From 2x - 5 = 1, subtracting 5 to get 2x = -4.",
        "whyItFails": "Undoing subtraction requires addition; subtracting again moves the constant further in the wrong direction.",
        "fix": "To undo -5, add 5 to both sides."
      },
      "quickCheck": {
        "prompt": "For 5x - 2 = 3x + 14, what happens after subtracting 3x from both sides?",
        "answer": "2x - 2 = 14, then add 2 to get 2x = 16, so x = 8.",
        "hint": "Gather x-terms first, then undo -2 by adding 2."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Distribute first, then gather and finish",
      "intuition": "Distribute to every term inside parentheses before gathering x-terms. Distribution creates the x-term that must then be collected.",
      "workedExample": {
        "title": "Distribute then gather variables",
        "prompt": "Solve for x: 7(x + 6) = 4x + 57.",
        "steps": [
          "Distribute 7 to both terms: 7x + 42 = 4x + 57.",
          "Subtract 4x from both sides: 3x + 42 = 57.",
          "Subtract 42 from both sides: 3x = 15.",
          "Divide both sides by 3: x = 5."
        ],
        "answer": "5",
        "revealPrompt": "Before you look: what two terms does the 7 multiply, and what constant results from 7 times 6?"
      },
      "commonTrap": {
        "title": "Distributing to only the variable",
        "wrongMove": "Writing 7x + 6 = 4x + 57 instead of 7x + 42 = 4x + 57.",
        "whyItFails": "The coefficient multiplies every term inside the parentheses, not just the variable term.",
        "fix": "Distribute to both terms, then gather x-terms."
      },
      "quickCheck": {
        "prompt": "For 5(x + 6) = 3x + 34, distribute first, then gather x-terms. What is x?",
        "answer": "5x + 30 = 3x + 34, then 2x + 30 = 34, then 2x = 4, so x = 2.",
        "hint": "Multiply 5 by both x and 6 before moving any x-term."
      }
    }
  ],
  "linear-inequalities": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Positive divisor: no flip",
      "intuition": "Dividing by a positive number preserves order, so the inequality sign stays the same.",
      "workedExample": {
        "title": "No sign flip when dividing by positive",
        "prompt": "Solve the inequality: $2x < 14$.",
        "steps": [
          "Divide both sides by $+2$.",
          "Keep the $<$ sign: $x < 14 \\div 2$.",
          "$x < 7$."
        ],
        "answer": "x < 7",
        "revealPrompt": "Predict first: when you divide by $+2$, does the $<$ sign flip or stay the same?"
      },
      "commonTrap": {
        "title": "Flipping on a positive divisor",
        "wrongMove": "Writing $x > 7$ after dividing $2x < 14$ by $2$.",
        "whyItFails": "Only a negative divisor reverses order; $+2$ preserves it.",
        "fix": "Check the sign of the divisor before deciding whether to flip."
      },
      "quickCheck": {
        "prompt": "Solve the inequality: $8x < 8$.",
        "answer": "x < 1",
        "hint": "Divide by the positive coefficient. The $<$ sign stays pointing the same way."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Negative divisor: flip the sign",
      "intuition": "Dividing by a negative number reverses order, so $<$ becomes $>$ and $\\le$ becomes $\\ge$.",
      "workedExample": {
        "title": "Flip sign when dividing by negative",
        "prompt": "Solve the inequality: $-5x \\le -20$.",
        "steps": [
          "Divide both sides by $-5$.",
          "Flip $\\le$ to $\\ge$ because the divisor is negative.",
          "$x \\ge -20 \\div -5$, so $x \\ge 4$."
        ],
        "answer": "x >= 4",
        "revealPrompt": "Before dividing by $-5$, predict the flip: will $\\le$ become $\\ge$ or stay $\\le$? What is $-20 \\div -5$?"
      },
      "commonTrap": {
        "title": "Forgetting the flip",
        "wrongMove": "Writing $x \\le 4$ after dividing $-5x \\le -20$ by $-5$.",
        "whyItFails": "The divisor is negative, so the inequality direction must reverse.",
        "fix": "Flip the sign at the exact moment you divide by a negative number."
      },
      "quickCheck": {
        "prompt": "Solve the inequality: $-5x \\le 15$.",
        "answer": "x >= -3",
        "hint": "Dividing both sides by negative $-5$ flips $\\le$ to $\\ge$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Isolate first, then flip only on division by a negative",
      "intuition": "Undo addition first, then undo multiplication. Subtraction never flips the sign; only division by a negative does.",
      "workedExample": {
        "title": "Two-step with a negative coefficient",
        "prompt": "Solve the inequality: $-6x + 3 \\le -33$.",
        "steps": [
          "Subtract $3$ from both sides: $-6x \\le -36$.",
          "Divide both sides by $-6$ and flip $\\le$ to $\\ge$.",
          "$x \\ge -36 \\div -6$, so $x \\ge 6$."
        ],
        "answer": "x >= 6",
        "revealPrompt": "Subtract $3$ first. Predict the new right side, then decide whether dividing by $-6$ flips the sign."
      },
      "commonTrap": {
        "title": "Flipping during subtraction",
        "wrongMove": "Flipping $\\le$ when subtracting $3$, then flipping again or not flipping on division.",
        "whyItFails": "Addition and subtraction never flip the sign; only multiplication or division by a negative does.",
        "fix": "Flip exactly once, at the division-by-negative step."
      },
      "quickCheck": {
        "prompt": "Solve the inequality: $-5x + 5 \\le 10$.",
        "answer": "x >= -1",
        "hint": "Subtract $5$, then divide by $-5$. Dividing by a negative number flips $\\le$ to $\\ge$."
      }
    }
  ],
  "slope-intercept": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Slope with Unit Run",
      "intuition": "When the run is $1$, the slope is just the rise.",
      "workedExample": {
        "title": "Slope between two points",
        "prompt": "The graphed line passes through $(0, 5)$ and $(1, 6)$. What is its slope?",
        "steps": [
          "Rise $= 6 - 5 = 1$.",
          "Run $= 1 - 0 = 1$.",
          "Slope $= \\frac{1}{1} = 1$."
        ],
        "answer": "1",
        "revealPrompt": "Before revealing: with a run of $1$, what is the slope equal to — just the rise?"
      },
      "commonTrap": {
        "title": "Inverting rise and run",
        "wrongMove": "Computing $\\frac{\\text{run}}{\\text{rise}}$ instead of $\\frac{\\text{rise}}{\\text{run}}$.",
        "whyItFails": "Slope is defined as change in $y$ divided by change in $x$, not the reverse.",
        "fix": "Always subtract $y$-values first, then $x$-values, and divide rise by run."
      },
      "quickCheck": {
        "prompt": "The graphed line passes through $(0, 1)$ and $(1, 5)$. What is its slope?",
        "answer": "4",
        "hint": "Slope is the change in $y$ divided by the change in $x$. Here the run is $1$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Slope Between Two General Points",
      "intuition": "Slope is rise over run for any two points, then simplify the fraction.",
      "workedExample": {
        "title": "Slope between two points",
        "prompt": "Find the slope $m$ of the line passing through $(1, 1)$ and $(5, 21)$.",
        "steps": [
          "Rise $= 21 - 1 = 20$.",
          "Run $= 5 - 1 = 4$.",
          "Slope $m = \\frac{20}{4} = 5$."
        ],
        "answer": "5",
        "revealPrompt": "Before revealing: subtract the $y$-values, then the $x$-values, then divide."
      },
      "commonTrap": {
        "title": "Mismatched subtraction order",
        "wrongMove": "Using $y_2 - y_1$ with $x_1 - x_2$, or subtracting in opposite orders.",
        "whyItFails": "The signs of rise and run must correspond to the same point order.",
        "fix": "Pick an order, subtract second minus first for both coordinates, then divide."
      },
      "quickCheck": {
        "prompt": "Find the slope $m$ of the line passing through $(0, 3)$ and $(4, 11)$.",
        "answer": "2",
        "hint": "Slope = (change in y) ÷ (change in x)."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Slope-Intercept Form with Negative Slope",
      "intuition": "Read $b$ at $x = 0$, compute $m$ from rise over run, then write $mx + b$.",
      "workedExample": {
        "title": "Slope-intercept form from two points",
        "prompt": "The graphed line passes through $(0, 7)$ and $(2, -1)$. Write its slope-intercept expression, $mx + b$.",
        "steps": [
          "The point $(0, 7)$ has $x = 0$, so $b = 7$.",
          "Rise $= -1 - 7 = -8$. Run $= 2 - 0 = 2$. Slope $m = \\frac{-8}{2} = -4$.",
          "Write $mx + b$ as $-4x + 7$."
        ],
        "answer": "-4x + 7",
        "revealPrompt": "Before revealing: which point gives $b$ directly, and what sign will $m$ have?"
      },
      "commonTrap": {
        "title": "Dropping the negative sign",
        "wrongMove": "Writing $4x + 7$ for a falling line.",
        "whyItFails": "A decrease in $y$ as $x$ increases gives a negative rise and therefore a negative slope.",
        "fix": "Keep the sign from $-1 - 7 = -8$ through the division."
      },
      "quickCheck": {
        "prompt": "The graphed line passes through $(0, 3)$ and $(2, -3)$. Write its slope-intercept expression, $mx + b$.",
        "answer": "-3x + 3",
        "hint": "The y-intercept is the height at $x = 0$. A line that falls has a negative slope."
      }
    }
  ],
  "linear-systems": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Substitute a Given Value",
      "intuition": "If one equation already gives a variable, substitute that value into the other equation and solve the resulting one-variable equation.",
      "workedExample": {
        "title": "Solve by substituting a given value",
        "prompt": "Solve the system: $y = 7$ and $x + y = 10$. What is $x$?",
        "steps": [
          "Replace $y$ with $7$: $x + 7 = 10$.",
          "$x = 10 - 7 = 3$."
        ],
        "answer": "3",
        "revealPrompt": "Substitute the known value of $y$ into $x + y = 10$."
      },
      "commonTrap": {
        "title": "Subtracting in the wrong direction",
        "wrongMove": "Computing $7 - 10 = -3$ instead of $10 - 7$.",
        "whyItFails": "The equation is $x + 7 = 10$, so $x$ is the amount needed to reach $10$ from $7$.",
        "fix": "Isolate $x$ by subtracting $7$ from both sides: $x = 10 - 7 = 3$."
      },
      "quickCheck": {
        "prompt": "Solve the system: $y = 7$ and $x + y = 9$. What is $x$?",
        "answer": "2",
        "hint": "Substitute the known value of $y$ into $x + y = 9$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Eliminate by Adding",
      "intuition": "When the $y$-terms are opposites, adding the equations cancels $y$ and leaves a one-variable equation in $x$.",
      "workedExample": {
        "title": "Solve by elimination",
        "prompt": "Solve the system: $x + y = 10$ and $x - y = -4$. What is $x$?",
        "steps": [
          "Add both equations: $(x + x) + (y - y) = 10 + (-4)$.",
          "$2x = 6 \\implies x = 3$."
        ],
        "answer": "3",
        "revealPrompt": "Add the two equations together so $+y$ and $-y$ cancel."
      },
      "commonTrap": {
        "title": "Adding the right-hand sides incorrectly",
        "wrongMove": "Computing $10 + (-4)$ as $14$ or $-14$.",
        "whyItFails": "Adding a negative is subtraction: $10 + (-4) = 6$.",
        "fix": "Add signed constants carefully: $10 + (-4) = 6$, so $2x = 6$ and $x = 3$."
      },
      "quickCheck": {
        "prompt": "Solve the system: $x + y = 11$ and $x - y = -1$. What is $x$?",
        "answer": "5",
        "hint": "Add the two equations together so $+y$ and $-y$ cancel."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Eliminate, Then Back-Substitute",
      "intuition": "Adding can still cancel $y$ when coefficients are $+1$ and $-1$, even if the $x$-coefficients differ. After finding one variable, substitute it into an original equation to find the other.",
      "workedExample": {
        "title": "Solve by elimination and back-substitution",
        "prompt": "Solve the system: $2x + y = 17$ and $x - y = 1$. What is the solution $(x, y)$?",
        "steps": [
          "Add the equations: $3x = 18$, so $x = 6$.",
          "From $x - y = 1$, $y = 6 - 1 = 5$.",
          "The solution is $(6, 5)$."
        ],
        "answer": "(6, 5)",
        "revealPrompt": "Add the equations so $+y$ and $-y$ cancel, then substitute to find $y$."
      },
      "commonTrap": {
        "title": "Stopping after finding $x$",
        "wrongMove": "Reporting only $x = 6$ as the full solution.",
        "whyItFails": "A solution to a system is an ordered pair $(x, y)$ that satisfies both equations.",
        "fix": "Back-substitute $x = 6$ into $x - y = 1$ to get $y = 5$, giving $(6, 5)$."
      },
      "quickCheck": {
        "prompt": "Solve the system: $2x + y = 10$ and $x - y = 2$. What is the solution $(x, y)$?",
        "answer": "(4, 2)",
        "hint": "Add the equations so $+y$ and $-y$ cancel, then substitute to find $y$."
      }
    }
  ],
  "perimeter-area": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Perimeter of Squares and Rectangles",
      "intuition": "Perimeter walks around the outer border by adding side lengths.",
      "workedExample": {
        "title": "Square perimeter",
        "prompt": "A square has side length $5$. What is its perimeter?",
        "steps": [
          "A square has $4$ equal sides.",
          "Perimeter $= 4 \\times 5 = 20$."
        ],
        "answer": "20",
        "revealPrompt": "Reveal the worked example"
      },
      "commonTrap": {
        "title": "Confusing perimeter with area",
        "wrongMove": "Multiplying $5 \\times 5$ instead of adding four sides.",
        "whyItFails": "Perimeter measures distance around the border, not the space inside.",
        "fix": "Count the sides and add them: $P = 4s$ for a square."
      },
      "quickCheck": {
        "prompt": "A square has side length $3$. What is its perimeter?",
        "answer": "12",
        "hint": "A square has four equal sides. Perimeter is $4$ times the side."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Area of Rectangles and Triangles",
      "intuition": "Area fills the flat space inside. Rectangles use $A = \\ell w$ and triangles use $A = \\frac{1}{2}bh$.",
      "workedExample": {
        "title": "Triangle area",
        "prompt": "Find the area of a triangle with base $18$ and height $4$.",
        "steps": [
          "$A = \\frac{1}{2}bh = \\frac{1}{2}(18)(4)$.",
          "$A = 9 \\times 4 = 36$."
        ],
        "answer": "36",
        "revealPrompt": "Reveal the worked example"
      },
      "commonTrap": {
        "title": "Forgetting the factor $\\frac{1}{2}$",
        "wrongMove": "Computing $18 \\times 4 = 72$ for a triangle.",
        "whyItFails": "A triangle fills only half of the rectangle with the same base and height.",
        "fix": "Always multiply by $\\frac{1}{2}$: $A = \\frac{1}{2}bh$."
      },
      "quickCheck": {
        "prompt": "Find the area of a triangle with base $16$ and height $10$.",
        "answer": "80",
        "hint": "Triangle area is half of base times height."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Finding a Missing Side from Area",
      "intuition": "If $A = \\ell w$, then a missing side is found by dividing the area by the known side.",
      "workedExample": {
        "title": "Rectangle missing width",
        "prompt": "A rectangle has area $60$ and length $15$. What is its width?",
        "steps": [
          "Area $= \\text{length} \\times \\text{width}$, so width $= 60 \\div 15$.",
          "Width $= 4$."
        ],
        "answer": "4",
        "revealPrompt": "Reveal the worked example"
      },
      "commonTrap": {
        "title": "Dividing by the wrong quantity",
        "wrongMove": "Computing $15 \\div 60$ instead of $60 \\div 15$.",
        "whyItFails": "The unknown side must be smaller than the area when the known side is greater than $1$.",
        "fix": "Use width $= A \\div \\ell$."
      },
      "quickCheck": {
        "prompt": "A rectangle has area $48$ and length $12$. What is its width?",
        "answer": "4",
        "hint": "Width $= \\text{area} \\div \\text{length}$."
      }
    }
  ],
  "circles": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Radius and Diameter",
      "intuition": "Double the radius to get the diameter.",
      "workedExample": {
        "title": "Diameter from radius",
        "prompt": "A circle has radius $3$. What is its diameter?",
        "steps": [
          "Diameter $d = 2r$.",
          "Substitute $r = 3$: $d = 2 \\times 3$.",
          "$d = 6$."
        ],
        "answer": "6",
        "revealPrompt": "Predict the key step: will you double $3$, halve $3$, or square $3$?"
      },
      "commonTrap": {
        "title": "Halving the radius instead of doubling it to find the diameter.",
        "wrongMove": "Computing $d = r \\div 2$ instead of $d = 2r$.",
        "whyItFails": "A diameter spans all the way across the circle through the center, which is two radii end-to-end.",
        "fix": "Double the radius to get the diameter ($d = 2r$), and halve the diameter to get the radius ($r = d / 2$)."
      },
      "quickCheck": {
        "prompt": "A circle has radius $7$. What is its diameter?",
        "answer": "14",
        "hint": "Use $d = 2r$ to double the radius."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Circumference from Radius",
      "intuition": "Circumference uses the radius once, with a factor of $2$.",
      "workedExample": {
        "title": "Circumference from radius",
        "prompt": "Find the circumference of a circle with radius $r = 5$ (use $\\pi \\approx 3.14$).",
        "steps": [
          "Use $C = 2\\pi r$.",
          "Substitute $r = 5$ and $\\pi \\approx 3.14$: $C = 2 \\times 3.14 \\times 5$.",
          "$C = 6.28 \\times 5 = 31.4$."
        ],
        "answer": "31.4",
        "revealPrompt": "Predict the key step: will you use $C = 2\\pi r$ with $r = 5$, or accidentally use $A = \\pi r^2$?"
      },
      "commonTrap": {
        "title": "Using the area formula $\\pi r^2$ when asked for circumference.",
        "wrongMove": "Squaring the radius to compute $3.14 \\times 5^2 = 78.5$ for circumference.",
        "whyItFails": "Circumference is a one-dimensional length around the circle ($2\\pi r$), whereas $\\pi r^2$ measures interior area.",
        "fix": "Match the units: length around the circle uses $C = 2\\pi r = \\pi d$ with $r$ to the first power."
      },
      "quickCheck": {
        "prompt": "Find the circumference of a circle with radius $r = 10$ (use $\\pi \\approx 3.14$).",
        "answer": "62.8",
        "hint": "Substitute $r = 10$ into $C = 2\\pi r$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Area from Diameter",
      "intuition": "Halve, square, then multiply by $\\pi$ — never square the diameter.",
      "workedExample": {
        "title": "Area from diameter",
        "prompt": "Find the area of a circle with diameter $14$ (use $\\pi \\approx 3.14$).",
        "steps": [
          "Radius $r = 14 \\div 2 = 7$.",
          "Square the radius: $r^2 = 7^2 = 49$.",
          "$A = 3.14 \\times 49 = 153.86$."
        ],
        "answer": "153.86",
        "revealPrompt": "Predict the key step: will you square $14$ directly, or halve it to find $r$ first?"
      },
      "commonTrap": {
        "title": "Squaring the diameter directly instead of halving to find the radius first.",
        "wrongMove": "Computing $A = 3.14 \\times 14^2$ when given diameter $d = 14$.",
        "whyItFails": "Because $d = 2r$, squaring the diameter makes the area $2^2 = 4$ times too large.",
        "fix": "Always divide the diameter by $2$ to get $r$, then square $r$ and multiply by $\\pi$."
      },
      "quickCheck": {
        "prompt": "Find the area of a circle with diameter $10$ (use $\\pi \\approx 3.14$).",
        "answer": "78.5",
        "hint": "First halve the diameter to get $r = 5$, then compute $3.14 \\times 5^2$."
      }
    }
  ],
  "angles-triangles": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Complementary and Supplementary Angles",
      "intuition": "Angles that make a right corner total $90^\\circ$; angles that make a straight line total $180^\\circ$.",
      "workedExample": {
        "title": "Supplementary angle pair",
        "prompt": "Two angles form a straight line. One is $128^\\circ$. What is the other?",
        "steps": [
          "A straight line equals $180^\\circ$.",
          "$180 - 128 = 52^\\circ$."
        ],
        "answer": "52",
        "revealPrompt": "Which total applies here: $90^\\circ$ or $180^\\circ$?"
      },
      "commonTrap": {
        "title": "Using $90^\\circ$ for a straight line",
        "wrongMove": "Subtracting from $90^\\circ$ instead of $180^\\circ$.",
        "whyItFails": "A straight line is $180^\\circ$, not a right angle.",
        "fix": "Name the shape first: straight line means $180^\\circ$."
      },
      "quickCheck": {
        "prompt": "One angle measures $37^\\circ$. What is its complement, in degrees?",
        "answer": "53",
        "hint": "Which total applies here: $90^\\circ$ or $180^\\circ$?"
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Third Angle of a Triangle",
      "intuition": "All three inside angles of ANY triangle sum to $180^\\circ$, including right and obtuse triangles.",
      "workedExample": {
        "title": "Missing angle in a triangle",
        "prompt": "Two angles of a triangle are $45^\\circ$ and $65^\\circ$. Find the third angle.",
        "steps": [
          "Add the known angles: $45 + 65 = 110^\\circ$.",
          "Subtract from $180^\\circ$: $180 - 110 = 70^\\circ$."
        ],
        "answer": "70",
        "revealPrompt": "Which total applies to the three inside angles of a triangle?"
      },
      "commonTrap": {
        "title": "Assuming every angle is acute",
        "wrongMove": "Rejecting a third angle over $90^\\circ$ or assuming all angles are under $90^\\circ$.",
        "whyItFails": "A triangle can be right or obtuse; only the total must be $180^\\circ$.",
        "fix": "Trust the total: for example, $30^\\circ$ and $40^\\circ$ give $180 - 70 = 110^\\circ$."
      },
      "quickCheck": {
        "prompt": "Two angles of a triangle measure $30^\\circ$ and $40^\\circ$. What is the third angle in degrees?",
        "answer": "110",
        "hint": "Which total applies to the three inside angles of a triangle?"
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Exterior Angle Theorem",
      "intuition": "An exterior angle equals the sum of the two remote interior angles, the two interior angles not at that vertex.",
      "workedExample": {
        "title": "Exterior angle from remote interiors",
        "prompt": "A triangle has remote interior angles $36^\\circ$ and $64^\\circ$. What is the exterior angle at the third vertex, in degrees?",
        "steps": [
          "The exterior angle equals $36^\\circ + 64^\\circ$.",
          "$36 + 64 = 100$."
        ],
        "answer": "100",
        "revealPrompt": "Which two interior angles are remote from the exterior angle?"
      },
      "commonTrap": {
        "title": "Using the adjacent interior angle",
        "wrongMove": "Adding the interior angle at the same vertex instead of the two remote interior angles.",
        "whyItFails": "The adjacent interior angle is supplementary to the exterior angle, not part of the remote sum.",
        "fix": "Label remote versus adjacent first; remote means not at that vertex."
      },
      "quickCheck": {
        "prompt": "An exterior angle is $115^\\circ$ and one remote interior angle is $35^\\circ$. What is the other remote interior angle in degrees?",
        "answer": "80",
        "hint": "Which two interior angles are remote from the exterior angle?"
      }
    }
  ],
  "pythagorean-theorem": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Find the hypotenuse",
      "intuition": "For a right triangle, add the squares of the two legs, then take the square root to get the hypotenuse.",
      "workedExample": {
        "title": "Find the hypotenuse",
        "prompt": "A right triangle has legs $6$ and $8$. Find the hypotenuse $c$.",
        "steps": [
          "$c^2 = 6^2 + 8^2 = 36 + 64 = 100$.",
          "$c = \\sqrt{100} = 10$."
        ],
        "answer": "10",
        "revealPrompt": "Add the squares of the legs, then take the square root."
      },
      "commonTrap": {
        "title": "Adding before squaring",
        "wrongMove": "Computing $6 + 8 = 14$ instead of squaring first.",
        "whyItFails": "The theorem requires squares of the legs, not the sum of the legs.",
        "fix": "Square each leg first: $6^2 + 8^2$, then take the square root."
      },
      "quickCheck": {
        "prompt": "A right triangle has legs $3$ and $4$. Find the hypotenuse.",
        "answer": "5",
        "hint": "Add the squares of the legs, then take the square root."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Find a missing leg",
      "intuition": "When the hypotenuse is known, subtract the square of the known leg from the square of the hypotenuse, then take the square root.",
      "workedExample": {
        "title": "Find a missing leg",
        "prompt": "Hypotenuse $c = 13$ and one leg $a = 5$. Find the other leg $b$.",
        "steps": [
          "$5^2 + b^2 = 13^2 \\implies 25 + b^2 = 169$.",
          "$b^2 = 169 - 25 = 144 \\implies b = \\sqrt{144} = 12$."
        ],
        "answer": "12",
        "revealPrompt": "Solve $b^2 = c^2 - a^2$, then take the square root."
      },
      "commonTrap": {
        "title": "Adding instead of subtracting",
        "wrongMove": "Computing $b^2 = c^2 + a^2$.",
        "whyItFails": "The known leg square must be subtracted from $c^2$ when solving for the other leg.",
        "fix": "Use $b^2 = c^2 - a^2$."
      },
      "quickCheck": {
        "prompt": "A right triangle has one leg $a = 3$ and hypotenuse $c = 5$. Find the other leg $b$.",
        "answer": "4",
        "hint": "Solve $b^2 = c^2 - a^2$, then take the square root."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Missing leg with larger numbers",
      "intuition": "The same subtraction method works for larger triples, provided the multi-digit squares are computed accurately.",
      "workedExample": {
        "title": "Find the other leg",
        "prompt": "A right triangle has one leg $a = 7$ and hypotenuse $c = 25$. Find the other leg $b$.",
        "steps": [
          "$b^2 = c^2 - a^2 = 25^2 - 7^2 = 625 - 49 = 576$.",
          "$b = \\sqrt{576} = 24$."
        ],
        "answer": "24",
        "revealPrompt": "The missing leg is $\\sqrt{c^2 - a^2}$."
      },
      "commonTrap": {
        "title": "Forgetting the square root",
        "wrongMove": "Answering $576$ instead of $24$.",
        "whyItFails": "The calculation first gives $b^2$, not $b$.",
        "fix": "Take the positive square root after isolating $b^2$."
      },
      "quickCheck": {
        "prompt": "A right triangle has one leg $a = 8$ and hypotenuse $c = 17$. Find the other leg $b$.",
        "answer": "15",
        "hint": "The missing leg is $\\sqrt{c^2 - a^2}$."
      }
    }
  ],
  "stats-probability": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Mean of Three Numbers",
      "intuition": "The mean is the fair share: add all values together, then split the total equally among the values.",
      "workedExample": {
        "title": "Find the mean of three numbers",
        "prompt": "Find the mean of $5, 6, 10$.",
        "steps": [
          "Sum $= 5 + 6 + 10 = 21$.",
          "Mean $= 21 \\div 3 = 7$."
        ],
        "answer": "7",
        "revealPrompt": "Add the three numbers, then divide by $3$."
      },
      "commonTrap": {
        "title": "Dividing by the wrong count",
        "wrongMove": "Adding the numbers but dividing by $2$ or by the largest value instead of by $3$.",
        "whyItFails": "The mean splits the total equally among every value in the data set, so the divisor must be the number of values.",
        "fix": "Count the values first, then divide the sum by that count."
      },
      "quickCheck": {
        "prompt": "Find the mean of $4, 5, 9$.",
        "answer": "6",
        "hint": "Add the three numbers, then divide by $3$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Mean, Median, and Mode",
      "intuition": "The mean uses every value, the median uses position after sorting, and the mode uses frequency.",
      "workedExample": {
        "title": "Find the mean of four numbers",
        "prompt": "Find the mean (average) of: $18, 12, 14, 16$.",
        "steps": [
          "Sum $= 18 + 12 + 14 + 16 = 60$.",
          "Mean $= 60 \\div 4 = 15$."
        ],
        "answer": "15",
        "revealPrompt": "Add all $4$ numbers together, then divide by $4$."
      },
      "commonTrap": {
        "title": "Confusing mean with median",
        "wrongMove": "Taking the middle value without adding and dividing.",
        "whyItFails": "The middle value is the median, not the mean. The mean must use the sum of all values.",
        "fix": "For the mean, always compute sum divided by count."
      },
      "quickCheck": {
        "prompt": "Find the mean (average) of: $11, 15, 9, 17$.",
        "answer": "13",
        "hint": "Add all $4$ numbers together, then divide by $4$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Probability and Complements",
      "intuition": "Probability is favorable outcomes divided by total equally likely outcomes. A complement counts everything that is not the named outcome.",
      "workedExample": {
        "title": "Probability of not drawing a color",
        "prompt": "A bag has $5$ green marbles and $7$ blue marbles. What is the probability of not drawing a green marble, as a simplified fraction?",
        "steps": [
          "Total marbles $= 5 + 7 = 12$.",
          "$P(\\text{not green}) = \\frac{7}{12} = 7/12$."
        ],
        "answer": "7/12",
        "revealPrompt": "Not green means every marble that is blue. Compare that count with the total."
      },
      "commonTrap": {
        "title": "Using the named color for a complement",
        "wrongMove": "Answering $\\frac{5}{12}$ for not green.",
        "whyItFails": "The complement counts the opposite outcome, which is the blue marbles, not the green marbles.",
        "fix": "Translate not $X$ into the count of everything except $X$, then divide by the total."
      },
      "quickCheck": {
        "prompt": "A bag has $4$ green marbles and $5$ blue marbles. What is the probability of not drawing a green marble, as a simplified fraction?",
        "answer": "5/9",
        "hint": "Not green means every marble that is blue. Compare that count with the total."
      }
    }
  ],
  "factoring-quadratics": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Positive factor pairs",
      "intuition": "Factor a monic trinomial when $b$ and $c$ are positive by finding two positive integers whose product is $c$ and whose sum is $b$.",
      "workedExample": {
        "title": "Both factors positive",
        "prompt": "Factor $x^2 + 3x + 2$.",
        "steps": [
          "Find two numbers that multiply to $2$ and add to $3$: $1$ and $2$.",
          "Write the binomials: $(x + 1)(x + 2)$.",
          "Check: $x^2 + 2x + x + 2 = x^2 + 3x + 2$."
        ],
        "answer": "(x+1)(x+2)",
        "revealPrompt": "Find two positive numbers that multiply to $2$ and add to $3$."
      },
      "commonTrap": {
        "title": "Swapping sum and product",
        "wrongMove": "Matching $p+q$ to $c$ and $pq$ to $b$ instead of the reverse.",
        "whyItFails": "The product $pq$ becomes the constant term and the sum $p+q$ becomes the coefficient of $x$ after expansion.",
        "fix": "First match the product to $c$, then check that the sum matches $b$."
      },
      "quickCheck": {
        "prompt": "Factor $x^2 + 7x + 10$.",
        "answer": "(x+2)(x+5)",
        "hint": "Find two positive numbers that multiply to $10$ and add to $7$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Signed factor pairs",
      "intuition": "Handle $c < 0$ and $b < 0$ by choosing signs so the product matches $c$ and the signed sum matches $b$.",
      "workedExample": {
        "title": "A negative constant",
        "prompt": "Factor $x^2 - x - 6$.",
        "steps": [
          "Find two numbers that multiply to $-6$ and add to $-1$: $2$ and $-3$.",
          "Write $(x + 2)(x - 3)$.",
          "Check: $x^2 - 3x + 2x - 6 = x^2 - x - 6$."
        ],
        "answer": "(x-3)(x+2)",
        "revealPrompt": "Since the product is negative, the two numbers must have opposite signs."
      },
      "commonTrap": {
        "title": "Wrong sign on the larger magnitude",
        "wrongMove": "Using $3$ and $-2$ for $x^2 - x - 6$, giving a middle term of $+x$ instead of $-x$.",
        "whyItFails": "When $c < 0$, the sign of $b$ tells which factor has larger magnitude.",
        "fix": "For $b < 0$, make the larger-magnitude factor negative."
      },
      "quickCheck": {
        "prompt": "Factor $x^2 - 4x - 12$.",
        "answer": "(x-6)(x+2)",
        "hint": "Find two numbers that multiply to $-12$ and add to $-4$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "GCF first and difference of squares",
      "intuition": "Pull out a greatest common factor first, then recognize $x^2 - n^2$ when the middle term is $0$.",
      "workedExample": {
        "title": "Factor out the GCF",
        "prompt": "Factor $12x + 8$.",
        "steps": [
          "The greatest common factor of $12$ and $8$ is $4$.",
          "$12x + 8 = 4(3x + 2)$, because $4 \\cdot 3x = 12x$ and $4 \\cdot 2 = 8$."
        ],
        "answer": "4(3x+2)",
        "revealPrompt": "Divide out the greatest common factor of $12$ and $8$."
      },
      "commonTrap": {
        "title": "Writing a square for a difference of squares",
        "wrongMove": "Writing $(x - 4)^2$ for $x^2 - 16$.",
        "whyItFails": "$(x - 4)^2 = x^2 - 8x + 16$, which has a middle term and a positive constant.",
        "fix": "Use $(x - n)(x + n)$ so the $x$ terms cancel and the constant is $-n^2$."
      },
      "quickCheck": {
        "prompt": "Factor $x^2 - 16$.",
        "answer": "(x-4)(x+4)",
        "hint": "A difference of squares $x^2 - n^2$ factors as $(x - n)(x + n)$."
      }
    }
  ],
  "graphing-lines": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Warm-up: Read $b$ and $m$ from an intercept and a second point",
      "intuition": "The $y$-intercept is the starting height at $x = 0$. The slope is how much the height changes for each unit moved right.",
      "workedExample": {
        "title": "Read the equation from two points",
        "prompt": "A line passes through $(0, 1)$ and $(2, 5)$. Write $mx + b$.",
        "steps": [
          "The $y$-intercept is the height at $x = 0$, so $b = 1$.",
          "Rise $= 5 - 1 = 4$ and run $= 2$, so $m = \\frac{4}{2} = 2$.",
          "The expression is $2x + 1$."
        ],
        "answer": "2x + 1",
        "revealPrompt": "Before computing: what is $b$ when the line crosses the $y$-axis at $(0, 1)$?"
      },
      "commonTrap": {
        "title": "Using the second $y$-value as $b$",
        "wrongMove": "Taking $b = 5$ from the second point instead of reading the height at $x = 0$.",
        "whyItFails": "$b$ is defined only as the height at $x = 0$, not as any $y$-value on the line.",
        "fix": "First locate $x = 0$, then read the corresponding $y$-value."
      },
      "quickCheck": {
        "prompt": "A line passes through $(0, 5)$ and $(2, 7)$. Write its slope-intercept expression, $mx + b$.",
        "answer": "x + 5",
        "hint": "The $y$-intercept is the height at $x = 0$. Slope is rise over run."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Core: Write the line, then read a height between points",
      "intuition": "Once $m$ and $b$ are known, moving right from the $y$-intercept changes the height by $m$ times the horizontal distance.",
      "workedExample": {
        "title": "Read a height between the points",
        "prompt": "The same line passes through $(0, 1)$ and $(2, 5)$. What is $y$ when $x = 1$?",
        "steps": [
          "Slope $m = 2$, so one unit right raises the line by $2$.",
          "$y = 1 + 2 = 3$."
        ],
        "answer": "3",
        "revealPrompt": "Before computing: what is the slope, and how much does the height change for one unit right from the $y$-intercept?"
      },
      "commonTrap": {
        "title": "Adding the slope only once regardless of distance",
        "wrongMove": "Using $y = b + m$ for every $x$ instead of $y = b + m \\cdot x$.",
        "whyItFails": "The height change scales with the horizontal distance from $x = 0$.",
        "fix": "Multiply the slope by the full horizontal distance from the $y$-intercept."
      },
      "quickCheck": {
        "prompt": "The graphed line passes through $(0, 4)$ and $(2, 10)$. What is the $y$-coordinate when $x = 1$?",
        "answer": "7",
        "hint": "Move one unit right from the $y$-intercept. That rise equals the slope."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Mastery: Negative slope and extrapolation beyond the given points",
      "intuition": "A falling line has negative slope. Extrapolation uses the same $m$ and $b$, but the horizontal distance from the $y$-intercept is larger than the distance between the given points.",
      "workedExample": {
        "title": "Extrapolate a falling line",
        "prompt": "The graphed line passes through $(0, 15)$ and $(2, 9)$. What is the $y$-coordinate when $x = 3$?",
        "steps": [
          "Slope $m = \\frac{-6}{2} = -3$.",
          "At $x = 3$, $y = 15 + 3 \\cdot (-3) = 6$."
        ],
        "answer": "6",
        "revealPrompt": "Before computing: does the line rise or fall, and what sign should the slope have?"
      },
      "commonTrap": {
        "title": "Dropping the negative sign",
        "wrongMove": "Using $m = 3$ for a falling line and computing $y = 15 + 3 \\cdot 3 = 24$.",
        "whyItFails": "A falling line decreases in height as $x$ increases, so the slope must be negative.",
        "fix": "Compute rise as second $y$ minus first $y$ and keep the sign."
      },
      "quickCheck": {
        "prompt": "The graphed line passes through $(0, 11)$ and $(2, 7)$. What is the $y$-coordinate when $x = 3$?",
        "answer": "5",
        "hint": "The line falls as $x$ increases. From the $y$-intercept, move three units right and change height by three times the slope."
      }
    }
  ],
  "graphing-systems": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "One-Move Intersection",
      "intuition": "When the slopes differ by 1, equating the two expressions leaves a single x term to isolate.",
      "workedExample": {
        "title": "Slopes 1 and 2",
        "prompt": "The lines $y = x + 3$ and $y = 2x + 2$ are graphed. What is their intersection point?",
        "steps": [
          "Set the right-hand sides equal: $x + 3 = 2x + 2$.",
          "Move $x$ to the right: $3 = x + 2$, then $x = 1$.",
          "Substitute into the first equation: $y = 1 + 3 = 4$.",
          "Check in the second equation: $y = 2(1) + 2 = 4$. The point is $(1, 4)$."
        ],
        "answer": "(1, 4)",
        "revealPrompt": "After setting the right-hand sides equal, which term can be moved to leave $x$ alone?"
      },
      "commonTrap": {
        "title": "Moving the constant with the wrong sign",
        "wrongMove": "From $x - 2 = 2x - 5$, writing $x = -3$ instead of $x = 3$.",
        "whyItFails": "Adding 5 to both sides gives $x + 3 = 2x$, so $3 = x$, not $-3 = x$.",
        "fix": "Move constants by adding the opposite value to both sides, then substitute and check in both equations."
      },
      "quickCheck": {
        "prompt": "The lines $y = x - 2$ and $y = 2x - 5$ are graphed. What is their intersection point?",
        "answer": "(3, 1)",
        "hint": "Set the right-hand sides equal, then move the constant before substituting back."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Opposite Slopes",
      "intuition": "When slopes are $1$ and $-1$, collecting x terms doubles the coefficient, so the crossing is found by combining like terms.",
      "workedExample": {
        "title": "Rising and falling lines",
        "prompt": "The lines $y = x + 2$ and $y = -x + 4$ are graphed. What is their intersection point?",
        "steps": [
          "Set the right-hand sides equal: $x + 2 = -x + 4$.",
          "Collect $x$ terms: $2x = 2$, so $x = 1$.",
          "Substitute into the first equation: $y = 1 + 2 = 3$.",
          "Check in the second equation: $y = -1 + 4 = 3$. The point is $(1, 3)$."
        ],
        "answer": "(1, 3)",
        "revealPrompt": "When $x$ is moved to the left, what coefficient does $x$ receive from $x$ and $-x$?"
      },
      "commonTrap": {
        "title": "Flipping the sign of $-x$",
        "wrongMove": "Writing $x + 2 = -x + 4$ as $0x = 2$ or $x = 2$.",
        "whyItFails": "Adding $x$ to both sides gives $2x + 2 = 4$, not $0x = 2$.",
        "fix": "Collect x terms carefully: $x - (-x) = 2x$, then divide by 2."
      },
      "quickCheck": {
        "prompt": "The lines $y = x + 1$ and $y = -x + 5$ are graphed. What is their intersection point?",
        "answer": "(2, 3)",
        "hint": "Collect the $x$ terms first, then substitute into either equation and verify in the other."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Steeper Slopes and Verification",
      "intuition": "With slopes $2$ and $-1$, the combined coefficient is $3$, and the point must be verified in both equations to prove it lies on both lines.",
      "workedExample": {
        "title": "Double slope against falling line",
        "prompt": "The lines $y = 2x - 2$ and $y = -x + 7$ are graphed. What is their intersection point?",
        "steps": [
          "Set the right-hand sides equal: $2x - 2 = -x + 7$.",
          "Collect $x$ terms: $3x = 9$, so $x = 3$.",
          "Substitute into the first equation: $y = 2(3) - 2 = 4$.",
          "Verify in the second equation: $y = -3 + 7 = 4$. The point is $(3, 4)$."
        ],
        "answer": "(3, 4)",
        "revealPrompt": "After collecting $2x$ and $-x$ on the left, what coefficient multiplies $x$?"
      },
      "commonTrap": {
        "title": "Checking only one equation",
        "wrongMove": "Finding $x = 3$ and $y = 4$ from the first line, then stopping without testing the second line.",
        "whyItFails": "A point on one line need not lie on the other; the intersection must satisfy both equations.",
        "fix": "Substitute the ordered pair into both equations and confirm the same $y$ value."
      },
      "quickCheck": {
        "prompt": "The lines $y = 2x - 1$ and $y = -x + 5$ are graphed. What is their intersection point?",
        "answer": "(2, 3)",
        "hint": "Collect terms to get $3x$, then verify the ordered pair in both equations."
      }
    }
  ],
  "distance-midpoint": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Horizontal and Vertical Distance",
      "intuition": "When two points share a coordinate, the other coordinate difference is already the straight-line distance.",
      "workedExample": {
        "title": "Horizontal distance",
        "prompt": "What is the distance between $(2, 3)$ and $(7, 3)$?",
        "steps": [
          "The $y$-coordinates are both $3$, so the vertical change is $0$.",
          "The horizontal change is $7 - 2 = 5$.",
          "Distance $= 5$."
        ],
        "answer": "5",
        "revealPrompt": "Predict whether the distance is the $x$-difference, the $y$-difference, or a square root before computing."
      },
      "commonTrap": {
        "title": "Taking a square root unnecessarily",
        "wrongMove": "Computing $\\sqrt{5^2 + 0^2}$ and then stopping without simplifying, or adding the shared coordinate.",
        "whyItFails": "The shared coordinate contributes a change of $0$, so the distance is simply the absolute difference of the differing coordinates.",
        "fix": "First check if one coordinate is shared. If so, subtract the differing coordinates and take the absolute value."
      },
      "quickCheck": {
        "prompt": "What is the distance between $(1, 2)$ and $(5, 2)$?",
        "answer": "4",
        "hint": "The points share a $y$-coordinate, so use the positive difference of the $x$-coordinates."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Distance and Midpoint Formulas",
      "intuition": "Distance uses differences and a square root. Midpoint uses sums and division by $2$, separately for $x$ and $y$.",
      "workedExample": {
        "title": "Distance from a Pythagorean triple and midpoint by averaging",
        "prompt": "Find the distance between $(1, 2)$ and $(7, 10)$, and find the midpoint of $(0, 2)$ and $(8, 6)$.",
        "steps": [
          "For distance, the horizontal change is $7 - 1 = 6$ and the vertical change is $10 - 2 = 8$.",
          "$d = \\sqrt{6^2 + 8^2} = \\sqrt{36 + 64} = \\sqrt{100} = 10$.",
          "For midpoint, average the $x$-coordinates: $(0 + 8) / 2 = 4$.",
          "Average the $y$-coordinates: $(2 + 6) / 2 = 4$.",
          "The midpoint is $(4, 4)$."
        ],
        "answer": "Distance $= 10$; midpoint $= (4, 4)$",
        "revealPrompt": "Predict $\\Delta x$, $\\Delta y$, and which coordinates you average separately before computing."
      },
      "commonTrap": {
        "title": "Averaging $x$ with $y$ or forgetting the square root",
        "wrongMove": "Computing $(x_1 + y_1) / 2$ or reporting $36 + 64 = 100$ as the distance.",
        "whyItFails": "Midpoint pairs $x$ with $x$ and $y$ with $y$. Distance is the hypotenuse length, so the square root is required.",
        "fix": "Label each change and each average. Square, add, then take the square root for distance; add, then divide by $2$ for midpoint."
      },
      "quickCheck": {
        "prompt": "What is the distance between $(0, 1)$ and $(7, 25)$?",
        "answer": "25",
        "hint": "Distance is $\\sqrt{(\\Delta x)^2 + (\\Delta y)^2}$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Missing Endpoint from a Midpoint",
      "intuition": "The midpoint is halfway, so travel from the known endpoint to the midpoint and then the same change again to reach the missing endpoint.",
      "workedExample": {
        "title": "Endpoint from midpoint with negative coordinates",
        "prompt": "Point $M(-1, 2)$ is the midpoint of $A(-4, -1)$ and $B$. What is $B$?",
        "steps": [
          "The change from $A$ to $M$ is $(-1 - (-4), 2 - (-1)) = (3, 3)$.",
          "Add that change to $M$: $B = (-1 + 3, 2 + 3) = (2, 5)$.",
          "Check: $((-4 + 2) / 2, (-1 + 5) / 2) = (-1, 2) = M$."
        ],
        "answer": "(2, 5)",
        "revealPrompt": "Predict whether $B = 2M - A$ or $B = M + A$ before computing, and plan a midpoint check."
      },
      "commonTrap": {
        "title": "Using $B = M + A$ instead of $B = 2M - A$",
        "wrongMove": "Adding the known endpoint to the midpoint, or making a sign error when subtracting a negative coordinate.",
        "whyItFails": "The midpoint is the average, so $M = (A + B) / 2$, which gives $B = 2M - A$, not $M + A$.",
        "fix": "Double the midpoint, then subtract the known endpoint coordinate by coordinate. Always verify by averaging $A$ and $B$."
      },
      "quickCheck": {
        "prompt": "Point $M(2, 5)$ is the midpoint of $A(0, 3)$ and $B$. What is $B$?",
        "answer": "(4, 7)",
        "hint": "From $A$ to $M$ is half the trip. Travel that same change again to reach $B$."
      }
    }
  ],
  "parallel-transversals": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Equal Matching Angles",
      "intuition": "When parallel lines are cut by a transversal, angles in the same relative position match exactly.",
      "workedExample": {
        "title": "Corresponding angle",
        "prompt": "Two parallel lines are cut by a transversal. The marked angle is $40^\\circ$. What is the corresponding angle, in degrees?",
        "steps": [
          "Corresponding angles match when the lines are parallel.",
          "The corresponding angle is $40^\\circ$."
        ],
        "answer": "40",
        "revealPrompt": "Before revealing, predict: will the corresponding angle equal $40^\\circ$ or be its supplement $140^\\circ$?"
      },
      "commonTrap": {
        "title": "Supplementing a matching angle",
        "wrongMove": "Answering $180^\\circ - 40^\\circ = 140^\\circ$ for a corresponding angle.",
        "whyItFails": "Corresponding angles are equal, not supplementary. Only consecutive interior angles add to $180^\\circ$.",
        "fix": "Copy the given angle for corresponding and alternate interior angles."
      },
      "quickCheck": {
        "prompt": "Two parallel lines are cut by a transversal. The marked angle is $38^\\circ$. What is the alternate interior angle, in degrees?",
        "answer": "38",
        "hint": "Alternate interior angles are equal when the lines are parallel."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Supplementary Consecutive Interior Angles",
      "intuition": "Consecutive interior angles sit on the same side of the transversal, inside the parallel lines, and together form a straight angle.",
      "workedExample": {
        "title": "Consecutive interior angle",
        "prompt": "Two parallel lines are cut by a transversal. The marked angle is $70^\\circ$. What is the consecutive interior angle, in degrees?",
        "steps": [
          "Consecutive interior angles are on the same side and add to $180^\\circ$.",
          "$180 - 70 = 110$.",
          "The consecutive interior angle is $110^\\circ$."
        ],
        "answer": "110",
        "revealPrompt": "Before revealing, predict the alternate interior angle from $70^\\circ$: copy it or supplement it?"
      },
      "commonTrap": {
        "title": "Copying instead of supplementing",
        "wrongMove": "Answering $49^\\circ$ for a consecutive interior angle when the given angle is $49^\\circ$.",
        "whyItFails": "Consecutive interior angles are supplementary, so the answer must be $180^\\circ - 49^\\circ = 131^\\circ$, not a copy.",
        "fix": "Subtract the given angle from $180^\\circ$ for consecutive interior angles."
      },
      "quickCheck": {
        "prompt": "Two parallel lines are cut by a transversal. The marked angle is $49^\\circ$. What is the consecutive interior angle, in degrees?",
        "answer": "131",
        "hint": "Consecutive interior angles add to $180^\\circ$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Reverse and Two-Step Transversal Problems",
      "intuition": "Mastery reverses the direction: start from the supplementary partner, or chain an equal-angle step before a supplementary step.",
      "workedExample": {
        "title": "Reverse consecutive interior angle",
        "prompt": "Two parallel lines are cut by a transversal. A consecutive interior angle is $112^\\circ$. What is the marked angle, in degrees?",
        "steps": [
          "The marked angle and the $112^\\circ$ angle are consecutive interior, so they add to $180^\\circ$.",
          "Let the marked angle be $x$: $x + 112 = 180$.",
          "$x = 180 - 112 = 68$.",
          "The marked angle is $68^\\circ$."
        ],
        "answer": "68",
        "revealPrompt": "Before revealing, predict: is the marked angle $112^\\circ$, or $180^\\circ - 112^\\circ$?"
      },
      "commonTrap": {
        "title": "Stopping after the equal-angle step",
        "wrongMove": "Answering $58^\\circ$ when the final angle is consecutive interior to the alternate interior angle.",
        "whyItFails": "The first step copies $58^\\circ$, but the asked angle is supplementary to that copy, so the final answer is $180^\\circ - 58^\\circ = 122^\\circ$.",
        "fix": "Complete both steps: copy for alternate interior, then subtract from $180^\\circ$ for consecutive interior."
      },
      "quickCheck": {
        "prompt": "Two parallel lines are cut by a transversal. The marked angle is $58^\\circ$. First find its alternate interior angle, then find the angle consecutive interior to that alternate interior angle, in degrees.",
        "answer": "122",
        "hint": "First use alternate interior angles, then use consecutive interior angles."
      }
    }
  ],
  "similar-triangles": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Scale factor of 2",
      "intuition": "If one side doubles, every side doubles.",
      "workedExample": {
        "title": "Double-height scaling",
        "prompt": "Two triangles are similar. The smaller has base $3$ and height $5$. The larger has base $6$. What is the larger height?",
        "steps": [
          "Scale factor $= 6 \\div 3 = 2$.",
          "Larger height $= 5 \\times 2 = 10$."
        ],
        "answer": "10",
        "revealPrompt": "What is the scale factor from the known bases before you touch the height?"
      },
      "commonTrap": {
        "title": "Adding instead of scaling",
        "wrongMove": "Adding the base difference to the height.",
        "whyItFails": "Similarity multiplies every side by the same factor; it does not add a constant amount.",
        "fix": "Divide the larger base by the smaller base, then multiply the known height by that factor."
      },
      "quickCheck": {
        "prompt": "Two triangles are similar. The smaller has base $3$ and height $4$. The larger has base $6$. What is the larger height?",
        "answer": "8",
        "hint": "The larger base is twice the smaller base, so double the smaller height."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Missing side from a known pair",
      "intuition": "Find the scale factor from any matching pair, then apply it to the unknown side.",
      "workedExample": {
        "title": "Scale factor of 2 from bases 6 and 12",
        "prompt": "Two triangles are similar. The smaller has base $6$ and height $5$. The larger has base $12$. What is the larger height?",
        "steps": [
          "Scale factor $= 12 \\div 6 = 2$.",
          "Larger height $= 5 \\times 2 = 10$."
        ],
        "answer": "10",
        "revealPrompt": "What proportion links the two bases, and what scale factor does it give?"
      },
      "commonTrap": {
        "title": "Inverting the scale factor",
        "wrongMove": "Computing $6 \\div 12 = \\frac{1}{2}$ and multiplying the small height by it.",
        "whyItFails": "That gives the small-to-large factor inverted, shrinking a side that should grow.",
        "fix": "For small to large, divide larger by smaller. For large to small, divide the large side by that factor."
      },
      "quickCheck": {
        "prompt": "Two triangles are similar. The smaller has base $6$ and height $7$. The larger has base $12$. What is the larger height?",
        "answer": "14",
        "hint": "The scale factor is larger base divided by smaller base. Multiply the small height by that factor."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Shrinking from large to small",
      "intuition": "Going from large to small means dividing by the large-to-small scale factor.",
      "workedExample": {
        "title": "Smaller height from a scale factor of 3",
        "prompt": "Two triangles are similar. The larger has base $9$ and height $15$. The smaller has base $3$. What is the smaller height?",
        "steps": [
          "Scale factor $= 9 \\div 3 = 3$.",
          "Smaller height $= 15 \\div 3 = 5$."
        ],
        "answer": "5",
        "revealPrompt": "To go from larger to smaller, do you multiply by $3$ or divide by $3$?"
      },
      "commonTrap": {
        "title": "Multiplying when shrinking",
        "wrongMove": "Multiplying the larger height by the scale factor.",
        "whyItFails": "The smaller triangle must have smaller sides, so the operation must shrink the value.",
        "fix": "Compute the large-to-small factor first, then divide the larger height by it."
      },
      "quickCheck": {
        "prompt": "Two triangles are similar. The larger has base $15$ and height $9$. The smaller has base $5$. What is the smaller height?",
        "answer": "3",
        "hint": "Divide the larger height by the scale factor, larger base divided by smaller base."
      }
    }
  ],
  "surface-area-volume": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Cube Volume",
      "intuition": "A cube has three equal edges, so its volume is side times side times side.",
      "workedExample": {
        "title": "Cube volume",
        "prompt": "A cube has side length $3$. What is its volume?",
        "steps": [
          "Volume of a cube $= s \\times s \\times s$.",
          "$V = 3 \\times 3 \\times 3 = 27$."
        ],
        "answer": "27",
        "revealPrompt": "Reveal the steps"
      },
      "commonTrap": {
        "title": "Squaring instead of cubing",
        "wrongMove": "Computing $3 \\times 3 = 9$ and stopping.",
        "whyItFails": "Volume needs three factors, one for each dimension, not two.",
        "fix": "Multiply the side by itself three times."
      },
      "quickCheck": {
        "prompt": "A cube has side length $4$. What is its volume?",
        "answer": "64",
        "hint": "Cube the side length."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Prism Volume and Surface Area",
      "intuition": "Volume multiplies the three edges. Surface area doubles each of the three distinct face areas.",
      "workedExample": {
        "title": "Prism volume and surface area",
        "prompt": "A rectangular prism is $3$ by $3$ by $5$. Find its volume and surface area.",
        "steps": [
          "Volume: $V = 3 \\times 3 \\times 5 = 45$.",
          "Face areas: $3 \\times 3 = 9$, $3 \\times 5 = 15$, and $3 \\times 5 = 15$.",
          "Surface area: $SA = 2(9 + 15 + 15) = 2(39) = 78$."
        ],
        "answer": "Volume 45, surface area 78",
        "revealPrompt": "Reveal the steps"
      },
      "commonTrap": {
        "title": "Forgetting the factor of 2",
        "wrongMove": "Adding $lw + lh + wh$ only once.",
        "whyItFails": "A rectangular prism has two of each face.",
        "fix": "Use $SA = 2(lw + lh + wh)$."
      },
      "quickCheck": {
        "prompt": "A rectangular prism is $2$ by $5$ by $6$. Find its volume and surface area.",
        "answer": "Volume 60, surface area 104",
        "hint": "Volume is $2 \\times 5 \\times 6$. Surface area is $2(10 + 12 + 30)$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Missing Dimensions and Cylinders",
      "intuition": "Divide volume by the product of the two known edges to recover the missing edge. A cylinder stacks circles, so $V = \\pi r^2 h$.",
      "workedExample": {
        "title": "Missing height and cylinder volume",
        "prompt": "A rectangular prism has volume $40$, length $5$, and width $2$. What is its height? A cylinder has radius $3$ and height $2$. Find its volume using $\\pi \\approx 3.14$.",
        "steps": [
          "Base area: $5 \\times 2 = 10$.",
          "Height $= 40 \\div 10 = 4$.",
          "Cylinder: $V = 3.14 \\times 3^2 \\times 2 = 3.14 \\times 9 \\times 2 = 56.52$."
        ],
        "answer": "Height 4, cylinder volume 56.52",
        "revealPrompt": "Reveal the steps"
      },
      "commonTrap": {
        "title": "Dividing by only one edge",
        "wrongMove": "Computing $40 \\div 5 = 8$ for the missing height.",
        "whyItFails": "Volume must be divided by the full base area, length times width.",
        "fix": "First multiply the two known edges, then divide."
      },
      "quickCheck": {
        "prompt": "A rectangular prism has volume $40$, length $4$, and width $5$. What is its height?",
        "answer": "2",
        "hint": "Height $= 40 \\div (4 \\times 5)$."
      }
    }
  ],
  "right-triangle-trig": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Sine from a $3$-$4$-$5$ triangle",
      "intuition": "Sine compares the side opposite the angle with the hypotenuse.",
      "workedExample": {
        "title": "Sine from a $3$-$4$-$5$ triangle",
        "prompt": "Angle $A$ has opposite side $3$, adjacent side $4$, and hypotenuse $5$. What is $\\sin A$ as a simplified fraction?",
        "steps": [
          "Sine is opposite over hypotenuse.",
          "$\\sin A = \\frac{3}{5}$."
        ],
        "answer": "3/5",
        "revealPrompt": "Which two sides does sine use?"
      },
      "commonTrap": {
        "title": "Using the adjacent side",
        "wrongMove": "Using $\\frac{4}{5}$ instead of $\\frac{3}{5}$.",
        "whyItFails": "Sine uses the opposite side, not the adjacent side.",
        "fix": "Label opposite, adjacent, and hypotenuse before forming the ratio."
      },
      "quickCheck": {
        "prompt": "In a right triangle, $\\angle A$ has opposite side $20$, adjacent side $21$, and hypotenuse $29$. What is $\\sin A$ as a simplified fraction?",
        "answer": "20/29",
        "hint": "Sine is opposite over hypotenuse."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Tangent from a $7$-$24$-$25$ triangle",
      "intuition": "Tangent compares the opposite side with the adjacent side and does not use the hypotenuse.",
      "workedExample": {
        "title": "Tangent from a $7$-$24$-$25$ triangle",
        "prompt": "In a right triangle, $\\angle A$ has opposite side $7$, adjacent side $24$, and hypotenuse $25$. What is $\\tan A$ as a simplified fraction?",
        "steps": [
          "Tangent uses opposite over adjacent.",
          "$\\tan A = \\frac{7}{24}$."
        ],
        "answer": "7/24",
        "revealPrompt": "Which two sides does tangent use?"
      },
      "commonTrap": {
        "title": "Inverting tangent",
        "wrongMove": "Using $\\frac{24}{7}$ instead of $\\frac{7}{24}$.",
        "whyItFails": "Tangent is opposite over adjacent, not adjacent over opposite.",
        "fix": "Say the ratio in order: opposite first, adjacent second."
      },
      "quickCheck": {
        "prompt": "In a right triangle, $\\angle A$ has opposite side $20$, adjacent side $21$, and hypotenuse $29$. What is $\\cos A$ as a simplified fraction?",
        "answer": "21/29",
        "hint": "Cosine is adjacent over hypotenuse."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Recovering the adjacent side from cosine",
      "intuition": "If cosine is adjacent over hypotenuse, then adjacent equals cosine times hypotenuse.",
      "workedExample": {
        "title": "Adjacent side from cosine",
        "prompt": "A right triangle has hypotenuse $87$. For $\\angle A$, $\\cos A = \\frac{21}{29}$. What is the side adjacent to $\\angle A$?",
        "steps": [
          "Cosine is adjacent over hypotenuse, so adjacent equals cosine times hypotenuse.",
          "$\\text{adjacent} = \\frac{21}{29} \\times 87$.",
          "Cancel before multiplying: $87 = 29 \\times 3$, so $\\frac{21}{29} \\times 87 = 21 \\times 3 = 63$."
        ],
        "answer": "63",
        "revealPrompt": "Should you multiply or divide the ratio by $87$ to recover the adjacent side?"
      },
      "commonTrap": {
        "title": "Dividing instead of multiplying",
        "wrongMove": "Computing $\\frac{21}{29} \\div 87$ instead of $\\frac{21}{29} \\times 87$.",
        "whyItFails": "The adjacent side is smaller than the hypotenuse, so it is obtained by multiplying the hypotenuse by a fraction less than $1$.",
        "fix": "Rewrite $\\cos A = \\frac{\\text{adjacent}}{\\text{hypotenuse}}$ and solve for adjacent."
      },
      "quickCheck": {
        "prompt": "A right triangle has hypotenuse $50$. For $\\angle A$, $\\cos A = \\frac{24}{25}$. What is the side adjacent to $\\angle A$?",
        "answer": "48",
        "hint": "Adjacent equals cosine times hypotenuse."
      }
    }
  ],
  "absolute-value-equations": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Distance on the Number Line",
      "intuition": "The equation $|x - a| = c$ asks which points are distance $c$ from $a$. There is one point on each side of $a$.",
      "workedExample": {
        "title": "Larger root by distance",
        "prompt": "Solve $|x - 3| = 5$ and give the larger solution.",
        "steps": [
          "The solutions are distance five from three.",
          "Add five to get eight, or subtract five to get negative two.",
          "The larger solution is eight."
        ],
        "answer": "8",
        "revealPrompt": "Reveal the larger root"
      },
      "commonTrap": {
        "title": "One branch only",
        "wrongMove": "Reporting only $a - c$ and forgetting the point on the other side of the center.",
        "whyItFails": "Distance can be reached in either direction from the center.",
        "fix": "Write both signed cases before solving."
      },
      "quickCheck": {
        "prompt": "Solve $|x + 2| = 4$ and give the sum of the two solutions.",
        "answer": "-4",
        "hint": "The center is negative two; add and subtract four."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Isolate First, Then Split",
      "intuition": "For $k|ax + b| + d = m$, undo the outer operations first so the absolute value equals a positive distance.",
      "workedExample": {
        "title": "Isolate before splitting",
        "prompt": "Solve $2|3x - 6| + 4 = 16$ and give the sum of the two solutions.",
        "steps": [
          "Subtract four and divide by two to get $|3x - 6| = 6$.",
          "Split into $3x - 6 = 6$ and $3x - 6 = -6$.",
          "The solutions are four and zero, whose sum is four."
        ],
        "answer": "4",
        "revealPrompt": "Reveal the sum"
      },
      "commonTrap": {
        "title": "Splitting too early",
        "wrongMove": "Splitting the inner expression before isolating the absolute value.",
        "whyItFails": "The outer operations still distort the target distance and the center.",
        "fix": "Isolate the absolute value first, then write two signed cases."
      },
      "quickCheck": {
        "prompt": "Solve $3|x + 1| - 2 = 10$ and give the product of the two solutions.",
        "answer": "-15",
        "hint": "Isolate to get $|x + 1| = 4$, then solve both cases."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Inequalities as Distance Bands",
      "intuition": "An inequality such as $|ax + b| < c$ describes points within distance $c$ of the center, while $|ax + b| \\geq c$ describes points at least that far away.",
      "workedExample": {
        "title": "Counting integer solutions",
        "prompt": "How many integers satisfy $|x - 1| < 4$?",
        "steps": [
          "Rewrite as $-4 < x - 1 < 4$.",
          "Add $1$ throughout to get $-3 < x < 5$.",
          "The integer solutions are $-2, -1, 0, 1, 2, 3,$ and $4$, for a total of $7$ (since $|x - a| < c$ has $2c - 1$ integer solutions)."
        ],
        "answer": "7",
        "revealPrompt": "Reveal the count"
      },
      "commonTrap": {
        "title": "Reversing an endpoint",
        "wrongMove": "Reporting the lower endpoint when the upper endpoint is requested.",
        "whyItFails": "The distance band has two endpoints, and only one matches the question.",
        "fix": "Solve the compound inequality fully, then read off the requested endpoint."
      },
      "quickCheck": {
        "prompt": "Solve $|x + 2| \\geq 3$ and give the lower endpoint of the right-hand branch.",
        "answer": "1",
        "hint": "The right-hand case is $x + 2 \\geq 3$."
      }
    }
  ],
  "counting-permutations-combinations": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Fundamental Counting Principle and Permutations",
      "intuition": "When order matters, fill positions one at a time and multiply the number of choices at each position.",
      "workedExample": {
        "title": "Arrange five books in a row",
        "prompt": "How many ways can $5$ distinct books be arranged in a row?",
        "steps": [
          "Fill the first position in $5$ ways.",
          "Fill the second position in $4$ ways, then $3$, $2$, and $1$ ways.",
          "Multiply: $5 \\times 4 \\times 3 \\times 2 \\times 1 = 120$."
        ],
        "answer": "120",
        "revealPrompt": "Reveal the arrangement count"
      },
      "commonTrap": {
        "title": "Treating order as irrelevant",
        "wrongMove": "Divide by the rearrangements, as if using $P(n, k)$ were a combination.",
        "whyItFails": "A permutation keeps distinct orders separate, so dividing removes valid arrangements.",
        "fix": "Use $P(n, k) = \\frac{n!}{(n-k)!}$ when the sequence of choices matters."
      },
      "quickCheck": {
        "prompt": "How many ways can $4$ distinct flags be arranged in a row?",
        "answer": "24",
        "hint": "Multiply the shrinking number of choices for each position."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Combinations",
      "intuition": "When order does not matter, count ordered arrangements and divide by the rearrangements of the chosen items.",
      "workedExample": {
        "title": "Choose a committee",
        "prompt": "How many ways can $3$ students be chosen from $8$ students for a committee?",
        "steps": [
          "Count ordered triples: $P(8, 3) = 8 \\times 7 \\times 6$.",
          "Divide by the rearrangements of the chosen triple: $3! = 6$.",
          "Compute $\\frac{8 \\times 7 \\times 6}{6} = 56$."
        ],
        "answer": "56",
        "revealPrompt": "Reveal the committee count"
      },
      "commonTrap": {
        "title": "Using a permutation for an unordered choice",
        "wrongMove": "Answer with $P(n, k)$ even though every ordering of the same set is identical.",
        "whyItFails": "Each subset is counted once for each of its rearrangements.",
        "fix": "Divide by $k!$ to obtain $\\binom{n}{k}$."
      },
      "quickCheck": {
        "prompt": "How many ways can $4$ students be chosen from $7$ students for a team?",
        "answer": "35",
        "hint": "Use $\\binom{7}{4}$ and simplify the factorial ratio."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Constrained Counting Across Two Groups",
      "intuition": "When choices come from two disjoint groups, choose from each group separately and multiply the independent counts.",
      "workedExample": {
        "title": "Choose from two classes",
        "prompt": "How many ways can $2$ students be chosen from $5$ seniors and $2$ students be chosen from $4$ juniors?",
        "steps": [
          "Choose the seniors: $\\binom{5}{2} = 10$.",
          "Choose the juniors: $\\binom{4}{2} = 6$.",
          "Multiply the independent choices: $10 \\times 6 = 60$."
        ],
        "answer": "60",
        "revealPrompt": "Reveal the combined count"
      },
      "commonTrap": {
        "title": "Adding instead of multiplying groups",
        "wrongMove": "Add the two group counts, or treat the choice as one pool of $4$ items.",
        "whyItFails": "A full selection requires a choice from both groups, so the counts multiply.",
        "fix": "Use $\\binom{m}{a} \\times \\binom{n}{b}$ for disjoint groups."
      },
      "quickCheck": {
        "prompt": "How many ways can $1$ student be chosen from $4$ seniors and $2$ students be chosen from $3$ juniors?",
        "answer": "12",
        "hint": "Choose from each group separately, then multiply."
      }
    }
  ]
};
