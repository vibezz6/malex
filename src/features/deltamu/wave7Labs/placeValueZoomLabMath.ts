export interface LabMission<P> {
  id: string;
  difficulty: 1 | 2 | 3;
  xpBonus: number;
  title: string;
  prompt: string;
  hint: string;
  insightBridge: string;
  initialParams: P;
  solutionParams: P;
  checkWin: (params: P) => boolean;
}

export interface PlaceValueZoomParams {
  whole: number;
  tenths: number;
  hundredths: number;
  shiftPow10: number;
}

export interface PlaceContribution {
  placeName: string;
  placeValue: number;
  digit: number;
  contribution: number;
}

export interface PlaceValueZoomAnalysis {
  whole: number;
  tenths: number;
  hundredths: number;
  shiftPow10: number;
  baseValue: number;
  shiftedValue: number;
  fractionNum: number;
  fractionDen: number;
  fractionLatex: string;
  expandedLatex: string;
  contributions: PlaceContribution[];
  summaryText: string;
}

function sanitizeInteger(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  const rounded = Math.round(value);
  if (rounded < min) {
    return min;
  }
  if (rounded > max) {
    return max;
  }
  return rounded;
}

function greatestCommonDivisor(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x === 0 ? 1 : x;
}

export function analyzePlaceValueZoom(params: PlaceValueZoomParams): PlaceValueZoomAnalysis {
  const rawParams: unknown = params;
  const record: Record<string, unknown> =
    rawParams !== null && typeof rawParams === 'object'
      ? (rawParams as Record<string, unknown>)
      : {};

  const whole = sanitizeInteger(record.whole, 12, 0, 999);
  const tenths = sanitizeInteger(record.tenths, 5, 0, 9);
  const hundredths = sanitizeInteger(record.hundredths, 0, 0, 9);
  const shiftPow10 = sanitizeInteger(record.shiftPow10, 0, -2, 2);

  const baseValue = Number((whole + tenths * 0.1 + hundredths * 0.01).toFixed(2));
  const shiftedValue = Number((baseValue * Math.pow(10, shiftPow10)).toFixed(4));

  const rawNum = whole * 100 + tenths * 10 + hundredths;
  const rawDen = 100;
  const divisor = greatestCommonDivisor(rawNum, rawDen);
  const fractionNum = Math.floor(rawNum / divisor);
  const fractionDen = Math.floor(rawDen / divisor);
  const fractionLatex =
    fractionDen === 1 ? String(fractionNum) : `\\dfrac{${fractionNum}}{${fractionDen}}`;

  const hundredsDigit = Math.floor(whole / 100);
  const tensDigit = Math.floor((whole % 100) / 10);
  const onesDigit = whole % 10;

  const contributions: PlaceContribution[] = [
    {
      placeName: 'hundreds',
      placeValue: 100,
      digit: hundredsDigit,
      contribution: Number((hundredsDigit * 100).toFixed(2)),
    },
    {
      placeName: 'tens',
      placeValue: 10,
      digit: tensDigit,
      contribution: Number((tensDigit * 10).toFixed(2)),
    },
    {
      placeName: 'ones',
      placeValue: 1,
      digit: onesDigit,
      contribution: Number((onesDigit * 1).toFixed(2)),
    },
    {
      placeName: 'tenths',
      placeValue: 0.1,
      digit: tenths,
      contribution: Number((tenths * 0.1).toFixed(2)),
    },
    {
      placeName: 'hundredths',
      placeValue: 0.01,
      digit: hundredths,
      contribution: Number((hundredths * 0.01).toFixed(2)),
    },
  ];

  const expandedTerms: string[] = [];
  for (const entry of contributions) {
    if (entry.digit !== 0) {
      expandedTerms.push(`${entry.digit} \\times ${String(entry.placeValue)}`);
    }
  }
  if (expandedTerms.length === 0) {
    expandedTerms.push('0');
  }
  const expandedLatex = `${String(baseValue)} = ${expandedTerms.join(' + ')}`;

  const dollar = String.fromCharCode(36);
  const summaryText =
    'The number ' +
    dollar +
    String(baseValue) +
    dollar +
    ' equals the fraction ' +
    dollar +
    fractionLatex +
    dollar +
    ' and shifting by ' +
    dollar +
    '10^{' +
    String(shiftPow10) +
    '}' +
    dollar +
    ' gives ' +
    dollar +
    String(shiftedValue) +
    dollar +
    '.';

  return {
    whole,
    tenths,
    hundredths,
    shiftPow10,
    baseValue,
    shiftedValue,
    fractionNum,
    fractionDen,
    fractionLatex,
    expandedLatex,
    contributions,
    summaryText,
  };
}

