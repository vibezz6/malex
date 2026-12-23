/**
 * Pure structured math input model (WYSIWYG fractions, exponents, radicals).
 * Zero DOM dependencies — compiles cleanly to canonical strings accepted by `checkMathAnswer`.
 */

export type MathNode =
  | { kind: "char"; value: string }
  | { kind: "frac"; num: MathNode[]; den: MathNode[] }
  | { kind: "sup"; exp: MathNode[] }
  | { kind: "sqrt"; body: MathNode[] };

export type MathSlotKey = "num" | "den" | "exp" | "body";

export interface MathPathStep {
  index: number;
  slot: MathSlotKey;
}

export interface MathCursor {
  path: MathPathStep[];
  offset: number;
}

export interface MathDoc {
  nodes: MathNode[];
  cursor: MathCursor;
}

export function createEmptyMathDoc(): MathDoc {
  return { nodes: [], cursor: { path: [], offset: 0 } };
}

export function pathKey(path: readonly MathPathStep[]): string {
  if (path.length === 0) return "root";
  return path.map((step) => `${step.index}:${step.slot}`).join("/");
}

export function isSamePath(a: readonly MathPathStep[], b: readonly MathPathStep[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i]!.index !== b[i]!.index || a[i]!.slot !== b[i]!.slot) return false;
  }
  return true;
}

function getSlotChildren(node: MathNode, slot: MathSlotKey): MathNode[] | null {
  if (node.kind === "frac" && (slot === "num" || slot === "den")) return node[slot];
  if (node.kind === "sup" && slot === "exp") return node.exp;
  if (node.kind === "sqrt" && slot === "body") return node.body;
  return null;
}

function replaceSlotChildren(
  node: MathNode,
  slot: MathSlotKey,
  nextChildren: MathNode[],
): MathNode {
  if (node.kind === "frac" && slot === "num") return { ...node, num: nextChildren };
  if (node.kind === "frac" && slot === "den") return { ...node, den: nextChildren };
  if (node.kind === "sup" && slot === "exp") return { ...node, exp: nextChildren };
  if (node.kind === "sqrt" && slot === "body") return { ...node, body: nextChildren };
  return node;
}

export function getSequenceAtPath(
  nodes: MathNode[],
  path: readonly MathPathStep[],
): MathNode[] {
  let current = nodes;
  for (const step of path) {
    const container = current[step.index];
    if (!container) return current;
    const child = getSlotChildren(container, step.slot);
    if (!child) return current;
    current = child;
  }
  return current;
}

function updateSequenceAtPath(
  nodes: MathNode[],
  path: readonly MathPathStep[],
  updater: (seq: MathNode[]) => MathNode[],
): MathNode[] {
  if (path.length === 0) return updater(nodes);
  const [head, ...rest] = path;
  const target = nodes[head!.index];
  if (!target) return nodes;
  const child = getSlotChildren(target, head!.slot);
  if (!child) return nodes;
  const nextChild = updateSequenceAtPath(child, rest, updater);
  const nextNodes = nodes.slice();
  nextNodes[head!.index] = replaceSlotChildren(target, head!.slot, nextChild);
  return nextNodes;
}

export function clampCursor(nodes: MathNode[], cursor: MathCursor): MathCursor {
  const validPath: MathPathStep[] = [];
  let current = nodes;
  for (const step of cursor.path) {
    const container = current[step.index];
    if (!container) break;
    const child = getSlotChildren(container, step.slot);
    if (!child) break;
    validPath.push(step);
    current = child;
  }
  const offset = Math.max(0, Math.min(current.length, Math.trunc(cursor.offset)));
  return { path: validPath, offset };
}

export function setMathCursor(doc: MathDoc, cursor: MathCursor): MathDoc {
  return {
    nodes: doc.nodes,
    cursor: clampCursor(doc.nodes, cursor),
  };
}

function isNumeratorAtomNode(node: MathNode): boolean {
  if (node.kind === "sqrt" || node.kind === "sup") return true;
  if (node.kind !== "char") return false;
  return /^[0-9a-zA-Z.π]$/.test(node.value);
}

/**
 * Find the contiguous slice `[start, offset)` immediately before the caret that
 * should lift cleanly into a fraction numerator when the user presses `/`.
 * Stops at spaces and binary operators so mixed numbers (`1 1/2`) and signs (`-3/4`)
 * stay clean. Unwraps one outer `(...)` group so `(x+1)/` lifts `x+1`.
 */
