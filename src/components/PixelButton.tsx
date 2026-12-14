import {
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ButtonEngine, HEIGHT, HIT, WIDTH } from "../lib/stack/engine";
import { playPressSound, playReleaseSound } from "../lib/buttonAudio";

const hitStyle = {
  left: `${(HIT.x / WIDTH) * 100}%`,
  top: `${(HIT.y / HEIGHT) * 100}%`,
  width: `${(HIT.w / WIDTH) * 100}%`,
  height: `${(HIT.h / HEIGHT) * 100}%`,
};

export default function PixelButton() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ButtonEngine | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const engine = new ButtonEngine(canvas, reduced);
    engineRef.current = engine;

    // Integer-multiple scaling in *device* pixels keeps every sprite pixel
    // perfectly square at any zoom or display density.
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const maxW = window.innerWidth * 0.985 * dpr;
      const maxH = window.innerHeight * 0.97 * dpr;
      const capH = 920 * dpr;
      const scale = Math.max(
        1,
        Math.floor(Math.min(maxW / WIDTH, maxH / HEIGHT, capH / HEIGHT)),
      );
      stage.style.width = `${(WIDTH * scale) / dpr}px`;
      stage.style.height = `${(HEIGHT * scale) / dpr}px`;
    };
    fit();
    window.addEventListener("resize", fit);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      engine.step((now - last) / 1000);
      last = now;
      engine.draw();
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);

    const onMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      engine.setTilt((event.clientX - cx) / (rect.width * 0.5));
    };
    const onAway = () => engine.setTilt(null);
    const onUp = () => engine.release(false);

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.documentElement.addEventListener("pointerleave", onAway);
    window.addEventListener("blur", onUp);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.documentElement.removeEventListener("pointerleave", onAway);
      window.removeEventListener("blur", onUp);
      engineRef.current = null;
    };
  }, []);

  const down = () => {
    if (engineRef.current?.pressDown()) playPressSound();
  };
  const up = (fire: boolean) => {
    if (engineRef.current?.release(fire) && fire) playReleaseSound();
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    down();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) down();
  };

  const onKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    up(true);
  };

  // Assistive technology activates with a synthetic click (detail === 0).
  const onClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (event.detail !== 0 || engineRef.current?.isPressed()) return;
    down();
    window.setTimeout(() => up(true), 110);
  };

  return (
    <div ref={stageRef} className="pixel-stage">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="pixel-canvas"
        aria-hidden="true"
      />
      <button
        type="button"
        className="pixel-hit"
        style={hitStyle}
        aria-label="Press button"
        onPointerDown={onPointerDown}
        onPointerUp={() => up(true)}
        onPointerEnter={() => engineRef.current?.setHover(true)}
        onPointerLeave={() => {
          engineRef.current?.setHover(false);
          up(false);
        }}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onClick={onClick}
        onBlur={() => {
          engineRef.current?.setHover(false);
          up(false);
        }}
        onContextMenu={(event) => event.preventDefault()}
      />
    </div>
  );
}
