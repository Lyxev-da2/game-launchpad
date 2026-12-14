import {
  GOLD,
  GOLD_OUTLINE,
  HEIGHT,
  PALETTE,
  WIDTH,
  bayer,
  pack,
  pick,
  shifted,
} from "./palette";

/** Hand-crafted 16px-tall bold arcade pixel glyphs for "+", "$", ",", and "0"–"9". */
const GLYPHS: Record<string, readonly string[]> = {
  "+": [
    "........",
    "........",
    "........",
    "........",
    "...##...",
    "...##...",
    "...##...",
    "########",
    "########",
    "...##...",
    "...##...",
    "...##...",
    "........",
    "........",
    "........",
    "........",
  ],
  $: [
    "....##....",
    "....##....",
    ".########.",
    "##########",
    "##......##",
    "##........",
    "###.......",
    ".#######..",
    "..#######.",
    ".......###",
    "........##",
    "##......##",
    "##########",
    ".########.",
    "....##....",
    "..........",
  ],
  ",": [
    "....",
    "....",
    "....",
    "....",
    "....",
    "....",
    "....",
    "....",
    "....",
    "....",
    "....",
    ".###",
    ".###",
    "..##",
    ".##.",
    "##..",
  ],
  "0": [
    "..........",
    "..........",
    ".########.",
    "##########",
    "###....###",
    "###....###",
    "###....###",
    "###....###",
    "###....###",
    "###....###",
    "###....###",
    "###....###",
    "##########",
    ".########.",
    "..........",
    "..........",
  ],
  "1": [
    ".......",
    ".......",
    "..###..",
    ".####..",
    "#####..",
    "..###..",
    "..###..",
    "..###..",
    "..###..",
    "..###..",
    "..###..",
    "..###..",
    "#######",
    "#######",
    ".......",
    ".......",
  ],
  "2": [
    ".........",
    ".........",
    ".#######.",
    "#########",
    "##....###",
    "......###",
    ".....###.",
    "...####..",
    ".#####...",
    "####.....",
    "###......",
    "#########",
    "#########",
    ".........",
    ".........",
    ".........",
  ],
  "3": [
    ".........",
    ".........",
    ".#######.",
    "#########",
    "##....###",
    "......###",
    "...#####.",
    "...#####.",
    "......###",
    "......###",
    "##....###",
    "#########",
    ".#######.",
    ".........",
    ".........",
    ".........",
  ],
  "4": [
    ".........",
    ".........",
    "...#####.",
    "..######.",
    ".###.###.",
    "###..###.",
    "###..###.",
    "#########",
    "#########",
    ".....###.",
    ".....###.",
    ".....###.",
    ".....###.",
    ".........",
    ".........",
    ".........",
  ],
  "5": [
    ".........",
    ".........",
    "#########",
    "#########",
    "###......",
    "###......",
    "########.",
    "#########",
    "......###",
    "......###",
    "##....###",
    "#########",
    ".#######.",
    ".........",
    ".........",
    ".........",
  ],
  "6": [
    ".........",
    ".........",
    "..######.",
    ".########",
    "###....##",
    "###......",
    "########.",
    "#########",
    "###...###",
    "###...###",
    "###...###",
    "#########",
    ".#######.",
    ".........",
    ".........",
    ".........",
  ],
  "7": [
    ".........",
    ".........",
    "#########",
    "#########",
    "##....###",
    ".....###.",
    "....###..",
    "...###...",
    "...###...",
    "..###....",
    "..###....",
    "..###....",
    "..###....",
    ".........",
    ".........",
    ".........",
  ],
  "8": [
    ".........",
    ".........",
    ".#######.",
    "#########",
    "###...###",
    "###...###",
    ".#######.",
    ".#######.",
    "###...###",
    "###...###",
    "###...###",
    "#########",
    ".#######.",
    ".........",
    ".........",
    ".........",
  ],
  "9": [
    ".........",
    ".........",
    ".#######.",
    "#########",
    "###...###",
    "###...###",
    "###...###",
    "#########",
    ".########",
    "......###",
    "##....###",
    "########.",
    ".######..",
    ".........",
    ".........",
    ".........",
  ],
};