function extractNumeratorAtom(seq: MathNode[], offset: number): {
  start: number;
  lifted: MathNode[];
} {
  if (offset <= 0) return { start: offset, lifted: [] };
  const prev = seq[offset - 1]!;

  // Case 1: immediately preceded by `(...)`
  if (prev.kind === "char" && prev.value === ")") {
    let depth = 0;
    for (let i = offset - 1; i >= 0; i -= 1) {
      const item = seq[i]!;
      if (item.kind === "char" && item.value === ")") depth += 1;
      else if (item.kind === "char" && item.value === "(") {
        depth -= 1;
        if (depth === 0) {
          return {
            start: i,
            lifted: seq.slice(i + 1, offset - 1),
          };
        }
      }
    }
  }

  // Case 2: contiguous digits, letters, π, radicals, and superscripts
  let start = offset;
  while (start > 0 && isNumeratorAtomNode(seq[start - 1]!)) {
    start -= 1;
  }
  return { start, lifted: seq.slice(start, offset) };
}

export function insertFraction(doc: MathDoc, liftPreceding = true): MathDoc {
  const cur = clampCursor(doc.nodes, doc.cursor);
  const seq = getSequenceAtPath(doc.nodes, cur.path);
  const { start, lifted } = liftPreceding
    ? extractNumeratorAtom(seq, cur.offset)
    : { start: cur.offset, lifted: [] };

  const fracNode: MathNode = { kind: "frac", num: lifted, den: [] };
  const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
    ...s.slice(0, start),
    fracNode,
    ...s.slice(cur.offset),
  ]);
  const targetSlot: MathSlotKey = lifted.length > 0 ? "den" : "num";
  return {
    nodes: nextNodes,
    cursor: {
      path: [...cur.path, { index: start, slot: targetSlot }],
      offset: 0,
    },
  };
}

export function insertSuperscript(doc: MathDoc): MathDoc {
  const cur = clampCursor(doc.nodes, doc.cursor);
  const supNode: MathNode = { kind: "sup", exp: [] };
  const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
    ...s.slice(0, cur.offset),
    supNode,
    ...s.slice(cur.offset),
  ]);
  return {
    nodes: nextNodes,
    cursor: {
      path: [...cur.path, { index: cur.offset, slot: "exp" }],
      offset: 0,
    },
  };
}

export function insertSqrt(doc: MathDoc): MathDoc {
  const cur = clampCursor(doc.nodes, doc.cursor);
  const sqrtNode: MathNode = { kind: "sqrt", body: [] };
  const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
    ...s.slice(0, cur.offset),
    sqrtNode,
    ...s.slice(cur.offset),
  ]);
  return {
    nodes: nextNodes,
    cursor: {
      path: [...cur.path, { index: cur.offset, slot: "body" }],
      offset: 0,
    },
  };
}

export function insertChar(doc: MathDoc, ch: string): MathDoc {
  if (!ch) return doc;
  if (ch === "/" || ch === "÷") return insertFraction(doc, true);
  if (ch === "^") return insertSuperscript(doc);
  if (ch === "√") return insertSqrt(doc);

  const cur = clampCursor(doc.nodes, doc.cursor);
  const seq = getSequenceAtPath(doc.nodes, cur.path);

  // Shorthand: typing `(` right after `sqrt` turns it into a live radical slot
  if (ch === "(" && cur.offset >= 4) {
    const tail = seq
      .slice(cur.offset - 4, cur.offset)
      .map((n) => (n.kind === "char" ? n.value.toLowerCase() : ""))
      .join("");
    if (tail === "sqrt") {
      const start = cur.offset - 4;
      const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
        ...s.slice(0, start),
        { kind: "sqrt", body: [] },
        ...s.slice(cur.offset),
      ]);
      return {
        nodes: nextNodes,
        cursor: {
          path: [...cur.path, { index: start, slot: "body" }],
          offset: 0,
        },
      };
    }
  }

  const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
    ...s.slice(0, cur.offset),
    { kind: "char", value: ch },
    ...s.slice(cur.offset),
  ]);
  return {
    nodes: nextNodes,
    cursor: { path: cur.path, offset: cur.offset + 1 },
  };
}

/**
 * Insert a keypad token (e.g. " + ", "sin()", "√()", "^()", "e^()", "π", " >= ")
 * respecting an optional `cursorOffset` inside plain character tokens.
 */
