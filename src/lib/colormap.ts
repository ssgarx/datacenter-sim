/** Inferno colormap (approximation) for rendering the temperature field. */
const INFERNO: [number, number, number][] = [
  [0, 0, 4],
  [22, 11, 57],
  [62, 15, 114],
  [106, 23, 110],
  [148, 39, 99],
  [188, 55, 84],
  [221, 81, 58],
  [243, 118, 27],
  [252, 165, 10],
  [246, 215, 70],
  [252, 255, 164],
];

/** Map a normalized value in [0, 1] to an [r, g, b] triple (0-255). */
export function inferno(t: number): [number, number, number] {
  const x = t <= 0 ? 0 : t >= 1 ? 1 : t;
  const scaled = x * (INFERNO.length - 1);
  const i = Math.floor(scaled);
  const f = scaled - i;
  const a = INFERNO[i];
  const b = INFERNO[Math.min(i + 1, INFERNO.length - 1)];
  return [
    Math.round(a[0] + (b[0] - a[0]) * f),
    Math.round(a[1] + (b[1] - a[1]) * f),
    Math.round(a[2] + (b[2] - a[2]) * f),
  ];
}

export function infernoCss(t: number): string {
  const [r, g, b] = inferno(t);
  return `rgb(${r}, ${g}, ${b})`;
}

/** Fixed display range (deg C) so colors stay stable across frames. */
export const TEMP_DISPLAY_MIN = 16;
export const TEMP_DISPLAY_MAX = 48;

export function normalizeTemp(c: number): number {
  return (c - TEMP_DISPLAY_MIN) / (TEMP_DISPLAY_MAX - TEMP_DISPLAY_MIN);
}
