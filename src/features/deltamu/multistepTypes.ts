import type { CalcExpansionTools } from "./calcExpansionGenerators";
import type { FormatConstraint, MathTier, MistakePattern } from "./types";

export type MultistepPartLabel = "a" | "b" | "c";

/** One sequential step inside a 3-part (a -> b -> c) Multistep synthesis task. */
export interface MultistepPartDraft {
  label: MultistepPartLabel;
  /** Short calm step heading, e.g. "Find the slope" or "Evaluate the critical point". */
  title: string;
  /** Prompt text with inline $...$ LaTeX via tex(...). */
  prompt: string;
  /** Canonical answer string (never includes $). */
  answer: string;
  /** Equivalent acceptable answers (always includes answer). */
  acceptableAnswers: string[];
  /** Optional format constraint for checkMathAnswer & plain-English answer guidance. */
  formatConstraint?: FormatConstraint;
  /** Concise non-spoiling hint with inline $...$ LaTeX. */
  hint: string;
  /** Ordered worked steps revealed progressively on miss or guided walkthrough. */
  steps: string[];
  /** High-signal wrong-answer patterns with digit-free diagnoses. */
  mistakePatterns: MistakePattern[];
  /**
   * Short verified result shown in the collapsed "Verified so far" ribbon once this part
   * is cleared so the learner carries it smoothly into the next part.
   */
  carryForwardNote: string;
}

/** Procedural output returned by a Multistep synthesis generator for one seed. */
export interface MultistepTaskDraft {
  /** Shared mathematical scenario / setup visible across Parts a, b, and c. */
  setup: string;
  /** Strictly ordered 3-part chain: Part (a) -> Part (b) -> Part (c). */
  parts: [MultistepPartDraft, MultistepPartDraft, MultistepPartDraft];
}

export type MultistepRng = () => number;
export type MultistepGenerator = (rng: MultistepRng) => MultistepTaskDraft;
export type MultistepGeneratorFactory = (tools: CalcExpansionTools) => MultistepGenerator;

/** Pure metadata entry safe for /today, /map, /review, /character (zero generator imports). */
export interface MultistepCatalogItem {
  slug: string;
  title: string;
  subtitle: string;
  tier: MathTier;
  /** Primary anchor node deepened by this Multistep task. */
  primaryNodeId: string;
  /** All nodes required to unlock this task AND credited via FIRe on completion. */
  requiredNodeIds: readonly string[];
  estMinutes: number;
  xpReward: number;
}

/** Live registered generator entry (imported only inside multistepExam.ts / player route). */
export interface RegisteredMultistepTask extends MultistepCatalogItem {
  createGenerator: MultistepGeneratorFactory;
}

/** Fully materialized seeded Multistep task ready for MultistepPlayer. */
export interface GeneratedMultistepTask extends MultistepTaskDraft {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  tier: MathTier;
  primaryNodeId: string;
  synthesizedNodeIds: readonly string[];
  estMinutes: number;
  xpReward: number;
  seed: number;
}