// Normalise all digit heights so 0..9 align with "1" on rows 2..13 (12px tall)
// with generous 4px+ open counters matching "$".
GLYPHS["2"] = [
  "..........",
  "..........",
  ".########.",
  "##########",
  "##.....###",
  ".......###",
  "......###.",
  "....####..",
  "..#####...",
  ".####.....",
  "###.......",
  "###....###",
  "##########",
  "##########",
  "..........",
  "..........",
];
GLYPHS["3"] = [
  "..........",
  "..........",
  ".########.",
  "##########",
  "##.....###",
  ".......###",
  ".......###",
  "...######.",
  "...######.",
  ".......###",
  ".......###",
  "##.....###",
  "##########",
  ".########.",
  "..........",
  "..........",
];
GLYPHS["4"] = [
  "..........",
  "..........",
  "....#####.",
  "...######.",
  "..###.###.",
  ".###..###.",
  "###...###.",
  "###...###.",
  "##########",
  "##########",
  "......###.",
  "......###.",
  "......###.",
  "......###.",
  "..........",
  "..........",
];
GLYPHS["5"] = [
  "..........",
  "..........",
  "##########",
  "##########",
  "###.......",
  "###.......",
  "#########.",
  "##########",
  ".......###",
  ".......###",
  ".......###",
  "##.....###",
  "##########",
  ".########.",
  "..........",
  "..........",
];
GLYPHS["6"] = [
  "..........",
  "..........",
  "..#######.",
  ".#########",
  "###.......",
  "###.......",
  "#########.",
  "##########",
  "###....###",
  "###....###",
  "###....###",
  "###....###",
  "##########",
  ".########.",
  "..........",
  "..........",
];
GLYPHS["7"] = [
  "..........",
  "..........",
  "##########",
  "##########",
  "##.....###",
  "......###.",
  ".....###..",
  "....###...",
  "....###...",
  "...###....",
  "...###....",
  "...###....",
  "...###....",
  "...###....",
  "..........",
  "..........",
];
GLYPHS["8"] = [
  "..........",
  "..........",
  ".########.",
  "##########",
  "###....###",
  "###....###",
  "###....###",
  ".########.",
  ".########.",
  "###....###",
  "###....###",
  "###....###",
  "##########",
  ".########.",
  "..........",
  "..........",
];
GLYPHS["9"] = [
  "..........",
  "..........",
  ".########.",
  "##########",
  "###....###",
  "###....###",
  "###....###",
  "###....###",
  "##########",
  ".#########",
  ".......###",
  "##.....###",
  "#########.",
  ".#######..",
  "..........",
  "..........",
];

const GH = 16;
const EXTRUDE = 2;
const PAD = 1; // 1px crisp warm-umber outline around face + extrusion
const SH = GH + EXTRUDE + PAD * 2; // 20
const GAP = "   "; // 3px spacing between glyphs

const KIND_EMPTY = 0;
const KIND_OUTLINE = 1;
const KIND_EXTRUDE = 2;
const KIND_FACE = 3;

export interface GoldSprite {
  readonly width: number;
  readonly height: number;
  readonly kindMap: Uint8Array;
  readonly colorMap: Uint8Array;
  /** Which character index each column belongs to (for per-digit wave bounce). */
  readonly charCol: Int8Array;
}

const spriteCache = new Map<string, GoldSprite>();