export function insertKeypadToken(
  doc: MathDoc,
  token: string,
  cursorOffset?: number,
): MathDoc {
  if (token === "/" || token === "÷") return insertFraction(doc, true);
  if (token === "^" || token === "^()") return insertSuperscript(doc);
  if (token === "√" || token === "√()") return insertSqrt(doc);
  if (token === "e^()") {
    return insertSuperscript(insertChar(doc, "e"));
  }

  const cur = clampCursor(doc.nodes, doc.cursor);
  const chars: MathNode[] = Array.from(token).map((ch) => ({ kind: "char", value: ch }));
  const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
    ...s.slice(0, cur.offset),
    ...chars,
    ...s.slice(cur.offset),
  ]);
  const advance =
    cursorOffset !== undefined && cursorOffset >= 0 && cursorOffset <= chars.length
      ? cursorOffset
      : chars.length;
  return {
    nodes: nextNodes,
    cursor: { path: cur.path, offset: cur.offset + advance },
  };
}

export function moveCursorRight(doc: MathDoc): MathDoc {
  const cur = clampCursor(doc.nodes, doc.cursor);
  const seq = getSequenceAtPath(doc.nodes, cur.path);

  if (cur.offset < seq.length) {
    const next = seq[cur.offset]!;
    if (next.kind === "char") {
      return { nodes: doc.nodes, cursor: { path: cur.path, offset: cur.offset + 1 } };
    }
    const entrySlot: MathSlotKey =
      next.kind === "frac" ? "num" : next.kind === "sup" ? "exp" : "body";
    return {
      nodes: doc.nodes,
      cursor: { path: [...cur.path, { index: cur.offset, slot: entrySlot }], offset: 0 },
    };
  }

  if (cur.path.length === 0) return doc;
  const parentPath = cur.path.slice(0, -1);
  const last = cur.path[cur.path.length - 1]!;
  if (last.slot === "num") {
    return {
      nodes: doc.nodes,
      cursor: { path: [...parentPath, { index: last.index, slot: "den" }], offset: 0 },
    };
  }
  return {
    nodes: doc.nodes,
    cursor: { path: parentPath, offset: last.index + 1 },
  };
}

export function moveCursorLeft(doc: MathDoc): MathDoc {
  const cur = clampCursor(doc.nodes, doc.cursor);
  const seq = getSequenceAtPath(doc.nodes, cur.path);

  if (cur.offset > 0) {
    const prev = seq[cur.offset - 1]!;
    if (prev.kind === "char") {
      return { nodes: doc.nodes, cursor: { path: cur.path, offset: cur.offset - 1 } };
    }
    if (prev.kind === "frac") {
      return {
        nodes: doc.nodes,
        cursor: {
          path: [...cur.path, { index: cur.offset - 1, slot: "den" }],
          offset: prev.den.length,
        },
      };
    }
    if (prev.kind === "sup") {
      return {
        nodes: doc.nodes,
        cursor: {
          path: [...cur.path, { index: cur.offset - 1, slot: "exp" }],
          offset: prev.exp.length,
        },
      };
    }
    return {
      nodes: doc.nodes,
      cursor: {
        path: [...cur.path, { index: cur.offset - 1, slot: "body" }],
        offset: prev.body.length,
      },
    };
  }

  if (cur.path.length === 0) return doc;
  const parentPath = cur.path.slice(0, -1);
  const last = cur.path[cur.path.length - 1]!;
  if (last.slot === "den") {
    const parentSeq = getSequenceAtPath(doc.nodes, parentPath);
    const parentFrac = parentSeq[last.index];
    const numLen = parentFrac && parentFrac.kind === "frac" ? parentFrac.num.length : 0;
    return {
      nodes: doc.nodes,
      cursor: { path: [...parentPath, { index: last.index, slot: "num" }], offset: numLen },
    };
  }
  return {
    nodes: doc.nodes,
    cursor: { path: parentPath, offset: last.index },
  };
}

export function moveCursorUp(doc: MathDoc): MathDoc {
  const cur = clampCursor(doc.nodes, doc.cursor);
  if (cur.path.length === 0) return doc;
  const last = cur.path[cur.path.length - 1]!;
  if (last.slot === "den") {
    const parentPath = cur.path.slice(0, -1);
    const parentSeq = getSequenceAtPath(doc.nodes, parentPath);
    const parentFrac = parentSeq[last.index];
    const numLen = parentFrac && parentFrac.kind === "frac" ? parentFrac.num.length : 0;
    return {
      nodes: doc.nodes,
      cursor: {
        path: [...parentPath, { index: last.index, slot: "num" }],
        offset: Math.min(cur.offset, numLen),
      },
    };
  }
  return doc;
}

