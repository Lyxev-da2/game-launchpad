export const WIDTH = 168;
export const HEIGHT = 198;

export interface Ramp {
  readonly start: number;
  readonly length: number;
}

const colors: number[] = [0];
const lows: number[] = [0];
const highs: number[] = [0];

/** Pack to little-endian ABGR so it can be written straight into ImageData. */
export function pack(r: number, g: number, b: number, a = 255): number {
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

function makeRamp(hexes: readonly string[]): Ramp {
  const start = colors.length;
  const end = start + hexes.length - 1;
  for (const hex of hexes) {
    const n = parseInt(hex.slice(1), 16);
    colors.push(pack((n >> 16) & 255, (n >> 8) & 255, n & 255));
    lows.push(start);
    highs.push(end);
  }
  return { start, length: hexes.length };
}

// Hue-shifted ramps: shadows lean plum/crimson, lights lean orange/peach.
export const TOP = makeRamp([
  "#4a0614",
  "#6f0b19",
  "#951019",
  "#bb1620",
  "#dc2024",
  "#f13b29",
  "#ff6035",
  "#ff9158",
  "#ffd5b4",
]);

export const WALL = makeRamp([
  "#26030d",
  "#3e0512",
  "#5a0817",
  "#7b0c1b",
  "#9e1320",
  "#c22126",
  "#e23d2e",
  "#f6745b",
]);

export const WELL = makeRamp([
  "#16040e",
  "#27091a",
  "#3c0f27",
  "#561736",
  "#732248",
]);

export const METAL = makeRamp([
  "#231f2e",
  "#3b3849",
  "#575562",
  "#78767f",
  "#9d9ca0",
  "#c4c3c0",
  "#e6e4da",
  "#fffcee",
]);

// Hue-shifted metallic gold ramp: shadows lean burnished mahogany/bronze, lights lean sunlit champagne/white.
export const GOLD = makeRamp([
  "#572306",
  "#8c4308",
  "#bf6b0c",
  "#e59812",
  "#f9c31f",
  "#ffe14d",
  "#fff4a8",
  "#ffffff",
]);

export const OUTLINE_COLOR = pack(23, 8, 18);
export const GOLD_OUTLINE = pack(48, 18, 6);

export const PALETTE = Uint32Array.from(colors);

export const MIN_SHIFT = -3;
export const MAX_SHIFT = 4;

const SHIFTED: Uint32Array[] = [];
for (let s = MIN_SHIFT; s <= MAX_SHIFT; s += 1) {
  const table = new Uint32Array(colors.length);
  for (let i = 1; i < colors.length; i += 1) {
    const j = Math.max(lows[i]!, Math.min(highs[i]!, i + s));
    table[i] = PALETTE[j]!;
  }
  SHIFTED.push(table);
}

/** Palette where every colour is moved `s` steps along its own ramp. */
export function shifted(s: number): Uint32Array {
  return SHIFTED[Math.max(MIN_SHIFT, Math.min(MAX_SHIFT, s)) - MIN_SHIFT]!;
}

const B8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36,
  14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23,
  61, 29, 53, 21,
];
const B8N = Float32Array.from(B8, (v) => (v + 0.5) / 64);

/** 8x8 Bayer threshold in (0,1). */
export function bayer(x: number, y: number): number {
  return B8N[((y & 7) << 3) | (x & 7)]!;
}

/** Ordered-dither a 0..1 value onto a colour ramp. */
export function pick(ramp: Ramp, value: number, x: number, y: number): number {
  const v = value < 0 ? 0 : value > 1 ? 1 : value;
  const p = v * (ramp.length - 1);
  const base = Math.floor(p);
  const bump = p - base > bayer(x, y) ? 1 : 0;
  return ramp.start + Math.min(ramp.length - 1, base + bump);
}