/** Bake any string (e.g. "+$1", "$0", "$1,250") into a 3D sprite-stacked gold bitmap. */
export function getGoldSprite(text: string): GoldSprite {
  const cached = spriteCache.get(text);
  if (cached) return cached;

  const chars = Array.from(text).filter((ch) => GLYPHS[ch]! !== undefined);
  const rows: string[] = new Array(GH).fill("");
  const colToChar: number[] = [];

  chars.forEach((ch, cIdx) => {
    if (cIdx > 0) {
      for (let y = 0; y < GH; y += 1) rows[y] += GAP;
      for (let i = 0; i < GAP.length; i += 1) colToChar.push(cIdx - 1);
    }
    const g = GLYPHS[ch]!;
    const gw = g[0]!.length;
    for (let y = 0; y < GH; y += 1) rows[y] += g[y]!;
    for (let i = 0; i < gw; i += 1) colToChar.push(cIdx);
  });

  const gw = rows[0]!.length;
  const sw = gw + PAD * 2;
  const kindMap = new Uint8Array(sw * SH);
  const colorMap = new Uint8Array(sw * SH);
  const charCol = new Int8Array(sw);
  charCol[0] = 0;
  for (let gx = 0; gx < gw; gx += 1) {
    charCol[gx + PAD] = colToChar[gx]! ?? 0;
  }
  charCol[sw - 1] = Math.max(0, chars.length - 1);

  const isGlyph = (gx: number, gy: number): boolean => {
    if (gx < 0 || gx >= gw || gy < 0 || gy >= GH) return false;
    return rows[gy]![gx]! === "#";
  };

  // 1. Place the beveled metallic gold face.
  for (let gy = 0; gy < GH; gy += 1) {
    const ny = gy / (GH - 1);
    for (let gx = 0; gx < gw; gx += 1) {
      if (!isGlyph(gx, gy)) continue;

      const nx = gw > 1 ? gx / (gw - 1) : 0.5;
      const above = isGlyph(gx, gy - 1);
      const below = isGlyph(gx, gy + 1);
      const left = isGlyph(gx - 1, gy);
      const right = isGlyph(gx + 1, gy);

      // High-contrast metallic gold horizon gradient (bright champagne top -> rich royal gold -> warm amber).
      let v = 0.68 - ny * 0.28;
      // Polished metallic reflection band across upper-mid face.
      v += 0.16 * Math.exp(-(((ny - 0.23) / 0.16) ** 2));
      // Subtle lower horizon bounce light.
      v += 0.1 * Math.exp(-(((ny - 0.74) / 0.14) ** 2));
      // Upper-left directional light matching the button scene.
      v += (0.5 - nx) * 0.1;

      // Crisp sculpted bevel highlights & bottom lip separation.
      if (!above) v += 0.24;
      if (!left) v += 0.09;
      if (!above && !left) v += 0.08;
      if (!below) v -= 0.12;
      if (!right) v -= 0.05;

      const sx = gx + PAD;
      const sy = gy + PAD;
      const idx = sy * sw + sx;
      kindMap[idx] = KIND_FACE;
      colorMap[idx] = pick(GOLD, v, gx, gy);
    }
  }

  // 2. Stack 2 pixels of 3D bronze-gold extrusion straight down under the face.
  // Inside tight letter counters (where another stroke sits within a few pixels below),
  // suppress extrusion that would pinch the inner counter shut.
  for (let depth = 1; depth <= EXTRUDE; depth += 1) {
    for (let gy = 0; gy < GH; gy += 1) {
      for (let gx = 0; gx < gw; gx += 1) {
        if (!isGlyph(gx, gy)) continue;
        if (
          depth === 1 &&
          (isGlyph(gx, gy + 2) || isGlyph(gx, gy + 3) || isGlyph(gx, gy + 4))
        ) {
          continue;
        }
        if (
          depth === 2 &&
          (isGlyph(gx, gy + 3) || isGlyph(gx, gy + 4) || isGlyph(gx, gy + 5))
        ) {
          continue;
        }

        const sx = gx + PAD;
        const sy = gy + PAD + depth;
        const idx = sy * sw + sx;
        if (kindMap[idx]! !== KIND_EMPTY) continue;

        const nx = gw > 1 ? gx / (gw - 1) : 0.5;
        const leftEdge = !isGlyph(gx - 1, gy);
        let v = depth === 1 ? 0.34 : 0.16;
        v += (0.5 - nx) * 0.12;
        if (leftEdge) v += 0.12;

        kindMap[idx] = KIND_EXTRUDE;
        colorMap[idx] = pick(GOLD, v, gx + depth * 3, gy + depth * 5);
      }
    }
  }

  // 3. Wrap a crisp 1px dark warm-umber outline around face + extrusion.
  const solid = kindMap.slice();
  for (let sy = 0; sy < SH; sy += 1) {
    for (let sx = 0; sx < sw; sx += 1) {
      const idx = sy * sw + sx;
      if (solid[idx]! !== KIND_EMPTY) continue;
      const touches =
        (sx > 0 && solid[idx - 1]! !== KIND_EMPTY) ||
        (sx < sw - 1 && solid[idx + 1]! !== KIND_EMPTY) ||
        (sy > 0 && solid[idx - sw]! !== KIND_EMPTY) ||
        (sy < SH - 1 && solid[idx + sw]! !== KIND_EMPTY);
      if (touches) {
        kindMap[idx] = KIND_OUTLINE;
      }
    }
  }

  const sprite: GoldSprite = {
    width: sw,
    height: SH,
    kindMap,
    colorMap,
    charCol,
  };
  if (spriteCache.size > 64) {
    const firstKey = spriteCache.keys().next().value;
    if (firstKey !== undefined) spriteCache.delete(firstKey);
  }
  spriteCache.set(text, sprite);
  return sprite;
}

