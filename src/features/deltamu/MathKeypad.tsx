"use client";

import { useState, type ReactNode } from "react";

export type MathKeypadMode = "arithmetic" | "tuple" | "algebra" | "full";

interface MathKeypadProps {
  onInsert: (token: string, cursorOffset?: number) => void;
  onBackspace: () => void;
  tier?: number;
  /** Optional context filter: `"arithmetic"` shows a compact operator row for simple numeric drills. */
  mode?: MathKeypadMode;
  /** Manual override. `null` follows the tier default. */
  pinned?: boolean | null;
  onPinnedChange?: (pinned: boolean | null) => void;
  /** When true (coarse touch Thumb Pad with OS keyboard suppressed), render 0–9 digit keys. */
  showDigits?: boolean;
}

interface KeySpec {
  label: string;
  visual?: ReactNode;
  token: string;
  ariaLabel: string;
  cursorOffset?: number;
  /** Calculator-grid visual order on iPad (md:) while keeping phone (< 768px) 1-5 / 6-0 untouched. */
  tabletClass?: string;
}

const KEY_CLASS =
  "tabular select-none touch-manipulation inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-2 font-mono text-sm text-[var(--ink)] transition-[background-color,border-color,color] duration-75 hover:border-[var(--accent)] hover:bg-[var(--surface-2)] active:border-[var(--focus-color)] active:bg-[var(--accent-soft)] focus-visible:shadow-[var(--focus-ring)] sm:px-2.5";

const BACKSPACE_KEY_CLASS =
  "tabular select-none touch-manipulation inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface-2)]/80 px-2 font-mono text-sm text-[var(--muted)] transition-[background-color,border-color,color] duration-75 hover:border-[var(--accent)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)] active:border-[var(--focus-color)] active:bg-[var(--accent-soft)] focus-visible:shadow-[var(--focus-ring)] sm:px-2.5";

const DIGIT_KEYS: readonly KeySpec[] = [
  { label: "1", token: "1", ariaLabel: "Insert 1", tabletClass: "md:order-7" },
  { label: "2", token: "2", ariaLabel: "Insert 2", tabletClass: "md:order-8" },
  { label: "3", token: "3", ariaLabel: "Insert 3", tabletClass: "md:order-9" },
  { label: "4", token: "4", ariaLabel: "Insert 4", tabletClass: "md:order-4" },
  { label: "5", token: "5", ariaLabel: "Insert 5", tabletClass: "md:order-5" },
  { label: "6", token: "6", ariaLabel: "Insert 6", tabletClass: "md:order-6" },
  { label: "7", token: "7", ariaLabel: "Insert 7", tabletClass: "md:order-1" },
  { label: "8", token: "8", ariaLabel: "Insert 8", tabletClass: "md:order-2" },
  { label: "9", token: "9", ariaLabel: "Insert 9", tabletClass: "md:order-3" },
  { label: "0", token: "0", ariaLabel: "Insert 0", tabletClass: "md:order-10 md:col-span-3" },
];

const ARITHMETIC_KEYS: readonly KeySpec[] = [
  { label: "+", token: " + ", ariaLabel: "Insert plus sign" },
  { label: "−", token: "-", ariaLabel: "Insert minus sign" },
  {
    label: "/",
    visual: (
      <span className="inline-flex flex-col items-center leading-none" aria-hidden="true">
        <span className="text-[9px]">a</span>
        <span className="my-[1px] h-[1px] w-2.5 bg-current" />
        <span className="text-[9px]">b</span>
      </span>
    ),
    token: "/",
    ariaLabel: "Insert fraction slash",
  },
  { label: ".", token: ".", ariaLabel: "Insert decimal point" },
  { label: "(", token: "()", ariaLabel: "Insert parentheses", cursorOffset: 1 },
  { label: ")", token: ")", ariaLabel: "Insert closing parenthesis" },
];

const TUPLE_KEYS: readonly KeySpec[] = [
  ...ARITHMETIC_KEYS,
  { label: ",", token: ", ", ariaLabel: "Insert comma" },
];