export function moveCursorDown(doc: MathDoc): MathDoc {
  const cur = clampCursor(doc.nodes, doc.cursor);
  if (cur.path.length === 0) return doc;
  const parentPath = cur.path.slice(0, -1);
  const last = cur.path[cur.path.length - 1]!;
  if (last.slot === "num") {
    const parentSeq = getSequenceAtPath(doc.nodes, parentPath);
    const parentFrac = parentSeq[last.index];
    const denLen = parentFrac && parentFrac.kind === "frac" ? parentFrac.den.length : 0;
    return {
      nodes: doc.nodes,
      cursor: {
        path: [...parentPath, { index: last.index, slot: "den" }],
        offset: Math.min(cur.offset, denLen),
      },
    };
  }
  if (last.slot === "exp") {
    return {
      nodes: doc.nodes,
      cursor: { path: parentPath, offset: last.index + 1 },
    };
  }
  return doc;
}

/**
 * Tab / Shift+Tab navigation out of structured slots.
 * Returns null if cursor is already at root (allowing normal browser Tab focus movement).
 */
export function moveCursorTab(doc: MathDoc, shiftKey = false): MathDoc | null {
  const cur = clampCursor(doc.nodes, doc.cursor);
  if (cur.path.length === 0) return null;
  const parentPath = cur.path.slice(0, -1);
  const last = cur.path[cur.path.length - 1]!;

  if (!shiftKey) {
    if (last.slot === "num") {
      return {
        nodes: doc.nodes,
        cursor: { path: [...parentPath, { index: last.index, slot: "den" }], offset: 0 },
      };
    }
    return {
      nodes: doc.nodes,
      cursor: { path: parentPath, offset: last.index + 1 },
    };
  }

  if (last.slot === "den") {
    const parentSeq = getSequenceAtPath(doc.nodes, parentPath);
    const parentFrac = parentSeq[last.index];
    const numLen = parentFrac && parentFrac.kind === "frac" ? parentFrac.num.length : 0;
    return {
      nodes: doc.nodes,
      cursor: { path: [...parentPath, { index: last.index, slot: "num" }], offset: numLen },
    };
  }
  return {
    nodes: doc.nodes,
    cursor: { path: parentPath, offset: last.index },
  };
}

export function deleteBackward(doc: MathDoc): MathDoc {
  const cur = clampCursor(doc.nodes, doc.cursor);
  const seq = getSequenceAtPath(doc.nodes, cur.path);

  if (cur.offset > 0) {
    const prev = seq[cur.offset - 1]!;
    if (prev.kind === "char") {
      const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
        ...s.slice(0, cur.offset - 1),
        ...s.slice(cur.offset),
      ]);
      return {
        nodes: nextNodes,
        cursor: { path: cur.path, offset: cur.offset - 1 },
      };
    }
    if (prev.kind === "frac") {
      if (prev.num.length === 0 && prev.den.length === 0) {
        const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
          ...s.slice(0, cur.offset - 1),
          ...s.slice(cur.offset),
        ]);
        return { nodes: nextNodes, cursor: { path: cur.path, offset: cur.offset - 1 } };
      }
      return {
        nodes: doc.nodes,
        cursor: {
          path: [...cur.path, { index: cur.offset - 1, slot: "den" }],
          offset: prev.den.length,
        },
      };
    }
    if (prev.kind === "sup") {
      if (prev.exp.length === 0) {
        const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
          ...s.slice(0, cur.offset - 1),
          ...s.slice(cur.offset),
        ]);
        return { nodes: nextNodes, cursor: { path: cur.path, offset: cur.offset - 1 } };
      }
      return {
        nodes: doc.nodes,
        cursor: {
          path: [...cur.path, { index: cur.offset - 1, slot: "exp" }],
          offset: prev.exp.length,
        },
      };
    }
    if (prev.body.length === 0) {
      const nextNodes = updateSequenceAtPath(doc.nodes, cur.path, (s) => [
        ...s.slice(0, cur.offset - 1),
        ...s.slice(cur.offset),
      ]);
      return { nodes: nextNodes, cursor: { path: cur.path, offset: cur.offset - 1 } };
    }
    return {
      nodes: doc.nodes,
      cursor: {
        path: [...cur.path, { index: cur.offset - 1, slot: "body" }],
        offset: prev.body.length,
      },
    };
  }

  // At offset 0 inside a structured slot: unwrap cleanly into parent
  if (cur.path.length === 0) return doc;
  const parentPath = cur.path.slice(0, -1);
  const last = cur.path[cur.path.length - 1]!;
  const parentSeq = getSequenceAtPath(doc.nodes, parentPath);
  const container = parentSeq[last.index];
  if (!container) return doc;

  if (container.kind === "frac") {
    if (last.slot === "den") {
      // Unwrap fraction, preserving numerator and appending denominator tokens after it
      const merged = [...container.num, ...container.den];
      const nextNodes = updateSequenceAtPath(doc.nodes, parentPath, (s) => [
        ...s.slice(0, last.index),
        ...merged,
        ...s.slice(last.index + 1),
      ]);
      return {
        nodes: nextNodes,
        cursor: { path: parentPath, offset: last.index + container.num.length },
      };
    }
    // At start of numerator
    if (container.den.length === 0) {
      const nextNodes = updateSequenceAtPath(doc.nodes, parentPath, (s) => [
        ...s.slice(0, last.index),
        ...container.num,
        ...s.slice(last.index + 1),
      ]);
      return {
        nodes: nextNodes,
        cursor: { path: parentPath, offset: last.index },
      };
    }
    return { nodes: doc.nodes, cursor: { path: parentPath, offset: last.index } };
  }

  const inner = container.kind === "sup" ? container.exp : container.kind === "sqrt" ? container.body : [];
  const nextNodes = updateSequenceAtPath(doc.nodes, parentPath, (s) => [
    ...s.slice(0, last.index),
    ...inner,
    ...s.slice(last.index + 1),
  ]);
  return {
    nodes: nextNodes,
    cursor: { path: parentPath, offset: last.index },
  };
}

