import type { FormatConstraint, MathTier, MistakePattern } from "./types";

export interface ClinicStepLine {
  lineNumber: 1 | 2 | 3;
  label: string;
  /** Student's written line with inline `$...$` LaTeX. */
  math: string;
}

export interface ClinicDraft {
  /** Problem prompt being attempted by the student (with inline `$...$` LaTeX). */
  problemStatement: string;
  /** Three sequential lines of student work, containing exactly ONE flawed line. */
  studentLines: [ClinicStepLine, ClinicStepLine, ClinicStepLine];
  /** 1-indexed line where the algebraic/calculus flaw first appears. */
  flawedLine: 1 | 2 | 3;
  /** Concise name of the mathematical flaw caught on `flawedLine`. */
  flawName: string;
  /** Calm explanation of WHY that algebra/calculus move breaks (inline `$...$`). */
  flawExplanation: string;
  /** Concrete numerical check showing the flawed rule fails (inline `$...$`). */
  counterexample: string;
  /** Repair question asking the learner to compute the exact corrected result. */
  repairPrompt: string;
  /** Canonical answer string (no `$` signs). */
  repairAnswer: string;
  acceptableAnswers: string[];
  formatConstraint?: FormatConstraint;
  repairHint: string;
  /** Step-by-step clean repair breakdown (inline `$...$`). */
  repairSteps: string[];
  /** Non-colliding repair mistake patterns (zero digits in diagnosis). */
  mistakePatterns: MistakePattern[];
}

export interface ClinicCatalogItem {
  slug: string;
  title: string;
  subtitle: string;
  flawTag: string;
  /** Intriguing inline-$...$ KaTeX snippet showing the classic flawed step on the directory card. */
  previewMath: string;
  tier: MathTier;
  nodeId: string;
  /** Why repairing this flaw protects later Calculus I work. */
  calcImpact: string;
  estMinutes: number;
  xpReward: number;
}

export type ClinicRng = () => number;
export type ClinicGenerator = (rng: ClinicRng) => ClinicDraft;

export interface GeneratedClinicProblem extends ClinicCatalogItem, ClinicDraft {
  id: string;
  seed: number;
}