const POPUP_SPRITE = getGoldSprite("+$1");
const POPUP_LIFE = 0.96;

interface Sparkle {
  ox: number;
  oy: number;
  delay: number;
  dur: number;
  maxArm: number;
}

export interface GoldPopup {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  phase: number;
  sparkles: Sparkle[];
}

const SHADOW_COLOR = pack(64, 28, 8, 44);
const STAR_CORE = PALETTE[GOLD.start + 7]!; // pure white
const STAR_BRIGHT = PALETTE[GOLD.start + 5]!; // bright sunlit gold
const STAR_GOLD = PALETTE[GOLD.start + 4]!; // molten gold
const STAR_AMBER = PALETTE[GOLD.start + 2]!; // antique amber tip

function blendOver(dst: number, src: number): number {
  const sa = (src >>> 24) & 255;
  if (sa === 0) return dst;
  if (sa === 255) return src;
  const da = (dst >>> 24) & 255;
  if (da === 0) return src;

  const a = sa / 255;
  const ia = 1 - a;
  const sr = src & 255;
  const sg = (src >>> 8) & 255;
  const sb = (src >>> 16) & 255;
  const dr = dst & 255;
  const dg = (dst >>> 8) & 255;
  const db = (dst >>> 16) & 255;

  const oa = Math.min(255, Math.round(sa + da * ia));
  const r = Math.round(sr * a + dr * ia);
  const g = Math.round(sg * a + dg * ia);
  const b = Math.round(sb * a + db * ia);
  return pack(r, g, b, oa);
}

function plotSafe(
  out: Uint32Array,
  x: number,
  y: number,
  color: number,
): void {
  if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return;
  out[y * WIDTH + x] = color;
}

