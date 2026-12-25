import type { KnowledgePointSpec } from "../types";

export type NodeKnowledgePoints = [KnowledgePointSpec, KnowledgePointSpec, KnowledgePointSpec];

export const KP_UNITS_1_TO_3: Readonly<Record<string, NodeKnowledgePoints>> = {
  "place-value": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Digit value in a three-digit number",
      "intuition": "In a three-digit number, the first digit is always in the hundreds place and is worth $100$ each.",
      "workedExample": {
        "title": "Value of the digit $8$ in $865$",
        "prompt": "What is the value of the digit $8$ in $865$?",
        "steps": [
          "Count from the right in $865$: the ones digit is $5$, the tens digit is $6$, and the hundreds digit is $8$.",
          "Multiply digit by place: $8 \\times 100 = 800$."
        ],
        "answer": "800",
        "revealPrompt": "Before you reveal: which place does the $8$ sit in, and what number will you multiply it by?"
      },
      "commonTrap": {
        "title": "Reporting the bare digit $8$ instead of its place value $800$.",
        "wrongMove": "Answering $8$ for the value of the digit $8$ in $865$.",
        "whyItFails": "A digit by itself ignores its column; in the hundreds column each unit is worth $100$.",
        "fix": "Count places from the right (ones, tens, hundreds) and multiply the digit by its place value."
      },
      "quickCheck": {
        "prompt": "What is the value of the digit $7$ in $742$?",
        "answer": "700",
        "hint": "Count from the right: $2$ is ones, $4$ is tens, so $7$ is in the hundreds place."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Expanded form for a four-digit number",
      "intuition": "Expanded form replaces one number with a sum where each term pairs a digit with its place value.",
      "workedExample": {
        "title": "Expanded form of $6,145$",
        "prompt": "Write $6,145$ as a sum of its place values.",
        "steps": [
          "Count from the right in $6,145$: the ones digit is $5$, the tens digit is $4$, the hundreds digit is $1$, and the thousands digit is $6$.",
          "Thousands: $6 \\times 1,000 = 6,000$.",
          "Hundreds: $1 \\times 100 = 100$. Tens: $4 \\times 10 = 40$. Ones: $5$.",
          "Add the place values: $6,000 + 100 + 40 + 5$."
        ],
        "answer": "6000 + 100 + 40 + 5",
        "revealPrompt": "Before you reveal: predict the thousands piece and the hundreds piece for $6,145$."
      },
      "commonTrap": {
        "title": "Dropping the zeros on higher places when writing expanded form.",
        "wrongMove": "Writing $6 + 1 + 4 + 5$ instead of $6000 + 100 + 40 + 5$.",
        "whyItFails": "Summing the bare digits gives $16$, which loses every factor of $10$ encoded by column position.",
        "fix": "Write each nonzero digit followed by one zero for every column to its right."
      },
      "quickCheck": {
        "prompt": "Write $4,328$ in expanded form as a sum of its place values.",
        "answer": "4000 + 300 + 20 + 8",
        "hint": "Pair each digit with thousands, hundreds, tens, and ones, then add the four terms."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Large places in a six-digit number",
      "intuition": "Place value keeps growing by a factor of $10$ per column, reaching $100,000$ in the hundred-thousands place of a six-digit number.",
      "workedExample": {
        "title": "Value of the digit $6$ in $615,279$",
        "prompt": "What is the value of the digit $6$ in $615,279$?",
        "steps": [
          "Count from the right in $615,279$: ones, tens, hundreds, thousands, ten-thousands, then hundred-thousands.",
          "The $6$ sits in the hundred-thousands place, one column left of the ten-thousands digit $1$, which is worth $10,000$.",
          "Multiply: $6 \\times 100,000 = 600,000$."
        ],
        "answer": "600000",
        "revealPrompt": "Before you reveal: count six places from the right and name the place of the $6$ before multiplying."
      },
      "commonTrap": {
        "title": "Confusing the ten-thousands place with the hundred-thousands place.",
        "wrongMove": "Multiplying the leading digit of a six-digit number by $10,000$ instead of $100,000$.",
        "whyItFails": "Counting five columns instead of six leaves the answer ten times too small.",
        "fix": "Group digits in threes from the right: the sixth digit sits in the hundred-thousands ($100,000$) column."
      },
      "quickCheck": {
        "prompt": "What is the value of the digit $4$ in $482,913$?",
        "answer": "400000",
        "hint": "The $4$ is six places from the right, so multiply $4$ by $100,000$."
      }
    }
  ],
  "multi-digit-ops": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Two-digit by one-digit multiplication with a carry",
      "intuition": "Multiply the ones first, carry any excess tens, then multiply the tens.",
      "workedExample": {
        "title": "Two-digit by one-digit multiplication with a carry",
        "prompt": "Compute $24 \\times 5$.",
        "steps": [
          "Ones: $4 \\times 5 = 20$, so write $0$ and carry $2$ tens.",
          "Tens: $2 \\times 5 = 10$, plus the carried $2$ gives $12$ tens.",
          "Combine: $12$ tens and $0$ ones is $120$."
        ],
        "answer": "120",
        "revealPrompt": "What happens to the $20$ from the ones product?"
      },
      "commonTrap": {
        "title": "Writing $20$ in the ones place instead of writing $0$ and carrying $2$ tens in $24 \\times 5$.",
        "wrongMove": "Writing $20$ in the ones place instead of writing $0$ and carrying $2$ tens in $24 \\times 5$.",
        "whyItFails": "The ones place can hold only one digit, so the excess $2$ must move to the tens place.",
        "fix": "Write $0$ in the ones place and carry $2$ tens before multiplying the tens digit."
      },
      "quickCheck": {
        "prompt": "Compute $79 \\times 6$.",
        "answer": "474",
        "hint": "Multiply the ones first, then the tens, carrying as needed."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Two-digit by two-digit multiplication by splitting into tens and ones",
      "intuition": "Split the second factor into tens and ones, multiply each part separately, then add the partial products aligned by place value.",
      "workedExample": {
        "title": "Split multiplication mentally",
        "prompt": "Compute $38 \\times 14$.",
        "steps": [
          "Split $14$ into $10 + 4$.",
          "$38 \\times 10 = 380$ and $38 \\times 4 = 152$.",
          "Add the parts, aligned by place value: $380 + 152 = 532$."
        ],
        "answer": "532",
        "revealPrompt": "Why is $38 \\times 10$ equal to $380$ rather than $38$?"
      },
      "commonTrap": {
        "title": "Forming the tens partial product as $38$ instead of $380$ in $38 \\times 14$.",
        "wrongMove": "Forming the tens partial product as $38$ instead of $380$ in $38 \\times 14$.",
        "whyItFails": "Multiplying by $10$ shifts the digits one place to the left, adding a zero in the ones place.",
        "fix": "Write the tens partial product with a zero in the ones place before adding."
      },
      "quickCheck": {
        "prompt": "Compute $33 \\times 18$.",
        "answer": "594",
        "hint": "Split $18$ into $10 + 8$, multiply each part by $33$, and add."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Subtraction across zeros and multiplication with carries in both partial products",
      "intuition": "Regroup through a zero tens place by borrowing $10$, or use count-up jumps, then verify by addition. For multiplication, carry in the ones partial product and again when adding partial products.",
      "workedExample": {
        "title": "Subtract across zeros cleanly",
        "prompt": "Compute $407 - 398$.",
        "steps": [
          "Compare the ones digits: $7 < 8$, so regroup through the zero tens place.",
          "Regroup as $3$ hundreds, $10$ tens, and $17$ ones, then subtract: $17 - 8 = 9$, $10 - 9 = 1$, and $3 - 3 = 0$.",
          "The result is $9$. Check: $9 + 398 = 407$."
        ],
        "answer": "9",
        "revealPrompt": "How many tens are available to regroup when the tens digit is $0$?"
      },
      "commonTrap": {
        "title": "Borrowing $1$ instead of $10$ through the zero tens place in $407 - 398$.",
        "wrongMove": "Borrowing $1$ instead of $10$ through the zero tens place in $407 - 398$.",
        "whyItFails": "One ten is worth $10$ ones, so borrowing must add $10$ to the ones place, not $1$.",
        "fix": "Borrow one hundred, make it $10$ tens, then borrow one ten to make $17$ ones."
      },
      "quickCheck": {
        "prompt": "Compute $47 \\times 19$.",
        "answer": "893",
        "hint": "Split $19$ into $10 + 9$, multiply each part by $47$, and add the partial products."
      }
    }
  ],
  "order-of-ops": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Warm-up: Multiplication Before Addition",
      "intuition": "Multiplication outranks addition, even when the addition appears first.",
      "workedExample": {
        "title": "Multiply first, then add",
        "prompt": "Evaluate $3 + 5 \\times 5$.",
        "steps": [
          "Multiply first: $5 \\times 5 = 25$.",
          "Then add: $3 + 25 = 28$."
        ],
        "answer": "28",
        "revealPrompt": "What should you calculate first: the addition or $5 \\times 5$?"
      },
      "commonTrap": {
        "title": "Working strictly left to right and adding before multiplying.",
        "wrongMove": "Computing $(3 + 5) \\times 5 = 40$ for $3 + 5 \\times 5$.",
        "whyItFails": "Addition binds less tightly than multiplication unless parentheses group the sum explicitly.",
        "fix": "Scan for multiplication and division first, evaluate $5 \\times 5 = 25$, and then add $3$."
      },
      "quickCheck": {
        "prompt": "Evaluate $4 + 3 \\times 6$.",
        "answer": "22",
        "hint": "Multiply $3 \\times 6$ first, then add $4$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Core: Multiplication and Division Before Addition and Subtraction",
      "intuition": "Multiplication and division share a tier and are done left to right; addition and subtraction share a lower tier.",
      "workedExample": {
        "title": "Core multiplication before addition",
        "prompt": "Evaluate $3 + 6 \\times 3$.",
        "steps": [
          "Multiply first: $6 \\times 3 = 18$.",
          "Then add: $3 + 18 = 21$."
        ],
        "answer": "21",
        "revealPrompt": "Do you add $3 + 6$ first, or multiply $6 \\times 3$ first?"
      },
      "commonTrap": {
        "title": "Doing multiplication ahead of division when division appears to the left.",
        "wrongMove": "Evaluating $12 \\div 3 \\times 2$ as $12 \\div 6 = 2$ instead of $(12 \\div 3) \\times 2 = 8$.",
        "whyItFails": "Multiplication and division share the same priority level and must be evaluated left to right.",
        "fix": "Move left to right through any consecutive multiplications and divisions before adding or subtracting."
      },
      "quickCheck": {
        "prompt": "Evaluate $18 \\div 3 \\times 2 + 5$.",
        "answer": "17",
        "hint": "Work $18 \\div 3 = 6$ first, multiply by $2$ to get $12$, then add $5$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Mastery: Parentheses, Exponents, Then MD and AS",
      "intuition": "Parentheses and exponents override the default MD and AS order.",
      "workedExample": {
        "title": "Parentheses, square, then subtract",
        "prompt": "Evaluate $(6 + 4)^2 - 3$.",
        "steps": [
          "Parentheses first: $6 + 4 = 10$.",
          "Square that sum: $10^2 = 100$.",
          "Subtract: $100 - 3 = 97$."
        ],
        "answer": "97",
        "revealPrompt": "What is inside the parentheses, and what happens to that sum before subtracting $3$?"
      },
      "commonTrap": {
        "title": "Distributing the square across a sum inside parentheses.",
        "wrongMove": "Rewriting $(6 + 4)^2$ as $6^2 + 4^2 = 52$ instead of $10^2 = 100$.",
        "whyItFails": "Exponents do not distribute over addition; the grouped sum must collapse before squaring.",
        "fix": "Simplify inside the parentheses first, apply the exponent to that result, and finish subtraction last."
      },
      "quickCheck": {
        "prompt": "Evaluate $(5 + 2)^2 - 9$.",
        "answer": "40",
        "hint": "Add inside the parentheses to get $7$, square it to $49$, then subtract $9$."
      }
    }
  ],
  "factors-multiples": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "GCF When One Number Divides the Other",
      "intuition": "If the smaller number divides the larger number exactly, the smaller number itself is the greatest common factor.",
      "workedExample": {
        "title": "Find the Greatest Common Factor (GCF)",
        "prompt": "Find $\\text{GCF}(6, 12)$.",
        "steps": [
          "$12 = 6 \\times 2$, so $6$ is a factor of both numbers.",
          "No larger factor of $6$ can divide both, so $\\text{GCF}(6, 12) = 6$."
        ],
        "answer": "6",
        "revealPrompt": "Check whether the smaller number divides the larger number exactly."
      },
      "commonTrap": {
        "title": "Listing All Factors Unnecessarily",
        "wrongMove": "Listing every factor of both numbers before noticing that $6$ divides $12$.",
        "whyItFails": "The divisor shortcut is faster and less error-prone when one number divides the other.",
        "fix": "First test whether the smaller number divides the larger number."
      },
      "quickCheck": {
        "prompt": "Find $\\text{GCF}(2, 8)$.",
        "answer": "2",
        "hint": "$2$ divides $8$, so the greatest common factor is $2$ itself."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "GCF and LCM for Two Numbers",
      "intuition": "For GCF, find the largest shared divisor. For LCM, find the smallest number divisible by both numbers.",
      "workedExample": {
        "title": "Find the Greatest Common Factor (GCF)",
        "prompt": "Find $\\text{GCF}(24, 36)$.",
        "steps": [
          "List shared divisors of $24$ and $36$.",
          "$24 = 12 \\times 2$ and $36 = 12 \\times 3$ (no shared factor left between $2$ and $3$).",
          "So $\\text{GCF}(24, 36) = 12$."
        ],
        "answer": "12",
        "revealPrompt": "Find the largest whole number that divides both numbers with no remainder."
      },
      "commonTrap": {
        "title": "Confusing GCF with LCM",
        "wrongMove": "Returning a common multiple when a common factor is requested.",
        "whyItFails": "A factor is less than or equal to each number, while a multiple is greater than or equal to each number.",
        "fix": "Check whether the answer divides both inputs for GCF, or is divisible by both inputs for LCM."
      },
      "quickCheck": {
        "prompt": "Find $\\text{LCM}(6, 8)$.",
        "answer": "24",
        "hint": "Check multiples of $8$: $8, 16, 24, 32 \\dots$ and test divisibility by $6$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "LCM for Three Numbers",
      "intuition": "Build the LCM pairwise: first combine two numbers, then combine the result with the third number.",
      "workedExample": {
        "title": "Find the Least Common Multiple (LCM)",
        "prompt": "Find $\\text{LCM}(8, 10, 12)$.",
        "steps": [
          "$\\text{LCM}(8, 10) = 40$.",
          "$\\text{LCM}(40, 12) = 120$."
        ],
        "answer": "120",
        "revealPrompt": "Take the LCM of the first pair, then the LCM of that result with $12$."
      },
      "commonTrap": {
        "title": "Stopping After Two Numbers",
        "wrongMove": "Stopping after $\\text{LCM}(8, 10) = 40$ and forgetting the third number $12$.",
        "whyItFails": "$40$ is not divisible by $12$, so it is not a common multiple of all three numbers.",
        "fix": "Combine the pairwise LCM with the remaining number and verify divisibility by all three."
      },
      "quickCheck": {
        "prompt": "Find $\\text{LCM}(4, 10, 15)$.",
        "answer": "60",
        "hint": "Take the LCM of the first pair, then the LCM of that result with $15$."
      }
    }
  ],
  "integers-negatives": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Move right from $0$ or a positive start",
      "intuition": "Moving right adds units to the starting point. From $0$ or a positive start, the landing point is simply the start plus the number of units moved.",
      "workedExample": {
        "title": "Move right from $0$",
        "prompt": "Start at $0$ on a number line and move $4$ units to the right. Where do you land?",
        "steps": [
          "Moving right means add: $0 + 4$.",
          "$0 + 4 = 4$."
        ],
        "answer": "4",
        "revealPrompt": "What operation does moving right represent?"
      },
      "commonTrap": {
        "title": "Treating right as subtraction",
        "wrongMove": "Subtracting the move from the start, for example writing $0 - 4 = -4$.",
        "whyItFails": "Rightward movement increases position, so it must be addition, not subtraction.",
        "fix": "Translate every right move into addition before calculating."
      },
      "quickCheck": {
        "prompt": "Start at $6$ on a number line and move $1$ unit to the right. Where do you land?",
        "answer": "7",
        "hint": "Moving right adds the number of units to the starting point."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Move right from a negative start and compare negatives",
      "intuition": "A negative start is left of $0$. Moving right first travels toward $0$; if units remain, continue into positive territory. The farther right a number is, the greater it is, so $-3 > -9$.",
      "workedExample": {
        "title": "Move right across zero",
        "prompt": "Start at $-3$ on a number line and move $12$ units to the right. Where do you land?",
        "steps": [
          "From $-3$ to $0$ takes $3$ units right.",
          "Remaining move: $12 - 3 = 9$ units past $0$.",
          "So the landing spot is $9$."
        ],
        "answer": "9",
        "revealPrompt": "How many right-steps are needed just to reach $0$ from $-3$?"
      },
      "commonTrap": {
        "title": "Using absolute value to compare negatives",
        "wrongMove": "Choosing $-9$ as greater because $9 > 3$.",
        "whyItFails": "On a number line, $-9$ is farther left than $-3$, and farther left means smaller.",
        "fix": "Compare positions, not absolute values: the negative closer to $0$ is greater."
      },
      "quickCheck": {
        "prompt": "Start at $-5$ on a number line and move $11$ units to the right. Where do you land?",
        "answer": "6",
        "hint": "Count how many steps it takes to reach $0$ first."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Move left across zero and reverse a move",
      "intuition": "Moving left subtracts units. From a positive start, a move longer than the start passes through $0$ and lands on a negative number. A move that ends exactly at $0$ does not overshoot. A move can also be reversed by splitting its distance at $0$.",
      "workedExample": {
        "title": "Move left across zero",
        "prompt": "Start at $8$ on a number line and move $16$ units to the left. Where do you land?",
        "steps": [
          "From $8$ to $0$ takes $8$ units left.",
          "Remaining move: $16 - 8 = 8$ steps past $0$, to the left.",
          "So the landing spot is $-8$."
        ],
        "answer": "-8",
        "revealPrompt": "Predict the overshoot: after reaching $0$ from $8$, how many left-steps remain?"
      },
      "commonTrap": {
        "title": "Dropping the negative sign after crossing zero",
        "wrongMove": "Answering $8$ instead of $-8$ after moving $16$ units left from $8$.",
        "whyItFails": "The remaining $8$ steps go left of $0$, so the landing point is negative.",
        "fix": "Track the overshoot past $0$ and attach a negative sign when the move continues left of $0$."
      },
      "quickCheck": {
        "prompt": "You start at $3$ on a number line, move left, and land at $-4$. How many units did you move?",
        "answer": "7",
        "hint": "Split the move at $0$: count from $3$ to $0$, then from $0$ to $-4$."
      }
    }
  ],
  "fraction-meaning": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Meaning of a Fraction and Simplifying by a Shared Factor",
      "intuition": "The denominator names the size of one equal piece and the numerator counts how many pieces are present. Dividing both parts by the same factor keeps the value unchanged.",
      "workedExample": {
        "title": "Simplify using a shared factor of $2$",
        "prompt": "Simplify $\\frac{2}{6}$ to lowest terms.",
        "steps": [
          "Both $2$ and $6$ are divisible by $2$.",
          "$\\text{GCF}(2, 6) = 2$.",
          "$\\frac{2 \\div 2}{6 \\div 2} = \\frac{1}{3}$."
        ],
        "answer": "1/3",
        "revealPrompt": "What number divides both $2$ and $6$?"
      },
      "commonTrap": {
        "title": "Dividing only one part",
        "wrongMove": "Dividing only the denominator by $2$ to get $\\frac{2}{3}$.",
        "whyItFails": "Equivalent fractions require dividing both the numerator and the denominator by the same factor.",
        "fix": "Divide both parts by $2$: $\\frac{2 \\div 2}{6 \\div 2} = \\frac{1}{3}$."
      },
      "quickCheck": {
        "prompt": "Simplify $\\frac{2}{4}$ to lowest terms.",
        "answer": "1/2",
        "hint": "Both $2$ and $4$ are divisible by $2$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Simplifying with the GCF",
      "intuition": "To reach lowest terms in one step, divide both parts by their greatest common factor, then verify that no common factor greater than $1$ remains.",
      "workedExample": {
        "title": "Use the GCF of $10$ and $12$",
        "prompt": "Simplify $\\frac{10}{12}$ to lowest terms.",
        "steps": [
          "Find $\\text{GCF}(10, 12) = 2$.",
          "Divide both parts by $2$: $\\frac{10 \\div 2}{12 \\div 2} = \\frac{5}{6}$.",
          "Check: $5$ and $6$ share no factor greater than $1$, so $\\frac{5}{6}$ is in lowest terms."
        ],
        "answer": "5/6",
        "revealPrompt": "What is the largest number dividing both $10$ and $12$?"
      },
      "commonTrap": {
        "title": "Stopping before lowest terms",
        "wrongMove": "Dividing $\\frac{12}{15}$ by $2$ incorrectly or dividing by a non-GCF and stopping.",
        "whyItFails": "A non-GCF division may leave a common factor, and dividing by a non-divisor changes the value.",
        "fix": "Use $\\text{GCF}(12, 15) = 3$: $\\frac{12 \\div 3}{15 \\div 3} = \\frac{4}{5}$."
      },
      "quickCheck": {
        "prompt": "Simplify $\\frac{12}{15}$ to lowest terms.",
        "answer": "4/5",
        "hint": "Find the $\\text{GCF}$ of $12$ and $15$ and divide both parts by it."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Missing Numerators and Scale Factors",
      "intuition": "Find the denominator scale factor first, then apply exactly the same factor to the numerator. This works for scaling up and scaling down.",
      "workedExample": {
        "title": "Find a missing numerator after doubling",
        "prompt": "What numerator makes $\\frac{?}{16} = \\frac{3}{8}$?",
        "steps": [
          "Find the denominator scale factor: $16 \\div 8 = 2$.",
          "Apply the same factor to the numerator: $3 \\times 2 = 6$.",
          "Verify: $\\frac{3}{8} = \\frac{3 \\times 2}{8 \\times 2} = \\frac{6}{16}$."
        ],
        "answer": "6",
        "revealPrompt": "The denominators go from $8$ to $16$ — by what factor did they scale, and what must happen to the numerator?"
      },
      "commonTrap": {
        "title": "Scaling only the denominator",
        "wrongMove": "Keeping the numerator as $3$ when the denominator changes from $8$ to $16$.",
        "whyItFails": "Changing only one part changes the fraction value.",
        "fix": "Scale both parts by $2$: $\\frac{3 \\times 2}{8 \\times 2} = \\frac{6}{16}$."
      },
      "quickCheck": {
        "prompt": "Find $x$ so that $\\frac{3}{4} = \\frac{x}{20}$.",
        "answer": "15",
        "hint": "The denominator scale factor is $20 \\div 4 = 5$."
      }
    }
  ],
  "fraction-add-sub": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Same denominator: add the tops only",
      "intuition": "Pieces of the same size can be counted together. The denominator names the piece size, so it stays unchanged.",
      "workedExample": {
        "title": "Add with the same denominator",
        "prompt": "Compute $\\frac{2}{8} + \\frac{7}{8}$ (give a simplified fraction).",
        "steps": [
          "The denominator is already $8$.",
          "Add the numerators: $2 + 7 = 9$.",
          "The result is $\\frac{9}{8}$, which is already simplified."
        ],
        "answer": "9/8",
        "revealPrompt": "What stays the same when the denominators already match?"
      },
      "commonTrap": {
        "title": "Adding denominators too",
        "wrongMove": "Computing $\\frac{2+7}{8+8} = \\frac{9}{16}$.",
        "whyItFails": "The denominator is the piece size, not a count of pieces. Adding denominators changes the piece size.",
        "fix": "Add only the numerators and keep the shared denominator."
      },
      "quickCheck": {
        "prompt": "Compute $\\frac{1}{5} + \\frac{3}{5}$ (give a simplified fraction).",
        "answer": "4/5",
        "hint": "The denominators already match. Add the numerators and keep the denominator."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Unlike denominators: build a common denominator",
      "intuition": "Different denominators mean different piece sizes. Rescale both fractions to the same piece size first, then add the numerators.",
      "workedExample": {
        "title": "Add with unlike denominators",
        "prompt": "Compute $\\frac{1}{2} + \\frac{4}{5}$ (give a simplified fraction).",
        "steps": [
          "Common denominator: $\\text{LCM}(2, 5) = 10$.",
          "Rewrite: $\\frac{5}{10} + \\frac{8}{10}$.",
          "Add numerators: $\\frac{13}{10}$.",
          "The result is already simplified."
        ],
        "answer": "13/10",
        "revealPrompt": "What must be equal before the numerators can be added?"
      },
      "commonTrap": {
        "title": "Adding straight across",
        "wrongMove": "Computing $\\frac{1+4}{2+5} = \\frac{5}{7}$.",
        "whyItFails": "Halves and fifths are different piece sizes, so their numerators cannot be combined directly.",
        "fix": "Convert both fractions to a common denominator first."
      },
      "quickCheck": {
        "prompt": "Compute $\\frac{1}{3} + \\frac{1}{4}$ (give a simplified fraction).",
        "answer": "7/12",
        "hint": "Convert both fractions to denominator $12$ first, then add numerators."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Subtract with a larger LCM and clean up",
      "intuition": "Subtraction uses the same common-denominator step as addition. After subtracting numerators, always check whether the result can be simplified.",
      "workedExample": {
        "title": "Subtract and simplify",
        "prompt": "Compute $\\frac{6}{8} - \\frac{1}{3}$ (give a simplified fraction).",
        "steps": [
          "Common denominator: $\\text{LCM}(8, 3) = 24$.",
          "Rewrite: $\\frac{18}{24} - \\frac{8}{24} = \\frac{10}{24}$.",
          "Simplify by $\\gcd(10, 24) = 2$: $\\frac{5}{12}$."
        ],
        "answer": "5/12",
        "revealPrompt": "After subtracting, what final check is still required?"
      },
      "commonTrap": {
        "title": "Forgetting to simplify",
        "wrongMove": "Stopping at $\\frac{10}{24}$.",
        "whyItFails": "The prompt requires a simplified fraction, and $10$ and $24$ share the factor $2$.",
        "fix": "Divide numerator and denominator by their GCF."
      },
      "quickCheck": {
        "prompt": "Compute $\\frac{4}{5} - \\frac{3}{8}$ (give a simplified fraction).",
        "answer": "17/40",
        "hint": "Rewrite both fractions with denominator $40$, then subtract the numerators."
      }
    }
  ],
  "fraction-mul-div": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Multiply unit fractions straight across",
      "intuition": "Unit fractions keep the numerator step trivial, so the learner can isolate straight-across multiplication before adding simplification.",
      "workedExample": {
        "title": "Multiply unit fractions",
        "prompt": "Multiply: $\\frac{1}{2} \\times \\frac{1}{6}$ (simplified).",
        "steps": [
          "Multiply the numerators: $1 \\times 1 = 1$.",
          "Multiply the denominators: $2 \\times 6 = 12$, giving $\\frac{1}{12}$.",
          "The result is already simplified because the numerator is $1$: $\\frac{1}{12}$."
        ],
        "answer": "1/12",
        "revealPrompt": "Before multiplying, what is $1 \\times 1$, and which two numbers multiply to form the denominator?"
      },
      "commonTrap": {
        "title": "Adding denominators instead of multiplying",
        "wrongMove": "Computing $\\frac{1}{2} \\times \\frac{1}{6}$ as $\\frac{1}{8}$ by adding $2$ and $6$.",
        "whyItFails": "Multiplication multiplies numerators and denominators separately; it does not add denominators.",
        "fix": "Multiply across: $\\frac{1 \\times 1}{2 \\times 6} = \\frac{1}{12}$."
      },
      "quickCheck": {
        "prompt": "Multiply: $\\frac{1}{3} \\times \\frac{1}{4}$ (simplified).",
        "answer": "1/12",
        "hint": "Multiply the denominators. The numerator stays $1$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Divide by flipping the second fraction and simplifying",
      "intuition": "For $\\frac{2}{6} \\div \\frac{2}{5}$, flipping only the second fraction changes division into multiplication, but the product $\\frac{10}{12}$ still needs simplification.",
      "workedExample": {
        "title": "Divide and simplify",
        "prompt": "Divide: $\\frac{2}{6} \\div \\frac{2}{5}$ (simplified).",
        "steps": [
          "Keep $\\frac{2}{6}$ and flip $\\frac{2}{5}$ to $\\frac{5}{2}$: $\\frac{2}{6} \\div \\frac{2}{5} = \\frac{2}{6} \\times \\frac{5}{2}$.",
          "Multiply across: $\\frac{2 \\times 5}{6 \\times 2} = \\frac{10}{12}$.",
          "Divide the numerator and denominator by $2$: $\\frac{10 \\div 2}{12 \\div 2} = \\frac{5}{6}$."
        ],
        "answer": "5/6",
        "revealPrompt": "Which fraction flips, and after multiplying, what greatest common factor can divide both $10$ and $12$?"
      },
      "commonTrap": {
        "title": "Flipping the first fraction",
        "wrongMove": "Flipping $\\frac{2}{6}$ to $\\frac{6}{2}$ and keeping $\\frac{2}{5}$.",
        "whyItFails": "Only the divisor, the second fraction, is replaced by its reciprocal.",
        "fix": "Keep the first fraction and flip only the second: $\\frac{2}{6} \\times \\frac{5}{2} = \\frac{10}{12} = \\frac{5}{6}$."
      },
      "quickCheck": {
        "prompt": "Divide: $\\frac{4}{5} \\div \\frac{1}{3}$ (simplified).",
        "answer": "12/5",
        "hint": "Keep the first fraction, flip the second fraction, and multiply."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Divide general proper fractions and verify simplification",
      "intuition": "For $\\frac{4}{5} \\div \\frac{3}{4}$, both fractions have numerators greater than $1$, so flipping only the divisor gives $\\frac{4}{5} \\times \\frac{4}{3} = \\frac{16}{15}$, and $16$ and $15$ share no factor greater than $1$.",
      "workedExample": {
        "title": "Divide general fractions",
        "prompt": "Divide: $\\frac{4}{5} \\div \\frac{3}{4}$ (simplified).",
        "steps": [
          "Keep $\\frac{4}{5}$ and flip $\\frac{3}{4}$ to $\\frac{4}{3}$: $\\frac{4}{5} \\div \\frac{3}{4} = \\frac{4}{5} \\times \\frac{4}{3}$.",
          "Multiply across: $\\frac{4 \\times 4}{5 \\times 3} = \\frac{16}{15}$.",
          "Check common factors: $16$ and $15$ share no factor greater than $1$, so $\\frac{16}{15}$ is simplified."
        ],
        "answer": "16/15",
        "revealPrompt": "If you flip only the second fraction, what is the new product before you check whether it is simplified?"
      },
      "commonTrap": {
        "title": "Flipping both fractions",
        "wrongMove": "Flipping both $\\frac{4}{5}$ and $\\frac{3}{4}$ before multiplying.",
        "whyItFails": "Flipping both fractions changes the quotient into a different value.",
        "fix": "Flip only the divisor: $\\frac{4}{5} \\times \\frac{4}{3} = \\frac{16}{15}$."
      },
      "quickCheck": {
        "prompt": "Divide: $\\frac{3}{4} \\div \\frac{2}{5}$ (simplified).",
        "answer": "15/8",
        "hint": "Keep the first fraction, flip the second, then multiply."
      }
    }
  ],
  "decimal-place-ops": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Adding Tenths in One Place",
      "intuition": "One decimal place means tenths. Add the tenths digits, then keep one place after the decimal point.",
      "workedExample": {
        "title": "Add tenths directly",
        "prompt": "Compute $0.2 + 0.7$.",
        "steps": [
          "Add the tenths digits: $2 + 7 = 9$.",
          "Write $9$ tenths with one decimal place: $0.9$."
        ],
        "answer": "0.9",
        "revealPrompt": "Predict first: both numbers are in tenths, so do you need any padding before you add?"
      },
      "commonTrap": {
        "title": "Shifting the decimal point when adding tenths.",
        "wrongMove": "Writing $0.2 + 0.7 = 0.09$ or $9$ instead of $0.9$.",
        "whyItFails": "Adding tenths keeps the sum in the tenths column; only multiplication adds decimal place counts.",
        "fix": "Keep the decimal points stacked vertically so tenths stay aligned with tenths."
      },
      "quickCheck": {
        "prompt": "Compute $0.4 + 0.5$.",
        "answer": "0.9",
        "hint": "Add the tenths digits $4 + 5$ and keep one decimal place."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Aligning Tenths with Hundredths",
      "intuition": "When places differ, pad the shorter number with trailing zeros until decimal points and columns line up, then add as whole columns.",
      "workedExample": {
        "title": "Align tenths with hundredths",
        "prompt": "Compute $6.4 + 0.31$.",
        "steps": [
          "Pad the tenths number to hundredths: $6.4 = 6.40$.",
          "Line up the decimal points and add: $6.40 + 0.31 = 6.71$."
        ],
        "answer": "6.71",
        "revealPrompt": "Predict the key move: which number gets a trailing $0$, and does it change the value?"
      },
      "commonTrap": {
        "title": "Aligning the rightmost digits instead of aligning the decimal points.",
        "wrongMove": "Adding $6.4 + 0.31$ by lining up the $4$ over the $1$ to get $6.35$.",
        "whyItFails": "The $4$ represents tenths ($0.40$), not hundredths ($0.04$), so right-alignment mixes unlike places.",
        "fix": "Pad $6.4$ with a trailing zero to $6.40$ so tenths align with tenths and hundredths with hundredths."
      },
      "quickCheck": {
        "prompt": "Compute $3.5 + 0.24$.",
        "answer": "3.74",
        "hint": "Rewrite $3.5$ as $3.50$, align decimal points, and add."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Multiplying and Counting Total Places",
      "intuition": "For multiplication, multiply as whole numbers first, then place the decimal using the total number of decimal places from both factors.",
      "workedExample": {
        "title": "Multiply and count total places",
        "prompt": "Compute $0.9 \\times 0.84$.",
        "steps": [
          "Ignore decimals and multiply: $9 \\times 84 = 756$.",
          "Count total decimal places: $1 + 2 = 3$.",
          "Place the decimal $3$ digits from the right, adding a leading zero: $0.756$."
        ],
        "answer": "0.756",
        "revealPrompt": "Predict first: will the product need $1 + 2 = 3$ decimal places, or only the $2$ places from the second factor?"
      },
      "commonTrap": {
        "title": "Keeping only the larger decimal-place count instead of summing both factors.",
        "wrongMove": "Placing only $2$ decimal places in $0.9 \\times 0.84$ to write $7.56$.",
        "whyItFails": "Multiplying tenths ($10^{-1}$) by hundredths ($10^{-2}$) produces thousandths ($10^{-3}$).",
        "fix": "Multiply as whole numbers first, then count the total decimal digits across both factors."
      },
      "quickCheck": {
        "prompt": "Compute $0.3 \\times 0.12$.",
        "answer": "0.036",
        "hint": "Multiply $3 \\times 12 = 36$, then place $1 + 2 = 3$ decimal places from the right."
      }
    }
  ],
  "fractions-decimals-conv": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Unit fractions to decimals",
      "intuition": "A unit fraction is one part divided equally, so $\\frac{1}{b}$ is $1 \\div b$.",
      "workedExample": {
        "title": "Fraction to decimal",
        "prompt": "Convert $\\frac{1}{5}$ to a decimal.",
        "steps": [
          "$\\frac{1}{5} = 1 \\div 5$.",
          "$1 \\div 5 = 0.2$.",
          "The decimal is $0.2$."
        ],
        "answer": "0.2",
        "revealPrompt": "What does $\\frac{1}{5}$ mean as a division problem?"
      },
      "commonTrap": {
        "title": "Reversing the division",
        "wrongMove": "Computing $5 \\div 1 = 5$ instead of $1 \\div 5$.",
        "whyItFails": "The numerator is the dividend and the denominator is the divisor, so $\\frac{1}{5} = 1 \\div 5$, not $5 \\div 1$.",
        "fix": "Always write $\\frac{a}{b} = a \\div b$ with the numerator first."
      },
      "quickCheck": {
        "prompt": "Convert $\\frac{1}{2}$ to a decimal.",
        "answer": "0.5",
        "hint": "Divide $1$ by $2$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Decimals to simplified fractions",
      "intuition": "A decimal with $n$ places is a fraction over $10^n$, then simplify by the greatest common factor.",
      "workedExample": {
        "title": "Decimal to simplified fraction",
        "prompt": "Write $0.75$ as a simplified fraction.",
        "steps": [
          "$0.75$ has two decimal places, so $0.75 = \\frac{75}{100}$.",
          "The greatest common factor of $75$ and $100$ is $25$.",
          "Divide both parts by $25$: $75 \\div 25 = 3$ and $100 \\div 25 = 4$.",
          "The simplified fraction is $\\frac{3}{4}$."
        ],
        "answer": "3/4",
        "revealPrompt": "How many decimal places does $0.75$ have, and what denominator does that force?"
      },
      "commonTrap": {
        "title": "Forgetting to simplify",
        "wrongMove": "Stopping at $\\frac{75}{100}$ or $\\frac{6}{10}$ for $0.6$.",
        "whyItFails": "The task requires lowest terms, so $\\frac{75}{100}$ must be reduced by the greatest common factor.",
        "fix": "After writing over a power of $10$, always divide top and bottom by their greatest common factor."
      },
      "quickCheck": {
        "prompt": "Write $0.6$ as a simplified fraction.",
        "answer": "3/5",
        "hint": "Write $0.6$ over $10$, then divide top and bottom by their greatest common factor."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Benchmarks and hundredths",
      "intuition": "Benchmark unit fractions can be scaled, and hundredths require careful place counting and greatest common factor reduction.",
      "workedExample": {
        "title": "Decimal to simplified fraction with hundredths",
        "prompt": "Write $0.36$ as a simplified fraction.",
        "steps": [
          "$0.36 = \\frac{36}{100}$ because there are two decimal places.",
          "The greatest common factor of $36$ and $100$ is $4$.",
          "Divide both parts by $4$: $36 \\div 4 = 9$ and $100 \\div 4 = 25$.",
          "The simplified fraction is $\\frac{9}{25}$. Verify: $9 \\div 25 = 0.36$."
        ],
        "answer": "9/25",
        "revealPrompt": "What greatest common factor of $36$ and $100$ is not $2$ or $5$, and will the denominator stay $100$?"
      },
      "commonTrap": {
        "title": "Miscounting decimal places with a leading zero",
        "wrongMove": "Writing $0.08$ as $\\frac{8}{10}$ because only one nonzero digit is visible.",
        "whyItFails": "$0.08$ has two decimal places, so the denominator must be $100$, giving $\\frac{8}{100} = \\frac{2}{25}$.",
        "fix": "Count every digit after the decimal point, including leading zeros."
      },
      "quickCheck": {
        "prompt": "Convert $\\frac{3}{8}$ to a decimal.",
        "answer": "0.375",
        "hint": "Use the benchmark $\\frac{1}{8} = 0.125$ and scale by $3$."
      }
    }
  ],
  "signed-arithmetic": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Adding a Negative",
      "intuition": "Adding a negative moves in the negative direction, the same as subtracting its absolute value. When a positive and a negative are added, compare absolute values: the larger absolute value sets the sign of the sum, so $3 + (-7)$ is negative because $7 > 3$.",
      "workedExample": {
        "title": "Add a negative, negative result",
        "prompt": "Evaluate $3 + (-7)$.",
        "steps": [
          "Adding a negative is subtracting the positive: $3 + (-7)$ becomes $3 - 7$.",
          "$3 - 7 = -4$."
        ],
        "answer": "-4",
        "revealPrompt": "What happens when you add a negative number?"
      },
      "commonTrap": {
        "title": "Adding the absolute values",
        "wrongMove": "Treating $3 + (-7)$ as $3 + 7 = 10$.",
        "whyItFails": "The negative sign indicates movement in the negative direction, not addition of the absolute value.",
        "fix": "Rewrite $a + (-b)$ as $a - b$ before evaluating."
      },
      "quickCheck": {
        "prompt": "Evaluate $8 + (-3)$.",
        "answer": "5",
        "hint": "Rewrite as $8 - 3$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Subtracting a Negative",
      "intuition": "Subtracting a negative flips the direction. Use $a - (-b) = a + b$ and add the absolute value instead of subtracting it.",
      "workedExample": {
        "title": "Subtract a negative",
        "prompt": "Evaluate $9 - (-4)$.",
        "steps": [
          "Rewrite $9 - (-4)$ as $9 + 4$ using $a - (-b) = a + b$.",
          "$9 + 4 = 13$."
        ],
        "answer": "13",
        "revealPrompt": "What does subtracting a negative do to the direction?"
      },
      "commonTrap": {
        "title": "Subtracting the absolute value",
        "wrongMove": "Treating $9 - (-4)$ as $9 - 4 = 5$.",
        "whyItFails": "The double negative reverses the operation; subtracting a negative adds.",
        "fix": "Rewrite $a - (-b)$ as $a + b$ before evaluating."
      },
      "quickCheck": {
        "prompt": "Evaluate $6 - (-10)$.",
        "answer": "16",
        "hint": "Rewrite as $6 + 10$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Signed Products and Subtracting a Negative",
      "intuition": "Do the multiplication first. Matching signs give a positive product and opposite signs give a negative product, then rewrite $a - (-b)$ as $a + b$ before finishing.",
      "workedExample": {
        "title": "Negative product minus a negative",
        "prompt": "Evaluate $(-6) \\times (-6) - (-3)$.",
        "steps": [
          "Multiply first: $(-6) \\times (-6) = 36$.",
          "Subtracting a negative adds: $36 - (-3) = 36 + 3 = 39$."
        ],
        "answer": "39",
        "revealPrompt": "Which operation comes first, and what do two negative factors give?"
      },
      "commonTrap": {
        "title": "Subtracting before multiplying or keeping a negative product",
        "wrongMove": "Computing $-6 - (-3)$ first, or treating $(-6) \\times (-6)$ as $-36$.",
        "whyItFails": "Multiplication precedes subtraction, and two matching signs multiply to a positive.",
        "fix": "Multiply first, apply the sign rule, then rewrite subtraction of a negative as addition."
      },
      "quickCheck": {
        "prompt": "Evaluate $(-5) \\times (-3) - (-7)$.",
        "answer": "22",
        "hint": "Multiply first, then rewrite subtraction of a negative as addition."
      }
    }
  ],
  "ratios-rates": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Find a unit rate by dividing",
      "intuition": "A unit rate answers how much there is for exactly one unit, so divide the total by the number of units.",
      "workedExample": {
        "title": "Find a unit rate",
        "prompt": "You earn $\\$72$ for $4$ hours of work. What is your hourly rate?",
        "steps": [
          "Divide total pay by hours: $72 \\div 4 = 18$.",
          "The unit rate is $\\$18$ per hour."
        ],
        "answer": "18",
        "revealPrompt": "Divide the total by the number of units."
      },
      "commonTrap": {
        "title": "Inverted division",
        "wrongMove": "Compute $4 \\div 72$ instead of $72 \\div 4$.",
        "whyItFails": "The total must be divided by the number of units, not the other way around.",
        "fix": "Put the total amount in the numerator and the number of units in the denominator."
      },
      "quickCheck": {
        "prompt": "A car travels $50$ miles in $2$ hours. What is the speed in miles per hour?",
        "answer": "25",
        "hint": "Unit rate = total miles \\u00f7 hours."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Use unit rates for pay and speed",
      "intuition": "The same division works for dollars per hour, miles per hour, and any other per-unit quantity.",
      "workedExample": {
        "title": "Find a unit rate",
        "prompt": "You earn $\\$98$ for $7$ hours of work. What is your hourly rate in dollars?",
        "steps": [
          "Divide total pay by hours: $98 \\div 7 = 14$.",
          "Hourly rate $= \\$14$ per hour."
        ],
        "answer": "14",
        "revealPrompt": "Divide total dollars by total hours."
      },
      "commonTrap": {
        "title": "Adding instead of dividing",
        "wrongMove": "Compute $98 + 7$ instead of $98 \\div 7$.",
        "whyItFails": "A unit rate is a quotient, not a sum.",
        "fix": "Divide the total amount by the number of units."
      },
      "quickCheck": {
        "prompt": "A car travels $40$ miles in $5$ hours. What is the speed in miles per hour?",
        "answer": "8",
        "hint": "Unit rate = total miles \\u00f7 hours."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Find the unit rate, then scale",
      "intuition": "First reduce to one unit, then multiply by the new count to get the scaled total.",
      "workedExample": {
        "title": "Scale a unit rate",
        "prompt": "$8$ tickets cost $\\$56$. At that same rate, what do $3$ tickets cost, in dollars?",
        "steps": [
          "One ticket costs $56 \\div 8 = 7$ dollars.",
          "$3$ tickets cost $7 \\times 3 = 21$ dollars."
        ],
        "answer": "21",
        "revealPrompt": "Find the price of one ticket, then multiply by the new count."
      },
      "commonTrap": {
        "title": "Scaling before reducing to one unit",
        "wrongMove": "Compute $56 \\times 3$ directly.",
        "whyItFails": "The original total belongs to $8$ tickets, not to one ticket.",
        "fix": "Divide by the original count first, then multiply by the new count."
      },
      "quickCheck": {
        "prompt": "$6$ tickets cost $\\$24$. At that same rate, what do $9$ tickets cost, in dollars?",
        "answer": "36",
        "hint": "Find the price of one ticket, then multiply by the new count."
      }
    }
  ],
  "proportions": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Scale by the denominator factor",
      "intuition": "If the bottom number grows by a factor, the top number must grow by the same factor to keep the ratio equal.",
      "workedExample": {
        "title": "Solve by scaling",
        "prompt": "Solve $\\frac{5}{8} = \\frac{x}{32}$.",
        "steps": [
          "$32 \\div 8 = 4$.",
          "Multiply the numerator by $4$: $x = 5 \\times 4 = 20$."
        ],
        "answer": "20",
        "revealPrompt": "What factor turns $8$ into $32$?"
      },
      "commonTrap": {
        "title": "Adding instead of scaling",
        "wrongMove": "Adding the denominator difference to the numerator.",
        "whyItFails": "Proportions preserve multiplicative scale, not additive difference.",
        "fix": "Find the factor $32 \\div 8 = 4$, then multiply the numerator by $4$."
      },
      "quickCheck": {
        "prompt": "Solve for $x$: $\\frac{3}{8} = \\frac{x}{16}$.",
        "answer": "6",
        "hint": "$8$ doubled is $16$, so double $3$ as well."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Find any scale factor first",
      "intuition": "Scaling works in either direction and with any factor, not only doubling. Find the factor from the known denominators first.",
      "workedExample": {
        "title": "Cross-multiply when scaling isn't obvious",
        "prompt": "Solve $\\frac{6}{9} = \\frac{10}{x}$.",
        "steps": [
          "Cross-multiply: $6x = 9 \\times 10 = 90$.",
          "Divide by $6$: $x = 90 \\div 6 = 15$."
        ],
        "answer": "15",
        "revealPrompt": "Is there an obvious scale factor between $9$ and $x$?"
      },
      "commonTrap": {
        "title": "Cross-multiplying same-side terms",
        "wrongMove": "Multiplying $6$ by $10$ and $9$ by $x$ incorrectly, or multiplying top by top.",
        "whyItFails": "Cross-multiplication pairs opposite corners: $a \\cdot d = b \\cdot c$.",
        "fix": "Pair $6$ with $x$ and $9$ with $10$ to get $6x = 90$."
      },
      "quickCheck": {
        "prompt": "Solve for $x$: $\\frac{2}{9} = \\frac{x}{27}$.",
        "answer": "6",
        "hint": "Find what $9$ is multiplied by to reach $27$, then do the same to $2$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Cross-multiply for an unknown denominator",
      "intuition": "When $x$ is in a denominator, scaling from the known denominator is not directly available. Cross-multiply to $a \\cdot d = b \\cdot c$, then divide by the coefficient of $x$. Reject $x = 0$ because a denominator cannot be zero.",
      "workedExample": {
        "title": "Unknown denominator on the left",
        "prompt": "Solve for $x$: $\\frac{4}{x} = \\frac{6}{9}$.",
        "steps": [
          "Cross-multiply: $4 \\times 9 = 6 \\times x$.",
          "$x = 36 \\div 6 = 6$."
        ],
        "answer": "6",
        "revealPrompt": "Cross-multiply first, then isolate $x$."
      },
      "commonTrap": {
        "title": "Forgetting to divide after cross-multiplying",
        "wrongMove": "Stopping at $6x = 36$ and answering $36$.",
        "whyItFails": "Cross-multiplication only creates an equation; $x$ still has a coefficient.",
        "fix": "Divide both sides by $6$: $x = 36 \\div 6 = 6$."
      },
      "quickCheck": {
        "prompt": "Solve for $x$: $\\frac{3}{x} = \\frac{2}{8}$.",
        "answer": "12",
        "hint": "Cross-multiply, then divide by the coefficient of $x$."
      }
    }
  ],
  "percent-basics": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Benchmark Percents",
      "intuition": "Use $10\\%$ as one tenth and $50\\%$ as one half before using the general formula.",
      "workedExample": {
        "title": "Use benchmark percents",
        "prompt": "Find $15\\%$ of $80$.",
        "steps": [
          "$10\\%$ of $80 = 8$.",
          "$5\\%$ is half of $10\\%$, so $4$.",
          "Add them: $8 + 4 = 12$."
        ],
        "answer": "12",
        "revealPrompt": "What is $15\\%$ of $80$?"
      },
      "commonTrap": {
        "title": "Adding $5\\%$ incorrectly",
        "wrongMove": "Computing $10\\%$ correctly but then adding $5\\%$ incorrectly in composite percents such as $15\\%$",
        "whyItFails": "The $5\\%$ part must be half of the $10\\%$ part, not half of the whole.",
        "fix": "Find $10\\%$ first, then take half of that result for $5\\%$."
      },
      "quickCheck": {
        "prompt": "What is $10\\%$ of $120$?",
        "answer": "12",
        "hint": "$10\\%$ is the whole divided by $10$. $120 \\div 10 = 12$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Percent of a Whole",
      "intuition": "Convert $p\\%$ to $\\frac{p}{100}$ or to a decimal, then multiply by the whole.",
      "workedExample": {
        "title": "Find the percent from part and whole",
        "prompt": "$18$ out of $60$ items passed. What percent passed?",
        "steps": [
          "Form the fraction $\\frac{18}{60}$ and simplify by $6$ to $\\frac{3}{10}$.",
          "$\\frac{3}{10} = 0.30 = 30\\%$."
        ],
        "answer": "30",
        "revealPrompt": "What percent is $18$ out of $60$?"
      },
      "commonTrap": {
        "title": "Shifting the decimal the wrong direction",
        "wrongMove": "Shifting the decimal the wrong direction when converting $p\\%$ to a decimal.",
        "whyItFails": "Converting $p\\%$ to a decimal moves the decimal point two places to the left, not to the right.",
        "fix": "Write $p\\%$ as $\\frac{p}{100}$ first, then divide by $100$."
      },
      "quickCheck": {
        "prompt": "What is $25\\%$ of $200$?",
        "answer": "50",
        "hint": "Convert $25\\%$ to $0.25$ and multiply by $200$. $0.25 \\times 200 = 50$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Find the Missing Whole",
      "intuition": "If $p\\%$ of $W$ equals a known part, divide the part by $\\frac{p}{100}$ to recover $W$.",
      "workedExample": {
        "title": "Find the missing whole",
        "prompt": "$50$ is $25\\%$ of what number?",
        "steps": [
          "$25\\%$ of the whole is $50$.",
          "$50 \\times 100 \\div 25 = 200$."
        ],
        "answer": "200",
        "revealPrompt": "$50$ is $25\\%$ of what number?"
      },
      "commonTrap": {
        "title": "Multiplying instead of dividing",
        "wrongMove": "Multiplying the part by $\\frac{p}{100}$ again instead of dividing by $\\frac{p}{100}$.",
        "whyItFails": "The part is already $p\\%$ of the whole, so recovering the whole requires undoing the multiplication.",
        "fix": "Divide the part by $\\frac{p}{100}$, which is the same as multiplying by $100$ and dividing by $p$."
      },
      "quickCheck": {
        "prompt": "$30$ is $25\\%$ of what number?",
        "answer": "120",
        "hint": "Divide the part by $25\\%$, which means multiply by $100$ and divide by $25$. $30 \\times 100 \\div 25 = 120$."
      }
    }
  ],
  "percent-change": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "$10\\%$ Off: Divide by 10 and Subtract",
      "intuition": "A $10\\%$ discount is one tenth of the original price, so divide the price by $10$ and subtract that amount.",
      "workedExample": {
        "title": "Compute a $10\\%$ sale price",
        "prompt": "A $\\$20$ item is $10\\%$ off. What is the sale price?",
        "steps": [
          "Discount amount $= 10\\% \\text{ of } 20 = 2$.",
          "Sale price $= 20 - 2 = 18$."
        ],
        "answer": "18",
        "revealPrompt": "What is $10\\%$ of $20$?"
      },
      "commonTrap": {
        "title": "Subtracting $10$ dollars instead of $10\\%$ of the price",
        "wrongMove": "Subtracting $10$ from $20$ gives $10$, which treats $10\\%$ as $10$ dollars.",
        "whyItFails": "The percent must be applied to the original price before subtracting.",
        "fix": "First compute $10\\%$ of the price, then subtract that discount amount."
      },
      "quickCheck": {
        "prompt": "A $\\$100$ item is $10\\%$ off. What is the sale price?",
        "answer": "90",
        "hint": "$10\\%$ of $100$ is $10$. Subtract $10$ from $100$."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Percent Off with Decimal Conversion",
      "intuition": "Convert any percent to a decimal, multiply by the original price to find the discount, then subtract the discount.",
      "workedExample": {
        "title": "Compute a $30\\%$ sale price",
        "prompt": "A $\\$40$ item is $30\\%$ off. What is the sale price?",
        "steps": [
          "Discount amount $= 30\\% \\text{ of } 40 = 12$.",
          "Sale price $= 40 - 12 = \\$28$."
        ],
        "answer": "28",
        "revealPrompt": "What is $30\\%$ as a decimal?"
      },
      "commonTrap": {
        "title": "Converting $25\\%$ to $2.5$ instead of $0.25$",
        "wrongMove": "Using $2.5 \\times 60 = 150$ gives a discount larger than the original price.",
        "whyItFails": "A percent is divided by $100$, so $25\\% = 0.25$, not $2.5$.",
        "fix": "Convert $p\\%$ to $\\frac{p}{100}$ before multiplying by the original price."
      },
      "quickCheck": {
        "prompt": "A $\\$60$ item is $25\\%$ off. What is the sale price?",
        "answer": "45",
        "hint": "$25\\% = 0.25$. Find $0.25 \\times 60$, then subtract it from $60$."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Percent Increase and Reverse Percent Change",
      "intuition": "Percent increase adds the percent amount to the original price. Reverse percent change divides the change by the original price, never by the new price.",
      "workedExample": {
        "title": "Compute a percent increase",
        "prompt": "A $\\$120$ item increases by $50\\%$. What is the new price?",
        "steps": [
          "Increase amount $= 50\\% \\text{ of } 120 = 60$.",
          "New price $= 120 + 60 = 180$."
        ],
        "answer": "180",
        "revealPrompt": "What is $50\\%$ of $120$?"
      },
      "commonTrap": {
        "title": "Dividing by the new price instead of the original price",
        "wrongMove": "For a rise from $\\$40$ to $\\$50$, dividing by $50$ gives $\\frac{10}{50} = 20\\%$ instead of the correct $25\\%$.",
        "whyItFails": "Percent change is always measured against the original amount.",
        "fix": "Use $\\frac{\\text{new} - \\text{old}}{\\text{old}} \\times 100\\%$ and keep the original amount in the denominator."
      },
      "quickCheck": {
        "prompt": "A price rises from $\\$40$ to $\\$50$. By what percent did it increase?",
        "answer": "25",
        "hint": "Change $= 50 - 40 = 10$. Divide $10$ by the original price, $40$."
      }
    }
  ],
  "word-problem-modeling": [
    {
      "kp": 1,
      "label": "Warm-up",
      "title": "Rate Times Time",
      "intuition": "A rate already states the amount for one unit, so the total is the rate repeated for each unit of time.",
      "workedExample": {
        "title": "Rate times time",
        "prompt": "A van drives at $45$ miles per hour. How many miles does it travel in $2$ hours?",
        "steps": [
          "Each hour covers $45$ miles.",
          "In $2$ hours the van covers $45 \\times 2 = 90$ miles."
        ],
        "answer": "90",
        "revealPrompt": "Predict first: is the answer $45 + 2$ or $45 \\times 2$?"
      },
      "commonTrap": {
        "title": "Adding instead of multiplying",
        "wrongMove": "Computing $45 + 2 = 47$ miles.",
        "whyItFails": "The rate is per hour, so it must be repeated once for each of the $2$ hours, which is multiplication, not addition.",
        "fix": "Ask: how many copies of the one-hour amount are there? Then multiply."
      },
      "quickCheck": {
        "prompt": "A van drives at $8$ miles per hour. How many miles does it travel in $5$ hours?",
        "answer": "40",
        "hint": "Distance = speed \\times time."
      }
    },
    {
      "kp": 2,
      "label": "Core",
      "title": "Constant-Rate Scaling",
      "intuition": "When the speed is constant, first reduce the known trip to one hour, then rebuild the trip for the new number of hours.",
      "workedExample": {
        "title": "Constant-rate scaling",
        "prompt": "A delivery van drives $135$ miles in $3$ hours. At that same constant speed, how many miles does it travel in $4$ hours?",
        "steps": [
          "Unit speed $= 135 \\div 3 = 45$ mph.",
          "Distance in $4$ hours $= 45 \\times 4 = 180$ miles."
        ],
        "answer": "180",
        "revealPrompt": "Predict first: what is the speed for one hour before you scale to $4$ hours?"
      },
      "commonTrap": {
        "title": "Scaling the total without finding the unit rate",
        "wrongMove": "Computing $135 \\times 4 = 540$ miles.",
        "whyItFails": "$135$ miles covers $3$ hours, not $1$ hour, so multiplying it by $4$ counts three hours four times.",
        "fix": "Divide by the original hours first to get the one-hour rate, then multiply by the new hours."
      },
      "quickCheck": {
        "prompt": "A delivery van drives $150$ miles in $3$ hours. At that same constant speed, how many miles does it travel in $6$ hours?",
        "answer": "300",
        "hint": "Find the speed in miles per $1$ hour first, then multiply by the new hours."
      }
    },
    {
      "kp": 3,
      "label": "Mastery",
      "title": "Linear Cost Model",
      "intuition": "A per-mile charge scales with the number of miles, so it becomes the coefficient of $x$; a flat fee is charged once, so it becomes the constant term.",
      "workedExample": {
        "title": "Linear cost model",
        "prompt": "A taxi charges a flat $8 plus $6 per mile. Which expression gives the cost of an $x$-mile ride?",
        "steps": [
          "The per-mile charge $6$ is the coefficient of $x$.",
          "The flat fee $8$ is added once: $6x + 8$."
        ],
        "answer": "6x + 8",
        "revealPrompt": "Predict first: which number becomes the coefficient of $x$ — the $8 flat fee or the $6 per-mile charge?"
      },
      "commonTrap": {
        "title": "Swapping coefficient and constant",
        "wrongMove": "Writing $8x + 6$.",
        "whyItFails": "The flat fee does not grow with distance, so it cannot multiply $x$; only the per-mile charge scales with the ride length.",
        "fix": "Match each number to its role: per-mile goes with $x$, flat fee stands alone."
      },
      "quickCheck": {
        "prompt": "A taxi charges a flat $4 plus $5 per mile. Which expression gives the cost of an $x$-mile ride?",
        "answer": "5x + 4",
        "hint": "The per-mile price is the coefficient of $x$. The flat fee is the constant."
      }
    }
  ]
};
