/**
 * Wave 14 Multistep Synthesis Specifications (15 Tasks across Units I–III)
 *
 * Track 14A — Unit I   (Arithmetic & Number Sense):           5 tasks
 * Track 14B — Unit II  (Fractions, Decimals & Signed Ops):    5 tasks
 * Track 14C — Unit III (Ratios, Proportions & Percents):      5 tasks
 * Total: 15 Multistep (Part a -> b -> c) tasks completing 100% Units I–IX coverage (49 total).
 */

export const WAVE14_MULTISTEP_SPECS = [
  // =========================================================================
  // TRACK 14A — UNIT I (5 Tasks)
  // =========================================================================
  {
    jobId: "wave14a:multistep:ms-t1-place-value-sum-shift",
    type: "wave14-t1-multistep",
    slug: "ms-t1-place-value-sum-shift",
    tier: 1,
    primaryNodeId: "multi-digit-ops",
    requiredNodeIds: ["place-value", "multi-digit-ops"],
    estMinutes: 4,
    xpReward: 18,
    fileName: "msT1PlaceValueSumShift.ts",
    exportName: "createMsT1PlaceValueSumShiftGenerator",
    title: "Place Value, Multi-Digit Sum & Offset",
    subtitle: "Extract a digit's place value, add two three-digit numbers, and subtract a clean adjustment.",
    spec: `Sequential 3-part chain on place value and multi-digit arithmetic (all exact integers):
- Parameters: pick hundreds digit \`h1\` in \`[2, 7]\`, tens \`t1\` in \`[1, 8]\`, ones \`o1\` in \`[1, 9]\`, so \`A = h1 * 100 + t1 * 10 + o1\`. Pick \`h2\` in \`[1, 4]\`, \`t2\` in \`[1, 7]\`, \`o2\` in \`[1, 8]\`, so \`B = h2 * 100 + t2 * 10 + o2\`. Pick tens-multiple offset \`k\` in \`[2, 9]\`, set \`D = k * 10\`. Set \`P = h1 * 100\`, \`S = A + B\`, \`F = S - D\`.
- Setup: Consider the two three-digit numbers \`A\` and \`B\`, along with an adjustment of \`D\`.
- Part (a) ("Extract the hundreds place value"): Find the exact place value of the hundreds digit \`h1\` in \`A\`, which is \`P = h1 * 100\`. Catch \`h1\` (gave the face digit without place value) and \`h1 * 10\` (used tens place instead of hundreds). Format: \`evaluated-integer\`.
- Part (b) ("Add the two numbers"): Compute the exact sum \`S = A + B\`. Catch \`Math.abs(A - B)\` (subtracted instead of adding) and \`S - 10\` (missed a tens carry/column). Format: \`evaluated-integer\`.
- Part (c) ("Apply the adjustment"): Using your sum \`S\` from Part (b), compute \`F = S - D\`. Catch \`S + D\` (added the offset instead of subtracting) and \`S - k\` (subtracted the tens digit instead of tens value). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14a:multistep:ms-t1-pemdas-grouped-chain",
    type: "wave14-t1-multistep",
    slug: "ms-t1-pemdas-grouped-chain",
    tier: 1,
    primaryNodeId: "order-of-ops",
    requiredNodeIds: ["place-value", "multi-digit-ops", "order-of-ops"],
    estMinutes: 4,
    xpReward: 20,
    fileName: "msT1PemdasGroupedChain.ts",
    exportName: "createMsT1PemdasGroupedChainGenerator",
    title: "Grouped Order of Operations Chain",
    subtitle: "Evaluate the parenthesized sum, multiply before adding, and assemble the final expression.",
    spec: `Sequential 3-part chain enforcing Order of Operations (all exact positive integers):
- Parameters: pick \`a\` in \`[6, 18]\`, \`b\` in \`[2, 6]\`, \`c\` in \`[3, 9]\`, \`d\` in \`[2, 7]\`, \`e\` in \`[2, 9]\` ensuring \`a + b * (c + d) > e\`. Set \`G = c + d\`, \`P = b * G\`, \`F = a + P - e\`.
- Setup: Evaluate the numerical expression \`E = a + b(c + d) - e\` step by step using order of operations.
- Part (a) ("Evaluate inside parentheses"): Compute the grouped sum \`G = c + d\`. Catch \`c * d\` (multiplied inside parentheses instead of adding) and \`Math.abs(c - d)\` (subtracted instead of adding; if \`c === d\`, nudge \`d = d + 1\` so \`G !== c * d\` and \`G !== Math.abs(c - d)\`). Format: \`evaluated-integer\`.
- Part (b) ("Multiply the grouped factor"): Using \`G\` from Part (a), compute the product \`P = b * G\`. Catch \`b * c + d\` (forgot to multiply \`b\` by the second term inside parentheses) and \`b + G\` (added instead of multiplying; since \`b >= 2\` and \`G >= 5\`, \`b * G !== b + G\`). Format: \`evaluated-integer\`.
- Part (c) ("Assemble left to right"): Using \`P\` from Part (b), compute \`F = a + P - e\`. Catch \`(a + b) * G - e\` (added \`a + b\` before multiplying) and \`a + P + e\` (added \`e\` instead of subtracting). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14a:multistep:ms-t1-gcf-lcm-packs",
    type: "wave14-t1-multistep",
    slug: "ms-t1-gcf-lcm-packs",
    tier: 1,
    primaryNodeId: "factors-multiples",
    requiredNodeIds: ["multi-digit-ops", "factors-multiples"],
    estMinutes: 5,
    xpReward: 20,
    fileName: "msT1GcfLcmPacks.ts",
    exportName: "createMsT1GcfLcmPacksGenerator",
    title: "GCF Packaging, Pack Size & LCM Sync",
    subtitle: "Find the greatest common factor, determine items per identical pack, and compute the least common multiple.",
    spec: `Sequential 3-part chain connecting GCF, quotient grouping, and LCM (all exact positive integers):
- Parameters: pick coprime pair \`(p, q)\` from \`[[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [3, 7]]\`. Pick GCF \`g\` in \`[3, 8]\` (ensure \`g !== p + q\` by nudging \`g = g + 1\` if \`g === p + q\`). Set \`A = g * p\`, \`B = g * q\`, \`T = p + q\`, \`L = g * p * q\`.
- Setup: A workshop prepares identical kits using \`A\` brass bolts and \`B\` steel washers, and checks when two machines with cycle lengths \`A\` and \`B\` align again.
- Part (a) ("Find the greatest common factor"): Compute \`gcd(A, B) = g\`, the maximum number of identical kits. Catch \`A\` (used the smaller total instead of the common factor) and \`Math.floor(g / 2) || 1\` (stopped at a smaller common factor rather than the greatest; if \`g\` is prime or small, use \`1\`). Ensure both mistake answers !== \`g\`. Format: \`evaluated-integer\`.
- Part (b) ("Count items per kit"): Dividing \`A\` and \`B\` into \`g\` identical kits gives \`p\` bolts and \`q\` washers per kit. Find the total items per kit \`T = p + q\`. Catch \`p * q\` (multiplied counts instead of adding; note for \`[2, 3]\` \`2*3=6 !== 5\`, etc. — always distinct!) and \`A + B\` (summed total items without dividing by \`g\`). Format: \`evaluated-integer\`.
- Part (c) ("Find the least common multiple"): Using \`gcd(A, B) = g\`, compute \`lcm(A, B) = (A * B) / g = g * p * q\`. Catch \`A * B\` (multiplied without dividing by \`g\`; since \`g >= 3\`, strictly > \`L\`) and \`A + B\` (added instead of finding a common multiple). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14a:multistep:ms-t1-integer-elevation-shift",
    type: "wave14-t1-multistep",
    slug: "ms-t1-integer-elevation-shift",
    tier: 1,
    primaryNodeId: "integers-negatives",
    requiredNodeIds: ["place-value", "integers-negatives"],
    estMinutes: 4,
    xpReward: 18,
    fileName: "msT1IntegerElevationShift.ts",
    exportName: "createMsT1IntegerElevationShiftGenerator",
    title: "Negative Start, Climb & Drop Chain",
    subtitle: "Measure distance from zero, track an upward rise, and compute the final integer reading.",
    spec: `Sequential 3-part chain on negative integers, distance from zero, and consecutive shifts (all exact integers):
- Parameters: pick \`a\` in \`[8, 24]\` (starting depth/temp is \`-a\`), pick rise \`b\` in \`[a + 3, a + 15]\` so midday \`M = -a + b\` is strictly positive (\`>= 3\`), pick evening drop \`c\` in \`[M + 2, M + 14]\` so final \`F = M - c\` is strictly negative (\`<= -2\`). Ensure \`a !== b\` and \`c !== M\`.
- Setup: A mountain weather station starts at \`-a\` degrees Celsius at dawn, warms by \`b\` degrees by noon, and then drops by \`c\` degrees at dusk.
- Part (a) ("Distance from zero at dawn"): Find how many degrees below zero the dawn reading \`-a\` is, i.e., \`|-a| = a\`. Catch \`-a\` (kept the negative sign for distance) and \`a + 1\` or \`0\` (pick \`-a\` and \`a - 2\`). Format: \`evaluated-integer\`.
- Part (b) ("Find the noon temperature"): Starting at \`-a\` and rising by \`b\`, compute \`M = -a + b\`. Catch \`a + b\` (ignored the negative start and added magnitudes) and \`-(a + b)\` (moved downward instead of upward). Format: \`evaluated-integer\`.
- Part (c) ("Find the dusk temperature"): Starting from noon temperature \`M\` and dropping by \`c\`, compute \`F = M - c\`. Catch \`c - M\` (subtracted in reverse order and missed the negative sign) and \`M + c\` (added the drop instead of subtracting). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14a:multistep:ms-t1-grouped-quotient-balance",
    type: "wave14-t1-multistep",
    slug: "ms-t1-grouped-quotient-balance",
    tier: 1,
    primaryNodeId: "place-value",
    requiredNodeIds: ["place-value", "order-of-ops", "factors-multiples"],
    estMinutes: 5,
    xpReward: 20,
    fileName: "msT1GroupedQuotientBalance.ts",
    exportName: "createMsT1GroupedQuotientBalanceGenerator",
    title: "Expanded Grouping, Product & Exact Quotient",
    subtitle: "Combine expanded place terms, scale by a clean factor, and divide evenly before subtracting a reserve.",
    spec: `Sequential 3-part chain combining place value, multiplication, and exact division (all exact positive integers):
- Parameters: pick \`t\` in \`[2, 7]\`, \`u\` in \`[2, 8]\`, so \`S = t * 10 + u\`. Pick divisor \`d\` in \`[2, 5]\` and multiplier \`q\` in \`[2, 4]\`, setting \`k = d * q\` (so \`d\` cleanly divides \`k\`). Set \`N = k * S\`, quotient \`Q = N / d = q * S\`, pick reserve \`r\` in \`[5, Math.min(25, Q - 5)]\`, set \`F = Q - r\`.
- Setup: Combine \`t\` tens and \`u\` ones into a number \`S\`, scale by \`k\`, split the result evenly across \`d\` crates, and set aside \`r\` units as reserve.
- Part (a) ("Build the base number from place values"): Compute \`S = t * 10 + u\`. Catch \`t + u\` (added the digits without scaling tens) and \`u * 10 + t\` (swapped tens and ones; if \`t === u\`, nudge \`u = (u % 8) + 2\` so \`t !== u\`!). Format: \`evaluated-integer\`.
- Part (b) ("Scale to the total inventory"): Compute \`N = k * S\`. Catch \`k + S\` (added instead of multiplying) and \`k * t * 10 + u\` (forgot to multiply the ones digit by \`k\`). Format: \`evaluated-integer\`.
- Part (c) ("Split evenly and subtract reserve"): Compute \`F = (N / d) - r\`. Catch \`(N / d) + r\` (added the reserve instead of subtracting) and \`N - r\` (forgot to divide by \`d\` first). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },

  // =========================================================================
  // TRACK 14B — UNIT II (5 Tasks)
  // =========================================================================
  {
    jobId: "wave14b:multistep:ms-t2-lcd-fraction-complement",
    type: "wave14-t2-multistep",
    slug: "ms-t2-lcd-fraction-complement",
    tier: 2,
    primaryNodeId: "fraction-add-sub",
    requiredNodeIds: ["fraction-meaning", "fraction-add-sub", "factors-multiples"],
    estMinutes: 5,
    xpReward: 22,
    fileName: "msT2LcdFractionComplement.ts",
    exportName: "createMsT2LcdFractionComplementGenerator",
    title: "Common Denominator, Fraction Sum & Remainder",
    subtitle: "Find the least common denominator, add two unlike fractions in lowest terms, and compute the complement to 1.",
    spec: `Sequential 3-part chain on LCD, unlike fraction addition, and complement to one:
- Parameters: pick from clean curated tuples \`(a, d1, b, d2)\` where \`gcd(a, d1) === 1\`, \`gcd(b, d2) === 1\`, \`d1 !== d2\`, and \`a/d1 + b/d2 < 1\`:
  \`[[1, 4, 1, 6], [1, 3, 1, 4], [1, 4, 2, 5], [1, 6, 3, 8], [1, 3, 1, 5], [1, 4, 1, 3], [2, 5, 1, 4], [1, 6, 1, 4], [1, 5, 1, 2], [1, 8, 1, 3]]\`.
  Compute \`L = lcm(d1, d2)\`, \`numSum = a * (L / d1) + b * (L / d2)\`, reduce \`S = tools.formatFrac(numSum, L)\`, and compute complement \`remNum = L - numSum\`, reduce \`C = tools.formatFrac(remNum, L)\`. (Check \`remNum > 0\` and \`S\` is a genuine fraction with \`/\`.)
- Setup: A builder uses \`a/d1\` of a tank in the morning and \`b/d2\` of the tank in the afternoon.
- Part (a) ("Find the least common denominator"): Compute \`L = lcm(d1, d2)\`. Catch \`d1 + d2\` (added denominators instead of finding the least common multiple) and \`Math.max(d1, d2)\` (picked the larger denominator without checking divisibility). Ensure neither equals \`L\` (all tuples above satisfy \`lcm(d1, d2) > Math.max(d1, d2)\` and \`lcm !== d1 + d2\` — verify \`(1,6,1,4)\` has lcm 12 != 10, \`(1,3,1,4)\` has lcm 12 != 7, \`(1,4,2,5)\` has lcm 20 != 9, \`(1,6,3,8)\` has lcm 24 != 14, \`(1,3,1,5)\` has lcm 15 != 8, \`(1,5,1,2)\` has lcm 10 != 7, \`(1,8,1,3)\` has lcm 24 != 11 — ALL safe!). Format: \`evaluated-integer\`.
- Part (b) ("Add the fractions in lowest terms"): Compute \`a/d1 + b/d2\` as a simplified fraction \`S\`. Catch \`tools.formatFrac(a + b, d1 + d2)\` (added numerators and denominators straight across) and \`tools.formatFrac(a + b, L)\` (used LCD without scaling numerators). Ensure both mistakes grade FALSE against \`S\`. Format: \`simplified-fraction\`.
- Part (c) ("Find the remaining fraction of the tank"): Subtract your Part (b) sum from \`1\` to get \`1 - S = C\` in lowest terms. Catch \`S\` (reported the fraction used instead of remaining; ensure \`numSum * 2 !== L\` so \`S !== C\` — note for all tuples above, check \`1/4+1/6=5/12\`, \`1/3+1/4=7/12\`, \`1/4+2/5=13/20\`, \`1/6+3/8=13/24\`, \`1/3+1/5=8/15\`, \`1/5+1/2=7/10\`, \`1/8+1/3=11/24\` — NONE equal \`1/2\`, so \`S !== C\` ALWAYS!) and \`tools.formatFrac(Math.abs(a * (L / d1) - b * (L / d2)), L)\` (subtracted the two fractions instead of subtracting their sum from one). Format: \`simplified-fraction\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14b:multistep:ms-t2-fraction-scale-divide",
    type: "wave14-t2-multistep",
    slug: "ms-t2-fraction-scale-divide",
    tier: 2,
    primaryNodeId: "fraction-mul-div",
    requiredNodeIds: ["fraction-meaning", "fraction-mul-div"],
    estMinutes: 5,
    xpReward: 22,
    fileName: "msT2FractionScaleDivide.ts",
    exportName: "createMsT2FractionScaleDivideGenerator",
    title: "Fraction Product, Reciprocal Division & Batch Count",
    subtitle: "Multiply two fractions in lowest terms, divide by a unit fraction, and scale to an exact integer batch count.",
    spec: `Sequential 3-part chain on multiplying fractions, dividing by a fraction via reciprocal, and scaling to an exact integer:
- Parameters: pick from clean tuples \`(a, b, c, d, k, M)\` where \`gcd(a, b) = 1\`, \`gcd(c, d) = 1\`, \`p = (a*c)/(b*d)\` is a reduced proper fraction with denominator \`D\`, \`k\` divides \`D\` or \`k >= 2\` so \`p / (1/k) = p * k\` is a clean reduced fraction (still with denominator \`D2 >= 2\`), and \`M\` is a clean multiple of \`D2\` so Part (c) is an exact integer \`N = (p * k) * M\`.
  Specifically pick \`(a, b, c, d, k)\` from:
  \`[[2, 3, 3, 5, 2], [3, 4, 2, 5, 3], [2, 5, 5, 6, 2], [3, 5, 5, 8, 2], [4, 5, 3, 8, 2], [3, 4, 4, 7, 2], [2, 7, 7, 8, 3], [5, 6, 3, 10, 3]]\`
  and pick multiplier \`m\` in \`[2, 5]\`.
  Let \`P = tools.formatFrac(a * c, b * d)\` (Part a, \`simplified-fraction\`).
  Let \`Q = tools.formatFrac(a * c * k, b * d)\` (Part b = \`P ÷ (1/k)\`, \`simplified-fraction\`; verify every tuple has \`gcd\` leaving denominator \`>= 2\`: e.g. \`2/5 * 2 = 4/5\`, \`3/10 * 3 = 9/10\`, \`1/3 * 2 = 2/3\`, \`3/8 * 2 = 3/4\`, \`3/10 * 2 = 3/5\`, \`3/7 * 2 = 6/7\`, \`1/4 * 3 = 3/4\`, \`1/4 * 3 = 3/4\` — ALL have denominator \`>= 3\`!).
  Extract reduced numerator \`qNum\` and reduced denominator \`qDen\` of \`Q\`. Set \`totalUnits = m * qDen\`, so Part (c) \`N = qNum * m\` is an exact integer (\`evaluated-integer\`).
- Setup: A recipe uses \`a/b\` of a mixture, of which \`c/d\` is active concentrate; this concentrate is then measured in \`1/k\`-liter scoops and scaled across \`totalUnits\` batches.
- Part (a) ("Multiply the fractions"): Compute \`(a/b) * (c/d)\` in lowest terms (\`P\`). Catch \`tools.formatFrac(a + c, b + d)\` (added numerators and denominators instead of multiplying) and \`tools.formatFrac(a * d, b * c)\` (inverted the second fraction as if dividing). Ensure both differ from \`P\`. Format: \`simplified-fraction\`.
- Part (b) ("Divide by the unit fraction"): Compute \`P ÷ (1/k)\` in lowest terms (\`Q\`). Catch \`tools.formatFrac(a * c, b * d * k)\` (multiplied by \`1/k\` instead of dividing by \`1/k\`) and \`P\` (left the fraction unchanged). Format: \`simplified-fraction\`.
- Part (c) ("Scale across full batches"): Multiply your Part (b) value \`Q\` by \`totalUnits\` to find the exact integer \`N = Q * totalUnits\`. Catch \`qNum + m\` (added numerator and scale factor instead of multiplying) and \`qDen * m\` (multiplied by denominator instead of numerator; ensure \`qNum !== qDen\` — true for every tuple!). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14b:multistep:ms-t2-decimal-subtotal-change",
    type: "wave14-t2-multistep",
    slug: "ms-t2-decimal-subtotal-change",
    tier: 2,
    primaryNodeId: "decimal-place-ops",
    requiredNodeIds: ["decimal-place-ops", "multi-digit-ops"],
    estMinutes: 5,
    xpReward: 22,
    fileName: "msT2DecimalSubtotalChange.ts",
    exportName: "createMsT2DecimalSubtotalChangeGenerator",
    title: "Decimal Product, Fee Total & Exact Change",
    subtitle: "Compute a decimal item subtotal, add a flat decimal fee, and subtract from a round payment.",
    spec: `Sequential 3-part chain on exact decimal multiplication, addition, and subtraction (using integer cents internally so zero floating-point drift!):
- Parameters: work in exact quarter-dollars (integer cents):
  pick \`unitCents\` from \`[125, 175, 225, 275, 325, 375, 425]\` (so unit price is \`1.25\`, \`1.75\`, etc. — always has \`.25\` or \`.75\`),
  pick \`qty\` from \`[3, 5, 7]\` (odd quantity so \`subCents = unitCents * qty\` ALWAYS ends in \`.25\` or \`.75\`!),
  pick \`feeCents\` from \`[150, 250, 350]\` (\`1.5\`, \`2.5\`, \`3.5\`),
  set \`totCents = subCents + feeCents\`,
  pick round bill \`billDollars = Math.ceil(totCents / 1000) * 10 + 10\` (e.g., \`30\`, \`40\`, \`50\`), \`billCents = billDollars * 100\`,
  set \`chgCents = billCents - totCents\`.
  Format exact decimal helper \`fmtDec(cents)\`: e.g. \`(cents / 100).toFixed(2).replace(/\\.00$/, "").replace(/(\\.\\d)0$/, "$1")\` (so \`525 -> "5.25"\`, \`150 -> "1.5"\`).
- Setup: A notebook costs \`fmtDec(unitCents)\` dollars each. You buy \`qty\` notebooks, pay a \`fmtDec(feeCents)\`-dollar shipping fee, and pay with \`billDollars\` dollars.
- Part (a) ("Compute the item subtotal"): Multiply \`qty * unitPrice\` to find exact decimal subtotal \`sub\`. Catch \`fmtDec(unitCents + qty * 100)\` (added quantity instead of multiplying) and \`fmtDec(subCents * 10)\` (misplaced the decimal point by one place). Format: \`evaluated-decimal\`.
- Part (b) ("Add the flat shipping fee"): Add \`fee\` to your Part (a) subtotal to find total cost \`tot\`. Catch \`fmtDec(subCents - feeCents)\` (subtracted the fee instead of adding) and \`fmtDec(subCents + feeCents * qty)\` (multiplied the flat fee by quantity). Format: \`evaluated-decimal\`.
- Part (c) ("Find the exact change"): Subtract your Part (b) total from \`billDollars\` to find exact change \`chg\`. Catch \`fmtDec(billCents - subCents)\` (forgot to include the shipping fee in the total) and \`fmtDec(billCents + totCents)\` (added instead of subtracting). Format: \`evaluated-decimal\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14b:multistep:ms-t2-frac-decimal-conversion",
    type: "wave14-t2-multistep",
    slug: "ms-t2-frac-decimal-conversion",
    tier: 2,
    primaryNodeId: "fractions-decimals-conv",
    requiredNodeIds: ["fraction-mul-div", "decimal-place-ops", "fractions-decimals-conv"],
    estMinutes: 5,
    xpReward: 22,
    fileName: "msT2FracDecimalConversion.ts",
    exportName: "createMsT2FracDecimalConversionGenerator",
    title: "Fraction to Decimal, Scaling & Exact Fraction Sum",
    subtitle: "Convert a benchmark fraction to an exact decimal, scale by an integer factor, and add a same-denominator fraction.",
    spec: `Sequential 3-part chain linking terminating fractions, exact decimal conversion, and fraction arithmetic:
- Parameters: pick from clean terminating-decimal tuples \`(a, d, decStr, addNum)\` where \`gcd(a, d) === 1\`, \`addNum >= 1\`, and \`(a + addNum) / d\` simplifies cleanly (still a fraction, not integer!):
  \`[
    [1, 4, "0.25", 2],
    [3, 4, "0.75", 2],
    [1, 8, "0.125", 3],
    [3, 8, "0.375", 1],
    [5, 8, "0.625", 1],
    [7, 8, "0.875", 3],
    [2, 5, "0.4", 1],
    [3, 5, "0.6", 1],
    [4, 5, "0.8", 2],
    [3, 20, "0.15", 5]
  ]\`.
  Pick scale factor \`k\` from \`[3, 5, 7]\` (ensure \`k * a / d\` is an exact clean decimal: use exact integer thousandths \`milli = (a * 1000) / d\`, \`scaledMilli = milli * k\`, format by stripping trailing zeros after decimal!).
  For Part (c), compute \`sumFrac = tools.formatFrac(a + addNum, d)\` (verify none of the tuples make \`(a + addNum) % d === 0\`: \`3/4\`, \`5/4\`, \`4/8=1/2\`, \`4/8=1/2\`, \`6/8=3/4\`, \`10/8=5/4\`, \`3/5\`, \`4/5\`, \`6/5\`, \`8/20=2/5\` — ALL are genuine simplified fractions!).
- Setup: Start with the exact fraction \`a/d\`, convert it to a decimal, scale it by \`k\`, and also combine the original fraction with \`addNum/d\`.
- Part (a) ("Convert the fraction to an exact decimal"): Express \`a/d\` as an exact decimal \`decStr\`. Catch \`String(a) + "." + String(d)\` (wrote numerator dot denominator instead of dividing) and a shifted decimal \`fmtMilli(milli * 10)\` (misplaced decimal point). Format: \`evaluated-decimal\`.
- Part (b) ("Scale the decimal by k"): Multiply your Part (a) decimal by \`k\` to get exact decimal \`scaledStr\`. Catch \`fmtMilli(milli + k * 1000)\` (added \`k\` instead of multiplying) and \`fmtMilli(milli * (k + 1))\` (off by one group). Format: \`evaluated-decimal\`.
- Part (c) ("Add the companion fraction in lowest terms"): Compute \`a/d + addNum/d\` as a simplified fraction \`sumFrac\`. Catch \`tools.formatFrac(a + addNum, 2 * d)\` (added the denominators as well as numerators) and \`tools.formatFrac(a * addNum, d * d)\` (multiplied the fractions instead of adding; check \`a*addNum/(d*d) !== (a+addNum)/d\` — always true since \`a*addNum < d*(a+addNum)\`!). Format: \`simplified-fraction\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14b:multistep:ms-t2-signed-abs-pemdas",
    type: "wave14-t2-multistep",
    slug: "ms-t2-signed-abs-pemdas",
    tier: 2,
    primaryNodeId: "signed-arithmetic",
    requiredNodeIds: ["integers-negatives", "order-of-ops", "signed-arithmetic"],
    estMinutes: 5,
    xpReward: 22,
    fileName: "msT2SignedAbsPemdas.ts",
    exportName: "createMsT2SignedAbsPemdasGenerator",
    title: "Signed Product, Absolute Value & Double Negative",
    subtitle: "Evaluate a negative product, simplify an absolute value gap, and resolve subtracting a negative.",
    spec: `Sequential 3-part chain on signed multiplication, absolute value, and double-negative subtraction (all exact integers):
- Parameters: pick \`a\` in \`[2, 6]\`, \`b\` in \`[3, 7]\`, \`c\` in \`[2, 6]\`, \`d\` in \`[c + 4, c + 12]\`, \`e\` in \`[3, 9]\`.
  Set \`P = -a * b\` (strictly negative), \`G = d - c\` (since \`c < d\`, \`|c - d| = d - c > 0\`), and \`F = P + G + e\`.
- Setup: Evaluate the signed expression \`E = (-a)(b) + |c - d| - (-e)\` one piece at a time.
- Part (a) ("Compute the signed product"): Evaluate \`(-a)(b) = P\`. Catch \`a * b\` (dropped the negative sign on a negative-times-positive product) and \`-a + b\` (added instead of multiplying). Format: \`evaluated-integer\`.
- Part (b) ("Evaluate the absolute value"): Compute \`|c - d| = G\`. Catch \`c - d\` (kept the negative sign after taking absolute value) and \`c + d\` (added instead of subtracting inside the bars). Format: \`evaluated-integer\`.
- Part (c) ("Combine with subtracting a negative"): Using \`P\` and \`G\`, evaluate \`F = P + G - (-e) = P + G + e\`. Catch \`P + G - e\` (subtracted \`e\` instead of turning minus-a-negative into addition) and \`a * b + G + e\` (used positive product instead of \`P\`). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },

  // =========================================================================
  // TRACK 14C — UNIT III (5 Tasks)
  // =========================================================================
  {
    jobId: "wave14c:multistep:ms-t3-unit-rate-forecast",
    type: "wave14-t3-multistep",
    slug: "ms-t3-unit-rate-forecast",
    tier: 3,
    primaryNodeId: "ratios-rates",
    requiredNodeIds: ["ratios-rates", "multi-digit-ops"],
    estMinutes: 5,
    xpReward: 24,
    fileName: "msT3UnitRateForecast.ts",
    exportName: "createMsT3UnitRateForecastGenerator",
    title: "Unit Rate, Scaled Output & Quota Surplus",
    subtitle: "Find the constant hourly unit rate, project output for a longer shift, and compute surplus above quota.",
    spec: `Sequential 3-part chain on unit rates, proportional scaling, and target comparison (all exact positive integers):
- Parameters: pick unit rate \`r\` in \`[12, 28]\`, initial time \`t1\` in \`[3, 6]\`, forecast shift \`t2\` in \`[t1 + 2, t1 + 6]\`.
  Set \`M1 = r * t1\`, \`M2 = r * t2\`. Pick quota \`Q\` in \`[M1 + 5, M2 - 6]\` (ensure \`Q < M2\`), set surplus \`S = M2 - Q\`.
- Setup: A 3D printer finishes \`M1\` brackets in \`t1\` hours at a constant rate. You plan a \`t2\`-hour run against a quota of \`Q\` brackets.
- Part (a) ("Find the hourly unit rate"): Divide \`M1 / t1\` to find \`r\` brackets per hour. Catch \`M1 * t1\` (multiplied total by hours instead of dividing) and \`M1 - t1\` (subtracted hours from total). Format: \`evaluated-integer\`.
- Part (b) ("Project output over the longer run"): Using your hourly rate \`r\`, compute \`M2 = r * t2\`. Catch \`M1 + (t2 - t1)\` (added the extra hours directly instead of multiplying by the rate) and \`r + t2\` (added rate and time). Format: \`evaluated-integer\`.
- Part (c) ("Find the surplus above quota"): Using \`M2\` from Part (b), compute \`S = M2 - Q\`. Catch \`M2 + Q\` (added quota instead of subtracting) and \`Math.abs(Q - M1)\` (compared quota against the shorter run instead of the forecast run; nudge \`Q\` by 1 if \`Math.abs(Q - M1) === S\`!). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14c:multistep:ms-t3-proportion-mixture",
    type: "wave14-t3-multistep",
    slug: "ms-t3-proportion-mixture",
    tier: 3,
    primaryNodeId: "proportions",
    requiredNodeIds: ["ratios-rates", "proportions", "fraction-mul-div"],
    estMinutes: 5,
    xpReward: 24,
    fileName: "msT3ProportionMixture.ts",
    exportName: "createMsT3ProportionMixtureGenerator",
    title: "Ratio Scale Factor, Proportion & Total Mixture",
    subtitle: "Extract the scale factor from a ratio, solve the matching proportion, and find total combined volume.",
    spec: `Sequential 3-part chain on ratios, proportions, and part-to-whole totals (all exact positive integers):
- Parameters: pick coprime ratio \`(a, b)\` from \`[[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [3, 7]]\`. Pick scale factor \`k\` in \`[4, 11]\` (ensure \`k !== a\` and \`k !== b\` by nudging \`k\` if needed).
  Set \`A = k * a\`, \`B = k * b\`, \`T = A + B\`.
- Setup: A studio mixes cobalt pigment and white base in the exact ratio \`a : b\`. A large batch uses \`A\` liters of cobalt pigment.
- Part (a) ("Find the scale factor"): Compute \`k = A / a\`. Catch \`A - a\` (subtracted instead of finding the multiplicative scale factor) and \`A * a\` (multiplied instead of dividing). Format: \`evaluated-integer\`.
- Part (b) ("Solve the proportion for white base"): Using \`a / b = A / B\` and scale factor \`k\`, compute \`B = k * b\`. Catch \`b + (A - a)\` (added the difference instead of multiplying by the scale factor) and \`Math.floor((A * a) / b) + 1\` or \`k + b\` (added scale factor to ratio part instead of multiplying). Format: \`evaluated-integer\`.
- Part (c) ("Find the total mixture volume"): Combine \`A\` and your Part (b) result \`B\` to get \`T = A + B\`. Catch \`a + b\` (summed the unscaled ratio parts) and \`Math.abs(B - A)\` (subtracted the two volumes instead of adding). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14c:multistep:ms-t3-percent-fraction-remainder",
    type: "wave14-t3-multistep",
    slug: "ms-t3-percent-fraction-remainder",
    tier: 3,
    primaryNodeId: "percent-basics",
    requiredNodeIds: ["fractions-decimals-conv", "percent-basics"],
    estMinutes: 5,
    xpReward: 24,
    fileName: "msT3PercentFractionRemainder.ts",
    exportName: "createMsT3PercentFractionRemainderGenerator",
    title: "Percent as Fraction, Part of Whole & Remainder",
    subtitle: "Rewrite a percentage in lowest terms, calculate the target part of a total, and find what remains.",
    spec: `Sequential 3-part chain connecting percents, simplified fractions, and complements:
- Parameters: pick \`p\` from \`[15, 20, 25, 30, 40, 60, 75, 80]\` (NONE is 50%, so \`part !== remainder\` ALWAYS!). Pick \`m\` in \`[3, 12]\`, set \`N = m * 20\` (so \`p * N / 100 = p * m / 5\` is ALWAYS an exact integer!).
  Compute \`fracStr = tools.formatFrac(p, 100)\`, \`part = (p * N) / 100\`, \`rem = N - part\`.
- Setup: A battery starts with \`N\` watt-hours of stored energy, and \`p%\` of that energy is used during the morning cycle.
- Part (a) ("Write the percent as a simplified fraction"): Express \`p%\` as a reduced fraction \`fracStr\`. Catch \`tools.formatFrac(p, 10)\` (divided by ten instead of one hundred) and \`tools.formatFrac(100 - p, 100)\` (wrote the remaining percent instead of the given percent; since \`p !== 50\`, strictly different!). Format: \`simplified-fraction\`.
- Part (b) ("Find the energy used"): Using Part (a), compute \`p%\` of \`N\`, which is \`part\`. Catch \`N - p\` (subtracted the percent number directly) and \`part * 10\` (forgot to divide by one hundred cleanly). Format: \`evaluated-integer\`.
- Part (c) ("Find the remaining energy"): Subtract your Part (b) result from \`N\` to get \`rem = N - part\`. Catch \`part\` (reported the amount used instead of remaining; strictly distinct since \`p !== 50\`) and \`N + part\` (added instead of subtracting). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14c:multistep:ms-t3-discount-tax-checkout",
    type: "wave14-t3-multistep",
    slug: "ms-t3-discount-tax-checkout",
    tier: 3,
    primaryNodeId: "percent-change",
    requiredNodeIds: ["percent-basics", "percent-change"],
    estMinutes: 5,
    xpReward: 24,
    fileName: "msT3DiscountTaxCheckout.ts",
    exportName: "createMsT3DiscountTaxCheckoutGenerator",
    title: "Sequential Percent Discount & Sales Tax",
    subtitle: "Compute the dollar discount, find the discounted sale price, and apply sales tax sequentially.",
    spec: `Sequential 3-part chain on sequential percent decrease followed by percent increase (all exact integers!):
- Parameters: pick \`(d, t)\` from \`[[20, 10], [25, 20], [30, 10], [40, 10], [10, 20], [20, 5], [40, 5]]\` (ensure \`d !== t\`!).
  Pick base multiplier \`m\` in \`[2, 6]\`, set \`P = m * 100\` (so \`D = P * d / 100 = m * d\` is exact integer, \`S = P - D = m * (100 - d)\`, and \`tax = S * t / 100\` — wait: check \`(100 - d) * t\` divisible by 100!
  Verify:
  - \`(20, 10)\`: \`80 * 10 = 800\` -> div by 100 = \`8 * m\` (exact!)
  - \`(25, 20)\`: \`75 * 20 = 1500\` -> div by 100 = \`15 * m\` (exact!)
  - \`(30, 10)\`: \`70 * 10 = 700\` -> div by 100 = \`7 * m\` (exact!)
  - \`(40, 10)\`: \`60 * 10 = 600\` -> div by 100 = \`6 * m\` (exact!)
  - \`(10, 20)\`: \`90 * 20 = 1800\` -> div by 100 = \`18 * m\` (exact!)
  - \`(20, 5)\`: \`80 * 5 = 400\` -> div by 100 = \`4 * m\` (exact!)
  - \`(40, 5)\`: \`60 * 5 = 300\` -> div by 100 = \`3 * m\` (exact!)
  EVERY SINGLE PAIR produces exact integer \`D\`, \`S\`, \`tax\`, and \`F = S + tax\` for ALL \`m\` in \`[2, 6]\`!).
- Setup: A microscope has an original price of \`P\` dollars. It goes on sale for \`d%\` off, and then \`t%\` sales tax is applied to the sale price.
- Part (a) ("Find the dollar discount"): Compute \`D = (d / 100) * P\`. Catch \`P - D\` (gave the sale price instead of the discount amount; since \`d <= 40\`, \`D < S\` always!) and \`d\` (treated the percent directly as dollars). Format: \`evaluated-integer\`.
- Part (b) ("Find the sale price"): Subtract your Part (a) discount from \`P\` to get \`S = P - D\`. Catch \`P + D\` (added the discount instead of subtracting) and \`P - d\` (subtracted the percent rate directly from the price). Format: \`evaluated-integer\`.
- Part (c) ("Apply sales tax to the sale price"): Compute final price \`F = S + (t / 100) * S\`. Catch \`P - ((d - t) / 100) * P\` (naively combined percents into a single net percent instead of applying tax to the sale price; notice \`P * (1 - (d - t)/100) - S * (1 + t/100) = P * d * t / 10000 > 0\`, ALWAYS strictly different!) and \`S - (t / 100) * S\` (subtracted tax instead of adding). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
  {
    jobId: "wave14c:multistep:ms-t3-two-leg-rate-boost",
    type: "wave14-t3-multistep",
    slug: "ms-t3-two-leg-rate-boost",
    tier: 3,
    primaryNodeId: "word-problem-modeling",
    requiredNodeIds: ["proportions", "percent-change", "word-problem-modeling"],
    estMinutes: 6,
    xpReward: 24,
    fileName: "msT3TwoLegRateBoost.ts",
    exportName: "createMsT3TwoLegRateBoostGenerator",
    title: "Two-Leg Rate, Percent Speed Boost & Total Distance",
    subtitle: "Find leg-one distance from rate and time, compute a percent-boosted speed, and sum total trip distance.",
    spec: `Sequential 3-part chain modeling a two-leg journey combining rates and percent increase (all exact positive integers):
- Parameters: pick initial speed \`v1\` from \`[20, 30, 40, 50, 60]\` (multiples of 10), pick percent boost \`p\` from \`[10, 20, 30, 40, 50]\` (so \`boost = (v1 * p) / 100\` is ALWAYS an exact integer!), pick \`t1\` in \`[2, 4]\`, \`t2\` in \`[2, 5]\`.
  Set \`d1 = v1 * t1\`, \`v2 = v1 + (v1 * p) / 100\`, \`d2 = v2 * t2\`, \`D_tot = d1 + d2\`.
- Setup: A delivery train travels at \`v1\` km/h for \`t1\` hours on Leg 1. On Leg 2, it increases its speed by \`p%\` and travels for \`t2\` hours.
- Part (a) ("Compute Leg 1 distance"): Multiply \`d1 = v1 * t1\`. Catch \`v1 + t1\` (added speed and time instead of multiplying) and \`Math.floor(v1 / t1)\` (divided speed by time). Format: \`evaluated-integer\`.
- Part (b) ("Find the boosted Leg 2 speed"): Increase \`v1\` by \`p%\` to get \`v2 = v1 + (p / 100) * v1\`. Catch \`v1 + p\` (added the percent number directly to speed; exclude \`v1 === 100\` — all \`v1 <= 60\`, so \`v1 + p !== v2\` ALWAYS!) and \`(v1 * p) / 100\` (reported only the speed increase rather than the new speed; since \`p <= 50\`, strictly less than \`v2\`!). Format: \`evaluated-integer\`.
- Part (c) ("Compute total two-leg distance"): Using \`d1\` from Part (a) and \`v2\` from Part (b), compute \`D_tot = d1 + v2 * t2\`. Catch \`v1 * (t1 + t2)\` (used the unboosted speed for both legs) and \`v2 * t2\` (reported only Leg 2 distance without adding Leg 1). Format: \`evaluated-integer\`.
Always include inline LaTeX math with \`tex(...)\` in setup, every part prompt, and every carryForwardNote!`,
  },
];
