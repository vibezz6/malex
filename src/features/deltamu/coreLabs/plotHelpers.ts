export const PLOT_W = 320;
export const PLOT_H = 220;
export const PAD = 22;

export function toPath(
  points: Array<{ x: number; y: number }>,
  xToSvg: (x: number) => number,
  yToSvg: (y: number) => number,
): string {
  return points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${xToSvg(pt.x).toFixed(1)} ${yToSvg(pt.y).toFixed(1)}`)
    .join(" ");
}

export function svgNum(value: number): string {
  return Number.isFinite(value) ? value.toFixed(1) : "0.0";
}
