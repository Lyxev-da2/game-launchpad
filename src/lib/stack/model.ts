import { METAL, TOP, WALL, WELL, pick } from "./palette";

/** Local slice canvas. Every slice shares it, so a slice is just an offset blit. */
export const LW = 124;
export const LH = 100;
export const LCX = 62;
export const LCY = 50;

/** Vertical squash of the ground plane (camera elevation). Higher = more top-down. */
export const K = 0.8;

export const R_OUT = 53;
export const R_HOLE = 45;
export const CAP_R = 40;
export const CAP_REST_Z = 3;
export const CAP_LAYERS = 16;
export const STEM_LAYERS = 5;
export const RIM_Z = 6;

export interface Slice {
  /** Static slices: absolute z. Cap slices: z relative to the cap bottom. */
  z: number;
  data: Uint8Array;
  y0: number;
  y1: number;
  /** Top-face slices receive the glint sweep. */
  top: boolean;
}

type Fill = (px: number, py: number, lx: number, ly: number) => number;

// Light arrives from the upper-left and slightly from the front.
const LIGHT_X = -0.882;
const LIGHT_Y = 0.471;

function smooth(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function hash2(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function makeSlice(z: number, top: boolean, fill: Fill): Slice {
  const data = new Uint8Array(LW * LH);
  let y0 = LH;
  let y1 = -1;
  for (let ly = 0; ly < LH; ly += 1) {
    const py = ly + 0.5 - LCY;
    for (let lx = 0; lx < LW; lx += 1) {
      const c = fill(lx + 0.5 - LCX, py, lx, ly);
      if (c !== 0) {
        data[ly * LW + lx] = c;
        if (ly < y0) y0 = ly;
        if (ly > y1) y1 = ly;
      }
    }
  }
  return { z, data, y0, y1, top };
}

/* ------------------------------------------------------------------ */
/* Subtle organic satin surface variation for the smooth red cap.      */
/* ------------------------------------------------------------------ */

const surface = new Float32Array(LW * LH);

(function bakeSurface() {
  for (let ly = 0; ly < LH; ly += 1) {
    for (let lx = 0; lx < LW; lx += 1) {
      const px = lx + 0.5 - LCX;
      const py = (ly + 0.5 - LCY) / K;
      const n1 = valueNoise(px * 0.06 + 11.3, py * 0.06 + 7.1);
      const n2 = valueNoise(px * 0.13 - 4.7, py * 0.13 + 19.4);
      // Very gentle satin mottling so the red cap feels tactile without any cracks.
      surface[ly * LW + lx] = ((n1 * 0.65 + n2 * 0.35) - 0.5) * 0.06;
    }
  }
})();

/* ------------------------------------------------------------------ */
/* Colour functions                                                    */
/* ------------------------------------------------------------------ */

function metalWall(px: number, g: number, z: number, lx: number, ly: number): number {
  const phi = Math.atan2(g, px);
  const lam = Math.cos(phi) * LIGHT_X + Math.sin(phi) * LIGHT_Y;
  let v = 0.42 + lam * 0.34;
  v -= (5 - z) * 0.03;
  v += 0.2 * Math.exp(-(((phi - 2.55) / 0.15) ** 2));
  return pick(METAL, v * 0.92, lx, ly);
}

function wellFloor(px: number, g: number, lx: number, ly: number): number {
  const r = Math.hypot(px, g);
  const v = 0.2 + (r / R_HOLE) * 0.16 + (g < 0 ? 0.07 : 0);
  return pick(WELL, v, lx, ly);
}

function wellWall(g: number, z: number, lx: number, ly: number): number {
  const v = 0.2 + (z - 3) * 0.11 + (g < 0 ? 0.14 : 0);
  return pick(WELL, v, lx, ly);
}

function rimTop(px: number, g: number, lx: number, ly: number): number {
  const r = Math.hypot(px, g);
  const t = (r - R_HOLE) / (R_OUT - R_HOLE);
  const phi = Math.atan2(g, px);
  const lit = Math.max(0, -(Math.cos(phi) * 0.7 + Math.sin(phi) * 0.7));
  let v: number;
  if (t > 0.84) {
    v = 0.72 + lit * 0.3;
  } else if (t < 0.18) {
    v = 0.2 + Math.max(0, -Math.sin(phi)) * 0.24;
  } else {
    v = 0.62 + 0.24 * Math.cos(2 * (phi + 2.2)) + lit * 0.08;
  }
  return pick(METAL, v, lx, ly);
}

function capWall(px: number, g: number, i: number, lx: number, ly: number): number {
  const phi = Math.atan2(g, px);
  const lam = Math.cos(phi) * LIGHT_X + Math.sin(phi) * LIGHT_Y;
  let v = 0.35 + lam * 0.31;
  v -= Math.max(0, 4 - i) * 0.065;
  if (i >= 10) v += (i - 9) * 0.04;
  v += 0.28 * Math.exp(-(((phi - 2.5) / 0.15) ** 2)) * smooth(2, 6, i);
  return pick(WALL, v, lx, ly);
}

function capTop(px: number, g: number, lx: number, ly: number, slope: number): number {
  const idx = ly * LW + lx;
  const u = px / 37;
  const v = g / 37;
  const r = Math.hypot(u, v);
  const phi = Math.atan2(g, px);

  // Smooth glossy domed cherry-red top with crisp ordered dithering.
  let val = 0.51;
  val += (-u * 0.48 - v * 0.66) * 0.17;
  // Soft primary specular dome sheen in the upper-left.
  val += 0.28 * Math.exp(-((u + 0.33) ** 2 / 0.11 + (v + 0.38) ** 2 / 0.075));
  // Subtle pinpoint hot gloss inside the upper-left highlight.
  val += 0.13 * Math.exp(-((u + 0.39) ** 2 / 0.022 + (v + 0.44) ** 2 / 0.016));
  // Lower-right shadow falloff.
  val -= 0.16 * smooth(0.08, 1.08, u * 0.6 + v * 0.78);
  // Warm subtle rim lip catch along the front shoulder (echoing the reference bevel).
  const frontLip = smooth(0.76, 0.96, r) * smooth(0.15, 0.85, v);
  val += frontLip * 0.14;
  val += surface[idx]!;

  if (slope > 0) {
    val += slope * -(Math.cos(phi) * 0.7 + Math.sin(phi) * 0.7) * 0.26;
  }
  return pick(TOP, val, lx, ly);
}

/* ------------------------------------------------------------------ */
/* Slice builders                                                      */
/* ------------------------------------------------------------------ */

function buildBase(): Slice[] {
  const out: Slice[] = [];

  // Underside lip.
  out.push(
    makeSlice(0, false, (px, py, lx, ly) => {
      const r = Math.hypot(px, py / K);
      if (r > R_OUT - 1.4) return 0;
      return pick(METAL, 0.1, lx, ly);
    }),
  );

  // Metal body: solid at the bottom, a well (hole) opens from z=2.
  for (let z = 1; z <= 5; z += 1) {
    out.push(
      makeSlice(z, false, (px, py, lx, ly) => {
        const g = py / K;
        const r = Math.hypot(px, g);
        if (r > R_OUT) return 0;
        if (r < R_HOLE) {
          if (z < 2) return metalWall(px, g, z, lx, ly);
          if (z === 2) return wellFloor(px, g, lx, ly);
          return r > R_HOLE - 1.7 ? wellWall(g, z, lx, ly) : 0;
        }
        return metalWall(px, g, z, lx, ly);
      }),
    );
  }

  // Polished rim top face.
  out.push(
    makeSlice(RIM_Z, false, (px, py, lx, ly) => {
      const g = py / K;
      const r = Math.hypot(px, g);
      if (r > R_OUT || r < R_HOLE) return 0;
      return rimTop(px, g, lx, ly);
    }),
  );

  return out;
}

function capRadius(i: number, rv: number): number {
  if (i < 2) return 38.6;
  if (i <= 12) return CAP_R + rv;
  if (i === 13) return 39.4 + rv * 0.6;
  if (i === 14) return 38.2 + rv * 0.3;
  return 36.4;
}

function buildCap(rv: number): Slice[] {
  const out: Slice[] = [];

  // Dark piston stem under the cap so a raised cap never shows a hole.
  for (let i = -STEM_LAYERS; i < 0; i += 1) {
    out.push(
      makeSlice(i, false, (px, py, lx, ly) => {
        if (Math.hypot(px, py / K) > 35) return 0;
        return pick(WELL, 0.16, lx, ly);
      }),
    );
  }

  for (let i = 0; i < CAP_LAYERS; i += 1) {
    const radius = capRadius(i, rv);
    const slope =
      i < CAP_LAYERS - 1 ? Math.max(0, radius - capRadius(i + 1, rv)) : 0;
    const isTop = i >= 12;
    out.push(
      makeSlice(i, isTop, (px, py, lx, ly) => {
        const g = py / K;
        if (Math.hypot(px, g) > radius) return 0;
        return isTop
          ? capTop(px, g, lx, ly, slope)
          : capWall(px, g, i, lx, ly);
      }),
    );
  }

  return out;
}

export interface Model {
  base: Slice[];
  /** Cap stacks for radius variants -1 (stretched), 0 (rest), +1 (squashed). */
  cap: Slice[][];
}

let cache: Model | null = null;

export function getModel(): Model {
  if (!cache) {
    cache = {
      base: buildBase(),
      cap: [buildCap(-1), buildCap(0), buildCap(1)],
    };
  }
  return cache;
}
