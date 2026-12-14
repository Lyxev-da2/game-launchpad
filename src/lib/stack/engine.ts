import {
  GOLD,
  HEIGHT,
  MAX_SHIFT,
  METAL,
  MIN_SHIFT,
  OUTLINE_COLOR,
  PALETTE,
  TOP,
  WALL,
  WIDTH,
  bayer,
  pack,
  shifted,
} from "./palette";
import {
  CAP_REST_Z,
  K,
  LCX,
  LCY,
  LW,
  R_OUT,
  getModel,
  type Slice,
} from "./model";
import { GoldMoneyCounter, GoldPopupManager } from "./popup";

export { WIDTH, HEIGHT };

/** Ground-plane centre of the button inside the canvas. */
export const CX = 84;
export const CY = 122;
export const COUNTER_Y = 26;

/** Hit box of the button, in canvas pixels. */
export const HIT = { x: CX - R_OUT, y: CY - 48, w: R_OUT * 2, h: 90 };

const PRESS_DEPTH = 7;
const CAP_TOP_Z = 15;

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  size: number;
  color: number;
  shimmer: boolean;
  phase: number;
}

interface Star {
  x: number;
  y: number;
  t: number;
}

interface Item {
  s: Slice;
  z: number;
  cap: boolean;
}

const SHADOW_SOFT = pack(44, 22, 56, 30);
const SHADOW_CORE = pack(44, 22, 56, 58);
const RING_HOT = pack(246, 176, 48, 220);
const RING_COOL = pack(160, 134, 154, 190);

const SPARK_COLORS = [
  PALETTE[TOP.start + 5]!,
  PALETTE[TOP.start + 6]!,
  PALETTE[TOP.start + 7]!,
  PALETTE[WALL.start + 6]!,
  PALETTE[METAL.start + 7]!,
  PALETTE[METAL.start + 5]!,
];

const GOLD_SPARK_COLORS = [
  PALETTE[GOLD.start + 3]!,
  PALETTE[GOLD.start + 4]!,
  PALETTE[GOLD.start + 5]!,
  PALETTE[GOLD.start + 6]!,
];

const GOLD_FLASH_COLOR = PALETTE[GOLD.start + 7]!;

const clamp = (v: number, lo: number, hi: number) =>
  v < lo ? lo : v > hi ? hi : v;

export class ButtonEngine {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private readonly out: Uint32Array;
  private readonly obj: Uint32Array;
  private readonly model = getModel();
  private readonly popups = new GoldPopupManager();
  private readonly counter = new GoldMoneyCounter();
  private readonly reduced: boolean;

  private time = 0;
  private pz = 0;
  private vz = 0;
  private pressed = false;
  private hovered = false;
  private flash = 0;
  private shake = 0;
  private ringT = -1;
  private glintT = -1;
  private idleGlint = 1.1;
  private tilt = 0;
  private tiltTarget = 0;
  private particles: Particle[] = [];
  private stars: Star[] = [];
  private readonly items: Item[] = [];

