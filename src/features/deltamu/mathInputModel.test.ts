import { describe, expect, it } from "vitest";
import { checkMathAnswer } from "./answerCheck";
import {
  createEmptyMathDoc,
  deleteBackward,
  insertChar,
  insertFraction,
  insertKeypadToken,
  insertSqrt,
  insertSuperscript,
  moveCursorDown,
  moveCursorLeft,
  moveCursorRight,
  moveCursorTab,
  moveCursorUp,
  parseExpressionToMathDoc,
  serializeMathDoc,
  type MathDoc,
} from "./mathInputModel";

function typeKeys(start: MathDoc, keys: string[]): MathDoc {
  let doc = start;
  for (const k of keys) {
    if (k === "ArrowRight") doc = moveCursorRight(doc);
    else if (k === "ArrowLeft") doc = moveCursorLeft(doc);
    else if (k === "ArrowUp") doc = moveCursorUp(doc);
    else if (k === "ArrowDown") doc = moveCursorDown(doc);
    else if (k === "Tab") doc = moveCursorTab(doc, false) ?? doc;
    else if (k === "Shift+Tab") doc = moveCursorTab(doc, true) ?? doc;
    else if (k === "Backspace") doc = deleteBackward(doc);
    else doc = insertChar(doc, k);
  }
  return doc;
}