const BASE_KEYS: readonly KeySpec[] = [
  ...ARITHMETIC_KEYS,
  { label: "x", token: "x", ariaLabel: "Insert variable x" },
  {
    label: "^",
    visual: (
      <span className="inline-flex items-baseline leading-none" aria-hidden="true">
        <span className="italic">x</span>
        <span className="ml-[1px] -translate-y-1 text-[9px]">n</span>
      </span>
    ),
    token: "^",
    ariaLabel: "Insert exponent",
  },
  {
    label: "√",
    visual: (
      <span className="inline-flex items-center leading-none" aria-hidden="true">
        <span>√</span>
        <span className="ml-[1px] inline-block h-2.5 w-2.5 rounded-[2px] border border-dashed border-current opacity-75" />
      </span>
    ),
    token: "√()",
    ariaLabel: "Insert square root",
    cursorOffset: 2,
  },
  { label: "π", token: "π", ariaLabel: "Insert pi" },
  { label: ">", token: " > ", ariaLabel: "Insert greater than" },
  { label: "<", token: " < ", ariaLabel: "Insert less than" },
  { label: "≥", token: " >= ", ariaLabel: "Insert greater than or equal" },
  { label: "≤", token: " <= ", ariaLabel: "Insert less than or equal" },
];

const FUNCTION_KEYS: readonly KeySpec[] = [
  { label: "sin", token: "sin()", ariaLabel: "Insert sine", cursorOffset: 4 },
  { label: "cos", token: "cos()", ariaLabel: "Insert cosine", cursorOffset: 4 },
  { label: "tan", token: "tan()", ariaLabel: "Insert tangent", cursorOffset: 4 },
  { label: "ln", token: "ln()", ariaLabel: "Insert natural log", cursorOffset: 3 },
  { label: "log", token: "log()", ariaLabel: "Insert logarithm", cursorOffset: 4 },
  { label: "e^", token: "e^()", ariaLabel: "Insert exponential", cursorOffset: 3 },
  { label: "^()", token: "^()", ariaLabel: "Insert parenthesized exponent", cursorOffset: 2 },
  { label: "| |", token: "||", ariaLabel: "Insert absolute value", cursorOffset: 1 },
  { label: "∞", token: "∞", ariaLabel: "Insert infinity" },
  { label: "i", token: "i", ariaLabel: "Insert imaginary unit" },
  { label: ",", token: ",", ariaLabel: "Insert comma" },
  { label: "±", token: "±", ariaLabel: "Insert plus-minus" },
];

function preventFocusLoss(event: { preventDefault: () => void }) {
  event.preventDefault();
}

function insertKey(onInsert: MathKeypadProps["onInsert"], key: KeySpec) {
  if (key.cursorOffset === undefined) onInsert(key.token);
  else onInsert(key.token, key.cursorOffset);
}

/**
 * Context-aware helper bar for arithmetic operators, algebra symbols, and upper-math functions.
 * Simple arithmetic drills can pass `mode="arithmetic"` to show only a compact operator row.
 * Tiers 7–10 open the function row by default; a manual toggle sticks across problems.
 * On iPad (`md:`) with `showDigits`, switches to a calculator-style 2-zone tablet pad
 * (7-8-9 / 4-5-6 / 1-2-3 / 0 on the left, context symbols on the right) while keeping
 * mobile (`< 768px`) 5-column phone thumb pad untouched.
 */