  constructor(canvas: HTMLCanvasElement, reduced: boolean) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas is not available");
    this.ctx = ctx;
    this.reduced = reduced;
    const bytes = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
    this.image = new ImageData(bytes, WIDTH, HEIGHT);
    this.out = new Uint32Array(bytes.buffer as ArrayBuffer);
    this.obj = new Uint32Array(WIDTH * HEIGHT);
    ctx.imageSmoothingEnabled = false;
  }

  /* ------------------------------ input ------------------------------ */

  isPressed(): boolean {
    return this.pressed;
  }

  pressDown(): boolean {
    if (this.pressed) return false;
    this.pressed = true;
    return true;
  }

  release(fire: boolean): boolean {
    if (!this.pressed) return false;
    this.pressed = false;
    if (fire) this.burst();
    return true;
  }

  setHover(hovered: boolean): void {
    if (hovered && !this.hovered && this.glintT < 0) this.glintT = 0;
    this.hovered = hovered;
  }

  /** Normalised pointer offset from the button centre, or null when away. */
  setTilt(nx: number | null): void {
    this.tiltTarget = this.reduced || nx === null ? 0 : clamp(nx, -1, 1);
  }

  /* --------------------------- simulation ---------------------------- */

  private burst(): void {
    this.flash = 1;
    this.glintT = 0;
    this.ringT = 0;
    if (!this.reduced) this.shake = 1;

    // Increment the persistent 3D gold money counter and launch "+$1" off the cap.
    this.counter.increment(this.reduced);
    const capTopY = CY - (CAP_REST_Z + CAP_TOP_Z) - 18;
    this.popups.spawn(CX, capTopY, this.reduced);

    // Radial rim debris + gleaming golden sparks rising from the cap.
    const count = this.reduced ? 10 : 28;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const isGold = i % 2 === 0;
      const speed = isGold
        ? 24 + Math.random() * 44
        : 34 + Math.random() * 58;
      const radius = isGold ? 18 + Math.random() * 20 : R_OUT - 3;
      this.particles.push({
        x: Math.cos(a) * radius,
        y: Math.sin(a) * radius,
        z: isGold ? 16 + Math.random() * 8 : 5 + Math.random() * 7,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        vz: isGold ? 75 + Math.random() * 85 : 48 + Math.random() * 86,
        life: 0.48 + Math.random() * 0.52,
        size: isGold ? (Math.random() < 0.35 ? 2 : 1) : Math.random() < 0.2 ? 2 : 1,
        color: isGold
          ? GOLD_SPARK_COLORS[
              Math.floor(Math.random() * GOLD_SPARK_COLORS.length)
            ]!
          : SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)]!,
        shimmer: isGold,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const spots: Array<[number, number]> = [
      [-19, -9],
      [15, -15],
      [-3, 7],
      [22, 4],
    ];
    spots.forEach(([x, y], index) => {
      this.stars.push({
        x: x + Math.round((Math.random() - 0.5) * 4),
        y: y + Math.round((Math.random() - 0.5) * 3),
        t: -index * 0.05,
      });
    });
  }

  step(dt: number): void {
    const frame = Math.min(dt, 1 / 20);
    this.time += frame;

    // Cap spring: stiff and well-damped on the way down, springy on release.
    const sub = Math.max(1, Math.ceil(frame / (1 / 240)));
    const h = frame / sub;
    const target = this.pressed ? -PRESS_DEPTH : this.hovered ? 1 : 0;
    const k = this.pressed ? 1500 : 520;
    const zeta = this.pressed ? 0.85 : 0.27;
    const c = 2 * zeta * Math.sqrt(k);
    for (let i = 0; i < sub; i += 1) {
      this.vz += (k * (target - this.pz) - c * this.vz) * h;
      this.pz += this.vz * h;
    }
    this.pz = clamp(this.pz, -PRESS_DEPTH - 1.2, 5);

    this.flash = Math.max(0, this.flash - frame * 5.2);
    this.shake = Math.max(0, this.shake - frame * 7.5);
    this.tilt += (this.tiltTarget - this.tilt) * Math.min(1, frame * 9);

    if (this.glintT >= 0) {
      this.glintT += frame;
      if (this.glintT > 0.7) this.glintT = -1;
    } else if (!this.reduced) {
      this.idleGlint -= frame;
      if (this.idleGlint <= 0) {
        this.glintT = 0;
        this.idleGlint = 3.8;
      }
    }

    if (this.ringT >= 0) {
      this.ringT += frame;
      if (this.ringT > 0.5) this.ringT = -1;
    }

    this.popups.step(frame, this.reduced);
    this.counter.step(frame, this.reduced);

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i]!;
      p.life -= frame;
      p.vz -= (p.shimmer ? 270 : 330) * frame;
      const drag = Math.max(0, 1 - 1.6 * frame);
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * frame;
      p.y += p.vy * frame;
      p.z += p.vz * frame;
      if (p.z < 0) {
        p.z = 0;
        p.vz = -p.vz * 0.3;
        p.vx *= 0.6;
        p.vy *= 0.6;
        p.life -= frame * 3;
      }
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.stars.length - 1; i >= 0; i -= 1) {
      this.stars[i]!.t += frame;
      if (this.stars[i]!.t > 0.34) this.stars.splice(i, 1);
    }
  }

  /* ----------------------------- drawing ----------------------------- */

  draw(): void {
    this.out.fill(0);
    this.obj.fill(0);
    this.drawShadow();
    this.drawRing();
    this.drawParticles(true);
    this.drawObject();
    this.drawParticles(false);
    this.drawStars();
    this.popups.draw(this.out);
    this.counter.draw(this.out, CX, COUNTER_Y, this.reduced);
    this.ctx.putImageData(this.image, 0, 0);
  }

  private plot(x: number, y: number, size: number, color: number): void {
    for (let oy = 0; oy < size; oy += 1) {
      const py = y + oy;
      if (py < 0 || py >= HEIGHT) continue;
      for (let ox = 0; ox < size; ox += 1) {
        const px = x + ox;
        if (px < 0 || px >= WIDTH) continue;
        this.out[py * WIDTH + px] = color;
      }
    }
  }

  private drawShadow(): void {
    const cx = CX + 4;
    const cy = CY + 6;
    const rx = 58;
    const ry = rx * K;
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(HEIGHT - 1, Math.ceil(cy + ry + 1));
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(WIDTH - 1, Math.ceil(cx + rx + 1));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
        if (d >= 1) continue;
        // Solid body with a crisp, narrow dithered edge.
        const level = Math.floor((1 - d) * 16 + bayer(x, y));
        if (level <= 0) continue;
        this.out[y * WIDTH + x] = level === 1 ? SHADOW_SOFT : SHADOW_CORE;
      }
    }
  }

  private drawRing(): void {
    if (this.ringT < 0) return;
    const p = this.ringT / 0.5;
    const rx = 57 + p * 20;
    const ry = rx * K;
    const thick = 2.3 - p * 1.1;
    const cy = CY + 3;
    const color = p < 0.36 ? RING_HOT : RING_COOL;
    const y0 = Math.max(0, Math.floor(cy - ry - 4));
    const y1 = Math.min(HEIGHT - 1, Math.ceil(cy + ry + 4));
    const x0 = Math.max(0, Math.floor(CX - rx - 4));
    const x1 = Math.min(WIDTH - 1, Math.ceil(CX + rx + 4));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const d = Math.hypot((x + 0.5 - CX) / rx, (y + 0.5 - cy) / ry);
        if (Math.abs(d - 1) * ((rx + ry) / 2) > thick) continue;
        if (bayer(x, y) < p * 0.92) continue;
        this.out[y * WIDTH + x] = color;
      }
    }
  }

  private drawParticles(behind: boolean): void {
    for (const p of this.particles) {
      const isBehind = p.y < 0 && p.z < 20;
      if (isBehind !== behind) continue;
      const fade =
        p.life < 0.14 &&
        bayer(Math.round(p.x), Math.round(p.y)) > p.life / 0.14;
      if (fade) continue;
      const sx = Math.round(CX + p.x);
      const sy = Math.round(CY + p.y * K - p.z);
      const glint = p.shimmer && Math.sin(this.time * 26 + p.phase) > 0.62;
      this.plot(sx, sy, p.size, glint ? GOLD_FLASH_COLOR : p.color);
    }
  }

  private drawStars(): void {
    const zr = Math.round(this.pz);
    const cy = CY - (CAP_REST_Z + CAP_TOP_Z + zr);
    const light = PALETTE[GOLD.start + 7]!;
    const warm = PALETTE[GOLD.start + 5]!;
    for (const star of this.stars) {
      if (star.t < 0) continue;
      const f = star.t / 0.34;
      const phase = f < 0.5 ? f * 2 : (1 - f) * 2;
      const arm = Math.round(phase * 4);
      const x = Math.round(CX + star.x);
      const y = Math.round(cy + star.y);
      this.plot(x, y, 1, light);
      for (let a = 1; a <= arm; a += 1) {
        const c = a === arm ? warm : light;
        this.plot(x + a, y, 1, c);
        this.plot(x - a, y, 1, c);
        this.plot(x, y + Math.ceil(a * 0.8), 1, c);
        this.plot(x, y - Math.ceil(a * 0.8), 1, c);
      }
    }
  }

  private blit(s: Slice, ox: number, oy: number, pal: Uint32Array): void {
    const data = s.data;
    const dst = this.obj;
    for (let ly = s.y0; ly <= s.y1; ly += 1) {
      const y = ly + oy;
      if (y < 0 || y >= HEIGHT) continue;
      const row = y * WIDTH;
      let si = ly * LW;
      for (let lx = 0; lx < LW; lx += 1, si += 1) {
        const c = data[si]!;
        if (c === 0) continue;
        const x = lx + ox;
        if (x < 0 || x >= WIDTH) continue;
        dst[row + x] = pal[c]!;
      }
    }
  }

  private blitTop(s: Slice, ox: number, oy: number, shift: number): void {
    const data = s.data;
    const dst = this.obj;
    const glinting = this.glintT >= 0;
    const s0 = 22 + (this.glintT / 0.7) * 122;
    const flat = shifted(shift);
    for (let ly = s.y0; ly <= s.y1; ly += 1) {
      const y = ly + oy;
      if (y < 0 || y >= HEIGHT) continue;
      const row = y * WIDTH;
      let si = ly * LW;
      for (let lx = 0; lx < LW; lx += 1, si += 1) {
        const c = data[si]!;
        if (c === 0) continue;
        const x = lx + ox;
        if (x < 0 || x >= WIDTH) continue;
        if (glinting) {
          const d = Math.abs(lx * 0.85 + ly * 0.53 - s0);
          let extra = 0;
          if (d < 2) extra = 2;
          else if (d < 4.6) extra = 1;
          else if (d < 7.5 && bayer(lx, ly) < 0.5) extra = 1;
          dst[row + x] = extra ? shifted(shift + extra)[c]! : flat[c]!;
        } else {
          dst[row + x] = flat[c]!;
        }
      }
    }
  }

  private drawObject(): void {
    const zr = Math.round(this.pz);
    const variant = zr <= -4 ? 2 : zr >= 2 ? 0 : 1;
    const dip = zr <= -6 ? 1 : 0;
    const shakeX = this.reduced
      ? 0
      : Math.round(Math.sin(this.time * 130) * this.shake * 1.3);

    let capShift = 0;
    if (zr <= -3) capShift -= 1;
    else if (this.hovered && zr >= 0) capShift += 1;
    if (this.flash > 0.62) capShift += 2;
    else if (this.flash > 0.12) capShift += 1;
    capShift = clamp(capShift, MIN_SHIFT, MAX_SHIFT);

    const rimShift = this.flash > 0.5 ? 1 : 0;

    const items = this.items;
    items.length = 0;
    for (const s of this.model.base) items.push({ s, z: s.z, cap: false });
    for (const s of this.model.cap[variant]!) {
      items.push({ s, z: s.z + CAP_REST_Z + zr, cap: true });
    }
    items.sort((a, b) => a.z - b.z);

    const basePal = shifted(0);
    const rimPal = shifted(rimShift);
    const capPal = shifted(capShift);

    for (const it of items) {
      const ox = CX - LCX + shakeX + Math.round(this.tilt * it.z * 0.1);
      const oy = CY - LCY - it.z + dip;
      if (!it.cap) {
        this.blit(it.s, ox, oy, it.s.z >= 6 ? rimPal : basePal);
      } else if (it.s.top) {
        this.blitTop(it.s, ox, oy, capShift);
      } else {
        this.blit(it.s, ox, oy, capPal);
      }
    }

    // Composite with a 1px silhouette outline.
    const obj = this.obj;
    const out = this.out;
    for (let y = 0; y < HEIGHT; y += 1) {
      const row = y * WIDTH;
      for (let x = 0; x < WIDTH; x += 1) {
        const i = row + x;
        const o = obj[i]!;
        if (o !== 0) {
          out[i] = o;
        } else if (
          (x > 0 && obj[i - 1]! !== 0) ||
          (x < WIDTH - 1 && obj[i + 1]! !== 0) ||
          (y > 0 && obj[i - WIDTH]! !== 0) ||
          (y < HEIGHT - 1 && obj[i + WIDTH]! !== 0)
        ) {
          out[i] = OUTLINE_COLOR;
        }
      }
    }
  }
}