function isSimpleFractionNumerator(s: string): boolean {
  // Single signed number, simple monomial (2x, 2π, 3sqrt(2)), or single sqrt(...)
  return /^-?(?:(?:\d+(?:\.\d+)?|\.\d+)?(?:[a-zA-Zπ]|sqrt\([^()]+\))|\d+(?:\.\d+)?|\.\d+)(?:\^(?:\d+|[a-zA-Z]|\([^()]+\)))?$/.test(
    s,
  );
}

function isSimpleFractionDenominator(s: string): boolean {
  // Positive number, single variable, π, or single sqrt(n)
  return /^(?:\d+(?:\.\d+)?|\.\d+|[a-zA-Zπ]|sqrt\([^()]+\))$/.test(s);
}

export function serializeMathNodes(nodes: readonly MathNode[]): string {
  let out = "";
  for (const node of nodes) {
    if (node.kind === "char") {
      out += node.value === "−" ? "-" : node.value;
    } else if (node.kind === "sqrt") {
      const inner = serializeMathNodes(node.body).trim();
      out += `sqrt(${inner})`;
    } else if (node.kind === "sup") {
      const inner = serializeMathNodes(node.exp).trim();
      if (!inner) continue;
      if (/^(?:\d+|[a-zA-Z])$/.test(inner)) {
        out += `^${inner}`;
      } else {
        out += `^(${inner})`;
      }
    } else if (node.kind === "frac") {
      const num = serializeMathNodes(node.num).trim();
      const den = serializeMathNodes(node.den).trim();
      if (!num && !den) continue;
      if (!den) {
        out += `${num}/`;
        continue;
      }
      const wrappedNum = isSimpleFractionNumerator(num) ? num : `(${num})`;
      const wrappedDen = isSimpleFractionDenominator(den) ? den : `(${den})`;
      out += `${wrappedNum}/${wrappedDen}`;
    }
  }
  return out;
}

export function serializeMathDoc(doc: MathDoc): string {
  return serializeMathNodes(doc.nodes);
}

export function isMathDocEmpty(doc: MathDoc): boolean {
  return doc.nodes.length === 0;
}

export function hasStructuredMathNodes(nodes: readonly MathNode[]): boolean {
  return nodes.some((n) => n.kind !== "char");
}