export function MathKeypad({
  onInsert,
  onBackspace,
  tier,
  mode,
  pinned: pinnedProp,
  onPinnedChange,
  showDigits = false,
}: MathKeypadProps) {
  const [pinnedState, setPinnedState] = useState<boolean | null>(null);
  const controlled = pinnedProp !== undefined;
  const pinned = controlled ? pinnedProp : pinnedState;
  const isCompactMode = mode === "arithmetic" || mode === "tuple";
  const open = !isCompactMode && (pinned ?? (mode === "full" || (tier ?? 0) >= 7));
  const keys =
    mode === "arithmetic"
      ? ARITHMETIC_KEYS
      : mode === "tuple"
        ? TUPLE_KEYS
        : BASE_KEYS;

  const toggle = () => {
    const next = !open;
    if (onPinnedChange) onPinnedChange(next);
    if (!controlled) setPinnedState(next);
  };

  const symbolZone =
    isCompactMode && showDigits ? (
      <div
        data-testid="math-keypad-arithmetic-row"
        className={
          mode === "tuple"
            ? "grid w-full grid-cols-4 gap-1.5 sm:grid-cols-8 sm:gap-1 md:grid-cols-3 md:gap-1"
            : "grid w-full grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-1 md:grid-cols-3 md:gap-1"
        }
      >
        {keys.map((key) => (
          <button
            key={key.ariaLabel}
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={() => insertKey(onInsert, key)}
            aria-label={key.ariaLabel}
            className="tabular select-none touch-manipulation inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-1 font-mono text-sm text-[var(--ink)] transition-[background-color,border-color,color] duration-75 hover:border-[var(--accent)] hover:bg-[var(--surface-2)] active:border-[var(--focus-color)] active:bg-[var(--accent-soft)] focus-visible:shadow-[var(--focus-ring)]"
          >
            {key.visual ?? key.label}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={preventFocusLoss}
          onClick={onBackspace}
          aria-label="Backspace"
          className={
            mode === "arithmetic"
              ? `${BACKSPACE_KEY_CLASS} col-span-2 w-full sm:col-span-1 md:col-span-3`
              : `${BACKSPACE_KEY_CLASS} w-full md:col-span-2`
          }
        >
          ⌫
        </button>
      </div>
    ) : isCompactMode ? (
      <div
        data-testid="math-keypad-compact-grid"
        className="grid w-full grid-cols-4 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-center"
      >
        {keys.map((key) => (
          <button
            key={key.ariaLabel}
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={() => insertKey(onInsert, key)}
            aria-label={key.ariaLabel}
            className={`${KEY_CLASS} w-full sm:w-auto`}
          >
            {key.visual ?? key.label}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={preventFocusLoss}
          onClick={onBackspace}
          aria-label="Backspace"
          className={
            mode === "arithmetic"
              ? `${BACKSPACE_KEY_CLASS} col-span-2 w-full sm:col-span-1 sm:w-auto`
              : `${BACKSPACE_KEY_CLASS} w-full sm:w-auto`
          }
        >
          ⌫
        </button>
      </div>
    ) : (
      <div
        data-testid="math-keypad-algebra-grid"
        className={
          showDigits
            ? "grid w-full grid-cols-5 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center md:grid md:w-full md:grid-cols-4 md:gap-1"
            : "grid w-full grid-cols-5 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center"
        }
      >
        {keys.map((key) => (
          <button
            key={key.ariaLabel}
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={() => insertKey(onInsert, key)}
            aria-label={key.ariaLabel}
            className={
              showDigits ? `${KEY_CLASS} w-full sm:w-auto md:w-full md:px-1` : `${KEY_CLASS} w-full sm:w-auto`
            }
          >
            {key.visual ?? key.label}
          </button>
        ))}
        <button
          type="button"
          onMouseDown={preventFocusLoss}
          onClick={onBackspace}
          aria-label="Backspace"
          className={
            showDigits
              ? `${BACKSPACE_KEY_CLASS} w-full sm:w-auto md:col-span-2 md:w-full`
              : `${BACKSPACE_KEY_CLASS} w-full sm:w-auto`
          }
        >
          ⌫
        </button>
      </div>
    );

  return (
    <div
      role="group"
      aria-label="Math symbols"
      className={
        isCompactMode
          ? "flex max-w-full flex-wrap items-center justify-center gap-1.5"
          : "flex max-w-full flex-wrap items-center gap-1.5"
      }
    >
      {showDigits ? (
        <div
          data-testid="math-keypad-tablet-zones"
          className="flex w-full flex-col gap-1.5 md:grid md:grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)] md:items-start md:gap-2"
        >
          <div
            role="group"
            aria-label="Number keys"
            data-testid="math-keypad-digits"
            className="grid w-full grid-cols-5 gap-1.5 md:grid-cols-3 md:gap-1"
          >
            {DIGIT_KEYS.map((key) => (
              <button
                key={key.ariaLabel}
                type="button"
                onMouseDown={preventFocusLoss}
                onClick={() => insertKey(onInsert, key)}
                aria-label={key.ariaLabel}
                className={`${KEY_CLASS} w-full md:px-1 ${key.tabletClass ?? ""}`}
              >
                {key.visual ?? key.label}
              </button>
            ))}
          </div>
          {symbolZone}
        </div>
      ) : (
        symbolZone
      )}
      {!isCompactMode ? (
        <button
          type="button"
          onMouseDown={preventFocusLoss}
          onClick={toggle}
          aria-expanded={open}
          className={
            open
              ? "inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] px-3 font-mono text-xs font-semibold text-[var(--accent-text)] transition-colors focus-visible:shadow-[var(--focus-ring)] sm:w-auto"
              : "inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius)] border border-[var(--hairline)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)] focus-visible:shadow-[var(--focus-ring)] sm:w-auto"
          }
        >
          Functions
        </button>
      ) : null}
      {open ? (
        <div
          role="group"
          aria-label="Function symbols"
          className="grid w-full grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:items-center"
        >
          {FUNCTION_KEYS.map((key) => (
            <button
              key={key.ariaLabel}
              type="button"
              onMouseDown={preventFocusLoss}
              onClick={() => insertKey(onInsert, key)}
              aria-label={key.ariaLabel}
              className={`${KEY_CLASS} w-full sm:w-auto`}
            >
              {key.visual ?? key.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
