import { describe, expect, it, vi } from "vitest";
import { ButtonEngine } from "../lib/stack/engine";
import { GoldMoneyCounter } from "../lib/stack/popup";

describe("uploaded pixel game", () => {
  it("adds one gold reward for each increment", () => {
    const counter = new GoldMoneyCounter();
    expect(counter.getAmount()).toBe(0);
    expect(counter.increment(true)).toBe(1);
    expect(counter.increment(true)).toBe(2);
  });
  it("fires once per completed press and not when cancelled", () => {
    vi.stubGlobal("ImageData", class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} });
    const canvas = { getContext: () => ({ imageSmoothingEnabled: false, putImageData: vi.fn() }) } as unknown as HTMLCanvasElement;
    const engine = new ButtonEngine(canvas, true);
    expect(engine.pressDown()).toBe(true);
    expect(engine.pressDown()).toBe(false);
    expect(engine.release(true)).toBe(true);
    expect(engine.release(true)).toBe(false);
    expect(engine.pressDown()).toBe(true);
    expect(engine.release(false)).toBe(true);
    expect(engine.isPressed()).toBe(false);
    engine.step(1 / 60);
    engine.draw();
    vi.unstubAllGlobals();
  });
});