export const PLACE_VALUE_ZOOM_MISSIONS: readonly LabMission<PlaceValueZoomParams>[] = [
  {
    id: 'place-value-zoom-tenths',
    difficulty: 1,
    xpBonus: 15,
    title: 'Zoom to $12.5$ in the Tenths Place',
    prompt:
      'Set the number to $12.5$ by placing $5$ in the tenths place, keeping hundredths at $0$, and using a shift of $10^0$.',
    hint: "The tenths digit contributes $5 \\times 0.1 = 0.5$ to the whole number $12$.",
    insightBridge:
      'Place value shows $12.5 = \\dfrac{25}{2}$, linking decimals to fractions before any shift.',
    initialParams: { whole: 12, tenths: 0, hundredths: 0, shiftPow10: 0 },
    solutionParams: { whole: 12, tenths: 5, hundredths: 0, shiftPow10: 0 },
    checkWin: (params: PlaceValueZoomParams) => {
      const candidate: unknown = params;
      if (candidate === null || typeof candidate !== 'object') {
        return false;
      }
      const record = candidate as Record<string, unknown>;
      return record.whole === 12 && record.tenths === 5 && record.hundredths === 0 && record.shiftPow10 === 0;
    },
  },
  {
    id: 'place-value-zoom-hundredths-shift',
    difficulty: 2,
    xpBonus: 15,
    title: 'Hundredths and a Shift Up by $10^1$',
    prompt:
      'Build $3.46$ from $3$ wholes, $4$ tenths, and $6$ hundredths, then shift it by $10^1$ to reach $34.6$.',
    hint: "Each hundredth contributes $6 \\times 0.01 = 0.06$, so the decimal part totals $0.46$.",
    insightBridge:
      'The fraction form $\\dfrac{173}{50}$ stays exact while the shift $10^1$ moves the decimal point one place to the right.',
    initialParams: { whole: 3, tenths: 0, hundredths: 0, shiftPow10: 0 },
    solutionParams: { whole: 3, tenths: 4, hundredths: 6, shiftPow10: 1 },
    checkWin: (params: PlaceValueZoomParams) => {
      const candidate: unknown = params;
      if (candidate === null || typeof candidate !== 'object') {
        return false;
      }
      const record = candidate as Record<string, unknown>;
      return record.whole === 3 && record.tenths === 4 && record.hundredths === 6 && record.shiftPow10 === 1;
    },
  },
  {
    id: 'place-value-zoom-shift-down',
    difficulty: 3,
    xpBonus: 15,
    title: 'Shift $8.25$ Down by $10^{-2}$',
    prompt:
      'Form $8.25$ with $8$ ones, $2$ tenths, and $5$ hundredths, then shift it by $10^{-2}$ to get $0.0825$.',
    hint: "Start with the ones place $8$, add $2 \\times 0.1$ and $5 \\times 0.01$, then divide by $100$.",
    insightBridge:
      'The base value is $\\dfrac{33}{4}$, and shifting by $10^{-2}$ divides by $100$ to reach $0.0825$.',
    initialParams: { whole: 0, tenths: 0, hundredths: 0, shiftPow10: 0 },
    solutionParams: { whole: 8, tenths: 2, hundredths: 5, shiftPow10: -2 },
    checkWin: (params: PlaceValueZoomParams) => {
      const candidate: unknown = params;
      if (candidate === null || typeof candidate !== 'object') {
        return false;
      }
      const record = candidate as Record<string, unknown>;
      return record.whole === 8 && record.tenths === 2 && record.hundredths === 5 && record.shiftPow10 === -2;
    },
  },
];