function findMatchingParen(src: string, openIndex: number): number {
  let depth = 0;
  for (let i = openIndex; i < src.length; i += 1) {
    if (src[i] === "(") depth += 1;
    else if (src[i] === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function parseInlineNodes(src: string): MathNode[] {
  const out: MathNode[] = [];
  let i = 0;
  while (i < src.length) {
    // Handle `sqrt(...)` or `√(...)`
    if (src.slice(i, i + 5).toLowerCase() === "sqrt(") {
      const close = findMatchingParen(src, i + 4);
      if (close !== -1) {
        out.push({ kind: "sqrt", body: parseInlineNodes(src.slice(i + 5, close)) });
        i = close + 1;
        continue;
      }
    }
    if (src[i] === "√") {
      if (src[i + 1] === "(") {
        const close = findMatchingParen(src, i + 1);
        if (close !== -1) {
          out.push({ kind: "sqrt", body: parseInlineNodes(src.slice(i + 2, close)) });
          i = close + 1;
          continue;
        }
      }
      // Bare `√12` or `√x`
      let j = i + 1;
      while (j < src.length && /[0-9a-zA-Z.]/.test(src[j]!)) j += 1;
      if (j > i + 1) {
        out.push({ kind: "sqrt", body: parseInlineNodes(src.slice(i + 1, j)) });
        i = j;
        continue;
      }
      out.push({ kind: "sqrt", body: [] });
      i += 1;
      continue;
    }

    // Handle `^(...)` or `^2` / `^x`
    if (src[i] === "^") {
      if (src[i + 1] === "(") {
        const close = findMatchingParen(src, i + 1);
        if (close !== -1) {
          out.push({ kind: "sup", exp: parseInlineNodes(src.slice(i + 2, close)) });
          i = close + 1;
          continue;
        }
      }
      let j = i + 1;
      if (j < src.length && src[j] === "-") j += 1;
      while (j < src.length && /[0-9a-zA-Z]/.test(src[j]!)) j += 1;
      out.push({ kind: "sup", exp: parseInlineNodes(src.slice(i + 1, j)) });
      i = j;
      continue;
    }

    // Handle `/` -> lift preceding atom into numerator, read denominator atom
    if (src[i] === "/" || src[i] === "÷") {
      const { start, lifted } = extractNumeratorAtom(out, out.length);
      out.splice(start, out.length - start);

      let j = i + 1;
      while (j < src.length && src[j] === " ") j += 1;
      let denNodes: MathNode[] = [];
      if (j < src.length && src[j] === "(") {
        const close = findMatchingParen(src, j);
        if (close !== -1) {
          denNodes = parseInlineNodes(src.slice(j + 1, close));
          j = close + 1;
        }
      } else {
        const denStart = j;
        if (j < src.length && src.slice(j, j + 5).toLowerCase() === "sqrt(") {
          const close = findMatchingParen(src, j + 4);
          if (close !== -1) j = close + 1;
        } else {
          if (j < src.length && src[j] === "-") j += 1;
          while (j < src.length && /[0-9a-zA-Z.π√^]/.test(src[j]!)) {
            if (src[j] === "^" && src[j + 1] === "(") {
              const close = findMatchingParen(src, j + 1);
              if (close !== -1) {
                j = close + 1;
                continue;
              }
            }
            j += 1;
          }
        }
        if (j > denStart) {
          denNodes = parseInlineNodes(src.slice(denStart, j));
        }
      }
      out.push({ kind: "frac", num: lifted, den: denNodes });
      i = j;
      continue;
    }

    out.push({ kind: "char", value: src[i]! });
    i += 1;
  }
  return out;
}

/**
 * Parse a plain string (e.g. from clipboard paste, StepsPad "Use Answer", or test `.fill()`)
 * into a structured `MathDoc` with real stacked fractions, exponents, and radicals.
 */
export function parseExpressionToMathDoc(raw: string): MathDoc {
  if (!raw) return createEmptyMathDoc();
  const nodes = parseInlineNodes(raw);

  // Place caret inside trailing empty denominator / exponent / radical when mid-typing
  const lastIdx = nodes.length - 1;
  const last = nodes[lastIdx];
  if (last?.kind === "frac" && last.den.length === 0 && raw.trimEnd().endsWith("/")) {
    return {
      nodes,
      cursor: { path: [{ index: lastIdx, slot: "den" }], offset: 0 },
    };
  }
  if (last?.kind === "sup" && last.exp.length === 0 && raw.trimEnd().endsWith("^")) {
    return {
      nodes,
      cursor: { path: [{ index: lastIdx, slot: "exp" }], offset: 0 },
    };
  }
  if (
    last?.kind === "sqrt" &&
    last.body.length === 0 &&
    (raw.trimEnd().endsWith("√()") || raw.trimEnd().endsWith("sqrt()") || raw.trimEnd().endsWith("√"))
  ) {
    return {
      nodes,
      cursor: { path: [{ index: lastIdx, slot: "body" }], offset: 0 },
    };
  }

  return {
    nodes,
    cursor: { path: [], offset: nodes.length },
  };
}