describe("mathInputModel — Live WYSIWYG Structured Math AST", () => {
  it("lifts preceding digits into a stacked fraction on '/' and passes simplified-fraction grading", () => {
    const doc = typeKeys(createEmptyMathDoc(), ["3", "/", "4"]);
    expect(doc.nodes).toHaveLength(1);
    expect(doc.nodes[0]?.kind).toBe("frac");
    const serialized = serializeMathDoc(doc);
    expect(serialized).toBe("3/4");
    expect(checkMathAnswer(serialized, "3/4", [], "simplified-fraction")).toBe(true);
    expect(checkMathAnswer(serialized, "6/8", [], "simplified-fraction")).toBe(true);
  });

  it("keeps leading negative and mixed-number whole part outside the lifted fraction", () => {
    const neg = typeKeys(createEmptyMathDoc(), ["-", "3", "/", "4"]);
    expect(serializeMathDoc(neg)).toBe("-3/4");
    expect(checkMathAnswer(serializeMathDoc(neg), "-3/4", [], "simplified-fraction")).toBe(true);

    const mixed = typeKeys(createEmptyMathDoc(), ["1", " ", "1", "/", "2"]);
    expect(serializeMathDoc(mixed)).toBe("1 1/2");
    expect(checkMathAnswer(serializeMathDoc(mixed), "3/2", [], "simplified-fraction")).toBe(true);
  });

  it("unwraps parenthesized numerator expressions cleanly and re-wraps on serialize", () => {
    const doc = typeKeys(createEmptyMathDoc(), [
      "(", "x", "+", "1", ")", "/", "x", "-", "2",
    ]);
    expect(doc.nodes).toHaveLength(1);
    expect(doc.nodes[0]?.kind).toBe("frac");
    const serialized = serializeMathDoc(doc);
    expect(serialized).toBe("(x+1)/(x-2)");
    expect(checkMathAnswer(serialized, "(x+1)/(x-2)")).toBe(true);
  });

  it("supports live superscripts, radicals, and nested exact-trig forms like sqrt(3)/2", () => {
    const quad = typeKeys(createEmptyMathDoc(), [
      "x", "^", "2", "ArrowRight", " ", "+", " ", "5", "x", " ", "+", " ", "6",
    ]);
    expect(serializeMathDoc(quad)).toBe("x^2 + 5x + 6");
    expect(
      checkMathAnswer(serializeMathDoc(quad), "x^2 + 5x + 6", [], "expanded-polynomial"),
    ).toBe(true);

    const negExp = typeKeys(createEmptyMathDoc(), ["2", "^", "-", "3"]);
    expect(serializeMathDoc(negExp)).toBe("2^(-3)");
    expect(checkMathAnswer(serializeMathDoc(negExp), "1/8")).toBe(true);

    const trig = typeKeys(insertSqrt(createEmptyMathDoc()), [
      "3", "ArrowRight", "/", "2",
    ]);
    expect(serializeMathDoc(trig)).toBe("sqrt(3)/2");
    expect(checkMathAnswer(serializeMathDoc(trig), "sqrt(3)/2", [], "exact-trig")).toBe(true);

    const simpRad = typeKeys(createEmptyMathDoc(), ["3", "√", "2"]);
    expect(serializeMathDoc(simpRad)).toBe("3sqrt(2)");
    expect(checkMathAnswer(serializeMathDoc(simpRad), "3√2", [], "simplified-radical")).toBe(true);
  });

  it("supports typing 'sqrt(' shorthand directly from a keyboard", () => {
    const doc = typeKeys(createEmptyMathDoc(), ["s", "q", "r", "t", "(", "5"]);
    expect(doc.nodes[0]?.kind).toBe("sqrt");
    expect(serializeMathDoc(doc)).toBe("sqrt(5)");
    expect(checkMathAnswer(serializeMathDoc(doc), "√5", [], "simplified-radical")).toBe(true);
  });

  it("supports exact-radian forms with π via keypad token insertion", () => {
    let doc = createEmptyMathDoc();
    doc = insertChar(doc, "2");
    doc = insertKeypadToken(doc, "π");
    doc = insertFraction(doc);
    doc = insertChar(doc, "3");
    expect(serializeMathDoc(doc)).toBe("2π/3");
    expect(checkMathAnswer(serializeMathDoc(doc), "2pi/3", [], "exact-radian")).toBe(true);
  });

  it("navigates numerator <-> denominator with arrows and Tab, and unwraps cleanly on Backspace", () => {
    // Empty fraction starts in num -> Tab jumps to den -> Tab exits to root
    let doc = insertFraction(createEmptyMathDoc(), false);
    doc = insertChar(doc, "5");
    doc = moveCursorTab(doc, false)!;
    doc = insertChar(doc, "6");
    // Move up to numerator and edit
    doc = moveCursorUp(doc);
    doc = insertChar(doc, "1");
    expect(serializeMathDoc(doc)).toBe("51/6");
    // Move back down to denominator, clear it, then Backspace at offset 0 unwraps cleanly
    doc = moveCursorDown(doc);
    doc = deleteBackward(doc); // deletes '6'
    doc = deleteBackward(doc); // unwraps fraction, keeping '51'
    expect(doc.nodes.every((n) => n.kind === "char")).toBe(true);
    expect(serializeMathDoc(doc)).toBe("51");
  });

  it("unwraps superscript and radical contents cleanly on Backspace at slot start", () => {
    const supDoc = typeKeys(createEmptyMathDoc(), ["x", "^", "2", "ArrowLeft", "Backspace"]);
    expect(serializeMathDoc(supDoc)).toBe("x2");

    let emptySup = insertSuperscript(insertChar(createEmptyMathDoc(), "x"));
    emptySup = moveCursorRight(emptySup);
    emptySup = deleteBackward(emptySup);
    expect(serializeMathDoc(emptySup)).toBe("x");
  });

  it("parses plain strings cleanly into structured MathDocs for paste, StepsPad, and .fill()", () => {
    const frac = parseExpressionToMathDoc("3/4");
    expect(frac.nodes[0]?.kind).toBe("frac");
    expect(serializeMathDoc(frac)).toBe("3/4");

    const trig = parseExpressionToMathDoc("sqrt(3)/2");
    expect(trig.nodes[0]?.kind).toBe("frac");
    expect(serializeMathDoc(trig)).toBe("sqrt(3)/2");
    expect(checkMathAnswer(serializeMathDoc(trig), "sqrt(3)/2", [], "exact-trig")).toBe(true);

    const poly = parseExpressionToMathDoc("x^2 + 5x + 6");
    expect(poly.nodes.some((n) => n.kind === "sup")).toBe(true);
    expect(serializeMathDoc(poly)).toBe("x^2 + 5x + 6");

    const rad = parseExpressionToMathDoc("3√2");
    expect(rad.nodes.some((n) => n.kind === "sqrt")).toBe(true);
    expect(checkMathAnswer(serializeMathDoc(rad), "3√2", [], "simplified-radical")).toBe(true);

    const mixed = parseExpressionToMathDoc("1 1/2");
    expect(serializeMathDoc(mixed)).toBe("1 1/2");
    expect(checkMathAnswer(serializeMathDoc(mixed), "3/2", [], "simplified-fraction")).toBe(true);

    // Mid-typing trailing slash places cursor inside denominator
    const half = parseExpressionToMathDoc("7/");
    expect(half.cursor.path).toEqual([{ index: 0, slot: "den" }]);
  });
});
