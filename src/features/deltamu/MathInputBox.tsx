"use client";

import { Fragment, useRef, useState, type RefObject } from "react";
import {
  createEmptyMathDoc,
  deleteBackward,
  insertChar,
  isSamePath,
  moveCursorDown,
  moveCursorLeft,
  moveCursorRight,
  moveCursorTab,
  moveCursorUp,
  parseExpressionToMathDoc,
  pathKey,
  serializeMathDoc,
  setMathCursor,
  type MathDoc,
  type MathNode,
  type MathPathStep,
} from "./mathInputModel";

export interface MathInputBoxProps {
  doc: MathDoc;
  onDocChange: (next: MathDoc) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  inputMode?: "none" | "text";
  placeholder?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  autoFocus?: boolean;
}

const FUNCTION_WORDS = ["sin", "cos", "tan", "ln", "log", "exp", "abs"];

function isPartOfFunctionWord(nodes: readonly MathNode[], index: number): boolean {
  const cur = nodes[index];
  if (!cur || cur.kind !== "char" || !/^[a-zA-Z]$/.test(cur.value)) return false;
  let start = index;
  while (start > 0) {
    const prev = nodes[start - 1];
    if (prev && prev.kind === "char" && /^[a-zA-Z]$/.test(prev.value)) start -= 1;
    else break;
  }
  let end = index + 1;
  while (end < nodes.length) {
    const next = nodes[end];
    if (next && next.kind === "char" && /^[a-zA-Z]$/.test(next.value)) end += 1;
    else break;
  }
  const word = nodes
    .slice(start, end)
    .map((n) => (n.kind === "char" ? n.value.toLowerCase() : ""))
    .join("");
  return FUNCTION_WORDS.includes(word);
}

function displayCharGlyph(value: string): string {
  if (value === "-") return "−";
  if (value === "*") return "·";
  return value;
}

/**
 * Live WYSIWYG structured math answer box:
 * - Renders real stacked fractions, superscripts, and SVG radicals live as the learner types
 *   or taps keypad keys (`a/b`, `xⁿ`, `√□`).
 * - Backed by a full-area synchronized `<input aria-label="Answer input">` so physical keyboards,
 *   touch Thumb Pad (`inputMode="none"`), screen readers, copy/paste, and automated `.fill()` work seamlessly.
 */
