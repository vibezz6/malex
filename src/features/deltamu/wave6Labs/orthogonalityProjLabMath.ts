export interface OrthogonalityProjParams {
  ux: number;
  uy: number;
  vx: number;
  vy: number;
}

export interface OrthogonalityProjAnalysis {
  u: { x: number; y: number };
  v: { x: number; y: number };
  dotUV: number;
  vNormSq: number;
  scalarProj: number;
  proj: { x: number; y: number };
  perp: { x: number; y: number };
  perpDotV: number;
  angleDeg: number;
  isOrthogonal: boolean;
  isParallel: boolean;
  formulaLatex: string;
  summaryText: string;
}

export interface LabMission<P> {
  id: string;
  labId: string;
  title: string;
  description: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  summaryText: string;
  formulaLatex: string;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  durationSec: number;
  timeLimitSec: number;
  duration: number;
  timeLimit: number;
  nodeIds: readonly string[];
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

function sanitizeCoordinate(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  const clamped = Math.min(5, Math.max(-5, value));
  return clamped === 0 ? 0 : clamped;
}

function formatValue(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  const rounded = Math.round(value * 10000) / 10000;
  return (rounded === 0 ? 0 : rounded).toString();
}

export function analyzeOrthogonalProjection(
  params: OrthogonalityProjParams,
): OrthogonalityProjAnalysis {
  const ux = sanitizeCoordinate(params.ux);
  const uy = sanitizeCoordinate(params.uy);
  const vx = sanitizeCoordinate(params.vx);
  const vy = sanitizeCoordinate(params.vy);

  const uNormSq = ux * ux + uy * uy;
  const vNormSq = vx * vx + vy * vy;
  const dotUV = ux * vx + uy * vy;

  let scalarProj = 0;
  let proj = { x: 0, y: 0 };
  let perp = { x: ux, y: uy };
  let angleDeg = 0;

  if (vNormSq >= 1e-9) {
    scalarProj = dotUV / vNormSq;
    proj = { x: scalarProj * vx, y: scalarProj * vy };
    perp = { x: ux - proj.x, y: uy - proj.y };
    if (uNormSq >= 1e-9) {
      const cosValue = Math.min(
        1,
        Math.max(-1, dotUV / (Math.sqrt(uNormSq) * Math.sqrt(vNormSq))),
      );
      const computed = (Math.acos(cosValue) * 180) / Math.PI;
      angleDeg = Number.isFinite(computed)
        ? Math.min(180, Math.max(0, computed))
        : 0;
    }
  }

  const perpDotV = perp.x * vx + perp.y * vy;
  const isOrthogonal =
    vNormSq > 1e-9 && uNormSq > 1e-9 && Math.abs(dotUV) < 1e-6;
  const isParallel =
    vNormSq > 1e-9 &&
    uNormSq > 1e-9 &&
    Math.abs(ux * vy - uy * vx) < 1e-6;

  const formulaLatex =
    "\\mathrm{proj}_{\\mathbf{v}}\\mathbf{u}=\\frac{\\mathbf{u}\\cdot\\mathbf{v}}{\\|\\mathbf{v}\\|^2}\\mathbf{v}";

  const statusText = isOrthogonal
    ? " The vectors are orthogonal."
    : isParallel
      ? " The vectors are parallel."
      : "";

  const summaryText = `Projecting $\\mathbf{u}=(${formatValue(ux)},${formatValue(uy)})$ onto $\\mathbf{v}=(${formatValue(vx)},${formatValue(vy)})$ gives $\\mathbf{u}\\cdot\\mathbf{v}=${formatValue(dotUV)}$ and $\\|\\mathbf{v}\\|^2=${formatValue(vNormSq)}$. The scalar projection is $\\lambda=${formatValue(scalarProj)}$, so $\\mathrm{proj}_{\\mathbf{v}}\\mathbf{u}=(${formatValue(proj.x)},${formatValue(proj.y)})$ and the remainder is $(${formatValue(perp.x)},${formatValue(perp.y)})$. The remainder satisfies $\\mathbf{w}\\cdot\\mathbf{v}=${formatValue(perpDotV)}$ and the included angle is $\\theta=${formatValue(angleDeg)}^\\circ$.${statusText}`;

  return {
    u: { x: ux, y: uy },
    v: { x: vx, y: vy },
    dotUV,
    vNormSq,
    scalarProj,
    proj,
    perp,
    perpDotV,
    angleDeg,
    isOrthogonal,
    isParallel,
    formulaLatex,
    summaryText,
  };
}

export const ORTHOGONALITY_PROJ_MISSIONS: readonly LabMission<OrthogonalityProjParams>[] = [
  {
    id: "orthogonality-proj-1",
    labId: "orthogonality-proj",
    title: "Make $\\mathbf{u}$ Orthogonal to $\\mathbf{v}$",
    description:
      "Adjust $\\mathbf{u}$ and $\\mathbf{v}$ so that $\\mathbf{u}\\cdot\\mathbf{v}=0$ while both vectors remain nonzero.",
    prompt:
      "Adjust $\\mathbf{u}$ and $\\mathbf{v}$ so that $\\mathbf{u}\\cdot\\mathbf{v}=0$ while both vectors remain nonzero.",
    hint: "Try opposite signs on one coordinate, such as $\\mathbf{u}=(1,-1)$ with $\\mathbf{v}=(1,1)$.",
    insightBridge:
      "Orthogonal vectors split a sum cleanly because the projection of one onto the other is $\\mathbf{0}$.",
    summaryText:
      "When $\\mathbf{u}\\cdot\\mathbf{v}=0$, the scalar projection is $\\lambda=0$ and the projection itself is $\\mathbf{0}$.",
    formulaLatex: "\\mathbf{u}\\cdot\\mathbf{v}=0",
    difficulty: 1,
    xpBonus: 15,
    durationSec: 30,
    timeLimitSec: 30,
    duration: 30,
    timeLimit: 30,
    nodeIds: [
      "orthogonality-projections",
      "vector-spaces-span-basis",
      "gaussian-elimination-rref",
    ],
    initialParams: { ux: 2, uy: 0, vx: 1, vy: 1 },
    solutionParams: { ux: 1, uy: -1, vx: 1, vy: 1 },
    checkWin: (params: OrthogonalityProjParams) =>
      analyzeOrthogonalProjection(params).isOrthogonal,
  },
  {
    id: "orthogonality-proj-2",
    labId: "orthogonality-proj",
    title: "Align $\\mathbf{u}$ Parallel to $\\mathbf{v}$",
    description:
      "Adjust $\\mathbf{u}$ and $\\mathbf{v}$ so that $\\mathbf{u}$ is a scalar multiple of $\\mathbf{v}$.",
    prompt:
      "Adjust $\\mathbf{u}$ and $\\mathbf{v}$ so that $\\mathbf{u}$ is a scalar multiple of $\\mathbf{v}$.",
    hint: "Choose $\\mathbf{u}=(2,2)$ and $\\mathbf{v}=(1,1)$ so that both vectors point in the same direction.",
    insightBridge:
      "Parallel vectors have the same line, so the perpendicular remainder after projection is $\\mathbf{0}$.",
    summaryText:
      "When $\\mathbf{u}$ and $\\mathbf{v}$ are parallel, the projection recovers $\\mathbf{u}$ and the remainder is $\\mathbf{0}$.",
    formulaLatex: "\\mathbf{u}=k\\mathbf{v}",
    difficulty: 2,
    xpBonus: 15,
    durationSec: 30,
    timeLimitSec: 30,
    duration: 30,
    timeLimit: 30,
    nodeIds: [
      "orthogonality-projections",
      "vector-spaces-span-basis",
      "gaussian-elimination-rref",
    ],
    initialParams: { ux: 2, uy: 1, vx: 1, vy: 1 },
    solutionParams: { ux: 2, uy: 2, vx: 1, vy: 1 },
    checkWin: (params: OrthogonalityProjParams) =>
      analyzeOrthogonalProjection(params).isParallel,
  },
  {
    id: "orthogonality-proj-3",
    labId: "orthogonality-proj",
    title: "Double the Scalar Projection to $\\lambda=2$",
    description:
      "Adjust $\\mathbf{u}$ and $\\mathbf{v}$ so that the scalar projection is $\\lambda=2$.",
    prompt:
      "Adjust $\\mathbf{u}$ and $\\mathbf{v}$ so that the scalar projection is $\\lambda=2$.",
    hint: "With $\\mathbf{v}=(1,1)$, aim for $\\mathbf{u}\\cdot\\mathbf{v}=4$ because $\\|\\mathbf{v}\\|^2=2$.",
    insightBridge:
      "Scaling the scalar by $2$ scales the projection vector, leaving a remainder that stays orthogonal to $\\mathbf{v}$.",
    summaryText:
      "A scalar projection of $\\lambda=2$ gives $\\mathrm{proj}_{\\mathbf{v}}\\mathbf{u}=2\\mathbf{v}$ and a nonzero remainder.",
    formulaLatex: "\\lambda=\\frac{\\mathbf{u}\\cdot\\mathbf{v}}{\\|\\mathbf{v}\\|^2}",
    difficulty: 3,
    xpBonus: 15,
    durationSec: 30,
    timeLimitSec: 30,
    duration: 30,
    timeLimit: 30,
    nodeIds: [
      "orthogonality-projections",
      "vector-spaces-span-basis",
      "gaussian-elimination-rref",
    ],
    initialParams: { ux: 1, uy: 1, vx: 1, vy: 1 },
    solutionParams: { ux: 3, uy: 1, vx: 1, vy: 1 },
    checkWin: (params: OrthogonalityProjParams) =>
      Math.abs(analyzeOrthogonalProjection(params).scalarProj - 2) < 1e-9,
  },
];