function drawSparkleList(
  out: Uint32Array,
  cxBase: number,
  cyBase: number,
  elapsed: number,
  sparkles: readonly Sparkle[],
): void {
  for (const sp of sparkles) {
    const localT = elapsed - sp.delay;
    if (localT < 0 || localT > sp.dur) continue;

    const f = localT / sp.dur;
    const tri = f < 0.45 ? f / 0.45 : (1 - f) / 0.55;
    const arm = Math.round(tri * sp.maxArm);
    const cx = Math.round(cxBase + sp.ox);
    const cy = Math.round(cyBase + sp.oy);

    if (arm <= 0) {
      plotSafe(out, cx, cy, STAR_AMBER);
      continue;
    }

    plotSafe(out, cx, cy, arm >= 2 ? STAR_CORE : STAR_BRIGHT);
    for (let a = 1; a <= arm; a += 1) {
      const col = a === arm ? STAR_AMBER : a === 1 ? STAR_GOLD : STAR_BRIGHT;
      plotSafe(out, cx + a, cy, col);
      plotSafe(out, cx - a, cy, col);
      plotSafe(out, cx, cy + a, col);
      plotSafe(out, cx, cy - a, col);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Floating "+$1" Click Effect Manager                                 */
/* ------------------------------------------------------------------ */

export class GoldPopupManager {
  private readonly popups: GoldPopup[] = [];
  private side = 1;

  spawn(originX: number, originY: number, reduced: boolean): void {
    this.side = -this.side;
    const spread =
      this.side * (12 + Math.random() * 14) + (Math.random() - 0.5) * 4;
    const x = originX + (reduced ? 0 : spread * 0.72);
    const y = originY;

    const sparkles: Sparkle[] = reduced
      ? [
          { ox: -18, oy: -7, delay: 0.08, dur: 0.34, maxArm: 2 },
          { ox: 17, oy: -8, delay: 0.2, dur: 0.34, maxArm: 2 },
        ]
      : [
          {
            ox: -18 + Math.round((Math.random() - 0.5) * 3),
            oy: -7 + Math.round((Math.random() - 0.5) * 2),
            delay: 0.05,
            dur: 0.36,
            maxArm: 3,
          },
          {
            ox: 5 + Math.round((Math.random() - 0.5) * 4),
            oy: -12 + Math.round((Math.random() - 0.5) * 2),
            delay: 0.16,
            dur: 0.38,
            maxArm: 3,
          },
          {
            ox: 18 + Math.round((Math.random() - 0.5) * 3),
            oy: 5 + Math.round((Math.random() - 0.5) * 3),
            delay: 0.28,
            dur: 0.34,
            maxArm: 2,
          },
        ];

    this.popups.push({
      x,
      y,
      vx: reduced ? 0 : spread * 1.25,
      vy: reduced ? -52 : -118,
      t: 0,
      life: reduced ? 0.82 : POPUP_LIFE,
      phase: Math.random() * Math.PI * 2,
      sparkles,
    });

    if (this.popups.length > 14) {
      this.popups.shift();
    }
  }

  step(dt: number, reduced: boolean): void {
    const sw = POPUP_SPRITE.width;
    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      const p = this.popups[i]!;
      p.t += dt;
      if (p.t >= p.life) {
        this.popups.splice(i, 1);
        continue;
      }

      if (reduced) {
        p.vy += (-12 - p.vy) * Math.min(1, dt * 6);
        p.y += p.vy * dt;
      } else {
        const brake = Math.exp(-6.2 * dt);
        p.vy = -12 + (p.vy + 12) * brake;
        p.vx *= Math.exp(-3.2 * dt);
        p.x += (p.vx + Math.sin(p.t * 7.2 + p.phase) * 3.5) * dt;
        p.y += p.vy * dt;
      }

      const margin = sw / 2 + 4;
      if (p.x < margin) p.x = margin;
      if (p.x > WIDTH - margin) p.x = WIDTH - margin;
    }
  }

  draw(out: Uint32Array): void {
    for (const p of this.popups) {
      this.drawOne(out, p);
    }
  }

  private drawOne(out: Uint32Array, p: GoldPopup): void {
    const { width: sw, height: sh, kindMap, colorMap } = POPUP_SPRITE;
    const progress = p.t / p.life;

    const popOffset = p.t < 0.065 ? Math.round((1 - p.t / 0.065) * 3) : 0;
    const ox = Math.round(p.x - sw / 2);
    const oy = Math.round(p.y - sh / 2) + popOffset;

    let baseShift = 0;
    if (p.t < 0.055) baseShift = 2;
    else if (p.t < 0.11) baseShift = 1;

    const gleamActive = p.t >= 0.12 && p.t <= 0.64;
    const gleamPos = -8 + ((p.t - 0.12) / 0.52) * (sw + sh + 12);

    const fadeStart = 0.68;
    const fadeT =
      progress > fadeStart ? (progress - fadeStart) / (1 - fadeStart) : 0;

    const basePal = shifted(baseShift);
    const extrudePal = shifted(Math.max(0, baseShift - 1));

    if (fadeT < 0.6) {
      for (let sy = 0; sy < sh; sy += 1) {
        const dy = oy + sy + 2;
        if (dy < 0 || dy >= HEIGHT) continue;
        const row = dy * WIDTH;
        for (let sx = 0; sx < sw; sx += 1) {
          if (kindMap[sy * sw + sx]! === KIND_EMPTY) continue;
          const dx = ox + sx + 1;
          if (dx < 0 || dx >= WIDTH) continue;
          if (fadeT > 0 && bayer(dx, dy) < fadeT * 1.4) continue;
          if (bayer(dx, dy) < 0.42) continue;
          out[row + dx] = blendOver(out[row + dx]!, SHADOW_COLOR);
        }
      }
    }

    for (let sy = 0; sy < sh; sy += 1) {
      const dy = oy + sy;
      if (dy < 0 || dy >= HEIGHT) continue;
      const row = dy * WIDTH;
      for (let sx = 0; sx < sw; sx += 1) {
        const kind = kindMap[sy * sw + sx]!;
        if (kind === KIND_EMPTY) continue;
        const dx = ox + sx;
        if (dx < 0 || dx >= WIDTH) continue;
        if (fadeT > 0 && bayer(dx, dy) < fadeT) continue;

        if (kind === KIND_OUTLINE) {
          out[row + dx] = GOLD_OUTLINE;
        } else if (kind === KIND_EXTRUDE) {
          const c = colorMap[sy * sw + sx]!;
          out[row + dx] = extrudePal[c]!;
        } else {
          const c = colorMap[sy * sw + sx]!;
          if (gleamActive) {
            const dist = Math.abs(sx + sy * 0.75 - gleamPos);
            let boost = 0;
            if (dist < 1.9) boost = 3;
            else if (dist < 3.6) boost = 2;
            else if (dist < 5.4 && bayer(sx, sy) < 0.55) boost = 1;
            out[row + dx] =
              boost > 0 ? shifted(baseShift + boost)[c]! : basePal[c]!;
          } else {
            out[row + dx] = basePal[c]!;
          }
        }
      }
    }

    drawSparkleList(out, p.x, p.y + popOffset, p.t, p.sparkles);
  }
}

/* ------------------------------------------------------------------ */
/* Persistent 3D Gold Money Counter ("$0", "$1", "$2", ...)            */
/* ------------------------------------------------------------------ */

export class GoldMoneyCounter {
  private amount = 0;
  private pulseT = -1;
  private gleamT = 0.2;
  private idleGleamCooldown = 3.2;
  private sparkles: Sparkle[] = [];

  getAmount(): number {
    return this.amount;
  }

  increment(reduced: boolean): number {
    this.amount += 1;
    this.pulseT = 0;
    this.gleamT = 0;
    this.idleGleamCooldown = 3.4;

    const text = `$${this.amount.toLocaleString("en-US")}`;
    const sprite = getGoldSprite(text);
    const halfW = Math.round(sprite.width / 2);

    this.sparkles = reduced
      ? [
          { ox: -halfW - 4, oy: -5, delay: 0.03, dur: 0.32, maxArm: 2 },
          { ox: halfW + 4, oy: -4, delay: 0.12, dur: 0.32, maxArm: 2 },
        ]
      : [
          {
            ox: -halfW - 4 + Math.round((Math.random() - 0.5) * 2),
            oy: -6 + Math.round((Math.random() - 0.5) * 2),
            delay: 0.02,
            dur: 0.34,
            maxArm: 3,
          },
          {
            ox: Math.round((Math.random() - 0.5) * Math.max(8, halfW)),
            oy: -12 + Math.round((Math.random() - 0.5) * 2),
            delay: 0.1,
            dur: 0.36,
            maxArm: 3,
          },
          {
            ox: halfW + 4 + Math.round((Math.random() - 0.5) * 2),
            oy: 3 + Math.round((Math.random() - 0.5) * 3),
            delay: 0.18,
            dur: 0.32,
            maxArm: 2,
          },
        ];

    return this.amount;
  }

  step(dt: number, reduced: boolean): void {
    if (this.pulseT >= 0) {
      this.pulseT += dt;
      if (this.pulseT > 0.55) this.pulseT = -1;
    }

    if (this.gleamT >= 0) {
      this.gleamT += dt;
      if (this.gleamT > 0.62) this.gleamT = -1;
    } else if (!reduced) {
      this.idleGleamCooldown -= dt;
      if (this.idleGleamCooldown <= 0) {
        this.gleamT = 0;
        this.idleGleamCooldown = 3.6;
      }
    }
  }

  draw(out: Uint32Array, centerX: number, centerY: number, reduced: boolean): void {
    const text = `$${this.amount.toLocaleString("en-US")}`;
    const sprite = getGoldSprite(text);
    const { width: sw, height: sh, kindMap, colorMap, charCol } = sprite;

    const ox = Math.round(centerX - sw / 2);
    const oy = Math.round(centerY - sh / 2);

    // Hit flash when incremented
    let baseShift = 0;
    if (this.pulseT >= 0 && this.pulseT < 0.05) baseShift = 2;
    else if (this.pulseT >= 0 && this.pulseT < 0.12) baseShift = 1;

    const gleamActive = this.gleamT >= 0;
    const gleamPos = -8 + (this.gleamT / 0.62) * (sw + sh + 14);

    const basePal = shifted(baseShift);
    const extrudePal = shifted(Math.max(0, baseShift - 1));

    // Per-character wave bounce on increment so digits pop with arcade juice.
    const charOffset = (cIdx: number): number => {
      if (reduced || this.pulseT < 0) return 0;
      const t = this.pulseT - cIdx * 0.028;
      if (t < 0 || t > 0.24) return 0;
      const u = t / 0.24;
      // Snappy upward hop (-3px peak) with tiny settle
      const wave = Math.sin(u * Math.PI * 1.35) * (1 - u * 0.45);
      const amp = cIdx === 0 ? 2.2 : 3.4;
      return -Math.round(wave * amp);
    };

    // 1. Soft dithered drop shadow
    for (let sy = 0; sy < sh; sy += 1) {
      for (let sx = 0; sx < sw; sx += 1) {
        if (kindMap[sy * sw + sx]! === KIND_EMPTY) continue;
        const cOff = charOffset(charCol[sx]!);
        const dx = ox + sx + 1;
        const dy = oy + sy + 2 + Math.round(cOff * 0.4);
        if (dx < 0 || dx >= WIDTH || dy < 0 || dy >= HEIGHT) continue;
        if (bayer(dx, dy) < 0.42) continue;
        out[dy * WIDTH + dx] = blendOver(out[dy * WIDTH + dx]!, SHADOW_COLOR);
      }
    }

    // 2. 3D sprite-stacked gold face, extrusion, and warm-umber outline
    for (let sy = 0; sy < sh; sy += 1) {
      for (let sx = 0; sx < sw; sx += 1) {
        const kind = kindMap[sy * sw + sx]!;
        if (kind === KIND_EMPTY) continue;
        const cOff = charOffset(charCol[sx]!);
        const dx = ox + sx;
        const dy = oy + sy + cOff;
        if (dx < 0 || dx >= WIDTH || dy < 0 || dy >= HEIGHT) continue;
        const row = dy * WIDTH;

        if (kind === KIND_OUTLINE) {
          out[row + dx] = GOLD_OUTLINE;
        } else if (kind === KIND_EXTRUDE) {
          const c = colorMap[sy * sw + sx]!;
          out[row + dx] = extrudePal[c]!;
        } else {
          const c = colorMap[sy * sw + sx]!;
          if (gleamActive) {
            const dist = Math.abs(sx + sy * 0.75 - gleamPos);
            let boost = 0;
            if (dist < 1.9) boost = 3;
            else if (dist < 3.6) boost = 2;
            else if (dist < 5.4 && bayer(sx, sy) < 0.55) boost = 1;
            out[row + dx] =
              boost > 0 ? shifted(baseShift + boost)[c]! : basePal[c]!;
          } else {
            out[row + dx] = basePal[c]!;
          }
        }
      }
    }

    // 3. Twinkling 4-point gold sparkles when incremented
    if (this.pulseT >= 0) {
      drawSparkleList(out, centerX, centerY, this.pulseT, this.sparkles);
    }
  }
}