export function MathInputBox({
  doc,
  onDocChange,
  inputRef: externalRef,
  inputMode = "text",
  placeholder = "Type your answer",
  ariaLabel = "Answer input",
  ariaDescribedBy,
  autoFocus = false,
}: MathInputBoxProps) {
  const internalRef = useRef<HTMLInputElement | null>(null);
  const inputRef = externalRef ?? internalRef;
  const [focused, setFocused] = useState(false);
  const [allSelected, setAllSelected] = useState(false);

  const serialized = serializeMathDoc(doc);
  const isEmpty = doc.nodes.length === 0;
  const inNestedSlot = doc.cursor.path.length > 0;
  const activeSlotKind = inNestedSlot
    ? doc.cursor.path[doc.cursor.path.length - 1]!.slot
    : null;

  const focusInput = () => {
    inputRef.current?.focus();
  };

  const renderCaret = (key: string) =>
    focused && !allSelected ? (
      <span
        key={key}
        aria-hidden="true"
        data-testid="math-input-caret"
        className="malex-math-caret mx-[0.5px] inline-block h-[1.15em] w-[2px] shrink-0 rounded-full bg-[var(--accent)] align-middle"
      />
    ) : null;

  const renderSequence = (
    nodes: readonly MathNode[],
    path: MathPathStep[],
    emptyPlaceholder = false,
  ) => {
    const isActiveSeq = isSamePath(doc.cursor.path, path);
    const activeOffset = isActiveSeq ? doc.cursor.offset : -1;
    const keyPrefix = pathKey(path);

    if (nodes.length === 0) {
      if (!emptyPlaceholder) {
        return isActiveSeq ? renderCaret(`${keyPrefix}-empty-caret`) : null;
      }
      return (
        <span
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setAllSelected(false);
            focusInput();
            onDocChange(setMathCursor(doc, { path, offset: 0 }));
          }}
          data-active-slot={isActiveSeq && focused ? "true" : undefined}
          className={[
            "pointer-events-auto inline-flex min-h-[1.1em] min-w-[1.05em] items-center justify-center rounded-[4px] px-1 transition-colors",
            isActiveSeq && focused
              ? "border border-[var(--focus-color)] bg-[var(--accent-soft)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--focus-color)_20%,transparent)]"
              : "border border-dashed border-[color-mix(in_srgb,var(--muted)_45%,var(--hairline))] bg-[var(--surface)]/80",
          ].join(" ")}
        >
          {isActiveSeq ? renderCaret(`${keyPrefix}-slot-caret`) : (
            <span className="sr-only">Empty slot</span>
          )}
        </span>
      );
    }

    return (
      <>
        {activeOffset === 0 ? renderCaret(`${keyPrefix}-c0`) : null}
        {nodes.map((node, idx) => {
          const nodeKey = `${keyPrefix}-${idx}`;
          const afterCaret = activeOffset === idx + 1 ? renderCaret(`${nodeKey}-after`) : null;

          if (node.kind === "char") {
            const isMathVar =
              /^[a-zA-Z]$/.test(node.value) && !isPartOfFunctionWord(nodes, idx);
            const isBinaryOp =
              node.value === "+" || node.value === "-" || node.value === "=" || node.value === "<" || node.value === ">";
            return (
              <Fragment key={nodeKey}>
                <span
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setAllSelected(false);
                    focusInput();
                    const rect = e.currentTarget.getBoundingClientRect();
                    const clickOffset =
                      e.clientX < rect.left + rect.width / 2 ? idx : idx + 1;
                    onDocChange(setMathCursor(doc, { path, offset: clickOffset }));
                  }}
                  className={[
                    "pointer-events-auto inline-block whitespace-pre",
                    isMathVar ? "atelier-serif italic" : "tabular",
                    isBinaryOp ? "px-[1px]" : "",
                  ].join(" ")}
                >
                  {displayCharGlyph(node.value)}
                </span>
                {afterCaret}
              </Fragment>
            );
          }

          if (node.kind === "frac") {
            const numPath = [...path, { index: idx, slot: "num" as const }];
            const denPath = [...path, { index: idx, slot: "den" as const }];
            const numActive = focused && isSamePath(doc.cursor.path, numPath);
            const denActive = focused && isSamePath(doc.cursor.path, denPath);

            return (
              <Fragment key={nodeKey}>
                <span
                  data-math-node="frac"
                  className="pointer-events-auto mx-1 inline-flex flex-col items-center align-middle leading-none"
                >
                  <span
                    data-math-slot="num"
                    data-active-slot={numActive ? "true" : undefined}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setAllSelected(false);
                      focusInput();
                      onDocChange(
                        setMathCursor(doc, { path: numPath, offset: node.num.length }),
                      );
                    }}
                    className={[
                      "flex min-h-[1.3em] min-w-[1.2em] items-center justify-center rounded-[4px] px-1.5 pb-0.5 text-[0.88em] transition-colors",
                      numActive
                        ? "bg-[var(--accent-soft)] ring-1 ring-[color-mix(in_srgb,var(--focus-color)_55%,transparent)]"
                        : "",
                    ].join(" ")}
                  >
                    {renderSequence(node.num, numPath, true)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-[1.5px] w-full min-w-[1.45em] rounded-full bg-current"
                  />
                  <span
                    data-math-slot="den"
                    data-active-slot={denActive ? "true" : undefined}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setAllSelected(false);
                      focusInput();
                      onDocChange(
                        setMathCursor(doc, { path: denPath, offset: node.den.length }),
                      );
                    }}
                    className={[
                      "flex min-h-[1.3em] min-w-[1.2em] items-center justify-center rounded-[4px] px-1.5 pt-0.5 text-[0.88em] transition-colors",
                      denActive
                        ? "bg-[var(--accent-soft)] ring-1 ring-[color-mix(in_srgb,var(--focus-color)_55%,transparent)]"
                        : "",
                    ].join(" ")}
                  >
                    {renderSequence(node.den, denPath, true)}
                  </span>
                </span>
                {afterCaret}
              </Fragment>
            );
          }

          if (node.kind === "sup") {
            const expPath = [...path, { index: idx, slot: "exp" as const }];
            const expActive = focused && isSamePath(doc.cursor.path, expPath);
            return (
              <Fragment key={nodeKey}>
                <sup
                  data-math-node="sup"
                  data-math-slot="exp"
                  data-active-slot={expActive ? "true" : undefined}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setAllSelected(false);
                    focusInput();
                    onDocChange(
                      setMathCursor(doc, { path: expPath, offset: node.exp.length }),
                    );
                  }}
                  className={[
                    "pointer-events-auto relative -top-[0.48em] ml-[1px] mr-[2px] inline-flex min-h-[1.05em] min-w-[0.75em] items-center rounded-[4px] px-1 align-baseline text-[0.72em] leading-none transition-colors",
                    expActive
                      ? "bg-[var(--accent-soft)] ring-1 ring-[color-mix(in_srgb,var(--focus-color)_55%,transparent)]"
                      : "",
                  ].join(" ")}
                >
                  {renderSequence(node.exp, expPath, true)}
                </sup>
                {afterCaret}
              </Fragment>
            );
          }

          const bodyPath = [...path, { index: idx, slot: "body" as const }];
          const bodyActive = focused && isSamePath(doc.cursor.path, bodyPath);
          return (
            <Fragment key={nodeKey}>
              <span
                data-math-node="sqrt"
                className="pointer-events-auto mx-0.5 inline-flex items-stretch align-middle"
              >
                <svg
                  viewBox="0 0 12 22"
                  className="h-[1.32em] w-[0.68em] shrink-0 self-end text-current"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M1 13.5 L3.5 13.5 L6 20 L11 1.5 L12 1.5"
                    stroke="currentColor"
                    strokeWidth="1.65"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span
                  data-math-slot="body"
                  data-active-slot={bodyActive ? "true" : undefined}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setAllSelected(false);
                    focusInput();
                    onDocChange(
                      setMathCursor(doc, { path: bodyPath, offset: node.body.length }),
                    );
                  }}
                  className={[
                    "inline-flex min-h-[1.25em] min-w-[1.05em] items-center rounded-r-[4px] border-t-[1.5px] border-current px-1 pt-[1px] leading-tight transition-colors",
                    bodyActive
                      ? "bg-[var(--accent-soft)] ring-1 ring-[color-mix(in_srgb,var(--focus-color)_55%,transparent)]"
                      : "",
                  ].join(" ")}
                >
                  {renderSequence(node.body, bodyPath, true)}
                </span>
              </span>
              {afterCaret}
            </Fragment>
          );
        })}
      </>
    );
  };

  return (
    <div
      data-testid="math-input-box"
      data-focused={focused ? "true" : "false"}
      className={[
        "relative flex min-h-12 w-full cursor-text items-center justify-center overflow-x-auto rounded-[var(--radius)] border px-4 py-2 transition-[border-color,background-color,box-shadow] duration-150 sm:min-h-14 sm:py-2.5",
        focused
          ? "border-[var(--focus-color)] bg-[var(--surface)] shadow-[var(--input-focus-ring)]"
          : "border-[var(--hairline)] bg-[var(--surface-2)]/70 hover:border-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))]",
      ].join(" ")}
    >
      {/* Full-area synchronized input for keyboard, mobile OS keys, accessibility, and automated fill */}
      <input
        ref={inputRef}
        type="text"
        inputMode={inputMode}
        autoFocus={autoFocus}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        value={serialized}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setAllSelected(false);
        }}
        onMouseDown={() => {
          setAllSelected(false);
          if (doc.cursor.path.length > 0 || doc.cursor.offset !== doc.nodes.length) {
            onDocChange(setMathCursor(doc, { path: [], offset: doc.nodes.length }));
          }
        }}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
            setAllSelected(true);
            return;
          }
          if (e.metaKey || e.ctrlKey || e.altKey) return;

          if (e.key === "ArrowLeft") {
            e.preventDefault();
            setAllSelected(false);
            onDocChange(moveCursorLeft(doc));
            return;
          }
          if (e.key === "ArrowRight") {
            e.preventDefault();
            setAllSelected(false);
            onDocChange(moveCursorRight(doc));
            return;
          }
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setAllSelected(false);
            onDocChange(moveCursorUp(doc));
            return;
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setAllSelected(false);
            onDocChange(moveCursorDown(doc));
            return;
          }
          if (e.key === "Tab") {
            const next = moveCursorTab(doc, e.shiftKey);
            if (next) {
              e.preventDefault();
              setAllSelected(false);
              onDocChange(next);
            }
            return;
          }
          if (e.key === "Backspace") {
            e.preventDefault();
            if (allSelected) {
              setAllSelected(false);
              onDocChange(createEmptyMathDoc());
            } else {
              onDocChange(deleteBackward(doc));
            }
            return;
          }
          if (e.key.length === 1) {
            e.preventDefault();
            const base = allSelected ? createEmptyMathDoc() : doc;
            if (allSelected) setAllSelected(false);
            onDocChange(insertChar(base, e.key));
          }
        }}
        onChange={(e) => {
          const nextVal = e.target.value;
          setAllSelected(false);
          if (!nextVal) {
            onDocChange(createEmptyMathDoc());
            return;
          }
          if (nextVal.length === serialized.length + 1 && nextVal.startsWith(serialized)) {
            onDocChange(insertChar(doc, nextVal.slice(-1)));
            return;
          }
          if (nextVal.length === serialized.length - 1 && serialized.startsWith(nextVal)) {
            onDocChange(deleteBackward(doc));
            return;
          }
          onDocChange(parseExpressionToMathDoc(nextVal));
        }}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData("text");
          if (!pasted) return;
          e.preventDefault();
          setAllSelected(false);
          if (allSelected || isEmpty) {
            onDocChange(parseExpressionToMathDoc(pasted.trim()));
          } else {
            let nextDoc = doc;
            for (const ch of pasted.trim()) {
              nextDoc = insertChar(nextDoc, ch);
            }
            onDocChange(nextDoc);
          }
        }}
        data-focus-host="true"
        className="atelier-field absolute inset-0 z-0 h-full w-full cursor-text rounded-[var(--radius)] bg-transparent text-center font-mono text-transparent placeholder:text-transparent caret-transparent outline-none selection:bg-transparent"
      />

      {/* Live WYSIWYG Math Surface */}
      <div
        aria-hidden="true"
        data-testid="math-input-visual"
        className={[
          "pointer-events-none relative z-10 flex min-h-8 flex-wrap items-center justify-center text-xl leading-snug text-[var(--ink)]",
          allSelected ? "rounded-[4px] bg-[var(--accent-soft)] px-1" : "",
        ].join(" ")}
      >
        {isEmpty ? (
          <span className="inline-flex items-center font-mono text-base text-[var(--muted)]/75">
            {focused ? renderCaret("placeholder-caret") : null}
            <span>{placeholder}</span>
          </span>
        ) : (
          renderSequence(doc.nodes, [], false)
        )}
      </div>

      {focused && inNestedSlot ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 bottom-1 hidden font-mono text-[10px] text-[var(--muted)]/80 sm:inline"
        >
          {activeSlotKind === "num"
            ? "↓ den · → next"
            : activeSlotKind === "den"
              ? "↑ num · → exit"
              : "→ exit"}
        </span>
      ) : null}
    </div>
  );
}
